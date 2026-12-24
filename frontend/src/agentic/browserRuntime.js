import { callChatCompletions, isLlmConfigured, loadLlmConfig } from './llmClient.js'
import { loadAgentNetworkBundle } from './manifestLoader.js'
import { validateAgentNetwork, validateAgainstSchema } from './networkValidator.js'
import { invokePeerNetwork } from './peerClient.js'
import {
  filterSlyData,
  redactSecretsFromText,
  sanitizeForLog,
  stripSensitiveFields,
} from './privateContextFilter.js'
import { LOCAL_TOOL_HANDLERS } from './tools.js'

/**
 * TripGenie AI — Open Agentic Web Browser Runtime
 *
 * Loads a published `agent-manifest.json` + Neuro SAN-compatible network JSON,
 * validates it strictly, and executes real multi-agent delegation and tool calls
 * directly inside the browser using the visitor's BYOK LLM configuration.
 *
 * Zero hardcoded API keys, zero dummy AI responses, strict execution limits,
 * and strict private-context (`sly_data`) filtering.
 */

const DEFAULT_LIMITS = {
  maxDelegationDepth: 5,
  maxAgentCalls: 18,
  maxToolCalls: 24,
  maxTurnsPerAgent: 8,
  timeoutMs: 90000,
}

function createId(prefix = 'evt') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
}

/**
 * Scans a string for the first balanced JSON object `{...}` (respecting quoted
 * strings and escape sequences) and attempts to parse it.
 */
function extractBalancedJsonObject(text) {
  let start = -1
  let depth = 0
  let inString = false
  let escapeNext = false

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (inString) {
      if (escapeNext) {
        escapeNext = false
      } else if (ch === '\\') {
        escapeNext = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }

    if (ch === '"') {
      inString = true
      continue
    }

    if (ch === '{') {
      if (depth === 0) start = i
      depth += 1
    } else if (ch === '}' && depth > 0) {
      depth -= 1
      if (depth === 0 && start !== -1) {
        const candidate = text.slice(start, i + 1)
        try {
          const parsed = JSON.parse(candidate)
          if (parsed && typeof parsed === 'object') return parsed
        } catch {
          // Keep scanning in case an earlier brace pair was non-JSON prose.
        }
        start = -1
      }
    }
  }
  return null
}

/**
 * Safely parses JSON from an LLM message or already-parsed object.
 * Handles plain objects, raw JSON strings, double-encoded JSON strings,
 * Markdown code fences (```json ... ```), and prose surrounding JSON.
 */
export function tryParseStructuredJson(input) {
  if (input && typeof input === 'object') {
    return input
  }
  if (typeof input !== 'string' || !input.trim()) return null
  const trimmed = input.trim()

  try {
    const parsed = JSON.parse(trimmed)
    // Unwrap double-encoded JSON strings (e.g. "\"{\\\"summary\\\":...}\"")
    if (typeof parsed === 'string') {
      return tryParseStructuredJson(parsed)
    }
    return parsed && typeof parsed === 'object' ? parsed : null
  } catch {
    // Check all fenced ```json ... ``` blocks
    const fenceRegex = /```(?:json)?\s*([\s\S]*?)```/gi
    let match = fenceRegex.exec(trimmed)
    while (match !== null) {
      if (match[1]) {
        try {
          const parsed = JSON.parse(match[1].trim())
          if (typeof parsed === 'string') {
            const inner = tryParseStructuredJson(parsed)
            if (inner) return inner
          } else if (parsed && typeof parsed === 'object') {
            return parsed
          }
        } catch {
          // Try next fenced block
        }
      }
      match = fenceRegex.exec(trimmed)
    }

    // Fallback: scan for the first balanced JSON object inside surrounding prose
    return extractBalancedJsonObject(trimmed)
  }
}

/**
 * Converts a Neuro SAN-style tool/agent node into an OpenAI tool specification.
 */
function buildOpenAiToolDef(node) {
  const description = node.function?.description || node.description || `Invoke ${node.name}`
  const parameters = node.function?.parameters || {
    type: 'object',
    properties: {
      query: { type: 'string', description: 'Task or question to delegate.' },
    },
    required: ['query'],
  }

  return {
    type: 'function',
    function: {
      name: node.name,
      description,
      parameters,
    },
  }
}

/**
 * Composes an agent's system prompt from network `commondefs`, role instructions,
 * optional output schema, and allowlisted non-secret `sly_data`.
 */
function buildSystemPrompt(node, network, scopedSlyData) {
  const parts = [node.instructions.trim()]

  if (network.commondefs?.grounding_rules) {
    parts.push(`GROUNDING RULES:\n${network.commondefs.grounding_rules}`)
  }
  if (network.commondefs?.peer_trust_rules) {
    parts.push(`SECURITY / PEER TRUST RULES:\n${network.commondefs.peer_trust_rules}`)
  }
  if (node.output_schema) {
    parts.push(
      `OUTPUT FORMAT:\nWhen you finish delegating and are ready to return your final response, output valid JSON matching this schema:\n${JSON.stringify(node.output_schema)}`,
    )
  }
  if (scopedSlyData && Object.keys(scopedSlyData).length > 0) {
    parts.push(`ALLOWED NON-SENSITIVE CONTEXT:\n${JSON.stringify(scopedSlyData)}`)
  }

  return parts.join('\n\n')
}

export class AgentBrowserRuntime {
  constructor(options = {}) {
    this.manifestUrl = options.manifestUrl || '/agent-manifest.json'
    this.bundle = null
    this.history = []
    this.toolHandlers = { ...LOCAL_TOOL_HANDLERS, ...(options.toolHandlers || {}) }
    this.fetchImpl = options.fetchImpl || fetch
  }

  /**
   * Loads & validates the public manifest, network JSON, and links map.
   */
  async initialize(options = {}) {
    const manifestUrl = options.manifestUrl || this.manifestUrl
    const bundle = await loadAgentNetworkBundle({
      manifestUrl,
      networkId: options.networkId || null,
      fetchImpl: this.fetchImpl,
      baseUrl: options.baseUrl,
      loadLinks: true,
    })
    this.manifestUrl = bundle.manifestUrl
    this.bundle = bundle
    return bundle
  }

  getBundle() {
    return this.bundle
  }

  getExecutionHistory() {
    return [...this.history]
  }

  clearHistory() {
    this.history = []
  }

  /**
   * Executes the currently loaded agent network (or a provided validated bundle)
   * starting at its declared front agent.
   */
  async run(options = {}) {
    const {
      bundle = this.bundle,
      input,
      slyData = {},
      llmConfig = loadLlmConfig(),
      onEvent = () => {},
      onConsentRequest = null,
      limits: limitOverrides = {},
      isPeerExecution = false,
      allowPeerCalls = true,
    } = options

    if (!bundle || !bundle.network) {
      throw new Error('Agent runtime is not initialized. Call initialize() first.')
    }

    const networkValidation = validateAgentNetwork(bundle.network, bundle.networkEntry?.front_agent)
    if (!networkValidation.valid) {
      throw new Error(`Cannot execute invalid network: ${networkValidation.errors.join(' ')}`)
    }

    if (!isLlmConfigured(llmConfig)) {
      throw new Error(
        'No LLM configuration found. Open LLM Settings to configure your provider endpoint, model name, and API key (stored locally in your browser).',
      )
    }

    const extraSecrets = llmConfig?.apiKey ? [llmConfig.apiKey] : []
    const runtimeLimits = {
      maxDelegationDepth: bundle.manifest?.runtime?.max_delegation_depth ?? DEFAULT_LIMITS.maxDelegationDepth,
      maxAgentCalls: bundle.manifest?.runtime?.max_agent_calls ?? DEFAULT_LIMITS.maxAgentCalls,
      maxToolCalls: bundle.manifest?.runtime?.max_tool_calls ?? DEFAULT_LIMITS.maxToolCalls,
      maxTurnsPerAgent: DEFAULT_LIMITS.maxTurnsPerAgent,
      timeoutMs: bundle.manifest?.runtime?.request_timeout_ms
        ? Math.max(bundle.manifest.runtime.request_timeout_ms * 2, 60000)
        : DEFAULT_LIMITS.timeoutMs,
      ...limitOverrides,
    }

    const runId = createId('run')
    const startedAt = Date.now()
    const deadline = startedAt + runtimeLimits.timeoutMs
    const events = []
    const specialistOutputs = {}
    const toolOutputs = {}
    const nodeMap = new Map(bundle.network.tools.map((node) => [node.name, node]))
    const counters = {
      agentCalls: 0,
      toolCalls: 0,
      llmCalls: 0,
      delegations: 0,
      peerCalls: 0,
      promptTokens: 0,
      completionTokens: 0,
    }

    const emit = (event) => {
      const enriched = sanitizeForLog(
        {
          id: createId('evt'),
          runId,
          timestamp: new Date().toISOString(),
          networkId: bundle.networkId,
          ...event,
        },
        extraSecrets,
      )
      events.push(enriched)
      onEvent(enriched)
    }

    const checkDeadline = () => {
      if (Date.now() > deadline) {
        throw new Error(`Execution limit exceeded: run timed out after ${runtimeLimits.timeoutMs}ms.`)
      }
    }

    const executeAgent = async (agentName, agentArgs, upstreamSlyData, depth) => {
      checkDeadline()

      if (depth > runtimeLimits.maxDelegationDepth) {
        throw new Error(
          `Execution limit exceeded: delegation depth ${depth} > max ${runtimeLimits.maxDelegationDepth}.`,
        )
      }
      if (counters.agentCalls >= runtimeLimits.maxAgentCalls) {
        throw new Error(
          `Execution limit exceeded: max agent calls (${runtimeLimits.maxAgentCalls}) reached.`,
        )
      }

      const node = nodeMap.get(agentName)
      if (!node || node.role === 'coded_tool' || !node.instructions) {
        throw new Error(`Agent "${agentName}" is not defined as an executable agent in this network.`)
      }

      counters.agentCalls += 1
      const agentStart = Date.now()
      const scopedSlyData = isPeerExecution
        ? {} // Never pass caller sly_data into external peer networks
        : filterSlyData(upstreamSlyData, node.allow?.from_upstream?.sly_data || [], extraSecrets)

      emit({
        type: 'agent_started',
        agent: agentName,
        displayName: node.display_name || agentName,
        depth,
        inputSummary: sanitizeForLog(agentArgs, extraSecrets),
      })

      const callableNodes = (Array.isArray(node.tools) ? node.tools : [])
        .map((toolName) => nodeMap.get(toolName))
        .filter((candidate) => candidate && (allowPeerCalls || candidate.name !== 'call_peer_network'))
      const openAiTools = callableNodes.map(buildOpenAiToolDef)

      const sanitizedInput = stripSensitiveFields(agentArgs, {
        stripPrivateUser: true,
        redactEmails: true,
        extraSecrets,
      })

      const messages = [
        { role: 'system', content: buildSystemPrompt(node, bundle.network, scopedSlyData) },
        {
          role: 'user',
          content: typeof sanitizedInput === 'string'
            ? sanitizedInput
            : JSON.stringify(sanitizedInput, null, 2),
        },
      ]

      try {
        for (let turn = 0; turn < runtimeLimits.maxTurnsPerAgent; turn += 1) {
          checkDeadline()
          counters.llmCalls += 1

          const remainingMs = Math.max(5000, deadline - Date.now())
          const completion = await callChatCompletions({
            config: llmConfig,
            messages,
            tools: openAiTools,
            modelOverride: node.llm_config?.model_name || bundle.network.llm_config?.model_name,
            temperature: node.llm_config?.temperature ?? bundle.network.llm_config?.temperature ?? 0.3,
            maxTokens: bundle.network.llm_config?.max_tokens ?? 1800,
            timeoutMs: Math.min(remainingMs, 45000),
            fetchImpl: this.fetchImpl,
          })

          if (completion.usage) {
            counters.promptTokens += completion.usage.prompt_tokens || 0
            counters.completionTokens += completion.usage.completion_tokens || 0
          }

          const assistantMsg = completion.message
          const toolCalls = Array.isArray(assistantMsg.tool_calls) ? assistantMsg.tool_calls : []

          if (toolCalls.length === 0) {
            const rawText = String(assistantMsg.content || '').trim()
            const parsed = tryParseStructuredJson(rawText)
            emit({
              type: 'agent_completed',
              agent: agentName,
              displayName: node.display_name || agentName,
              depth,
              durationMs: Date.now() - agentStart,
              modelUsed: completion.modelUsed,
              turns: turn + 1,
            })
            return {
              agent: agentName,
              rawText,
              structured: parsed,
              modelUsed: completion.modelUsed,
            }
          }

          messages.push({
            role: 'assistant',
            content: assistantMsg.content || null,
            tool_calls: toolCalls,
          })

          for (const toolCall of toolCalls) {
            const targetName = toolCall?.function?.name
            const callId = toolCall?.id || createId('tc')
            let parsedArgs = {}

            try {
              parsedArgs = toolCall?.function?.arguments
                ? JSON.parse(toolCall.function.arguments)
                : {}
            } catch {
              messages.push({
                role: 'tool',
                tool_call_id: callId,
                content: JSON.stringify({ error: `Invalid JSON arguments supplied to "${targetName}".` }),
              })
              continue
            }

            if (!node.tools || !node.tools.includes(targetName)) {
              messages.push({
                role: 'tool',
                tool_call_id: callId,
                content: JSON.stringify({
                  error: `Access denied: agent "${agentName}" is not allowed to call "${targetName}".`,
                }),
              })
              continue
            }

            const targetNode = nodeMap.get(targetName)
            const schemaCheck = validateAgainstSchema(parsedArgs, targetNode?.function?.parameters)
            if (!schemaCheck.valid) {
              messages.push({
                role: 'tool',
                tool_call_id: callId,
                content: JSON.stringify({
                  error: `Schema validation failed for "${targetName}": ${schemaCheck.errors.join(' ')}`,
                }),
              })
              continue
            }

            const targetIsAgent = targetNode && targetNode.role !== 'coded_tool' && Boolean(targetNode.instructions)

            if (targetIsAgent) {
              counters.delegations += 1
              emit({
                type: 'delegation',
                from: agentName,
                to: targetName,
                depth: depth + 1,
                argsSummary: sanitizeForLog(parsedArgs, extraSecrets),
              })

              const downstreamSly = filterSlyData(
                upstreamSlyData,
                node.allow?.to_downstream?.sly_data || [],
                extraSecrets,
              )

              try {
                const subResult = await executeAgent(targetName, parsedArgs, downstreamSly, depth + 1)
                specialistOutputs[targetName] = sanitizeForLog(
                  {
                    agent: targetName,
                    structured: subResult.structured,
                    rawText: subResult.rawText,
                    modelUsed: subResult.modelUsed || null,
                  },
                  extraSecrets,
                )
                messages.push({
                  role: 'tool',
                  tool_call_id: callId,
                  content: JSON.stringify(subResult.structured || { text: subResult.rawText }),
                })
              } catch (subError) {
                emit({
                  type: 'agent_failed',
                  agent: targetName,
                  depth: depth + 1,
                  error: redactSecretsFromText(subError.message, extraSecrets),
                })
                messages.push({
                  role: 'tool',
                  tool_call_id: callId,
                  content: JSON.stringify({
                    error: redactSecretsFromText(subError.message, extraSecrets),
                  }),
                })
              }
            } else {
              // Deterministic local tool or consent-gated peer bridge
              if (counters.toolCalls >= runtimeLimits.maxToolCalls) {
                throw new Error(
                  `Execution limit exceeded: max tool calls (${runtimeLimits.maxToolCalls}) reached.`,
                )
              }
              counters.toolCalls += 1
              const toolStart = Date.now()

              emit({
                type: 'tool_started',
                agent: agentName,
                tool: targetName,
                depth,
                argsSummary: sanitizeForLog(parsedArgs, extraSecrets),
              })

              try {
                let toolOutput
                if (targetName === 'call_peer_network') {
                  counters.peerCalls += 1
                  const resolvedLink = parsedArgs.peerId && bundle.links?.links?.[parsedArgs.peerId]
                  const peerManifestUrl = parsedArgs.manifestUrl || resolvedLink?.manifest_url
                  const peerNetworkId = parsedArgs.networkId || resolvedLink?.network_id || null

                  if (!peerManifestUrl) {
                    throw new Error(
                      `Peer network reference could not be resolved. Provide a valid manifestUrl or peerId from links.json.`,
                    )
                  }

                  toolOutput = await invokePeerNetwork({
                    manifestUrl: peerManifestUrl,
                    networkId: peerNetworkId,
                    purpose: parsedArgs.purpose || resolvedLink?.purpose || 'Fetch supplemental travel information.',
                    query: parsedArgs.query,
                    llmConfig,
                    onConsentRequest,
                    onEvent: emit,
                    fetchImpl: this.fetchImpl,
                    baseUrl: bundle.manifestUrl,
                    extraSecrets,
                    executeNetwork: ({ bundle: peerBundle, input: peerInput, llmConfig: peerLlm }) =>
                      this.run({
                        bundle: peerBundle,
                        input: peerInput,
                        slyData: {}, // Strict isolation
                        llmConfig: peerLlm,
                        onEvent: emit,
                        onConsentRequest,
                        isPeerExecution: true,
                        allowPeerCalls: false, // Prevent recursive peer-hopping
                        limits: {
                          maxDelegationDepth: Math.min(3, runtimeLimits.maxDelegationDepth),
                          maxAgentCalls: 8,
                          maxToolCalls: 8,
                          timeoutMs: 35000,
                        },
                      }),
                  })
                } else {
                  const handler = this.toolHandlers[targetName]
                  if (!handler) {
                    throw new Error(`No browser tool handler registered for "${targetName}".`)
                  }
                  toolOutput = await handler(parsedArgs)
                }

                toolOutputs[targetName] = sanitizeForLog(toolOutput, extraSecrets)

                emit({
                  type: 'tool_completed',
                  agent: agentName,
                  tool: targetName,
                  depth,
                  durationMs: Date.now() - toolStart,
                })

                messages.push({
                  role: 'tool',
                  tool_call_id: callId,
                  content: JSON.stringify(toolOutput),
                })
              } catch (toolError) {
                const safeErr = redactSecretsFromText(toolError.message, extraSecrets)
                emit({
                  type: 'tool_failed',
                  agent: agentName,
                  tool: targetName,
                  depth,
                  error: safeErr,
                })
                messages.push({
                  role: 'tool',
                  tool_call_id: callId,
                  content: JSON.stringify({ error: safeErr }),
                })
              }
            }
          }
        }

        throw new Error(
          `Execution limit exceeded: agent "${agentName}" reached max ${runtimeLimits.maxTurnsPerAgent} turns without completing.`,
        )
      } catch (agentError) {
        const safeErr = redactSecretsFromText(agentError.message, extraSecrets)
        emit({
          type: 'agent_failed',
          agent: agentName,
          depth,
          durationMs: Date.now() - agentStart,
          error: safeErr,
        })
        throw new Error(safeErr)
      }
    }

    const frontAgent = networkValidation.frontAgent
    emit({
      type: 'run_started',
      frontAgent,
      isPeerExecution,
      networkName: bundle.networkEntry?.name || bundle.networkId,
    })

    try {
      const result = await executeAgent(frontAgent, input, slyData, 0)
      const durationMs = Date.now() - startedAt
      const runRecord = {
        runId,
        status: 'completed',
        networkId: bundle.networkId,
        frontAgent,
        rawOutput: result.rawText,
        structuredOutput: result.structured,
        specialistOutputs,
        toolOutputs,
        metrics: { ...counters, durationMs },
        events,
        completedAt: new Date().toISOString(),
      }

      emit({
        type: 'run_completed',
        frontAgent,
        durationMs,
        metrics: { ...counters, durationMs },
      })

      this.history.unshift({
        runId,
        status: 'completed',
        networkId: bundle.networkId,
        frontAgent,
        isPeerExecution,
        summary: sanitizeForLog(input?.query || input?.destination || 'Travel plan run', extraSecrets),
        metrics: runRecord.metrics,
        eventsCount: events.length,
        timestamp: runRecord.completedAt,
      })
      this.history = this.history.slice(0, 25)

      return runRecord
    } catch (error) {
      const durationMs = Date.now() - startedAt
      const safeError = redactSecretsFromText(error.message, extraSecrets)

      emit({
        type: 'run_failed',
        frontAgent,
        durationMs,
        error: safeError,
      })

      this.history.unshift({
        runId,
        status: 'failed',
        networkId: bundle.networkId,
        frontAgent,
        isPeerExecution,
        summary: sanitizeForLog(input?.query || input?.destination || 'Travel plan run', extraSecrets),
        error: safeError,
        metrics: { ...counters, durationMs },
        eventsCount: events.length,
        timestamp: new Date().toISOString(),
      })
      this.history = this.history.slice(0, 25)

      throw new Error(safeError)
    }
  }
}
