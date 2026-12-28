import { useEffect, useState } from 'react'
import { cancelBooking, getBookings } from '../tripApi'

export function BookingsView() {
  const [bookings, setBookings] = useState([])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    try {
      setBookings(await getBookings())
      setError('')
    } catch (loadError) {
      setError(loadError.message)
    }
  }

  useEffect(() => { load() }, [])

  async function handleCancel(id) {
    try {
      await cancelBooking(id)
      setMessage('Booking cancelled.')
      await load()
    } catch (cancelError) {
      setError(cancelError.message)
    }
  }

  return (
    <section className="tg-content-card">
      <div className="form-heading"><span className="step-number">06</span><span>Booking History</span></div>
      {error && <p className="form-message error-message" role="alert">{error}</p>}
      {message && <p className="form-message" role="status">{message}</p>}
      {bookings.length === 0 && <p className="empty-state">No hotel bookings yet.</p>}
      <div className="booking-list">
        {bookings.map((booking) => (
          <article className="booking-card" key={booking.id}>
            <div><span className={`booking-status booking-${booking.status.toLowerCase()}`}>{booking.status}</span><h3>{booking.hotelName}</h3><p>{booking.city} · {booking.roomName}</p></div>
            <div><strong>{booking.checkIn} → {booking.checkOut}</strong><p>{booking.rooms} room(s) · {booking.adults} adults</p></div>
            <div><strong>₹{booking.totalAmount}</strong><p>{booking.paymentStatus}</p></div>
            {booking.status !== 'CANCELLED' && <button type="button" onClick={() => handleCancel(booking.id)}>Cancel</button>}
          </article>
        ))}
      </div>
    </section>
  )
}
