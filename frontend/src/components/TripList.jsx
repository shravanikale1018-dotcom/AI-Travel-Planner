import { formatCurrencyAmount } from '../tripgenieHelpers'

function formatDate(date) {
  if (!date) return 'Date not set'
  const parsedDate = new Date(`${date}T00:00:00`)
  if (Number.isNaN(parsedDate.getTime())) return 'Date unavailable'
  return parsedDate.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
}

function TripCard({ trip, onEdit, onDelete, onViewPlans }) {
  return (
    <article className="trip-card">
      <div className="trip-card-topline">
        <span className="trip-tag">{trip.travelStyle || 'Saved trip'}</span>
        <span className="trip-id">No. {String(trip.id).padStart(2, '0')}</span>
      </div>
      <h3>{trip.destination}</h3>
      {trip.origin && (
        <p className="trip-dates" style={{ marginBottom: 2 }}>From {trip.origin}</p>
      )}
      <p className="trip-dates">
        {formatDate(trip.startDate)} <span aria-hidden="true">to</span> {formatDate(trip.endDate)}
      </p>
      <div className="trip-details">
        <div>
          <span className="detail-label">Budget</span>
          <strong>{formatCurrencyAmount(trip.budget, trip.currency || 'INR')}</strong>
        </div>
        <div>
          <span className="detail-label">Travellers</span>
          <strong>{trip.numberOfTravelers}{trip.rooms ? ` / ${trip.rooms}r` : ''}</strong>
        </div>
        <div>
          <span className="detail-label">Language</span>
          <strong>{trip.language || 'English'}</strong>
        </div>
      </div>
      {trip.preferences && <p className="trip-preferences">{trip.preferences}</p>}
      {(onEdit || onDelete || onViewPlans) && (
        <div className="tg-trip-actions">
          {onViewPlans && (
            <button className="tg-mini-btn" type="button" onClick={() => onViewPlans(trip)}>
              View Plans
            </button>
          )}
          {onEdit && (
            <button className="tg-mini-btn" type="button" onClick={() => onEdit(trip)}>
              Edit
            </button>
          )}
          {onDelete && (
            <button className="tg-mini-btn is-danger" type="button" onClick={() => onDelete(trip)}>
              Delete
            </button>
          )}
        </div>
      )}
    </article>
  )
}

export function TripList({
  trips,
  isLoading,
  error,
  onRetry,
  compact = false,
  onEdit,
  onDelete,
  onViewPlans,
}) {
  if (isLoading) {
    return (
      <div className="loading-state" role="status">
        <span className="spinner dark-spinner" /> Loading saved trips...
      </div>
    )
  }

  if (error) {
    return (
      <div className="empty-state error-state" role="alert">
        <h3>We couldn’t load your trips.</h3>
        <p>{error}</p>
        <button className="text-button" type="button" onClick={onRetry}>Try again</button>
      </div>
    )
  }

  if (trips.length === 0) {
    return (
      <div className={`empty-state${compact ? ' compact-empty' : ''}`}>
        <p className="empty-kicker">A blank map is full of possibility.</p>
        <h3>Your first trip belongs here.</h3>
        <p>Generate an AI travel plan and click Save Trip &amp; AI Plan to keep it here.</p>
      </div>
    )
  }

  return (
    <div className={`trip-grid${compact ? ' compact-trip-grid' : ''}`}>
      {trips.map((trip) => (
        <TripCard
          key={trip.id}
          trip={trip}
          onEdit={onEdit}
          onDelete={onDelete}
          onViewPlans={onViewPlans}
        />
      ))}
    </div>
  )
}
