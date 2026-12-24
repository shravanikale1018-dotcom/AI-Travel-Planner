import { findEmbeddedSecrets } from './privateContextFilter.js'

/**
 * Validation utilities for Open Agentic Web MVP 0.3 manifests, links maps,
 * Neuro SAN-compatible network definitions, and tool invocation arguments.
 */

const SAFE_ID_PATTERN = /^[a-zA-Z0-9][a-zA-Z0-9._-]{0,63}$/

function isPlainObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * Ensures a URL is HTTP(S) or a safe relative path (rejects javascript:, data:, file:, etc.).
 */
export function isSafeResourceUrl(rawUrl, baseUrl) {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) return false
  const trimmed = rawUrl.trim()
  if (/^(javascript|data|vbscript|blob|file):/i.test(trimmed)) return false
  try {
    const resolved = baseUrl ? new URL(trimmed, baseUrl) : new URL(trimmed)
    return resolved.protocol === 'https:' || resolved.protocol === 'http:'
  } catch {
    // Allow relative paths when no baseUrl is given
    return !baseUrl && !trimmed.includes(':')
  }
}

/**
 * Validates an `agent-manifest.json` document.
 * Returns `{ valid: boolean, errors: string[], warnings: string[] }`.
 */
export function validateAgentManifest(manifest, manifestUrl) {
  const errors = []
  const warnings = []

  if (!isPlainObject(manifest)) {
    return { valid: false, errors: ['Manifest must be a valid JSON object.'], warnings }
  }

  if (!manifest.version || typeof manifest.version !== 'string') {
    errors.push('Manifest is missing a string "version" field (expected e.g. "0.3").')
  } else if (!manifest.version.startsWith('0.')) {
    warnings.push(`Manifest version "${manifest.version}" is outside the MVP 0.x series.`)
  }

  if (!isPlainObject(manifest.networks) || Object.keys(manifest.networks).length === 0) {
    errors.push('Manifest must declare at least one network under "networks".')
  } else {
    for (const [networkId, entry] of Object.entries(manifest.networks)) {
      if (!SAFE_ID_PATTERN.test(networkId)) {
        errors.push(`Invalid network id "${networkId}". Use letters, numbers, "_", "-", or ".".`)
      }
      if (!isPlainObject(entry)) {
        errors.push(`Network "${networkId}" must be a JSON object.`)
        continue
      }
      if (!entry.front_agent || typeof entry.front_agent !== 'string') {
        errors.push(`Network "${networkId}" is missing "front_agent".`)
      }
      const defUrl = entry.definition_url || entry.network_url
      if (!defUrl || typeof defUrl !== 'string') {
        errors.push(`Network "${networkId}" is missing "definition_url".`)
      } else if (!isSafeResourceUrl(defUrl, manifestUrl)) {
        errors.push(`Network "${networkId}" has an unsafe or invalid definition_url: "${defUrl}".`)
      }
      if (entry.links_url && !isSafeResourceUrl(entry.links_url, manifestUrl)) {
        errors.push(`Network "${networkId}" has an unsafe links_url: "${entry.links_url}".`)
      }
    }
  }

  if (manifest.peer_policy !== undefined && !isPlainObject(manifest.peer_policy)) {
    errors.push('Manifest "peer_policy" must be an object when present.')
  } else if (manifest.peer_policy) {
    if (manifest.peer_policy.forward_credentials === true) {
      errors.push('Unsafe peer_policy: "forward_credentials" must never be true.')
    }
    if (manifest.peer_policy.allowed_peers !== undefined && !Array.isArray(manifest.peer_policy.allowed_peers)) {
      errors.push('Manifest "peer_policy.allowed_peers" must be an array of URLs.')
    }
  }

  const secretFindings = findEmbeddedSecrets(manifest)
  if (secretFindings.length > 0) {
    errors.push(...secretFindings)
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * Validates a Neuro SAN-compatible resolved JSON agent network definition.
 */
export function validateAgentNetwork(network, expectedFrontAgent) {
  const errors = []
  const warnings = []

  if (!isPlainObject(network)) {
    return { valid: false, errors: ['Network definition must be a valid JSON object.'], warnings }
  }

  if (!Array.isArray(network.tools) || network.tools.length === 0) {
    return {
      valid: false,
      errors: ['Network definition must include a non-empty "tools" array defining agents and tools.'],
      warnings,
    }
  }

  const nodeMap = new Map()
  for (let i = 0; i < network.tools.length; i += 1) {
    const node = network.tools[i]
    if (!isPlainObject(node)) {
      errors.push(`tools[${i}] must be a JSON object.`)
      continue
    }
    if (!node.name || typeof node.name !== 'string' || !SAFE_ID_PATTERN.test(node.name)) {
      errors.push(`tools[${i}] has a missing or invalid "name".`)
      continue
    }
    if (nodeMap.has(node.name)) {
      errors.push(`Duplicate agent/tool name detected: "${node.name}".`)
      continue
    }
    nodeMap.set(node.name, node)

    const isCodedTool = node.role === 'coded_tool' || (!node.instructions && Boolean(node.function))
    if (!isCodedTool && (!node.instructions || typeof node.instructions !== 'string' || !node.instructions.trim())) {
      errors.push(`Agent "${node.name}" must define non-empty "instructions".`)
    }

    if (node.function !== undefined) {
      if (!isPlainObject(node.function)) {
        errors.push(`Node "${node.name}" has an invalid "function" definition (must be an object).`)
      } else if (node.function.parameters !== undefined && !isPlainObject(node.function.parameters)) {
        errors.push(`Node "${node.name}" has invalid "function.parameters" (must be a JSON Schema object).`)
      }
    }

    if (node.output_schema !== undefined && !isPlainObject(node.output_schema)) {
      errors.push(`Node "${node.name}" has an invalid "output_schema" (must be a JSON Schema object).`)
    }

    if (node.tools !== undefined && !Array.isArray(node.tools)) {
      errors.push(`Node "${node.name}" field "tools" must be an array of callable tool/agent names.`)
    }
  }

  // Verify every tool/sub-agent reference resolves cleanly inside the network
  for (const [name, node] of nodeMap.entries()) {
    if (!Array.isArray(node.tools)) continue
    for (const ref of node.tools) {
      if (typeof ref !== 'string') {
        errors.push(`Node "${name}" contains a non-string tool reference.`)
      } else if (!nodeMap.has(ref)) {
        errors.push(`Node "${name}" references unknown tool or sub-agent "${ref}".`)
      } else if (ref === name) {
        errors.push(`Node "${name}" must not list itself in "tools".`)
      }
    }
  }

  const frontAgentName = expectedFrontAgent || network.metadata?.front_agent || network.tools[0]?.name
  if (!frontAgentName || !nodeMap.has(frontAgentName)) {
    errors.push(`Declared front agent "${frontAgentName || '(none)'}" was not found in network "tools".`)
  }

  if (expectedFrontAgent && network.metadata?.front_agent && expectedFrontAgent !== network.metadata.front_agent) {
    warnings.push(
      `Manifest front_agent "${expectedFrontAgent}" differs from network metadata.front_agent "${network.metadata.front_agent}". Using manifest value.`,
    )
  }

  const secretFindings = findEmbeddedSecrets(network)
  if (secretFindings.length > 0) {
    errors.push(...secretFindings)
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
    frontAgent: frontAgentName,
    agentCount: Array.from(nodeMap.values()).filter((n) => n.role !== 'coded_tool' && Boolean(n.instructions)).length,
    toolCount: Array.from(nodeMap.values()).filter((n) => n.role === 'coded_tool' || !n.instructions).length,
  }
}

/**
 * Validates `links.json` peer-network link map.
 */
export function validateLinksMap(linksDoc, baseUrl) {
  const errors = []
  const warnings = []

  if (!isPlainObject(linksDoc)) {
    return { valid: false, errors: ['links.json must be a JSON object.'], warnings }
  }
  if (!isPlainObject(linksDoc.links)) {
    return { valid: false, errors: ['links.json must contain a "links" object map.'], warnings }
  }

  for (const [linkId, entry] of Object.entries(linksDoc.links)) {
    if (!SAFE_ID_PATTERN.test(linkId)) {
      errors.push(`Invalid peer link id "${linkId}".`)
    }
    if (!isPlainObject(entry)) {
      errors.push(`Link "${linkId}" must be a JSON object.`)
      continue
    }
    if (!entry.manifest_url || !isSafeResourceUrl(entry.manifest_url, baseUrl)) {
      errors.push(`Link "${linkId}" has a missing or unsafe manifest_url.`)
    }
    if (!entry.network_id || typeof entry.network_id !== 'string') {
      errors.push(`Link "${linkId}" is missing "network_id".`)
    }
    if (entry.forward_credentials === true) {
      errors.push(`Unsafe link "${linkId}": forward_credentials must be false.`)
    }
  }

  const secretFindings = findEmbeddedSecrets(linksDoc)
  if (secretFindings.length > 0) {
    errors.push(...secretFindings)
  }

  return { valid: errors.length === 0, errors, warnings }
}

/**
 * Lightweight JSON-Schema validator for agent/tool invocation arguments.
 */
export function validateAgainstSchema(args, schema) {
  if (!isPlainObject(schema)) return { valid: true, errors: [] }
  const errors = []
  const data = isPlainObject(args) ? args : {}

  if (Array.isArray(schema.required)) {
    for (const key of schema.required) {
      const value = data[key]
      if (value === undefined || value === null || value === '') {
        errors.push(`Missing required parameter "${key}".`)
      }
    }
  }

  if (isPlainObject(schema.properties)) {
    for (const [prop, rule] of Object.entries(schema.properties)) {
      const value = data[prop]
      if (value === undefined || value === null) continue
      if (!isPlainObject(rule)) continue

      if (rule.type === 'string' && typeof value !== 'string') {
        errors.push(`Parameter "${prop}" must be a string.`)
      } else if (rule.type === 'integer' && (typeof value !== 'number' || !Number.isInteger(value))) {
        errors.push(`Parameter "${prop}" must be an integer.`)
      } else if (rule.type === 'number' && (typeof value !== 'number' || !Number.isFinite(value))) {
        errors.push(`Parameter "${prop}" must be a finite number.`)
      } else if (rule.type === 'boolean' && typeof value !== 'boolean') {
        errors.push(`Parameter "${prop}" must be a boolean.`)
      } else if (rule.type === 'array' && !Array.isArray(value)) {
        errors.push(`Parameter "${prop}" must be an array.`)
      } else if (rule.type === 'object' && !isPlainObject(value)) {
        errors.push(`Parameter "${prop}" must be an object.`)
      }

      if (typeof value === 'number') {
        if (typeof rule.minimum === 'number' && value < rule.minimum) {
          errors.push(`Parameter "${prop}" must be >= ${rule.minimum}.`)
        }
        if (typeof rule.maximum === 'number' && value > rule.maximum) {
          errors.push(`Parameter "${prop}" must be <= ${rule.maximum}.`)
        }
      }
    }
  }

  return { valid: errors.length === 0, errors }
}
