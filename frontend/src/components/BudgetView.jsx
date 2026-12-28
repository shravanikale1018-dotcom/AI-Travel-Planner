import { useEffect, useState } from 'react'
import { addTripExpense, deleteTripExpense, getBudgetSummary, getTripExpenses } from '../tripApi'

export function BudgetView({ trips }) {
  const [tripId, setTripId] = useState(trips[0]?.id || '')
  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState(null)
  const [form, setForm] = useState({ category: 'MISC', description: '', amount: '' })
  const [error, setError] = useState('')

  async function load(id) {
    if (!id) return
    try {
      const [expenseList, budget] = await Promise.all([getTripExpenses(id), getBudgetSummary(id)])
      setExpenses(expenseList)
      setSummary(budget)
      setError('')
    } catch (loadError) {
      setError(loadError.message)
    }
  }

  useEffect(() => { load(tripId) }, [tripId])

  async function submit(event) {
    event.preventDefault()
    try {
      await addTripExpense(tripId, { ...form, amount: Number(form.amount) })
      setForm({ category: 'MISC', description: '', amount: '' })
      await load(tripId)
    } catch (addError) {
      setError(addError.message)
    }
  }

  async function handleDelete(id) {
    await deleteTripExpense(tripId, id)
    await load(tripId)
  }

  return (
    <section className="tg-content-card">
      <div className="form-heading"><span className="step-number">07</span><span>Trip Budget</span></div>
      {trips.length === 0 ? <p className="empty-state">Create a trip before tracking expenses.</p> : (
        <>
          <label className="field tg-field"><span>Select trip</span><select value={tripId} onChange={(event) => setTripId(event.target.value)}>{trips.map((trip) => <option key={trip.id} value={trip.id}>{trip.destination}</option>)}</select></label>
          {summary && <div className="budget-summary"><div><span>Budget</span><strong>₹{summary.budget}</strong></div><div><span>Spent</span><strong>₹{summary.spent}</strong></div><div><span>Remaining</span><strong className={summary.remaining < 0 ? 'over-budget' : ''}>₹{summary.remaining}</strong></div></div>}
          {error && <p className="form-message error-message" role="alert">{error}</p>}
          <form className="expense-form" onSubmit={submit}>
            <label className="field tg-field"><span>Category</span><select value={form.category} onChange={(event) => setForm((current) => ({ ...current, category: event.target.value }))}><option>TRANSPORT</option><option>ACCOMMODATION</option><option>FOOD</option><option>ATTRACTION</option><option>MISC</option></select></label>
            <label className="field tg-field"><span>Description</span><input value={form.description} onChange={(event) => setForm((current) => ({ ...current, description: event.target.value }))} maxLength={160} required /></label>
            <label className="field tg-field"><span>Amount</span><input type="number" min="0.01" step="0.01" value={form.amount} onChange={(event) => setForm((current) => ({ ...current, amount: event.target.value }))} required /></label>
            <button className="submit-button" type="submit">Add expense</button>
          </form>
          <div className="expense-list">{expenses.map((expense) => <article key={expense.id}><div><strong>{expense.category}</strong><p>{expense.description}</p></div><strong>₹{expense.amount}</strong><button type="button" onClick={() => handleDelete(expense.id)}>Delete</button></article>)}</div>
        </>
      )}
    </section>
  )
}
