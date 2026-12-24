import { formatCurrencyAmount, normalizeTravelPlan } from '../tripgenieHelpers'

function buildMapSearchUrl(place) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`
}

function sourceBadgeLabel(sourceKey) {
  if (!sourceKey || sourceKey === 'none') return ''
  if (sourceKey === 'coordinator') return 'From coordinator'
  if (sourceKey.startsWith('tool:')) return `Verified by ${sourceKey.slice(5)}`
  if (sourceKey.startsWith('specialist:')) return `Recovered from ${sourceKey.slice(11)}`
  return sourceKey
}

export function TravelResultsView({
  runResult,
  plannerForm,
  hotelSearchFallback,
  durationInfo,
  isSaving,
  saveMessage,
  saveError,
  onSaveTripAndPlan,
  onRegenerate,
  onAskAssistant,
  isAuthenticated,
}) {
  if (!runResult) return null

  const normalized = normalizeTravelPlan(runResult, plannerForm?.currency || 'INR')
  const budget = normalized.budgetBreakdown
  const currency = budget?.currency || plannerForm?.currency || 'INR'
  const destinations = normalized.destinations
  const itinerary = normalized.itinerary
  const hotels = normalized.hotels
  const savings = normalized.savingsSuggestions
  const tips = normalized.travelTips
  const delegationNotes = normalized.delegationNotes

  // Collect all attractions across destinations (deduplicated)
  const seenAttractions = new Set()
  const attractions = destinations.flatMap((dest) => {
    const destLabel = dest.name || normalized.primaryDestination || plannerForm?.destination || ''
    return (dest.topAttractions || [])
      .filter((name) => {
        const key = name.toLowerCase()
        if (seenAttractions.has(key)) return false
        seenAttractions.add(key)
        return true
      })
      .map((name) => ({ name, destination: destLabel }))
  })

  // Collect transport notes across itinerary days
  const transportNotes = itinerary.flatMap((day) => (
    (day.activities || [])
      .filter((act) => act.transportNote)
      .map((act) => ({ dayNumber: day.dayNumber, title: act.title, note: act.transportNote }))
  ))

  const hotelLinks = normalized.hotelSearchLinks.length > 0
    ? normalized.hotelSearchLinks
    : Array.isArray(hotelSearchFallback?.searchLinks)
      ? hotelSearchFallback.searchLinks
      : []

  const budgetRows = [
    { label: 'User Target Budget', value: budget?.userBudget ?? (plannerForm?.budget ? Number(plannerForm.budget) : null) },
    { label: 'Estimated Total Trip Cost', value: budget?.estimatedTotal ?? null },
    { label: 'Per-person Estimate', value: budget?.perPersonEstimate ?? null },
    { label: 'Transportation', value: budget?.transportTotal ?? null },
    { label: 'Accommodation', value: budget?.accommodationTotal ?? null },
    { label: 'Food', value: budget?.foodTotal ?? null },
    { label: 'Activities', value: budget?.activitiesTotal ?? null },
    { label: 'Local Transit', value: budget?.localTransitTotal ?? null },
    {
      label: budget?.contingencyPercent != null
        ? `Contingency Buffer (${budget.contingencyPercent}%)`
        : 'Contingency Buffer',
      value: budget?.contingencyTotal ?? null,
    },
  ]

  return (
    <section className="tg-results-wrap" aria-label="Generated Travel Plan Results">
      <div className="tg-results-header">
        <div style={{ maxWidth: 680 }}>
          <p className="eyebrow">
            COORDINATED BY {runResult.frontAgent?.toUpperCase() || 'TRAVEL_COORDINATOR'} · {durationInfo ? `${durationInfo.days} DAYS / ${durationInfo.nights} NIGHTS` : `${itinerary.length || '—'} DAYS`}
          </p>
          <h2 style={{ margin: '0 0 6px', fontFamily: 'var(--display)', fontSize: 28, fontWeight: 400, color: '#1d444b' }}>
            {normalized.primaryDestination || plannerForm?.destination || 'Your Generated Travel Plan'}
          </h2>
          <p style={{ margin: 0, color: '#567076', fontSize: 11, lineHeight: 1.6 }}>
            {normalized.summary || 'Your multi-agent travel plan has completed. Review each section below and verify external pricing and availability before booking.'}
          </p>
        </div>

        <div className="tg-cta-row">
          <button
            className="button button-primary"
            type="button"
            disabled={isSaving}
            onClick={onSaveTripAndPlan}
          >
            {isSaving ? (
              <><span className="spinner" /> Saving...</>
            ) : isAuthenticated ? (
              'Save Trip & AI Plan'
            ) : (
              'Sign In to Save Trip'
            )}
          </button>
          <button className="tg-header-btn" type="button" onClick={onAskAssistant}>
            Ask Follow-up in Chat
          </button>
          <button className="tg-header-btn" type="button" onClick={onRegenerate}>
            Modify &amp; Regenerate
          </button>
        </div>
      </div>

      {saveMessage && (
        <div className="tg-inline-banner is-success" role="status">
          <span>{saveMessage}</span>
        </div>
      )}
      {saveError && (
        <div className="tg-inline-banner is-error" role="alert">
          <span>{saveError}</span>
        </div>
      )}

      <div className="tg-inline-banner" role="note">
        <span>
          <strong>Verification Notice:</strong> Destination ideas, itineraries, and category cost breakdowns are <strong>AI-assisted planning estimates</strong>. Live hotel availability, prices, ratings, and bookings are <strong>not verified</strong> unless confirmed directly on an external booking provider.
        </span>
      </div>

      {/* 1. Destination Overview */}
      <article className="tg-results-section">
        <h3>
          <span>1. Destination Overview</span>
          <span className="tg-status-pill is-warn">
            {sourceBadgeLabel(normalized.sources.destinations) || 'AI-generated guidance'}
          </span>
        </h3>
        {destinations.length === 0 ? (
          <p style={{ color: '#6b8085', fontSize: 10 }}>
            Not provided by the coordinator or destination_discovery agent. Check the raw coordinator response below.
          </p>
        ) : (
          <div className="tg-agent-grid">
            {destinations.map((dest, idx) => (
              <div className="tg-hotel-card" key={`${dest.name || 'dest'}-${idx}`}>
                <strong style={{ fontFamily: 'var(--display)', fontSize: 18, fontWeight: 400, color: '#1f454c' }}>
                  {dest.name}
                </strong>
                <span className="tg-agent-id">
                  {dest.countryOrRegion || 'Region: Not provided'}
                </span>
                <p style={{ margin: 0, fontSize: 10, color: '#567076', lineHeight: 1.5 }}>
                  <strong>Why it fits:</strong> {dest.whyItFits || 'Not provided'}
                </p>
                <p style={{ margin: 0, fontSize: 9.5, color: '#6c8287' }}>
                  <strong>Best time to visit:</strong> {dest.bestTimeNote || 'Not provided'}
                </p>
                <p style={{ margin: 0, fontSize: 9.5, color: '#395a60' }}>
                  <strong>Budget fit:</strong> {dest.budgetFit || 'Not provided'}
                </p>
                {dest.topAttractions.length > 0 && (
                  <div>
                    <span style={{ fontSize: 9, fontWeight: 700, color: '#2b555c' }}>Top attractions:</span>
                    <div className="tg-chip-row" style={{ marginTop: 4 }}>
                      {dest.topAttractions.map((place) => (
                        <span className="tg-chip" key={place}>{place}</span>
                      ))}
                    </div>
                  </div>
                )}
                {dest.suggestedActivities.length > 0 && (
                  <div>
                    <span style={{ fontSize: 9, fontWeight: 700, color: '#2b555c' }}>Suggested activities:</span>
                    <ul className="tg-activity-list" style={{ marginTop: 4 }}>
                      {dest.suggestedActivities.map((act) => <li key={act}>{act}</li>)}
                    </ul>
                  </div>
                )}
                <a
                  className="tg-external-link"
                  href={buildMapSearchUrl(`${dest.name} ${dest.countryOrRegion}`.trim())}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  Open on Google Maps ↗
                </a>
              </div>
            ))}
          </div>
        )}
      </article>

      {/* 2. Recommended Attractions */}
      <article className="tg-results-section">
        <h3>
          <span>2. Recommended Attractions</span>
          <span className="tg-status-pill">Unverified opening hours</span>
        </h3>
        {attractions.length === 0 ? (
          <p style={{ color: '#6b8085', fontSize: 10 }}>
            No separate top attractions list was provided. Explore stops listed in the day-wise itinerary below.
          </p>
        ) : (
          <div className="tg-chip-row">
            {attractions.map((item, idx) => (
              <a
                key={`${item.name}-${idx}`}
                className="tg-external-link"
                href={buildMapSearchUrl(`${item.name} ${item.destination}`.trim())}
                target="_blank"
                rel="noreferrer noopener"
              >
                {item.name} ↗
              </a>
            ))}
          </div>
        )}
      </article>

      {/* 3. Day-wise Itinerary (dynamically renders ALL available days) */}
      <article className="tg-results-section">
        <h3>
          <span>3. Day-wise Itinerary {itinerary.length > 0 ? `(${itinerary.length} day${itinerary.length === 1 ? '' : 's'})` : ''}</span>
          <span className="tg-status-pill is-warn">
            {sourceBadgeLabel(normalized.sources.itinerary) || 'AI-generated schedule'}
          </span>
        </h3>
        {itinerary.length === 0 ? (
          <p style={{ color: '#6b8085', fontSize: 10 }}>
            Not provided by the coordinator or itinerary_planner agent. Check the raw coordinator response below.
          </p>
        ) : (
          itinerary.map((day, idx) => (
            <div className="tg-day-card" key={`day-${day.dayNumber}-${idx}`}>
              <div className="tg-day-head">
                <strong style={{ color: '#1f454c', fontSize: 12 }}>
                  Day {day.dayNumber}: {day.theme}
                </strong>
                <span style={{ color: '#6b8085', fontSize: 9 }}>
                  {[day.date || 'Date not provided', day.areaFocus ? `Area: ${day.areaFocus}` : ''].filter(Boolean).join(' · ')}
                </span>
              </div>
              {day.activities.length > 0 ? (
                <ul className="tg-activity-list">
                  {day.activities.map((act, aIdx) => (
                    <li key={`${act.title}-${aIdx}`}>
                      <strong>{act.timeSlot}</strong> — {act.title}
                      {act.duration ? ` (${act.duration})` : ''}
                      {act.details ? `: ${act.details}` : ''}
                      {act.transportNote ? ` [Transit: ${act.transportNote}]` : ''}
                    </li>
                  ))}
                </ul>
              ) : (
                <p style={{ margin: 0, fontSize: 9.5, color: '#6b8085' }}>Activities: Not provided for this day.</p>
              )}
              <p style={{ margin: '7px 0 0', fontSize: 9.5, color: '#466a70' }}>
                <strong>Meal suggestion:</strong> {day.mealSuggestion || 'Not provided'}
              </p>
            </div>
          ))
        )}
      </article>

      {/* 4. Hotel Recommendations */}
      <article className="tg-results-section">
        <h3>
          <span>4. Hotel Recommendations</span>
          <span className="tg-status-pill is-warn">
            {sourceBadgeLabel(normalized.sources.hotels) || 'Unverified — check live rates'}
          </span>
        </h3>
        <p style={{ margin: '0 0 12px', color: '#687f84', fontSize: 10, lineHeight: 1.55 }}>
          Showing accommodation guidance tailored to {normalized.primaryDestination || plannerForm?.destination || 'your destination'} for {Number(plannerForm?.adults || 0) + Number(plannerForm?.children || 0) || '—'} traveller(s), {plannerForm?.rooms || 1} room(s).{' '}
          {normalized.hotelVerificationNotice || 'Live inventory, ratings, and prices are NOT verified — use the external search links below to check availability before booking.'}
        </p>

        {hotels.length > 0 ? (
          <div className="tg-hotel-grid" style={{ marginBottom: 14 }}>
            {hotels.map((hotel, idx) => (
              <div className="tg-hotel-card" key={`${hotel.nameOrCategory}-${idx}`}>
                <div style={{ display: 'flex', justifyContent: 'space-between', gap: 6, alignItems: 'flex-start' }}>
                  <strong style={{ color: '#1f454c', fontSize: 12 }}>
                    {hotel.nameOrCategory}
                  </strong>
                  <span className="tg-status-pill is-warn">Unverified</span>
                </div>
                {hotel.neighborhood && (
                  <span style={{ color: '#167d7e', fontSize: 9.5, fontWeight: 600 }}>{hotel.neighborhood}</span>
                )}
                {hotel.propertyType && (
                  <span className="tg-chip" style={{ width: 'fit-content' }}>{hotel.propertyType}</span>
                )}
                <p style={{ margin: 0, color: '#587177', fontSize: 9.5, lineHeight: 1.5 }}>
                  {hotel.whySuitable || 'Suitability details: Not provided'}
                </p>
                <p style={{ margin: 0, fontSize: 9.5, color: '#395a60' }}>
                  <strong>Est. nightly range:</strong> {hotel.estimatedNightlyRange || 'Not provided — check live provider'}
                </p>
                <p style={{ margin: 0, fontSize: 9, color: '#788e92' }}>
                  <strong>Rating:</strong> Not live-verified
                </p>
                {hotel.suggestedAmenities.length > 0 && (
                  <div className="tg-chip-row">
                    {hotel.suggestedAmenities.map((amenity) => (
                      <span className="tg-chip" key={amenity}>{amenity}</span>
                    ))}
                  </div>
                )}
                {hotel.searchLinks.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                    {hotel.searchLinks.map((link) => (
                      <a
                        key={link.url}
                        className="tg-external-link"
                        href={link.url}
                        target="_blank"
                        rel="noreferrer noopener"
                      >
                        {link.provider || 'Search'} ↗
                      </a>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <p style={{ margin: '0 0 12px', color: '#6b8085', fontSize: 10 }}>
            No specific stay cards were provided. Use the external search links below to check live accommodation options.
          </p>
        )}

        {hotelLinks.length > 0 && (
          <div>
            <p style={{ margin: '0 0 8px', fontSize: 9.5, fontWeight: 700, color: '#2b555c' }}>
              External Search Links (Not Confirmed Bookings)
            </p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {hotelLinks.map((link) => (
                <a
                  key={link.url}
                  className="tg-external-link"
                  href={link.url}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  {link.provider} ↗
                </a>
              ))}
            </div>
          </div>
        )}
      </article>

      {/* 5. Estimated Travel Expenses & 6. Budget Breakdown */}
      <article className="tg-results-section">
        <h3>
          <span>5 &amp; 6. Estimated Travel Expenses &amp; Budget Breakdown</span>
          <span className={`tg-status-pill ${normalized.sources.budget.startsWith('tool:') ? 'is-ok' : 'is-warn'}`}>
            {sourceBadgeLabel(normalized.sources.budget) || 'Not provided'}
          </span>
        </h3>
        <div className="tg-budget-grid">
          {budgetRows.map((row) => (
            <div className="tg-budget-tile" key={row.label}>
              <span>{row.label}</span>
              <strong>{formatCurrencyAmount(row.value, currency)}</strong>
            </div>
          ))}
        </div>
        {budget && budget.withinBudget !== null ? (
          <div
            className={`tg-inline-banner ${budget.withinBudget ? 'is-success' : 'is-error'}`}
            style={{ marginTop: 12, marginBottom: 0 }}
          >
            <span>
              <strong>{budget.withinBudget ? 'Within target budget' : 'Over target budget'}</strong>
              {budget.difference !== null && ` (${formatCurrencyAmount(Math.abs(budget.difference), currency)} ${budget.withinBudget ? 'remaining' : 'over budget'})`}.{' '}
              {budget.estimateNotice || 'All amounts are planning estimates computed from category inputs — not live vendor quotes.'}
            </span>
          </div>
        ) : (
          <div className="tg-inline-banner" style={{ marginTop: 12, marginBottom: 0 }}>
            <span>
              Budget comparison could not be computed because deterministic budget tool output was not provided. No amounts were invented.
            </span>
          </div>
        )}
        {savings.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <p style={{ margin: '0 0 6px', fontSize: 10, fontWeight: 700, color: '#245056' }}>
              Cost-Saving Suggestions
            </p>
            <ul className="tg-activity-list">
              {savings.map((item, idx) => <li key={idx}>{item}</li>)}
            </ul>
          </div>
        )}
      </article>

      {/* 7. Transport & Route Suggestions */}
      <article className="tg-results-section">
        <h3>
          <span>7. Transport &amp; Route Suggestions</span>
          <span className="tg-status-pill">Verify schedules live</span>
        </h3>
        {plannerForm?.origin && (normalized.primaryDestination || plannerForm?.destination) && (
          <div style={{ marginBottom: 10 }}>
            <a
              className="tg-external-link"
              href={`https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(plannerForm.origin)}&destination=${encodeURIComponent(normalized.primaryDestination || plannerForm.destination)}`}
              target="_blank"
              rel="noreferrer noopener"
            >
              View route: {plannerForm.origin} → {normalized.primaryDestination || plannerForm.destination} on Google Maps ↗
            </a>
          </div>
        )}
        {transportNotes.length === 0 ? (
          <p style={{ color: '#6b8085', fontSize: 10 }}>
            No per-activity transit notes were provided. Use the Google Maps route link above to check current transit options.
          </p>
        ) : (
          <ul className="tg-activity-list">
            {transportNotes.map((t, idx) => (
              <li key={idx}><strong>Day {t.dayNumber} ({t.title}):</strong> {t.note}</li>
            ))}
          </ul>
        )}
      </article>

      {/* 8. Travel Tips & Important Information */}
      <article className="tg-results-section">
        <h3>
          <span>8. Travel Tips &amp; Important Information</span>
          <span className="tg-status-pill is-info">Advisory</span>
        </h3>
        {tips.length > 0 ? (
          <ul className="tg-activity-list">
            {tips.map((tip, idx) => <li key={idx}>{tip}</li>)}
          </ul>
        ) : (
          <p style={{ color: '#6b8085', fontSize: 10 }}>
            Not provided. Carry government-issued ID, check local weather advisories, and confirm cancellation policies before booking.
          </p>
        )}
        {delegationNotes.length > 0 && (
          <div style={{ marginTop: 12 }}>
            <p style={{ margin: '0 0 6px', fontSize: 9.5, fontWeight: 700, color: '#2b555c' }}>Delegation Notes</p>
            <ul className="tg-activity-list">
              {delegationNotes.map((note, idx) => <li key={idx}>{note}</li>)}
            </ul>
          </div>
        )}
      </article>

      {/* Always keep raw coordinator response inspectable */}
      {runResult.rawOutput && (
        <article className="tg-results-section">
          <details>
            <summary style={{ cursor: 'pointer', fontSize: 11, fontWeight: 700, color: '#1b5d60' }}>
              Inspect Raw Coordinator Response
            </summary>
            <pre className="tg-code-block" style={{ marginTop: 10 }}>{runResult.rawOutput}</pre>
          </details>
        </article>
      )}
    </section>
  )
}
