import { useState } from 'react'
import { inspectPeerManifest, invokePeerNetwork, isLlmConfigured, loadLlmConfig } from '../agentic'

export function PeerDemoView({ runtime, onConsentRequest, onOpenSettings }) {
  const [manifestUrl, setManifestUrl] = useState('/peer-demo/agent-manifest.json')
  const [networkId, setNetworkId] = useState('local_guide')
  const [query, setQuery] = useState('Suggest 2 neighborhoods, food highlights, and cultural etiquette tips for Kyoto.')
  const [isBusy, setIsBusy] = useState(false)
  const [inspected, setInspected] = useState(null)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  async function handleInspect() {
    setError('')
    setInspected(null)
    setIsBusy(true)
    try {
      const peerBundle = await inspectPeerManifest(manifestUrl.trim(), {
        networkId: networkId.trim() || null,
      })
      setInspected(peerBundle)
    } catch (err) {
      setError(err.message || 'Could not inspect peer manifest.')
    } finally {
      setIsBusy(false)
    }
  }

  async function handleInvoke() {
    setError('')
    setResult(null)

    const llmConfig = loadLlmConfig()
    if (!isLlmConfigured(llmConfig)) {
      setError('Configure your BYOK LLM provider first to execute the peer agent network inside your browser runtime.')
      return
    }

    setIsBusy(true)
    try {
      const peerResult = await invokePeerNetwork({
        manifestUrl: manifestUrl.trim(),
        networkId: networkId.trim() || null,
        purpose: 'Retrieve neighborhood highlights, local food notes, and cultural etiquette from an independent peer network.',
        query: query.trim(),
        llmConfig,
        onConsentRequest,
        executeNetwork: ({ bundle: peerBundle, input, llmConfig: activeLlm }) =>
          runtime.run({
            bundle: peerBundle,
            input,
            slyData: {},
            llmConfig: activeLlm,
            onConsentRequest,
            isPeerExecution: true,
            allowPeerCalls: false,
            limits: { maxDelegationDepth: 3, maxAgentCalls: 6, maxToolCalls: 6, timeoutMs: 35000 },
          }),
      })
      setResult(peerResult)
    } catch (err) {
      setError(err.message || 'Peer network invocation failed.')
    } finally {
      setIsBusy(false)
    }
  }

  return (
    <main className="page-content inner-page">
      <div className="page-heading inner-page-heading">
        <div>
          <p className="eyebrow">OPEN AGENTIC WEB INTEROPERABILITY</p>
          <h1>Peer Network <em>Demo.</em></h1>
          <p className="page-subtitle">
            Inspect and execute another published Open Agentic Web agent network inside your browser after explicit consent.
          </p>
        </div>
        <button className="tg-header-btn" type="button" onClick={onOpenSettings}>
          LLM Settings
        </button>
      </div>

      <div className="tg-inline-banner is-info" role="note">
        <span>
          <strong>Privacy Guarantee:</strong> Peer calls omit cookies, strip emails and credentials, ask for explicit user consent before contacting the origin, and wrap responses as <code>UNTRUSTED_EXTERNAL_PEER_DATA</code>.
        </span>
      </div>

      <section className="tg-form-card">
        <div className="tg-field-grid-2">
          <label className="field tg-field">
            <span>Peer agent-manifest.json URL</span>
            <input
              value={manifestUrl}
              onChange={(event) => setManifestUrl(event.target.value)}
              placeholder="/peer-demo/agent-manifest.json"
            />
          </label>
          <label className="field tg-field">
            <span>Requested Network ID</span>
            <input
              value={networkId}
              onChange={(event) => setNetworkId(event.target.value)}
              placeholder="local_guide"
            />
          </label>
        </div>

        <label className="field tg-field field-wide">
          <span>Sanitized query to send after consent</span>
          <textarea value={query} onChange={(event) => setQuery(event.target.value)} />
        </label>

        {error && (
          <div className="tg-inline-banner is-error" role="alert">
            <span>{error}</span>
          </div>
        )}

        <div className="tg-cta-row">
          <button className="tg-header-btn" type="button" disabled={isBusy} onClick={handleInspect}>
            Inspect &amp; Validate Manifest
          </button>
          <button className="button button-primary" type="button" disabled={isBusy} onClick={handleInvoke}>
            {isBusy ? <><span className="spinner" /> Working...</> : 'Request Consent & Execute Peer'}
          </button>
        </div>
      </section>

      {inspected && (
        <article className="tg-card" style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Validated Peer: {inspected.networkEntry?.name || inspected.networkId}</h3>
            <span className="tg-status-pill is-ok">Valid Network</span>
          </div>
          <p style={{ marginBottom: 8 }}>
            Origin: <code>{inspected.origin}</code> · Front agent: <code>{inspected.networkEntry?.front_agent}</code> · Agents: {inspected.networkValidation?.agentCount}
          </p>
          <pre className="tg-code-block">{JSON.stringify(inspected.network, null, 2)}</pre>
        </article>
      )}

      {result && (
        <article className="tg-card" style={{ marginTop: 18 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
            <h3 style={{ margin: 0 }}>
              {result.status === 'DENIED_BY_USER' ? 'Connection Declined' : 'Peer Execution Result'}
            </h3>
            <span className={`tg-status-pill ${result.status === 'DENIED_BY_USER' ? 'is-warn' : 'is-info'}`}>
              {result.__trust_boundary || result.status}
            </span>
          </div>
          <pre className="tg-code-block">{JSON.stringify(result, null, 2)}</pre>
        </article>
      )}
    </main>
  )
}
