import { describe, expect, it } from 'vitest'
import { calculateTripDuration } from './agentic/tools'
import { validatePlannerForm } from './tripgenieHelpers'

describe('TripGenie planner helpers', () => {
  it('calculates inclusive trip duration', () => {
    expect(calculateTripDuration({
      startDate: '2026-01-10',
      endDate: '2026-01-12',
    })).toEqual(expect.objectContaining({
      nights: 2,
      days: 3,
    }))
  })

  it('rejects invalid planner form', () => {
    const result = validatePlannerForm({
      origin: '',
      destination: '',
      startDate: '',
      endDate: '',
      adults: 0,
      rooms: 0,
      budget: 0,
    })
    expect(result.valid).toBe(false)
  })
})
