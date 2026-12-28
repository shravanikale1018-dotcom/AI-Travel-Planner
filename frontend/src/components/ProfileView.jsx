import { useState } from 'react'
import { updateProfile } from '../tripApi'

export function ProfileView({ user, onUpdated }) {
  const [displayName, setDisplayName] = useState(user?.displayName || '')
  const [phone, setPhone] = useState(user?.phone || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  async function handleSubmit(event) {
    event.preventDefault()
    try {
      const updated = await updateProfile({ displayName, phone })
      setMessage('Profile updated.')
      setError('')
      onUpdated(updated)
    } catch (updateError) {
      setError(updateError.message)
    }
  }

  return (
    <section className="tg-content-card profile-card">
      <div className="form-heading"><span className="step-number">08</span><span>My Profile</span></div>
      <p className="profile-email">{user?.email}</p>
      <form className="expense-form" onSubmit={handleSubmit}>
        <label className="field tg-field"><span>Display name</span><input value={displayName} onChange={(event) => setDisplayName(event.target.value)} maxLength={80} /></label>
        <label className="field tg-field"><span>Phone</span><input value={phone} onChange={(event) => setPhone(event.target.value)} maxLength={30} /></label>
        {error && <p className="form-message error-message" role="alert">{error}</p>}
        {message && <p className="form-message" role="status">{message}</p>}
        <button className="submit-button" type="submit">Save profile</button>
      </form>
    </section>
  )
}
