import { useEffect, useRef, useState } from 'react'
import {
  AgentBrowserRuntime,
  buildHotelSearchLinks,
  calculateTripDuration,
  describeNetworkGraph,
  isLlmConfigured,
  loadLlmConfig,
} from './agentic'
import {
  ApiError,
  createAgentLog,
  createPlan,
  createTrip,
  deletePlan,
  deleteTrip,
  getCurrentUser,
  getPlans,
  getTrips,
  logout,
  updateTrip,
} from './tripApi'
import {
  applyRuntimeEventToAgentStates,
  buildAgentInitialStates,
  buildAgentLogPayload,
  buildCoordinatorInput,
  buildPlanRequestPayload,
  buildTripRequestPayload,
  formatCurrencyAmount,
} from './tripgenieHelpers'
import { AgentExplorer } from './components/AgentExplorer'
import { AgentOrchestrationPanel } from './components/AgentOrchestrationPanel'
import { AuthScreen } from './components/AuthScreen'
import { HomeHero } from './components/HomeHero'
import { LlmSettingsModal } from './components/LlmSettingsModal'
import { PeerConsentModal } from './components/PeerConsentModal'
import { PeerDemoView } from './components/PeerDemoView'
import { Sidebar } from './components/Sidebar'
import { SmartPlannerForm } from './components/SmartPlannerForm'
import { TravelChat } from './components/TravelChat'
import { TravelResultsView } from './components/TravelResultsView'
import { TripList } from './components/TripList'
import { HotelSearchView } from './components/HotelSearchView'
import { BookingsView } from './components/BookingsView'
import { BudgetView } from './components/BudgetView'
import { ProfileView } from './components/ProfileView'
import { AdminView } from './components/AdminView'
import './App.css'
import './tripgenie.css'

const NAVIGATION = [
  { id: 'home', label: 'Home', icon: 'H' },
  { id: 'planner', label: 'Smart Planner', icon: '+' },
  { id: 'chat', label: 'AI Assistant', icon: 'C' },
  { id: 'explorer', label: 'Agent Explorer', icon: 'A' },
  { id: 'peer', label: 'Peer Demo', icon: 'P' },
  { id: 'trips', label: 'My Trips', icon: 'T', requiresAuth: true },
  { id: 'hotels', label: 'Hotels', icon: 'O', requiresAuth: true },
  { id: 'bookings', label: 'Bookings', icon: 'B', requiresAuth: true },
  { id: 'budget', label: 'Budget', icon: '$', requiresAuth: true },
  { id: 'profile', label: 'Profile', icon: 'U', requiresAuth: true },
  { id: 'admin', label: 'Admin', icon: 'A', requiresAuth: true, adminOnly: true },
]

function App() {
  const runtimeRef = useRef(null)
  if (!runtimeRef.current) {
    runtimeRef.current = new AgentBrowserRuntime({ manifestUrl: '/agent-manifest.json' })
  }

  // Open Agentic Web bundle loaded strictly from /agent-manifest.json & /tripgenie.network.json
  const [bundle, setBundle] = useState(null)
  const [bundleError, setBundleError] = useState('')
  const [networkAgents, setNetworkAgents] = useState([])

  // Auth state (non-blocking for public pages!)
  const [user, setUser] = useState(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authConnectionError, setAuthConnectionError] = useState('')

  // Trips & plans (protected by existing Email OTP + CSRF)
  const [trips, setTrips] = useState([])
  const [isTripsLoading, setIsTripsLoading] = useState(false)
  const [tripsError, setTripsError] = useState('')
  const [editingTrip, setEditingTrip] = useState(null)
  const [viewingPlansFor, setViewingPlansFor] = useState(null)
  const [savedPlans, setSavedPlans] = useState([])
  const [isPlansLoading, setIsPlansLoading] = useState(false)

  // Navigation & UI modals
  const [activeSection, setActiveSection] = useState('home')
  const [isSidebarOpen, setIsSidebarOpen] = useState(false)
  const [successMessage, setSuccessMessage] = useState('')
  const [llmSettingsOpen, setLlmSettingsOpen] = useState(false)
  const [llmConfigured, setLlmConfigured] = useState(() => isLlmConfigured(loadLlmConfig()))

  // Multi-agent planner execution state (driven strictly by real runtime events)
  const [plannerFormSnapshot, setPlannerFormSnapshot] = useState(null)
  const [agentStates, setAgentStates] = useState([])
  const [runtimeEvents, setRuntimeEvents] = useState([])
  const [runStatus, setRunStatus] = useState('idle')
  const [runError, setRunError] = useState('')
  const [runMetrics, setRunMetrics] = useState(null)
  const [runResult, setRunResult] = useState(null)
  const [durationInfo, setDurationInfo] = useState(null)
  const [hotelSearchFallback, setHotelSearchFallback] = useState(null)
  const [isSavingPlan, setIsSavingPlan] = useState(false)
  const [saveMessage, setSaveMessage] = useState('')
  const [saveError, setSaveError] = useState('')

  // Peer consent modal promise resolver
  const [consentRequest, setConsentRequest] = useState(null)
  const consentResolverRef = useRef(null)

  async function loadNetworkArtifacts() {
    setBundleError('')
    try {
      const loaded = await runtimeRef.current.initialize({ manifestUrl: '/agent-manifest.json' })
      setBundle(loaded)
      const graph = describeNetworkGraph(loaded.network)
      setNetworkAgents(graph.agents)
      setAgentStates(buildAgentInitialStates(graph.agents))
    } catch (error) {
      setBundleError(error.message || 'Unable to load published Open Agentic Web manifests.')
    }
  }

  useEffect(() => {
    loadNetworkArtifacts()
  }, [])

  // Passive session check: anonymous or offline backend NEVER blocks public TripGenie pages
  useEffect(() => {
    getCurrentUser()
      .then((currentUser) => {
        setUser(currentUser)
        setAuthConnectionError('')
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 401) {
          setUser(null)
          setAuthConnectionError('')
        } else {
          setAuthConnectionError(error.message || 'Travel backend is currently unreachable.')
        }
      })
  }, [])

  useEffect(() => {
    if (!user) {
      setTrips([])
      return undefined
    }
    let active = true
    setIsTripsLoading(true)
    getTrips()
      .then((list) => {
        if (active) {
          setTrips(list)
          setTripsError('')
        }
      })
      .catch((error) => {
        if (!active) return
        if (error instanceof ApiError && error.status === 401) {
          setUser(null)
          setTrips([])
        } else {
          setTripsError(error.message)
        }
      })
      .finally(() => {
        if (active) setIsTripsLoading(false)
      })
    return () => { active = false }
  }, [user])

  function navigateTo(sectionId) {
    setActiveSection(sectionId)
    setIsSidebarOpen(false)
    setSuccessMessage('')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function requestPeerConsent(details) {
    return new Promise((resolve) => {
      consentResolverRef.current = resolve
      setConsentRequest(details)
    })
  }

  function resolveConsent(approved) {
    const resolver = consentResolverRef.current
    consentResolverRef.current = null
    setConsentRequest(null)
    if (resolver) resolver(approved)
  }

  async function refreshTrips() {
    if (!user) return
    setIsTripsLoading(true)
    try {
      const list = await getTrips()
      setTrips(list)
      setTripsError('')
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null)
        setTrips([])
      } else {
        setTripsError(error.message)
      }
    } finally {
      setIsTripsLoading(false)
    }
  }

  async function handleGeneratePlan(form) {
    setSaveMessage('')
    setSaveError('')
    setRunError('')
    setRunResult(null)
    setRunMetrics(null)
    setRuntimeEvents([])
    setPlannerFormSnapshot(form)

    const duration = calculateTripDuration({ startDate: form.startDate, endDate: form.endDate })
    setDurationInfo(duration)
    const hotelsMeta = buildHotelSearchLinks({
      destination: form.destination,
      checkIn: form.startDate,
      checkOut: form.endDate,
      travelers: Number(form.adults) + Number(form.children),
      rooms: Number(form.rooms),
    })
    setHotelSearchFallback(hotelsMeta)

    const activeBundle = bundle || await runtimeRef.current.initialize({ manifestUrl: '/agent-manifest.json' })
    const graph = describeNetworkGraph(activeBundle.network)
    setAgentStates(buildAgentInitialStates(graph.agents))

    const llmConfig = loadLlmConfig()
    if (!isLlmConfigured(llmConfig)) {
      setRunStatus('failed')
      setRunError('LLM inference is not configured. Click "LLM Settings" in the top bar to enter your provider endpoint, model, and API key.')
      return
    }

    setRunStatus('running')
    try {
      const result = await runtimeRef.current.run({
        bundle: activeBundle,
        input: buildCoordinatorInput(form, duration),
        slyData: {
          preferred_language: form.language,
          currency: form.currency,
        },
        llmConfig,
        onConsentRequest: requestPeerConsent,
        onEvent: (event) => {
          setRuntimeEvents((prev) => [...prev, event])
          setAgentStates((prev) => applyRuntimeEventToAgentStates(prev, event))
        },
      })
      setRunResult(result)
      setRunMetrics(result.metrics)
      setRunStatus('completed')
    } catch (error) {
      setRunStatus('failed')
      setRunError(error.message || 'Multi-agent execution failed.')
    }
  }

  async function handleSaveTripAndPlan() {
    if (!user) {
      setAuthModalOpen(true)
      return
    }
    if (!plannerFormSnapshot || !runResult) return

    setIsSavingPlan(true)
    setSaveError('')
    setSaveMessage('')
    try {
      const savedTrip = await createTrip(buildTripRequestPayload(plannerFormSnapshot))
      const savedPlan = await createPlan(buildPlanRequestPayload(runResult, savedTrip.id))
      await createAgentLog(
        buildAgentLogPayload(
          runResult,
          `${plannerFormSnapshot.origin} -> ${plannerFormSnapshot.destination} (${plannerFormSnapshot.travelStyle})`,
          savedTrip.id,
          savedPlan.id,
        ),
      )
      setSaveMessage(`Saved trip "${savedTrip.destination}", generated AI plan, and execution log to My Trips.`)
      await refreshTrips()
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) {
        setUser(null)
        setAuthModalOpen(true)
      } else {
        setSaveError(error.message || 'Failed to save trip and plan to the backend.')
      }
    } finally {
      setIsSavingPlan(false)
    }
  }

  async function handleUpdateTripSubmit(event) {
    event.preventDefault()
    if (!editingTrip) return
    try {
      await updateTrip(editingTrip.id, {
        origin: editingTrip.origin || '',
        destination: editingTrip.destination,
        startDate: editingTrip.startDate,
        endDate: editingTrip.endDate,
        budget: Number(editingTrip.budget),
        currency: editingTrip.currency || 'INR',
        numberOfTravelers: Number(editingTrip.numberOfTravelers),
        rooms: Number(editingTrip.rooms || 1),
        preferences: editingTrip.preferences || '',
        travelStyle: editingTrip.travelStyle || '',
        accommodationPreferences: editingTrip.accommodationPreferences || '',
        language: editingTrip.language || 'English',
      })
      setEditingTrip(null)
      setSuccessMessage('Trip updated successfully.')
      await refreshTrips()
    } catch (error) {
      setTripsError(error.message)
    }
  }

  async function handleDeleteTrip(trip) {
    if (!window.confirm(`Delete trip "${trip.destination}" and its linked saved plans?`)) return
    try {
      await deleteTrip(trip.id)
      setSuccessMessage(`Deleted trip "${trip.destination}".`)
      if (viewingPlansFor?.id === trip.id) {
        setViewingPlansFor(null)
        setSavedPlans([])
      }
      await refreshTrips()
    } catch (error) {
      setTripsError(error.message)
    }
  }

  async function handleViewPlans(trip) {
    setViewingPlansFor(trip)
    setIsPlansLoading(true)
    try {
      const list = await getPlans(trip.id)
      setSavedPlans(list)
    } catch (error) {
      setTripsError(error.message)
    } finally {
      setIsPlansLoading(false)
    }
  }

  async function handleDeletePlan(planId) {
    try {
      await deletePlan(planId)
      setSavedPlans((prev) => prev.filter((item) => item.id !== planId))
    } catch (error) {
      setTripsError(error.message)
    }
  }

  function handleAuthenticated(currentUser) {
    setUser(currentUser)
    setAuthConnectionError('')
    setAuthModalOpen(false)
    setSuccessMessage(`Signed in as ${currentUser.email}.`)
  }

  async function handleLogout() {
    try {
      await logout()
    } finally {
      setUser(null)
      setTrips([])
      setViewingPlansFor(null)
      setSavedPlans([])
      setSuccessMessage('')
      if (activeSection === 'trips') setActiveSection('home')
    }
  }

  const currentPage = NAVIGATION.find((item) => item.id === activeSection)

  return (
    <div className="app-frame">
      <Sidebar
        items={NAVIGATION}
        activeSection={activeSection}
        isOpen={isSidebarOpen}
        onNavigate={navigateTo}
        onClose={() => setIsSidebarOpen(false)}
        isAuthenticated={Boolean(user)}
        userRole={user?.role}
      />

      <div className="workspace">
        <header className="workspace-header">
          <button
            className="menu-toggle"
            type="button"
            aria-label="Open navigation menu"
            onClick={() => setIsSidebarOpen(true)}
          >
            <span /><span /><span />
          </button>

          <div className="breadcrumb">
            <span>TripGenie AI</span><b>/</b>{currentPage?.label}
          </div>

          <div className="tg-header-actions">
            <button
              className="tg-header-btn"
              type="button"
              onClick={() => setLlmSettingsOpen(true)}
            >
              <span className={`tg-dot ${llmConfigured ? '' : 'is-pulse'}`} style={{ color: llmConfigured ? '#22875a' : '#c28b2c' }} />
              {llmConfigured ? 'LLM Ready' : 'LLM Settings'}
            </button>

            {user ? (
              <>
                <span className="account-email">{user.email}</span>
                <button className="logout-button" type="button" onClick={handleLogout}>Log out</button>
              </>
            ) : (
              <button className="tg-header-btn is-primary" type="button" onClick={() => setAuthModalOpen(true)}>
                Sign in (OTP)
              </button>
            )}
          </div>
        </header>

        {successMessage && (
          <div className="global-success" role="status">
            <span className="success-check">✓</span>
            {successMessage}
            <button type="button" aria-label="Dismiss message" onClick={() => setSuccessMessage('')}>×</button>
          </div>
        )}

        {activeSection === 'home' && (
          <HomeHero
            agents={networkAgents}
            manifestInfo={bundle ? {
              version: bundle.manifest?.version,
              networkId: bundle.networkId,
              frontAgent: bundle.networkEntry?.front_agent,
            } : null}
            networkError={bundleError}
            isAuthenticated={Boolean(user)}
            trips={trips}
            isTripsLoading={isTripsLoading}
            onPlanTrip={() => navigateTo('planner')}
            onExploreAgents={() => navigateTo('explorer')}
            onOpenChat={() => navigateTo('chat')}
            onOpenSettings={() => setLlmSettingsOpen(true)}
            onOpenPeerDemo={() => navigateTo('peer')}
          />
        )}

        {activeSection === 'planner' && (
          <main className="page-content inner-page">
            <div className="page-heading inner-page-heading">
              <div>
                <p className="eyebrow">MULTI-AGENT TRAVEL ORCHESTRATION</p>
                <h1>Smart Travel <em>Planner.</em></h1>
                <p className="page-subtitle">
                  Enter your trip requirements to run the six collaborating agents in your browser runtime.
                </p>
              </div>
              <button className="tg-header-btn" type="button" onClick={() => setLlmSettingsOpen(true)}>
                {llmConfigured ? 'Manage LLM Settings' : 'Configure LLM Key'}
              </button>
            </div>

            <div className="tg-planner-grid">
              <SmartPlannerForm
                isRunning={runStatus === 'running'}
                llmConfigured={llmConfigured}
                onGenerate={handleGeneratePlan}
                onOpenSettings={() => setLlmSettingsOpen(true)}
                initialValues={plannerFormSnapshot}
              />
              <AgentOrchestrationPanel
                agentStates={agentStates}
                events={runtimeEvents}
                runStatus={runStatus}
                runError={runError}
                metrics={runMetrics}
              />
            </div>

            <TravelResultsView
              runResult={runResult}
              plannerForm={plannerFormSnapshot}
              hotelSearchFallback={hotelSearchFallback}
              durationInfo={durationInfo}
              isSaving={isSavingPlan}
              saveMessage={saveMessage}
              saveError={saveError}
              onSaveTripAndPlan={handleSaveTripAndPlan}
              onRegenerate={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
              onAskAssistant={() => navigateTo('chat')}
              isAuthenticated={Boolean(user)}
            />
          </main>
        )}

        {activeSection === 'chat' && (
          <TravelChat
            runtime={runtimeRef.current}
            latestPlanResult={runResult}
            plannerForm={plannerFormSnapshot}
            onConsentRequest={requestPeerConsent}
            onOpenSettings={() => setLlmSettingsOpen(true)}
          />
        )}

        {activeSection === 'explorer' && (
          <AgentExplorer
            bundle={bundle}
            loadError={bundleError}
            onReload={loadNetworkArtifacts}
            onOpenPeerDemo={() => navigateTo('peer')}
          />
        )}

        {activeSection === 'peer' && (
          <PeerDemoView
            runtime={runtimeRef.current}
            onConsentRequest={requestPeerConsent}
            onOpenSettings={() => setLlmSettingsOpen(true)}
          />
        )}

        {activeSection === 'trips' && (
          <main className="page-content inner-page">
            <div className="page-heading inner-page-heading">
              <div>
                <p className="eyebrow">AUTHENTICATED ACCOUNT</p>
                <h1>My <em>Trips.</em></h1>
                <p className="page-subtitle">Saved trips, generated AI plans, and execution records stored securely in MySQL.</p>
              </div>
              {user && (
                <button className="button button-primary" type="button" onClick={() => navigateTo('planner')}>
                  <span className="button-plus">+</span> Plan New Trip
                </button>
              )}
            </div>

            {!user ? (
              <div className="empty-state" style={{ maxWidth: 560 }}>
                <p className="empty-kicker">AUTHENTICATION REQUIRED</p>
                <h3>Sign in to view your saved trips.</h3>
                <p>
                  My Trips uses your existing Email OTP authentication and CSRF-protected Spring Boot APIs.
                  Public TripGenie AI features remain accessible without signing in.
                </p>
                <button className="button button-primary" type="button" onClick={() => setAuthModalOpen(true)}>
                  Sign in with Email OTP ↗
                </button>
              </div>
            ) : (
              <>
                <TripList
                  trips={trips}
                  isLoading={isTripsLoading}
                  error={tripsError}
                  onRetry={refreshTrips}
                  onEdit={(trip) => setEditingTrip({ ...trip })}
                  onDelete={handleDeleteTrip}
                  onViewPlans={handleViewPlans}
                />

                {viewingPlansFor && (
                  <section className="tg-results-section" style={{ marginTop: 20 }}>
                    <h3>
                      <span>Saved AI Plans for {viewingPlansFor.destination}</span>
                      <button className="tg-mini-btn" type="button" onClick={() => setViewingPlansFor(null)}>
                        Close
                      </button>
                    </h3>
                    {isPlansLoading ? (
                      <div className="loading-state"><span className="spinner dark-spinner" /> Loading saved plans...</div>
                    ) : savedPlans.length === 0 ? (
                      <p style={{ color: '#6b8085', fontSize: 10 }}>No saved AI plans linked to this trip yet.</p>
                    ) : (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {savedPlans.map((plan) => (
                          <article className="tg-day-card" key={plan.id}>
                            <div className="tg-day-head">
                              <strong>Plan #{plan.id} · {plan.networkId} ({plan.frontAgent})</strong>
                              <button className="tg-mini-btn is-danger" type="button" onClick={() => handleDeletePlan(plan.id)}>
                                Delete Plan
                              </button>
                            </div>
                            <p style={{ margin: '0 0 6px', fontSize: 10, color: '#45646a' }}>{plan.summary}</p>
                            <span className="tg-status-pill is-warn">
                              Live hotel verification: {plan.liveHotelVerified ? 'Verified' : 'Unverified'}
                            </span>
                          </article>
                        ))}
                      </div>
                    )}
                  </section>
                )}
              </>
            )}
          </main>
        )}

        {activeSection === 'hotels' && (
          <main className="page-content inner-page">
            <div className="page-heading inner-page-heading">
              <div><p className="eyebrow">LIVE INVENTORY</p><h1>Find a <em>Stay.</em></h1><p className="page-subtitle">Search database hotel inventory and create a room reservation.</p></div>
            </div>
            <HotelSearchView user={user} onRequireAuth={() => setAuthModalOpen(true)} />
          </main>
        )}

        {activeSection === 'bookings' && (
          <main className="page-content inner-page">
            <div className="page-heading inner-page-heading"><div><p className="eyebrow">AUTHENTICATED ACCOUNT</p><h1>My <em>Bookings.</em></h1></div></div>
            {user ? <BookingsView /> : <div className="empty-state"><h3>Sign in to view bookings.</h3><button className="button button-primary" type="button" onClick={() => setAuthModalOpen(true)}>Sign in ↗</button></div>}
          </main>
        )}

        {activeSection === 'budget' && (
          <main className="page-content inner-page">
            <div className="page-heading inner-page-heading"><div><p className="eyebrow">TRIP FINANCES</p><h1>Budget &amp; <em>Expenses.</em></h1></div></div>
            {user ? <BudgetView trips={trips} /> : <div className="empty-state"><h3>Sign in to track a trip budget.</h3><button className="button button-primary" type="button" onClick={() => setAuthModalOpen(true)}>Sign in ↗</button></div>}
          </main>
        )}

        {activeSection === 'profile' && (
          <main className="page-content inner-page">
            <div className="page-heading inner-page-heading"><div><p className="eyebrow">ACCOUNT SETTINGS</p><h1>My <em>Profile.</em></h1></div></div>
            {user ? <ProfileView user={user} onUpdated={setUser} /> : <div className="empty-state"><h3>Sign in to edit your profile.</h3><button className="button button-primary" type="button" onClick={() => setAuthModalOpen(true)}>Sign in ↗</button></div>}
          </main>
        )}

        {activeSection === 'admin' && (
          <main className="page-content inner-page">
            <div className="page-heading inner-page-heading"><div><p className="eyebrow">ADMINISTRATION</p><h1>Hotel <em>Operations.</em></h1></div></div>
            {user?.role === 'ADMIN' ? <AdminView /> : <div className="empty-state"><h3>Administrator access required.</h3></div>}
          </main>
        )}

        <footer className="workspace-footer">
          <span>TripGenie AI · Smart Travel Planner</span>
          <span>Open Agentic Web MVP 0.3 · Teal &amp; White Design System</span>
        </footer>
      </div>

      {/* Edit Trip Modal */}
      {editingTrip && (
        <div className="tg-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="edit-trip-title">
          <div className="tg-modal">
            <div className="tg-modal-head">
              <div>
                <p className="eyebrow">UPDATE TRIP</p>
                <h2 id="edit-trip-title">Edit {editingTrip.destination}</h2>
              </div>
              <button className="tg-close-btn" type="button" onClick={() => setEditingTrip(null)}>×</button>
            </div>
            <form onSubmit={handleUpdateTripSubmit}>
              <div className="tg-field-grid-2">
                <label className="field tg-field">
                  <span>Starting location</span>
                  <input
                    value={editingTrip.origin || ''}
                    onChange={(e) => setEditingTrip({ ...editingTrip, origin: e.target.value })}
                  />
                </label>
                <label className="field tg-field">
                  <span>Destination</span>
                  <input
                    required
                    value={editingTrip.destination}
                    onChange={(e) => setEditingTrip({ ...editingTrip, destination: e.target.value })}
                  />
                </label>
              </div>
              <div className="tg-field-grid-2">
                <label className="field tg-field">
                  <span>Departure</span>
                  <input
                    type="date"
                    required
                    value={editingTrip.startDate}
                    onChange={(e) => setEditingTrip({ ...editingTrip, startDate: e.target.value })}
                  />
                </label>
                <label className="field tg-field">
                  <span>Return</span>
                  <input
                    type="date"
                    required
                    value={editingTrip.endDate}
                    onChange={(e) => setEditingTrip({ ...editingTrip, endDate: e.target.value })}
                  />
                </label>
              </div>
              <div className="tg-field-grid-3">
                <label className="field tg-field">
                  <span>Budget ({editingTrip.currency || 'INR'})</span>
                  <input
                    type="number"
                    min="0"
                    required
                    value={editingTrip.budget}
                    onChange={(e) => setEditingTrip({ ...editingTrip, budget: e.target.value })}
                  />
                </label>
                <label className="field tg-field">
                  <span>Travellers</span>
                  <input
                    type="number"
                    min="1"
                    required
                    value={editingTrip.numberOfTravelers}
                    onChange={(e) => setEditingTrip({ ...editingTrip, numberOfTravelers: e.target.value })}
                  />
                </label>
                <label className="field tg-field">
                  <span>Rooms</span>
                  <input
                    type="number"
                    min="1"
                    value={editingTrip.rooms || 1}
                    onChange={(e) => setEditingTrip({ ...editingTrip, rooms: e.target.value })}
                  />
                </label>
              </div>
              <label className="field tg-field field-wide">
                <span>Preferences</span>
                <input
                  value={editingTrip.preferences || ''}
                  onChange={(e) => setEditingTrip({ ...editingTrip, preferences: e.target.value })}
                />
              </label>
              <div className="tg-modal-actions">
                <button className="tg-header-btn" type="button" onClick={() => setEditingTrip(null)}>Cancel</button>
                <button className="button button-primary" type="submit">
                  Save Changes ({formatCurrencyAmount(editingTrip.budget, editingTrip.currency || 'INR')})
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Existing Email OTP AuthScreen rendered as modal so public pages stay open */}
      {authModalOpen && (
        <div className="tg-modal-backdrop" role="dialog" aria-modal="true" aria-label="Sign in">
          <div className="tg-auth-modal-wrap">
            <button
              className="tg-auth-modal-close"
              type="button"
              aria-label="Close sign in"
              onClick={() => setAuthModalOpen(false)}
            >
              ×
            </button>
            <AuthScreen
              onAuthenticated={handleAuthenticated}
              connectionError={authConnectionError}
              onRetry={() => {
                setAuthConnectionError('')
                getCurrentUser()
                  .then(handleAuthenticated)
                  .catch((error) => {
                    if (!(error instanceof ApiError && error.status === 401)) {
                      setAuthConnectionError(error.message)
                    }
                  })
              }}
            />
          </div>
        </div>
      )}

      {llmSettingsOpen && (
        <LlmSettingsModal
          isOpen
          onClose={() => setLlmSettingsOpen(false)}
          onConfigChange={(summary) => setLlmConfigured(Boolean(summary?.configured))}
        />
      )}

      <PeerConsentModal
        request={consentRequest}
        onApprove={() => resolveConsent(true)}
        onDeny={() => resolveConsent(false)}
      />
    </div>
  )
}

export default App
