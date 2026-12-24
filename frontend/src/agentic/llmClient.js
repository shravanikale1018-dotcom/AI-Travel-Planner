import { redactSecretsFromText } from './privateContextFilter.js'

/**
 * Browser-controlled BYOK LLM client supporting any OpenAI-compatible
 * `/chat/completions` inference router (OpenAI, OpenRouter, Groq, Gemini
 * OpenAI-compatible endpoint, local Ollama/LM Studio, etc.).
 *
 * Security rules:
 * - Credentials live ONLY in browser localStorage (`tripgenie.llm.config.v1`).
 * - API keys are sent ONLY via the Authorization header to the user's chosen
 *   LLM router endpoint — never in URLs, prompts, logs, or peer requests.
 */

export const LLM_STORAGE_KEY = 'tripgenie.llm.config.v1'

export const LLM_PROVIDER_PRESETS = [
  {
    id: 'openrouter',
    label: 'OpenRouter',
    endpoint: 'https://openrouter.ai/api/v1',
    defaultModel: 'openai/gpt-4o-mini',
    requiresKey: true,
    note: 'Supports CORS directly from the browser across many models.',
  },
  {
    id: 'openai',
    label: 'OpenAI',
    endpoint: 'https://api.openai.com/v1',
    defaultModel: 'gpt-4o-mini',
    requiresKey: true,
    note: 'Direct OpenAI Chat Completions API.',
  },
  {
    id: 'groq',
    label: 'Groq',
    endpoint: 'https://api.groq.com/openai/v1',
    defaultModel: 'llama-3.3-70b-versatile',
    requiresKey: true,
    note: 'Fast OpenAI-compatible inference.',
  },
  {
    id: 'gemini',
    label: 'Google Gemini (OpenAI-compat)',
    endpoint: 'https://generativelanguage.googleapis.com/v1beta/openai',
    defaultModel: 'gemini-2.0-flash',
    requiresKey: true,
    note: 'Uses Gemini OpenAI-compatible chat completions endpoint.',
  },
  {
    id: 'ollama',
    label: 'Local Ollama',
    endpoint: 'http://localhost:11434/v1',
    defaultModel: 'llama3.2',
    requiresKey: false,
    note: 'Local inference (no API key needed; enable OLLAMA_ORIGINS for browser CORS).',
  },
  {
    id: 'custom',
    label: 'Custom OpenAI-Compatible Router',
    endpoint: '',
    defaultModel: '',
    requiresKey: true,
    note: 'Any HTTPS endpoint exposing POST /chat/completions with CORS.',
  },
]

function getSafeStorage(storage) {
  if (storage) return storage
  if (typeof window !== 'undefined' && window.localStorage) {
    return window.localStorage
  }
  return null
}

/**
 * Validates that an LLM endpoint uses HTTPS (or HTTP only on localhost/127.0.0.1).
 */
export function validateLlmEndpoint(endpoint) {
  if (typeof endpoint !== 'string' || !endpoint.trim()) {
    return { valid: false, error: 'Enter a valid LLM router endpoint URL.' }
  }
  let parsed
  try {
    parsed = new URL(endpoint.trim())
  } catch {
    return { valid: false, error: 'LLM endpoint must be a complete URL (e.g. https://openrouter.ai/api/v1).' }
  }

  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1'
  if (parsed.protocol !== 'https:' && !(parsed.protocol === 'http:' && isLocal)) {
    return {
      valid: false,
      error: 'LLM endpoint must use HTTPS (HTTP is allowed only for localhost / 127.0.0.1).',
    }
  }

  return { valid: true, url: parsed.toString().replace(/\/+$/, '') }
}

function buildCompletionsUrl(endpoint) {
  const clean = endpoint.trim().replace(/\/+$/, '')
  return clean.endsWith('/chat/completions') ? clean : `${clean}/chat/completions`
}

export function loadLlmConfig(storage) {
  const store = getSafeStorage(storage)
  if (!store) return null
  try {
    const raw = store.getItem(LLM_STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    return {
      provider: String(parsed.provider || 'custom'),
      endpoint: String(parsed.endpoint || '').trim(),
      model: String(parsed.model || '').trim(),
      apiKey: String(parsed.apiKey || '').trim(),
    }
  } catch {
    return null
  }
}

export function saveLlmConfig(config, storage) {
  const store = getSafeStorage(storage)
  if (!store) {
    throw new Error('Browser storage is unavailable in this environment.')
  }
  const endpointCheck = validateLlmEndpoint(config?.endpoint)
  if (!endpointCheck.valid) {
    throw new Error(endpointCheck.error)
  }
  const model = String(config?.model || '').trim()
  if (!model) {
    throw new Error('Enter a model name (for example, gpt-4o-mini or openai/gpt-4o-mini).')
  }

  const normalized = {
    provider: String(config?.provider || 'custom'),
    endpoint: endpointCheck.url,
    model,
    apiKey: String(config?.apiKey || '').trim(),
    savedAt: new Date().toISOString(),
  }

  store.setItem(LLM_STORAGE_KEY, JSON.stringify(normalized))
  return getPublicLlmConfigSummary(normalized)
}

export function clearLlmConfig(storage) {
  const store = getSafeStorage(storage)
  if (store) {
    store.removeItem(LLM_STORAGE_KEY)
  }
}

/**
 * Returns a credential-safe summary suitable for UI display and logs.
 */
export function getPublicLlmConfigSummary(config) {
  if (!config || !config.endpoint || !config.model) {
    return {
      configured: false,
      provider: '',
      endpoint: '',
      model: '',
      hasApiKey: false,
    }
  }
  return {
    configured: true,
    provider: config.provider || 'custom',
    endpoint: config.endpoint,
    model: config.model,
    hasApiKey: Boolean(config.apiKey),
  }
}

export function isLlmConfigured(config) {
  if (!config || !config.endpoint || !config.model) return false
  const endpointCheck = validateLlmEndpoint(config.endpoint)
  if (!endpointCheck.valid) return false
  const preset = LLM_PROVIDER_PRESETS.find((item) => item.id === config.provider)
  const keyOptional = preset ? preset.requiresKey === false : false
  return keyOptional || Boolean(config.apiKey && config.apiKey.trim())
}

/**
 * Performs a single OpenAI-compatible Chat Completions request.
 */
export async function callChatCompletions(params) {
  const {
    config,
    messages,
    tools = [],
    modelOverride = null,
    temperature = 0.3,
    maxTokens = 1800,
    timeoutMs = 45000,
    fetchImpl = fetch,
  } = params

  if (!isLlmConfigured(config)) {
    throw new Error(
      'LLM inference is not configured. Open LLM Settings to enter your provider endpoint, model name, and API key (stored locally in your browser only).',
    )
  }

  const endpointCheck = validateLlmEndpoint(config.endpoint)
  if (!endpointCheck.valid) {
    throw new Error(endpointCheck.error)
  }

  const url = buildCompletionsUrl(endpointCheck.url)
  const model = config.model || modelOverride
  const headers = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  }

  if (config.apiKey) {
    headers.Authorization = `Bearer ${config.apiKey}`
  }

  const body = {
    model,
    messages,
    temperature,
    max_tokens: maxTokens,
  }

  if (Array.isArray(tools) && tools.length > 0) {
    body.tools = tools
    body.tool_choice = 'auto'
  }

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetchImpl(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(body),
      signal: controller.signal,
    })

    const rawText = await response.text()
    let data = null
    try {
      data = rawText ? JSON.parse(rawText) : null
    } catch {
      data = null
    }

    if (!response.ok) {
      const apiMessage = data?.error?.message || data?.message || rawText.slice(0, 240) || response.statusText
      throw new Error(
        `LLM router returned HTTP ${response.status}: ${redactSecretsFromText(String(apiMessage), [config.apiKey])}`,
      )
    }

    const message = data?.choices?.[0]?.message
    if (!message) {
      throw new Error('LLM router response did not include choices[0].message.')
    }

    return {
      message,
      usage: data?.usage || null,
      modelUsed: data?.model || model,
    }
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(`LLM request timed out after ${timeoutMs}ms.`)
    }
    if (error instanceof TypeError) {
      throw new Error(
        `Could not reach LLM endpoint ${endpointCheck.url}. Check your internet connection and verify the provider supports browser CORS requests.`,
      )
    }
    throw new Error(redactSecretsFromText(error.message || 'LLM request failed.', [config.apiKey]))
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Sends a minimal ping prompt to verify the user's BYOK configuration.
 */
export async function testLlmConnection(config, fetchImpl = fetch) {
  const started = Date.now()
  const result = await callChatCompletions({
    config,
    messages: [{ role: 'user', content: 'Reply with exactly: TRIPGENIE_OK' }],
    temperature: 0,
    maxTokens: 20,
    timeoutMs: 20000,
    fetchImpl,
  })
  return {
    ok: true,
    latencyMs: Date.now() - started,
    modelUsed: result.modelUsed,
    reply: String(result.message.content || '').trim(),
  }
}
