import { useState } from 'react'
import {
  SUPPORTED_CURRENCIES,
  SUPPORTED_LANGUAGES,
  TRAVEL_STYLES,
  validatePlannerForm,
} from '../tripgenieHelpers'

const DEFAULT_FORM = {
  origin: '',
  destination: '',
  startDate: '',
  endDate: '',
  adults: 2,
  children: 0,
  rooms: 1,
  budget: '',
  currency: 'INR',
  language: 'English',
  interests: '',
  travelStyle: 'Couple',
  accommodationPreferences: '',
  additionalRequirements: '',
}

export function SmartPlannerForm({
  isRunning,
  llmConfigured,
  onGenerate,
  onOpenSettings,
  initialValues = null,
}) {
  const [form, setForm] = useState(() => ({ ...DEFAULT_FORM, ...(initialValues || {}) }))
  const [fieldErrors, setFieldErrors] = useState({})
  const [formError, setFormError] = useState('')

  function handleChange(event) {
    const { name, value } = event.target
    setForm((prev) => ({ ...prev, [name]: value }))
    setFieldErrors((prev) => ({ ...prev, [name]: '' }))
    setFormError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    const check = validatePlannerForm(form)
    if (!check.valid) {
      setFieldErrors(check.errors)
      setFormError('Please fix the highlighted fields before generating your travel plan.')
      return
    }
    setFieldErrors({})
    setFormError('')
    onGenerate(form)
  }

  const totalTravellers = Math.max(0, Number(form.adults) || 0) + Math.max(0, Number(form.children) || 0)

  return (
    <form className="tg-form-card" onSubmit={handleSubmit} noValidate aria-label="Smart Travel Planner">
      <div className="form-heading" style={{ marginBottom: 16 }}>
        <span className="step-number">01</span>
        <span>Trip Requirements</span>
      </div>

      {!llmConfigured && (
        <div className="tg-inline-banner" role="status">
          <span>
            <strong>LLM not configured:</strong> Add your own OpenAI-compatible API endpoint, model, and key (stored locally in your browser only) to run live agents.
          </span>
          <button className="tg-link-btn" type="button" onClick={onOpenSettings}>
            Open LLM Settings
          </button>
        </div>
      )}

      <div className="tg-field-grid-2">
        <label className="field tg-field">
          <span>Starting location *</span>
          <input
            name="origin"
            value={form.origin}
            onChange={handleChange}
            placeholder="e.g. Pune, India"
            maxLength={120}
          />
          {fieldErrors.origin && <small style={{ color: '#9c3f31' }}>{fieldErrors.origin}</small>}
        </label>
        <label className="field tg-field">
          <span>Destination *</span>
          <input
            name="destination"
            value={form.destination}
            onChange={handleChange}
            placeholder="e.g. Udaipur, Rajasthan"
            maxLength={160}
          />
          {fieldErrors.destination && <small style={{ color: '#9c3f31' }}>{fieldErrors.destination}</small>}
        </label>
      </div>

      <div className="tg-field-grid-2">
        <label className="field tg-field">
          <span>Departure date *</span>
          <input type="date" name="startDate" value={form.startDate} onChange={handleChange} />
          {fieldErrors.startDate && <small style={{ color: '#9c3f31' }}>{fieldErrors.startDate}</small>}
        </label>
        <label className="field tg-field">
          <span>Return date *</span>
          <input
            type="date"
            name="endDate"
            value={form.endDate}
            onChange={handleChange}
            min={form.startDate || undefined}
          />
          {fieldErrors.endDate && <small style={{ color: '#9c3f31' }}>{fieldErrors.endDate}</small>}
        </label>
      </div>

      <div className="tg-field-grid-4">
        <label className="field tg-field">
          <span>Adults *</span>
          <input type="number" name="adults" min="1" max="50" step="1" value={form.adults} onChange={handleChange} />
          {fieldErrors.adults && <small style={{ color: '#9c3f31' }}>{fieldErrors.adults}</small>}
        </label>
        <label className="field tg-field">
          <span>Children</span>
          <input type="number" name="children" min="0" max="49" step="1" value={form.children} onChange={handleChange} />
          {fieldErrors.children && <small style={{ color: '#9c3f31' }}>{fieldErrors.children}</small>}
        </label>
        <label className="field tg-field">
          <span>Rooms *</span>
          <input type="number" name="rooms" min="1" max="20" step="1" value={form.rooms} onChange={handleChange} />
          {fieldErrors.rooms && <small style={{ color: '#9c3f31' }}>{fieldErrors.rooms}</small>}
        </label>
        <div className="field tg-field">
          <span>Total travellers</span>
          <input value={totalTravellers} readOnly aria-label="Total travellers" />
        </div>
      </div>

      <div className="tg-field-grid-3">
        <label className="field tg-field">
          <span>Total budget *</span>
          <input
            type="number"
            name="budget"
            min="1"
            step="100"
            value={form.budget}
            onChange={handleChange}
            placeholder="e.g. 30000"
          />
          {fieldErrors.budget && <small style={{ color: '#9c3f31' }}>{fieldErrors.budget}</small>}
        </label>
        <label className="field tg-field">
          <span>Currency</span>
          <select name="currency" value={form.currency} onChange={handleChange}>
            {SUPPORTED_CURRENCIES.map((code) => <option key={code} value={code}>{code}</option>)}
          </select>
        </label>
        <label className="field tg-field">
          <span>Preferred language</span>
          <select name="language" value={form.language} onChange={handleChange}>
            {SUPPORTED_LANGUAGES.map((lang) => <option key={lang} value={lang}>{lang}</option>)}
          </select>
        </label>
      </div>

      <div className="tg-field-grid-2">
        <label className="field tg-field">
          <span>Travel style</span>
          <select name="travelStyle" value={form.travelStyle} onChange={handleChange}>
            {TRAVEL_STYLES.map((style) => <option key={style} value={style}>{style}</option>)}
          </select>
        </label>
        <label className="field tg-field">
          <span>Accommodation preferences</span>
          <input
            name="accommodationPreferences"
            value={form.accommodationPreferences}
            onChange={handleChange}
            placeholder="e.g. Boutique hotel, near city centre, breakfast"
            maxLength={500}
          />
        </label>
      </div>

      <label className="field tg-field field-wide">
        <span>Travel interests</span>
        <input
          name="interests"
          value={form.interests}
          onChange={handleChange}
          placeholder="e.g. Heritage forts, street food, photography, lakes"
          maxLength={400}
        />
      </label>

      <label className="field tg-field field-wide">
        <span>Additional requirements</span>
        <textarea
          name="additionalRequirements"
          value={form.additionalRequirements}
          onChange={handleChange}
          placeholder="Dietary needs, mobility notes, arrival timing, must-visit stops..."
          maxLength={500}
        />
      </label>

      {formError && <p className="form-message error-message" role="alert">{formError}</p>}

      <button className="submit-button" type="submit" disabled={isRunning}>
        {isRunning ? (
          <>
            <span className="spinner" /> Coordinating 6 AI Agents...
          </>
        ) : (
          <>
            Generate My Travel Plan <span aria-hidden="true">↗</span>
          </>
        )}
      </button>
      <p className="form-note">
        Submits directly to your browser-side Open Agentic Web runtime using Phase 2 Trip DTO fields. Hotel links remain unverified search URLs.
      </p>
    </form>
  )
}
