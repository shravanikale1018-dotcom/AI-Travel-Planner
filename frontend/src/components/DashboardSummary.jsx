import { useState } from 'react'

function formatBudget(amount) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function DashboardSummary({ trips, isLoading }) {
  const [today] = useState(() => {
    const currentDate = new Date()
    currentDate.setHours(0, 0, 0, 0)
    return currentDate
  })
  const upcomingTrips = trips.filter((trip) => {
    if (!trip.startDate) return false
    const departure = new Date(`${trip.startDate}T00:00:00`)
    return !Number.isNaN(departure.getTime()) && departure >= today
  })
  const plannedBudget = trips.reduce((total, trip) => total + (Number(trip.budget) || 0), 0)
  const cards = [
    { label: 'My trips', value: trips.length, note: 'Saved journeys', mark: 'T', tone: 'blue' },
    { label: 'Upcoming', value: upcomingTrips.length, note: 'Departures ahead', mark: '↗', tone: 'teal' },
    { label: 'Planned budget', value: formatBudget(plannedBudget), note: 'Across saved trips', mark: '₹', tone: 'gold' },
  ]

  return (
    <section className="summary-grid" aria-label="Trip summary">
      {cards.map((card) => (
        <article className="summary-card" key={card.label}>
          <div className={`summary-icon ${card.tone}`} aria-hidden="true">{card.mark}</div>
          <div className="summary-copy">
            <p>{card.label}</p>
            <strong>{isLoading ? <span className="value-skeleton" /> : card.value}</strong>
            <span>{isLoading ? 'Loading your trips' : card.note}</span>
          </div>
          <span className={`summary-accent ${card.tone}`} />
        </article>
      ))}
    </section>
  )
}