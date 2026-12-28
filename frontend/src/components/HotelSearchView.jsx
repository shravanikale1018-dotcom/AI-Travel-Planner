import { useState } from 'react'
import { createBooking, searchHotels } from '../tripApi'

export function HotelSearchView({ user, onRequireAuth }) {
  const [filters, setFilters] = useState({
    city: '',
    checkIn: '',
    checkOut: '',
    adults: 2,
    rooms: 1,
  })
  const [hotels, setHotels] = useState([])
  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [isSearching, setIsSearching] = useState(false)

  async function handleSearch(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    setIsSearching(true)
    try {
      setHotels(await searchHotels(filters))
    } catch (searchError) {
      setError(searchError.message)
    } finally {
      setIsSearching(false)
    }
  }

  async function handleBook(hotel, room) {
    if (!user) {
      onRequireAuth()
      return
    }
    if (!filters.checkIn || !filters.checkOut) {
      setError('Choose check-in and check-out dates before booking.')
      return
    }
    setError('')
    setMessage('')
    try {
      await createBooking({
        roomId: room.id,
        checkIn: filters.checkIn,
        checkOut: filters.checkOut,
        adults: Number(filters.adults),
        children: 0,
        rooms: Number(filters.rooms),
      })
      setMessage(`Booking confirmed at ${hotel.name}.`)
    } catch (bookingError) {
      setError(bookingError.message)
    }
  }

  function update(event) {
    setFilters((current) => ({ ...current, [event.target.name]: event.target.value }))
  }

  return (
    <section className="tg-content-card">
      <div className="form-heading"><span className="step-number">05</span><span>Hotel Search</span></div>
      <form className="hotel-search-grid" onSubmit={handleSearch}>
        <label className="field tg-field"><span>City</span><input name="city" value={filters.city} onChange={update} placeholder="e.g. Jaipur" /></label>
        <label className="field tg-field"><span>Check-in</span><input type="date" name="checkIn" value={filters.checkIn} onChange={update} /></label>
        <label className="field tg-field"><span>Check-out</span><input type="date" name="checkOut" value={filters.checkOut} onChange={update} min={filters.checkIn || undefined} /></label>
        <label className="field tg-field"><span>Adults</span><input type="number" name="adults" min="1" max="50" value={filters.adults} onChange={update} /></label>
        <label className="field tg-field"><span>Rooms</span><input type="number" name="rooms" min="1" max="20" value={filters.rooms} onChange={update} /></label>
        <button className="submit-button" type="submit" disabled={isSearching}>{isSearching ? 'Searching...' : 'Search Hotels'}</button>
      </form>
      {error && <p className="form-message error-message" role="alert">{error}</p>}
      {message && <p className="form-message" role="status">{message}</p>}
      <div className="hotel-card-grid">
        {hotels.map((hotel) => (
          <article className="hotel-card" key={hotel.id}>
            <div className="hotel-card-head">
              <div><span className="hotel-category">{hotel.category} · {hotel.starRating} star</span><h3>{hotel.name}</h3><p>{hotel.city}</p></div>
              <strong>{hotel.averageRating} ★</strong>
            </div>
            <p className="hotel-description">{hotel.description}</p>
            <div className="hotel-amenities">
              {hotel.freeWifi && <span>Wi-Fi</span>}
              {hotel.parking && <span>Parking</span>}
              {hotel.breakfastIncluded && <span>Breakfast</span>}
              {hotel.airConditioning && <span>Air conditioning</span>}
            </div>
            <div className="room-list">
              {hotel.rooms.map((room) => (
                <div className="room-row" key={room.id}>
                  <div><strong>{room.name}</strong><span>{room.roomType} · up to {room.maxAdults} adults</span></div>
                  <div><strong>₹{room.pricePerNight}</strong><span>per night</span></div>
                  <button type="button" onClick={() => handleBook(hotel, room)}>Book</button>
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
