import {
  isSafeResourceUrl,
  validateAgentManifest,
  validateAgentNetwork,
  validateLinksMap,
} from './networkValidator.js'

/**
 * Loads, resolves, and validates public Open Agentic Web manifests,
 * Neuro SAN-compatible network JSON definitions, and peer link maps.
 */

export const DEFAULT_MANIFEST_URL = '/agent-manifest.json'
const DEFAULT_FETCH_TIMEOUT_MS = 12000

function getOriginBase() {
  if (typeof window !== 'undefined' && window.location?.href) {
    return window.location.href
  }
  return 'http://localhost/'
}

export function resolveUrl(targetUrl, baseUrl = getOriginBase()) {
  if (!isSafeResourceUrl(targetUrl, baseUrl)) {
    throw new Error(`Refused to load unsafe or invalid URL: "${targetUrl}".`)
  }
  return new URL(targetUrl, baseUrl).toString()
}

export async function fetchJsonWithTimeout(url, options = {}) {
  const { timeoutMs = DEFAULT_FETCH_TIMEOUT_MS, fetchImpl = fetch } = options
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetchImpl(url, {
      method: 'GET',
      headers: { Accept: 'application/json' },
      mode: 'cors',
      credentials: 'omit', // NEVER send cookies/session tokens when loading agent manifests!
      signal: controller.signal,
    })

    if (!response.ok) {
      throw new Error(`HTTP ${response.status} (${response.statusText || 'request failed'}) when fetching ${url}.`)
    }

    const text = await response.text()
    try {
      return JSON.parse(text)
    } catch {
      throw new Error(`Invalid JSON returned by ${url}.`)
    }
  } catch (error) {
    if (error?.name === 'AbortError') {
      throw new Error(`Timed out after ${timeoutMs}ms while loading ${url}.`)
    }
    if (error instanceof TypeError) {
      // In browsers, cross-origin CORS blocks surface as TypeError: Failed to fetch
      throw new Error(
        `Could not fetch ${url}. This is usually a CORS policy block, offline server, or unreachable host.`,
      )
    }
    throw error
  } finally {
    clearTimeout(timer)
  }
}

/**
 * Loads and validates an agent manifest from a local or remote origin.
 */
export async function loadAgentManifest(manifestUrl = DEFAULT_MANIFEST_URL, options = {}) {
  const resolvedManifestUrl = resolveUrl(manifestUrl, options.baseUrl)
  const manifest = await fetchJsonWithTimeout(resolvedManifestUrl, options)
  const validation = validateAgentManifest(manifest, resolvedManifestUrl)

  if (!validation.valid) {
    throw new Error(`Invalid agent manifest at ${resolvedManifestUrl}: ${validation.errors.join(' ')}`)
  }

  return {
    manifestUrl: resolvedManifestUrl,
    origin: new URL(resolvedManifestUrl).origin,
    manifest,
    validation,
  }
}

/**
 * Loads a complete validated bundle: manifest + resolved network + optional links map.
 */
export async function loadAgentNetworkBundle(options = {}) {
  const {
    manifestUrl = DEFAULT_MANIFEST_URL,
    networkId = null,
    timeoutMs = DEFAULT_FETCH_TIMEOUT_MS,
    fetchImpl = fetch,
    baseUrl = getOriginBase(),
    loadLinks = true,
  } = options

  const { manifestUrl: resolvedManifestUrl, origin, manifest, validation: manifestValidation } =
    await loadAgentManifest(manifestUrl, { timeoutMs, fetchImpl, baseUrl })

  const networkIds = Object.keys(manifest.networks)
  const selectedNetworkId = networkId || (manifest.networks.tripgenie ? 'tripgenie' : networkIds[0])
  const networkEntry = manifest.networks[selectedNetworkId]

  if (!networkEntry) {
    throw new Error(
      `Requested network "${selectedNetworkId}" was not found in manifest at ${resolvedManifestUrl}. Available: ${networkIds.join(', ')}.`,
    )
  }

  const definitionUrl = resolveUrl(networkEntry.definition_url || networkEntry.network_url, resolvedManifestUrl)
  const network = await fetchJsonWithTimeout(definitionUrl, { timeoutMs, fetchImpl })
  const networkValidation = validateAgentNetwork(network, networkEntry.front_agent)

  if (!networkValidation.valid) {
    throw new Error(
      `Invalid agent network "${selectedNetworkId}" at ${definitionUrl}: ${networkValidation.errors.join(' ')}`,
    )
  }

  let links = null
  let linksUrl = null
  let linksValidation = null

  if (loadLinks && networkEntry.links_url) {
    linksUrl = resolveUrl(networkEntry.links_url, resolvedManifestUrl)
    try {
      const rawLinks = await fetchJsonWithTimeout(linksUrl, { timeoutMs, fetchImpl })
      linksValidation = validateLinksMap(rawLinks, linksUrl)
      if (linksValidation.valid) {
        links = rawLinks
      }
    } catch (error) {
      linksValidation = {
        valid: false,
        errors: [error.message],
        warnings: [],
      }
    }
  }

  return {
    origin,
    manifestUrl: resolvedManifestUrl,
    manifest,
    manifestValidation,
    networkId: selectedNetworkId,
    networkEntry,
    definitionUrl,
    network,
    networkValidation,
    linksUrl,
    links,
    linksValidation,
    loadedAt: new Date().toISOString(),
  }
}

/**
 * Extracts a structured summary of agents and tools for explorer/dashboard UIs.
 */
export function describeNetworkGraph(network) {
  const nodes = Array.isArray(network?.tools) ? network.tools : []
  const agents = []
  const codedTools = []
  const edges = []

  for (const node of nodes) {
    const isTool = node.role === 'coded_tool' || (!node.instructions && Boolean(node.function))
    const summary = {
      name: node.name,
      displayName: node.display_name || node.name,
      role: isTool ? 'coded_tool' : node.role || 'specialist',
      description: node.description || node.function?.description || '',
      tools: Array.isArray(node.tools) ? node.tools : [],
      modelHint: node.llm_config?.model_name || network.llm_config?.model_name || '',
      inputSchema: node.function?.parameters || null,
      outputSchema: node.output_schema || null,
      slyDataFromUpstream: node.allow?.from_upstream?.sly_data || [],
      slyDataToDownstream: node.allow?.to_downstream?.sly_data || [],
    }
    if (isTool) {
      codedTools.push(summary)
    } else {
      agents.push(summary)
    }

    for (const target of summary.tools) {
      edges.push({ from: node.name, to: target })
    }
  }

  return { agents, codedTools, edges }
}
