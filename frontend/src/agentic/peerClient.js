import { loadAgentNetworkBundle, resolveUrl } from './manifestLoader.js'
import { sanitizeForPeer, wrapUntrustedPeerOutput } from './privateContextFilter.js'

/**
 * Consent-gated Open Agentic Web peer-network client.
 *
 * Enforces the MVP Spec 0.3 cross-origin security lifecycle:
 * 1. Identify external website origin & requested network.
 * 2. Display purpose and ask for explicit user consent before contacting the origin.
 * 3. Fetch public `agent-manifest.json` with credentials omitted.
 * 4. Resolve the exact requested network JSON & validate it strictly.
 * 5. Execute the approved peer network inside the CALLER'S browser runtime.
 * 6. Strip credentials/private user context on outbound input and wrap output as untrusted data.
 */

export async function invokePeerNetwork(options) {
  const {
    manifestUrl,
    networkId = null,
    purpose = 'Consult an external Open Agentic Web agent network for supplemental travel guidance.',
    query,
    peerContext = {},
    llmConfig,
    onConsentRequest,
    executeNetwork,
    onEvent = () => {},
    timeoutMs = 30000,
    fetchImpl = fetch,
    baseUrl,
    extraSecrets = [],
  } = options

  if (!query || typeof query !== 'string' || !query.trim()) {
    throw new Error('Peer invocation requires a non-empty sanitized query.')
  }

  let resolvedManifestUrl
  try {
    resolvedManifestUrl = resolveUrl(manifestUrl, baseUrl)
  } catch (error) {
    throw new Error(`Peer URL rejected: ${error.message}`)
  }

  const parsedUrl = new URL(resolvedManifestUrl)
  const targetOrigin = parsedUrl.origin
  const currentOrigin = typeof window !== 'undefined' && window.location?.origin
    ? window.location.origin
    : targetOrigin

  const consentRequest = {
    manifestUrl: resolvedManifestUrl,
    targetOrigin,
    isCrossOrigin: targetOrigin !== currentOrigin,
    networkId: networkId || '(default network from manifest)',
    purpose,
    sharedDataSummary: {
      queryPreview: sanitizeForPeer(query, extraSecrets).slice(0, 220),
      credentialsShared: false,
      privateContextShared: false,
    },
  }

  onEvent({
    type: 'peer_consent_requested',
    origin: targetOrigin,
    manifestUrl: resolvedManifestUrl,
    networkId: consentRequest.networkId,
    purpose,
  })

  if (typeof onConsentRequest !== 'function') {
    throw new Error(
      `Blocked connection to peer origin ${targetOrigin}: no explicit user consent handler was provided.`,
    )
  }

  const approved = await onConsentRequest(consentRequest)
  if (!approved) {
    onEvent({
      type: 'peer_consent_denied',
      origin: targetOrigin,
      manifestUrl: resolvedManifestUrl,
      networkId: consentRequest.networkId,
    })
    return {
      status: 'DENIED_BY_USER',
      targetOrigin,
      manifestUrl: resolvedManifestUrl,
      message: `User declined consent to contact ${targetOrigin}.`,
    }
  }

  // Load & validate remote manifest + exact network definition
  const peerBundle = await loadAgentNetworkBundle({
    manifestUrl: resolvedManifestUrl,
    networkId,
    timeoutMs,
    fetchImpl,
    baseUrl,
    loadLinks: false,
  })

  onEvent({
    type: 'peer_manifest_loaded',
    origin: peerBundle.origin,
    networkId: peerBundle.networkId,
    frontAgent: peerBundle.networkEntry.front_agent,
    agentCount: peerBundle.networkValidation.agentCount,
  })

  // Strictly sanitize everything sent into the peer network
  const sanitizedQuery = sanitizeForPeer(query, extraSecrets)
  const sanitizedPayload = sanitizeForPeer(
    { query: sanitizedQuery, ...peerContext },
    extraSecrets,
  )

  if (typeof executeNetwork !== 'function') {
    throw new Error('Peer execution failed: browser runtime executor callback is missing.')
  }

  const peerResult = await executeNetwork({
    bundle: peerBundle,
    input: sanitizedPayload,
    llmConfig,
    timeoutMs,
  })

  onEvent({
    type: 'peer_completed',
    origin: peerBundle.origin,
    networkId: peerBundle.networkId,
    status: peerResult.status || 'completed',
  })

  return wrapUntrustedPeerOutput(peerBundle.origin, peerBundle.networkId, {
    networkName: peerBundle.networkEntry.name || peerBundle.networkId,
    frontAgent: peerBundle.networkEntry.front_agent,
    output: peerResult.structuredOutput || peerResult.rawOutput,
    executionSummary: {
      agentCalls: peerResult.metrics?.agentCalls || 0,
      toolCalls: peerResult.metrics?.toolCalls || 0,
      durationMs: peerResult.metrics?.durationMs || 0,
    },
  })
}

/**
 * Inspects a peer manifest URL without executing it (useful for Agent Explorer UI).
 */
export async function inspectPeerManifest(manifestUrl, options = {}) {
  return loadAgentNetworkBundle({
    manifestUrl,
    networkId: options.networkId || null,
    timeoutMs: options.timeoutMs || 12000,
    fetchImpl: options.fetchImpl || fetch,
    baseUrl: options.baseUrl,
    loadLinks: false,
  })
}
