/**
 * Phase 3 Frontend Helpers & DTO Compatibility Verification
 *
 * Run from `frontend/` directory:
 *   node scripts/verify-phase3.mjs
 */

import assert from 'node:assert/strict'
import {
  applyRuntimeEventToAgentStates,
  buildAgentInitialStates,
  buildAgentLogPayload,
  buildCoordinatorInput,
  buildPlanRequestPayload,
  buildTripRequestPayload,
  formatCurrencyAmount,
  validatePlannerForm,
} from '../src/tripgenieHelpers.js'

let passed = 0
function test(name, fn) {
  fn()
  passed += 1
  console.log(`PASS  ${name}`)
}

const sampleForm = {
  origin: 'Pune',
  destination: 'Udaipur',
  startDate: '2027-04-10',
  endDate: '2027-04-14',
  adults: 2,
  children: 1,
  rooms: 1,
  budget: '35000',
  currency: 'inr',
  language: 'English',
  interests: 'Lakes, heritage palaces',
  travelStyle: 'Family',
  accommodationPreferences: 'Quiet boutique hotel',
  additionalRequirements: 'Vegetarian meals preferred',
}

test('1. validatePlannerForm approves valid inputs and computes totalTravelers', () => {
  const result = validatePlannerForm(sampleForm)
  assert.equal(result.valid, true)
  assert.equal(result.totalTravelers, 3)
})

test('2. validatePlannerForm catches reversed dates, non-positive budget, and missing origin', () => {
  const result = validatePlannerForm({
    ...sampleForm,
    origin: '',
    endDate: '2027-04-08',
    budget: '0',
    adults: 0,
    rooms: 0,
  })
  assert.equal(result.valid, false)
  assert.ok(result.errors.origin)
  assert.ok(result.errors.endDate)
  assert.ok(result.errors.budget)
  assert.ok(result.errors.adults)
  assert.ok(result.errors.rooms)
})

test('3. buildTripRequestPayload matches Phase 2 TripRequestDTO fields exactly', () => {
  const dto = buildTripRequestPayload(sampleForm)
  const expectedKeys = [
    'origin',
    'destination',
    'startDate',
    'endDate',
    'budget',
    'currency',
    'numberOfTravelers',
    'rooms',
    'preferences',
    'travelStyle',
    'accommodationPreferences',
    'language',
  ]
  assert.deepEqual(Object.keys(dto).sort(), expectedKeys.sort())
  assert.equal(dto.currency, 'INR')
  assert.equal(dto.numberOfTravelers, 3)
  assert.equal(dto.budget, 35000)
  assert.equal(dto.travelStyle, 'Family')
  assert.ok(dto.preferences.includes('2 adult(s), 1 child(ren)'))
})

test('4. buildPlanRequestPayload enforces liveHotelVerified=false and exact DTO shape', () => {
  const fakeRun = {
    runId: 'run_123',
    networkId: 'tripgenie',
    frontAgent: 'travel_coordinator',
    rawOutput: '{"summary":"Test plan"}',
    structuredOutput: {
      summary: 'Test plan',
      destinations: [{ name: 'Udaipur' }],
      itinerary: [{ dayNumber: 1, theme: 'Palaces' }],
      hotels: [],
      budgetBreakdown: { estimatedTotal: 31000, currency: 'INR' },
      savingsSuggestions: ['Walk Old City'],
      travelTips: ['Carry sunscreen'],
    },
  }
  const dto = buildPlanRequestPayload(fakeRun, 42)
  assert.equal(dto.tripId, 42)
  assert.equal(dto.liveHotelVerified, false)
  assert.equal(dto.networkId, 'tripgenie')
  assert.equal(JSON.parse(dto.destinationsJson)[0].name, 'Udaipur')
})

test('5. buildAgentLogPayload maps runtime metrics cleanly', () => {
  const dto = buildAgentLogPayload(
    {
      runId: 'run_abc',
      networkId: 'tripgenie',
      frontAgent: 'travel_coordinator',
      status: 'completed',
      metrics: { agentCalls: 6, toolCalls: 4, delegations: 5, peerCalls: 0, llmCalls: 7, durationMs: 2500 },
      events: [{ type: 'run_completed' }],
    },
    'Pune -> Udaipur',
    10,
    20,
  )
  assert.equal(dto.tripId, 10)
  assert.equal(dto.planId, 20)
  assert.equal(dto.agentCalls, 6)
  assert.equal(dto.delegations, 5)
  assert.equal(dto.status, 'completed')
})

test('6. applyRuntimeEventToAgentStates tracks real runtime events accurately', () => {
  let states = buildAgentInitialStates([
    { name: 'travel_coordinator', displayName: 'Coordinator', role: 'front_agent' },
    { name: 'budget_optimizer', displayName: 'Budget', role: 'specialist' },
  ])
  assert.equal(states[0].status, 'waiting')

  states = applyRuntimeEventToAgentStates(states, { type: 'agent_started', agent: 'travel_coordinator', depth: 0 })
  assert.equal(states[0].status, 'running')

  states = applyRuntimeEventToAgentStates(states, { type: 'delegation', from: 'travel_coordinator', to: 'budget_optimizer' })
  assert.deepEqual(states[0].delegationsTo, ['budget_optimizer'])
  assert.deepEqual(states[1].delegationsFrom, ['travel_coordinator'])

  states = applyRuntimeEventToAgentStates(states, { type: 'tool_started', agent: 'budget_optimizer', tool: 'calculate_budget_breakdown' })
  assert.deepEqual(states[1].activeTools, ['calculate_budget_breakdown'])

  states = applyRuntimeEventToAgentStates(states, { type: 'agent_completed', agent: 'budget_optimizer', durationMs: 120 })
  assert.equal(states[1].status, 'completed')
  assert.equal(states[1].durationMs, 120)

  states = applyRuntimeEventToAgentStates(states, { type: 'agent_failed', agent: 'travel_coordinator', error: 'Timeout' })
  assert.equal(states[0].status, 'failed')
  assert.equal(states[0].error, 'Timeout')
})

test('7. buildCoordinatorInput and formatCurrencyAmount work as expected', () => {
  const input = buildCoordinatorInput(sampleForm, { days: 5, nights: 4 })
  assert.equal(input.travelers, 3)
  assert.ok(input.query.includes('Udaipur'))
  assert.ok(formatCurrencyAmount(35000, 'INR').includes('35,000'))
})

console.log(`\nALL ${passed} PHASE 3 CHECKS PASSED.`)
