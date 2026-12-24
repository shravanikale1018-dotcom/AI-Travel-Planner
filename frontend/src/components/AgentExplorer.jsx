import { useState } from 'react'
import { describeNetworkGraph } from '../agentic'

export function AgentExplorer({ bundle, loadError, onReload, onOpenPeerDemo }) {
  const [activeTab, setActiveTab] = useState('agents')

  if (loadError) {
    return (
      <main className="page-content inner-page">
        <div className="empty-state error-state" role="alert">
          <h3>Could not load Open Agentic Web artifacts</h3>
          <p>{loadError}</p>
          <button className="button button-primary" type="button" onClick={onReload}>Retry</button>
        </div>
      </main>
    )
  }

  if (!bundle) {
    return (
      <main className="page-content inner-page">
        <div className="loading-state" role="status">
          <span className="spinner dark-spinner" /> Loading /agent-manifest.json, /tripgenie.network.json, and /links.json...
        </div>
      </main>
    )
  }

  const graph = describeNetworkGraph(bundle.network)
  const rawNodesByName = new Map((bundle.network?.tools || []).map((node) => [node.name, node]))

  return (
    <main className="page-content inner-page">
      <div className="page-heading inner-page-heading">
        <div>
          <p className="eyebrow">OPEN AGENTIC WEB EXPLORER · MVP {bundle.manifest?.version || '0.3'}</p>
          <h1>Agent <em>Explorer.</em></h1>
          <p className="page-subtitle">
            Loaded live from <code>/agent-manifest.json</code>, <code>/tripgenie.network.json</code>, and <code>/links.json</code>. Zero duplicated definitions.
          </p>
        </div>
        <div className="tg-cta-row">
          <button className="tg-header-btn" type="button" onClick={onReload}>Reload Artifacts</button>
          <button className="button button-primary" type="button" onClick={onOpenPeerDemo}>Test Peer Demo</button>
        </div>
      </div>

      <section className="summary-grid" aria-label="Network summary">
        <article className="summary-card">
          <div className="summary-icon teal" aria-hidden="true">A</div>
          <div className="summary-copy">
            <p>Agents</p>
            <strong>{graph.agents.length}</strong>
            <span>Front: {bundle.networkEntry?.front_agent}</span>
          </div>
          <span className="summary-accent teal" />
        </article>
        <article className="summary-card">
          <div className="summary-icon blue" aria-hidden="true">T</div>
          <div className="summary-copy">
            <p>Coded Tools</p>
            <strong>{graph.codedTools.length}</strong>
            <span>{graph.edges.length} delegation/tool links</span>
          </div>
          <span className="summary-accent blue" />
        </article>
        <article className="summary-card">
          <div className="summary-icon gold" aria-hidden="true">P</div>
          <div className="summary-copy">
            <p>Validation</p>
            <strong style={{ fontSize: 15 }}>
              {bundle.manifestValidation?.valid && bundle.networkValidation?.valid ? 'Valid' : 'Issues'}
            </strong>
            <span>Peer policy: {bundle.manifest?.peer_policy?.mode || 'consent'}</span>
          </div>
          <span className="summary-accent gold" />
        </article>
      </section>

      <div className="tg-tab-row" role="tablist" aria-label="Explorer sections">
        {[
          { id: 'agents', label: `Agents (${graph.agents.length})` },
          { id: 'tools', label: `Coded Tools (${graph.codedTools.length})` },
          { id: 'manifest', label: 'agent-manifest.json' },
          { id: 'network', label: 'tripgenie.network.json' },
          { id: 'links', label: 'links.json' },
        ].map((tab) => (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={activeTab === tab.id}
            className={`tg-tab-btn${activeTab === tab.id ? ' is-active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === 'agents' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          {graph.agents.map((agent) => {
            const raw = rawNodesByName.get(agent.name) || {}
            return (
              <article className="tg-card" key={agent.name}>
                <div className="tg-agent-card-head" style={{ marginBottom: 8 }}>
                  <div>
                    <span className="tg-agent-id">{agent.name}</span>
                    <h3 style={{ margin: '2px 0 0', fontSize: 21 }}>{agent.displayName}</h3>
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    <span className={`tg-status-pill ${agent.role === 'front_agent' ? 'is-running' : 'is-ok'}`}>
                      {agent.role === 'front_agent' ? 'Front Agent' : 'Specialist'}
                    </span>
                    {agent.modelHint && <span className="tg-chip">hint: {agent.modelHint}</span>}
                  </div>
                </div>

                <p style={{ marginBottom: 10 }}>{agent.description}</p>

                {agent.tools.length > 0 && (
                  <div style={{ marginBottom: 10 }}>
                    <p style={{ margin: '0 0 5px', fontSize: 9, fontWeight: 700, color: '#2b555c' }}>
                      Callable Agents &amp; Tools
                    </p>
                    <div className="tg-chip-row">
                      {agent.tools.map((toolName) => <span className="tg-chip" key={toolName}>{toolName}</span>)}
                    </div>
                  </div>
                )}

                {raw.instructions && (
                  <details style={{ marginBottom: 8 }}>
                    <summary style={{ cursor: 'pointer', fontSize: 9.5, fontWeight: 700, color: '#1b5d60' }}>
                      Responsibilities &amp; Instructions
                    </summary>
                    <pre className="tg-code-block" style={{ marginTop: 6 }}>{raw.instructions}</pre>
                  </details>
                )}

                {agent.inputSchema && (
                  <details style={{ marginBottom: 8 }}>
                    <summary style={{ cursor: 'pointer', fontSize: 9.5, fontWeight: 700, color: '#1b5d60' }}>
                      Input JSON Schema
                    </summary>
                    <pre className="tg-code-block" style={{ marginTop: 6 }}>
                      {JSON.stringify(agent.inputSchema, null, 2)}
                    </pre>
                  </details>
                )}

                {agent.outputSchema && (
                  <details>
                    <summary style={{ cursor: 'pointer', fontSize: 9.5, fontWeight: 700, color: '#1b5d60' }}>
                      Output JSON Schema
                    </summary>
                    <pre className="tg-code-block" style={{ marginTop: 6 }}>
                      {JSON.stringify(agent.outputSchema, null, 2)}
                    </pre>
                  </details>
                )}
              </article>
            )
          })}
        </div>
      )}

      {activeTab === 'tools' && (
        <div className="tg-agent-grid">
          {graph.codedTools.map((tool) => (
            <article className="tg-agent-card" key={tool.name}>
              <span className="tg-agent-id">{tool.name}</span>
              <h3>{tool.displayName}</h3>
              <p>{tool.description}</p>
              {tool.inputSchema && (
                <details style={{ marginTop: 6 }}>
                  <summary style={{ cursor: 'pointer', fontSize: 9, fontWeight: 700, color: '#1b5d60' }}>
                    Parameters Schema
                  </summary>
                  <pre className="tg-code-block" style={{ marginTop: 5 }}>
                    {JSON.stringify(tool.inputSchema, null, 2)}
                  </pre>
                </details>
              )}
            </article>
          ))}
        </div>
      )}

      {activeTab === 'manifest' && (
        <article className="tg-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Published /agent-manifest.json</h3>
            <a className="tg-external-link" href="/agent-manifest.json" target="_blank" rel="noreferrer noopener">
              Open Raw JSON ↗
            </a>
          </div>
          <pre className="tg-code-block">{JSON.stringify(bundle.manifest, null, 2)}</pre>
        </article>
      )}

      {activeTab === 'network' && (
        <article className="tg-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Published /tripgenie.network.json</h3>
            <a className="tg-external-link" href="/tripgenie.network.json" target="_blank" rel="noreferrer noopener">
              Open Raw JSON ↗
            </a>
          </div>
          <pre className="tg-code-block">{JSON.stringify(bundle.network, null, 2)}</pre>
        </article>
      )}

      {activeTab === 'links' && (
        <article className="tg-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
            <h3 style={{ margin: 0 }}>Published /links.json</h3>
            <a className="tg-external-link" href="/links.json" target="_blank" rel="noreferrer noopener">
              Open Raw JSON ↗
            </a>
          </div>
          {bundle.links ? (
            <pre className="tg-code-block">{JSON.stringify(bundle.links, null, 2)}</pre>
          ) : (
            <p style={{ color: '#8f3d30' }}>
              links.json could not be validated: {bundle.linksValidation?.errors?.join(' ') || 'Unavailable'}
            </p>
          )}
        </article>
      )}
    </main>
  )
}
