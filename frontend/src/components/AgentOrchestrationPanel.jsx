const STATUS_LABELS = {
  waiting: { label: 'Waiting', pillClass: '' },
  running: { label: 'Running', pillClass: 'is-running' },
  completed: { label: 'Completed', pillClass: 'is-ok' },
  failed: { label: 'Failed', pillClass: 'is-error' },
}

export function AgentOrchestrationPanel({ agentStates = [], events = [], runStatus, runError, metrics }) {
  return (
    <section className="tg-form-card" aria-label="Six-Agent Orchestration Dashboard">
      <div className="form-heading" style={{ marginBottom: 12, justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <span className="step-number">02</span>
          <span>Live Agent Orchestration</span>
        </div>
        {runStatus && (
          <span className={`tg-status-pill ${
            runStatus === 'running' ? 'is-running'
              : runStatus === 'completed' ? 'is-ok'
                : runStatus === 'failed' ? 'is-error' : ''
          }`}>
            <span className={`tg-dot ${runStatus === 'running' ? 'is-pulse' : ''}`} />
            {runStatus === 'running' ? 'Executing' : runStatus === 'completed' ? 'Completed' : runStatus === 'failed' ? 'Failed' : 'Idle'}
          </span>
        )}
      </div>

      <p style={{ margin: '0 0 12px', color: '#6b8085', fontSize: 9.5, lineHeight: 1.5 }}>
        Every status below updates strictly from real runtime delegation and tool events — no simulated progress timers.
      </p>

      {runError && (
        <div className="tg-inline-banner is-error" role="alert">
          <span>{runError}</span>
        </div>
      )}

      {agentStates.length === 0 ? (
        <div className="empty-state compact-empty">
          <h3>Network not loaded yet</h3>
          <p>Agent definitions are loaded from /tripgenie.network.json.</p>
        </div>
      ) : (
        <div className="tg-orch-list">
          {agentStates.map((agent) => {
            const meta = STATUS_LABELS[agent.status] || STATUS_LABELS.waiting
            return (
              <article className={`tg-orch-item is-${agent.status}`} key={agent.name}>
                <div className="tg-orch-head">
                  <div>
                    <strong>{agent.displayName}</strong>{' '}
                    <span className="tg-agent-id">({agent.name})</span>
                  </div>
                  <span className={`tg-status-pill ${meta.pillClass}`}>
                    <span className={`tg-dot ${agent.status === 'running' ? 'is-pulse' : ''}`} />
                    {meta.label}
                  </span>
                </div>
                <p className="tg-orch-desc">{agent.description}</p>
                {(agent.delegationsFrom.length > 0 || agent.delegationsTo.length > 0) && (
                  <p className="tg-orch-meta">
                    {agent.delegationsFrom.length > 0 && `From: ${agent.delegationsFrom.join(', ')} `}
                    {agent.delegationsTo.length > 0 && `→ Delegated to: ${agent.delegationsTo.join(', ')}`}
                  </p>
                )}
                {agent.activeTools.length > 0 && (
                  <p className="tg-orch-meta">Tools used: {agent.activeTools.join(', ')}</p>
                )}
                {agent.summary && <p className="tg-orch-meta"><strong>Status:</strong> {agent.summary}</p>}
                {agent.error && (
                  <p className="tg-orch-meta" style={{ color: '#943c30' }}>
                    <strong>Error:</strong> {agent.error}
                  </p>
                )}
              </article>
            )
          })}
        </div>
      )}

      {metrics && (
        <div className="tg-chip-row" style={{ marginTop: 12 }}>
          <span className="tg-chip">Agents: {metrics.agentCalls}</span>
          <span className="tg-chip">Delegations: {metrics.delegations}</span>
          <span className="tg-chip">Tools: {metrics.toolCalls}</span>
          <span className="tg-chip">LLM calls: {metrics.llmCalls}</span>
          <span className="tg-chip">Duration: {metrics.durationMs}ms</span>
        </div>
      )}

      {events.length > 0 && (
        <details open style={{ marginTop: 12 }}>
          <summary style={{ cursor: 'pointer', fontSize: 9.5, fontWeight: 700, color: '#2b555c' }}>
            Runtime Event Log ({events.length})
          </summary>
          <div className="tg-event-log" role="log" aria-live="polite">
            {events.map((evt) => (
              <div key={evt.id}>
                [{evt.timestamp?.slice(11, 19) || '--:--:--'}] <strong>{evt.type}</strong>
                {evt.agent ? ` · ${evt.agent}` : ''}
                {evt.from && evt.to ? ` · ${evt.from} → ${evt.to}` : ''}
                {evt.tool ? ` · tool:${evt.tool}` : ''}
                {evt.error ? ` · err:${evt.error}` : ''}
              </div>
            ))}
          </div>
        </details>
      )}
    </section>
  )
}
