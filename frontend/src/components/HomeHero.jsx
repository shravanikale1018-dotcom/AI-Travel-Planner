import { DashboardSummary } from './DashboardSummary'

const features = [
  {
    icon: '01',
    title: 'Real Multi-Agent Delegation',
    text: 'Six specialized agents collaborate inside your browser runtime via tool calls — no fake static responses or single-prompt guesswork.',
  },
  {
    icon: '02',
    title: 'Open Agentic Web Native',
    text: 'Publishes spec-compliant agent-manifest.json, resolved Neuro SAN-compatible network JSON, links.json, and consent-gated peer discovery.',
  },
  {
    icon: '03',
    title: 'Honest, Grounded Guidance',
    text: 'Budget totals are computed deterministically by tool. Hotel links clearly stay unverified search URLs — never invented prices or fake bookings.',
  },
]

const workflowSteps = [
  {
    num: '01',
    title: 'Share trip preferences',
    text: 'Enter dates, origin, destination, travellers, rooms, budget, currency, and travel style.',
  },
  {
    num: '02',
    title: 'Coordinator delegates',
    text: 'travel_coordinator dispatches tasks to destination, itinerary, hotel, budget, and assistant agents.',
  },
  {
    num: '03',
    title: 'Verify & refine',
    text: 'Inspect deterministic budget math, day-wise itinerary blocks, and unverified stay search links.',
  },
  {
    num: '04',
    title: 'Chat & save securely',
    text: 'Ask follow-ups with AI Travel Assistant, or sign in via Email OTP to save trips & plans to MySQL.',
  },
]

export function HomeHero({
  agents = [],
  manifestInfo,
  networkError,
  isAuthenticated,
  trips,
  isTripsLoading,
  onPlanTrip,
  onExploreAgents,
  onOpenChat,
  onOpenSettings,
  onOpenPeerDemo,
}) {
  return (
    <main className="page-content">
      <section className="tg-hero" aria-labelledby="tg-hero-title">
        <div className="tg-hero-copy">
          <span className="tg-brand-badge">TripGenie AI · Open Agentic Web v{manifestInfo?.version || '0.3'}</span>
          <h1 id="tg-hero-title">
            Your next journey,<br />
            <em>intelligently planned.</em>
          </h1>
          <p className="tg-hero-lead">
            TripGenie AI brings autonomous multi-agent travel planning directly to your browser.
            Six specialized agents collaborate to discover destinations, craft day-wise itineraries,
            surface honest stay guidance, optimize budgets, and answer follow-up questions using your own LLM key.
          </p>
          <div className="tg-cta-row">
            <button className="button button-light" type="button" onClick={onPlanTrip}>
              Plan My Trip <span aria-hidden="true">↗</span>
            </button>
            <button className="button tg-btn-secondary" type="button" onClick={onExploreAgents}>
              Explore Agents
            </button>
            <button className="button tg-btn-secondary" type="button" onClick={onOpenPeerDemo}>
              Peer Demo
            </button>
          </div>
        </div>

        <aside className="tg-hero-panel" aria-label="Published network status">
          <p className="tg-hero-panel-title">Live Published Agent Network</p>
          <ul className="tg-hero-meta-list">
            <li><span>Network ID</span><strong>{manifestInfo?.networkId || 'tripgenie'}</strong></li>
            <li><span>Front Agent</span><strong>{manifestInfo?.frontAgent || 'travel_coordinator'}</strong></li>
            <li><span>Published Agents</span><strong>{agents.length || 'Loading...'}</strong></li>
            <li><span>Execution Mode</span><strong>Browser (BYOK)</strong></li>
            <li><span>Peer Policy</span><strong>Consent Required</strong></li>
          </ul>
          <div style={{ marginTop: 12, display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button className="tg-header-btn" type="button" onClick={onOpenSettings}>
              Configure LLM Key
            </button>
            <button className="tg-header-btn" type="button" onClick={onOpenChat}>
              Ask AI Assistant
            </button>
          </div>
        </aside>
      </section>

      {isAuthenticated && (
        <section style={{ marginTop: 20 }}>
          <DashboardSummary trips={trips} isLoading={isTripsLoading} />
        </section>
      )}

      {networkError && (
        <div className="tg-inline-banner is-error" role="alert" style={{ marginTop: 18 }}>
          <span>Could not load published agent network metadata: {networkError}</span>
        </div>
      )}

      <section className="tg-feature-grid" aria-label="Key capabilities">
        {features.map((feat) => (
          <article className="tg-card" key={feat.icon}>
            <div className="tg-card-icon" aria-hidden="true">{feat.icon}</div>
            <h3>{feat.title}</h3>
            <p>{feat.text}</p>
          </article>
        ))}
      </section>

      <section className="content-section" aria-labelledby="tg-agents-heading">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">LOADED FROM /TRIPGENIE.NETWORK.JSON</p>
            <h2 id="tg-agents-heading">Meet the Six Collaborating Agents</h2>
          </div>
          <button className="link-button" type="button" onClick={onExploreAgents}>
            Inspect schemas &amp; JSON <span aria-hidden="true">→</span>
          </button>
        </div>

        {agents.length === 0 ? (
          <div className="loading-state" role="status">
            <span className="spinner dark-spinner" /> Loading agent definitions from /tripgenie.network.json...
          </div>
        ) : (
          <div className="tg-agent-grid">
            {agents.map((agent) => (
              <article className="tg-agent-card" key={agent.name}>
                <div className="tg-agent-card-head">
                  <div>
                    <span className="tg-agent-id">{agent.name}</span>
                    <h3>{agent.displayName}</h3>
                  </div>
                  <span className={`tg-status-pill ${agent.role === 'front_agent' ? 'is-running' : ''}`}>
                    {agent.role === 'front_agent' ? 'Front Agent' : 'Specialist'}
                  </span>
                </div>
                <p>{agent.description}</p>
                {agent.tools.length > 0 && (
                  <div className="tg-chip-row" aria-label="Callable tools and agents">
                    {agent.tools.slice(0, 4).map((toolName) => (
                      <span className="tg-chip" key={toolName}>{toolName}</span>
                    ))}
                    {agent.tools.length > 4 && (
                      <span className="tg-chip">+{agent.tools.length - 4} more</span>
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </section>

      <section className="content-section" aria-labelledby="tg-how-heading">
        <div className="section-heading-row">
          <div>
            <p className="eyebrow">AUTONOMOUS WORKFLOW</p>
            <h2 id="tg-how-heading">How TripGenie AI Works</h2>
          </div>
        </div>
        <div className="tg-steps-row">
          {workflowSteps.map((step) => (
            <article className="tg-step-card" key={step.num}>
              <span className="tg-step-num">{step.num}</span>
              <h4>{step.title}</h4>
              <p>{step.text}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
