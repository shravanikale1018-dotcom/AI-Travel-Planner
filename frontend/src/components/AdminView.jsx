import { useEffect, useState } from 'react'
import { cancelAdminBooking, getAdminBookings } from '../tripApi'

export function AdminView() {
  const [bookings, setBookings] = useState([])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')

  async function load() {
    try {
      setBookings(await getAdminBookings())
      setError('')
    } catch (loadError) {
      setError(loadError.message)
    }
  }

  useEffect(() => { load() }, [])

  async function handleCancel(id) {
    try {
      await cancelAdminBooking(id)
      setMessage('Booking cancelled by administrator.')
      await load()
    } catch (cancelError) {
      setError(cancelError.message)
    }
  }

  return (
    <section className="tg-content-card">
      <div className="form-heading"><span className="step-number">09</span><span>Admin Dashboard</span></div>
      {error && <p className="form-message error-message" role="alert">{error}</p>}
      {message && <p className="form-message" role="status">{message}</p>}
      <div className="admin-stat-grid">
        <article><span>Total bookings</span><strong>{bookings.length}</strong></article>
        <article><span>Confirmed</span><strong>{bookings.filter((item) => item.status === 'CONFIRMED').length}</strong></article>
        <article><span>Cancelled</span><strong>{bookings.filter((item) => item.status === 'CANCELLED').length}</strong></article>
      </div>
      <div className="booking-list">
        {bookings.map((booking) => (
          <article className="booking-card" key={booking.id}>
            <div><span className={`booking-status booking-${booking.status.toLowerCase()}`}>{booking.status}</span><h3>{booking.hotelName}</h3><p>{booking.city} · {booking.roomName}</p></div>
            <div><strong>{booking.checkIn} → {booking.checkOut}</strong><p>{booking.rooms} room(s)</p></div>
            {booking.status !== 'CANCELLED' && <button type="button" onClick={() => handleCancel(booking.id)}>Cancel booking</button>}
          </article>
        ))}
      </div>
    </section>
  )
}
