import { useState } from 'react'

const initialForm = {
  destination: '',
  startDate: '',
  endDate: '',
  budget: '',
  numberOfTravelers: '1',
  preferences: '',
  language: 'English',
}

export function TripForm({ onSubmit }) {
  const [form, setForm] = useState(initialForm)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [formError, setFormError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm((currentForm) => ({ ...currentForm, [name]: value }))
    setFormError('')
    setSuccessMessage('')
  }

  function validateForm() {
    if (!form.destination.trim()) return 'Enter a destination to get started.'
    if (!form.startDate || !form.endDate) return 'Choose both your start and end dates.'
    if (form.endDate < form.startDate) return 'Your return date must be after your departure date.'
    if (form.budget === '' || !Number.isFinite(Number(form.budget)) || Number(form.budget) < 0) {
      return 'Enter a budget of zero or more.'
    }
    if (!Number.isInteger(Number(form.numberOfTravelers)) || Number(form.numberOfTravelers) < 1) {
      return 'At least one traveller is required.'
    }
    return ''
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSuccessMessage('')
    const validationMessage = validateForm()
    if (validationMessage) {
      setFormError(validationMessage)
      return
    }

    setIsSubmitting(true)
    setFormError('')
    try {
      const trip = {
        ...form,
        destination: form.destination.trim(),
        budget: Number(form.budget),
        numberOfTravelers: Number(form.numberOfTravelers),
      }
      await onSubmit(trip)
      setSuccessMessage('Your trip has been saved to My Trips.')
      setForm(initialForm)
    } catch (error) {
      setFormError(error.message)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <section className="form-layout" aria-labelledby="trip-form-title">
      <div className="form-context">
        <div className="form-context-icon" aria-hidden="true">✦</div>
        <p className="eyebrow">TRIP DETAILS</p>
        <h2 id="trip-form-title">The first page<br />of your journey.</h2>
        <p>Save your destination, dates, budget, and travel preferences together.</p>
        <div className="form-context-footnote"><span /> Your information is saved to your trip collection.</div>
      </div>

      <form className="trip-form" onSubmit={handleSubmit} noValidate>
        <div className="form-heading"><span className="step-number">01</span><span>Trip essentials</span></div>
        <label className="field field-wide">
          <span>Where are you headed?</span>
          <input name="destination" value={form.destination} onChange={handleChange} placeholder="e.g. Kyoto, Japan" autoComplete="off" />
        </label>
        <div className="field-row">
          <label className="field">
            <span>Departure</span>
            <input type="date" name="startDate" value={form.startDate} onChange={handleChange} />
          </label>
          <label className="field">
            <span>Return</span>
            <input type="date" name="endDate" value={form.endDate} onChange={handleChange} min={form.startDate || undefined} />
          </label>
        </div>
        <div className="field-row field-row-three">
          <label className="field">
            <span>Total budget <small>INR</small></span>
            <input type="number" name="budget" value={form.budget} onChange={handleChange} placeholder="25,000" min="0" step="100" />
          </label>
          <label className="field">
            <span>Travellers</span>
            <input type="number" name="numberOfTravelers" value={form.numberOfTravelers} onChange={handleChange} min="1" step="1" />
          </label>
          <label className="field">
            <span>Plan in</span>
            <select name="language" value={form.language} onChange={handleChange}>
              <option>English</option>
              <option>Hindi</option>
              <option>Marathi</option>
            </select>
          </label>
        </div>
        <label className="field field-wide">
          <span>What are you drawn to?</span>
          <input name="preferences" value={form.preferences} onChange={handleChange} placeholder="Nature, local food, slow mornings..." />
        </label>
        {formError && <p className="form-message error-message" role="alert">{formError}</p>}
        {successMessage && <p className="form-message success-message" role="status">{successMessage}</p>}
        <button className="submit-button" type="submit" disabled={isSubmitting}>
          {isSubmitting ? <><span className="spinner" /> Saving your trip...</> : <>Plan My Trip <span aria-hidden="true">↗</span></>}
        </button>
        <p className="form-note">Your trip details are saved securely with your existing planner.</p>
      </form>
    </section>
  )
}