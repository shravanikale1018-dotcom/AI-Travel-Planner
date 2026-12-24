/**
 * Regression tests for Udaipur multi-agent response parsing, normalization,
 * specialist output recovery, deterministic budget tool mapping, and
 * Markdown-fenced / double-encoded JSON handling.
 *
 * Run from `frontend/` directory:
 *   node scripts/verify-results-parsing.mjs
 */

import assert from 'node:assert/strict'
import { tryParseStructuredJson } from '../src/agentic/browserRuntime.js'
import {
  buildPlanRequestPayload,
  formatCurrencyAmount,
  normalizeTravelPlan,
} from '../src/tripgenieHelpers.js'

let passed = 0
function test(name, fn) {
  fn()
  passed += 1
  console.log(`PASS  ${name}`)
}

const sampleUdaipurDestinations = {
  primaryDestination: 'Udaipur',
  recommendations: [
    {
      name: 'Udaipur',
      countryOrRegion: 'Rajasthan, India',
      whyItFits: 'Matches heritage palaces, lakes, and relaxed evening strolls within budget.',
      bestTimeNote: 'October to March for pleasant weather.',
      topAttractions: ['City Palace', 'Lake Pichola', 'Jag Mandir', 'Saheliyon-ki-Bari'],
      suggestedActivities: ['Sunset boat ride', 'Old City heritage walk', 'Folk dance show at Bagore Ki Haveli'],
      budgetFit: 'Comfortable mid-range budget fit.',
    },
  ],
}

const sampleUdaipurItinerary = {
  destination: 'Udaipur',
  totalDays: 4,
  days: [
    {
      dayNumber: 1,
      date: '2027-04-10',
      theme: 'Arrival & Lake Pichola',
      areaFocus: 'Old City',
      activities: [
        {
          timeSlot: 'Afternoon (14:00 - 16:30)',
          title: 'City Palace Complex',
          duration: '2.5 hours',
          details: 'Explore courtyards and museum wings.',
          transportNote: 'Walk or auto-rickshaw from Old City stay.',
        },
      ],
      mealSuggestion: 'Rooftop dinner overlooking Lake Pichola.',
    },
    {
      dayNumber: 2,
      date: '2027-04-11',
      theme: 'Temples & Gardens',
      areaFocus: 'North Udaipur',
      activities: [{ timeSlot: 'Morning', title: 'Saheliyon-ki-Bari', duration: '1.5 hours' }],
      mealSuggestion: 'Traditional Rajasthani thali.',
    },
    {
      dayNumber: 3,
      date: '2027-04-12',
      theme: 'Monsoon Palace Views',
      areaFocus: 'Sajjangarh',
      activities: [{ timeSlot: 'Evening', title: 'Sajjangarh Sunset Point', duration: '2 hours' }],
      mealSuggestion: 'Local street snacks near Fateh Sagar.',
    },
    {
      dayNumber: 4,
      date: '2027-04-13',
      theme: 'Local Markets & Departure',
      areaFocus: 'Hathi Pol',
      activities: [{ timeSlot: 'Morning', title: 'Miniature Art Souvenir Walk', duration: '1.5 hours' }],
      mealSuggestion: 'Light café brunch.',
    },
  ],
}

const sampleBudgetToolOutput = {
  currency: 'INR',
  days: 4,
  nights: 3,
  travelers: 2,
  rooms: 1,
  userBudget: 35000,
  transportTotal: 6000,
  accommodationTotal: 10500,
  foodTotal: 4800,
  activitiesTotal: 3200,
  localTransitTotal: 1600,
  subtotal: 26100,
  contingencyPercent: 10,
  contingencyTotal: 2610,
  estimatedTotal: 28710,
  perPersonEstimate: 14355,
  difference: 6290,
  withinBudget: true,
  budgetStatus: 'WITHIN_BUDGET',
  estimateNotice: 'Planning estimates computed deterministically from category inputs.',
}

const sampleHotelLinksToolOutput = {
  isLiveVerified: false,
  verificationNotice: 'Unverified public search links — check live rates before booking.',
  searchLinks: [
    {
      provider: 'Booking.com (Search)',
      url: 'https://www.booking.com/searchresults.html?ss=Udaipur',
      isBookingConfirmed: false,
    },
  ],
}

test('1. tryParseStructuredJson handles object, raw JSON, double-encoded JSON, fenced JSON, and prose with braces', () => {
  const base = { summary: 'Udaipur plan', destinations: [sampleUdaipurDestinations] }
  assert.deepEqual(tryParseStructuredJson(base), base)
  assert.deepEqual(tryParseStructuredJson(JSON.stringify(base)), base)
  assert.deepEqual(tryParseStructuredJson(JSON.stringify(JSON.stringify(base))), base)
  assert.deepEqual(
    tryParseStructuredJson(`Here is your plan (note {estimate}):\n\`\`\`json\n${JSON.stringify(base)}\n\`\`\`\nEnjoy!`),
    base,
  )
  assert.deepEqual(
    tryParseStructuredJson(`Summary follows.\n${JSON.stringify(base)}\nSafe travels {friend}!`),
    base,
  )
})

test('2. normalizeTravelPlan unwraps nested specialist-shaped destinations and 4-day itinerary', () => {
  const runResult = {
    networkId: 'tripgenie',
    frontAgent: 'travel_coordinator',
    structuredOutput: {
      summary: '4-day Udaipur heritage trip.',
      destinations: sampleUdaipurDestinations, // OBJECT instead of array!
      itinerary: sampleUdaipurItinerary,       // OBJECT instead of array!
      hotels: {
        verificationNotice: 'Unverified suggestions',
        recommendations: [
          {
            nameOrCategory: 'Old City Boutique Haveli',
            neighborhood: 'Lal Ghat',
            whySuitable: 'Walkable to Lake Pichola and City Palace.',
            isLiveVerified: true, // MUST be forced false!
          },
        ],
      },
      budgetBreakdown: sampleBudgetToolOutput,
      savingsSuggestions: ['Travel off-peak'],
      travelTips: ['Carry sunscreen'],
    },
    toolOutputs: {
      calculate_budget_breakdown: sampleBudgetToolOutput,
      build_hotel_search_links: sampleHotelLinksToolOutput,
    },
  }

  const normalized = normalizeTravelPlan(runResult, 'INR')
  assert.equal(normalized.primaryDestination, 'Udaipur')
  assert.equal(normalized.destinations.length, 1)
  assert.equal(normalized.destinations[0].countryOrRegion, 'Rajasthan, India')
  assert.equal(normalized.destinations[0].topAttractions.length, 4)
  assert.equal(normalized.destinations[0].suggestedActivities.length, 3)
  assert.equal(normalized.destinations[0].budgetFit, 'Comfortable mid-range budget fit.')
  assert.equal(normalized.itinerary.length, 4) // All 4 days rendered dynamically
  assert.equal(normalized.itinerary[3].dayNumber, 4)
  assert.equal(normalized.hotels.length, 1)
  assert.equal(normalized.hotels[0].isLiveVerified, false)
  assert.equal(normalized.hotelSearchLinks.length, 1)
  assert.equal(normalized.budgetBreakdown.estimatedTotal, 28710)
  assert.equal(normalized.budgetBreakdown.perPersonEstimate, 14355)
  assert.equal(normalized.budgetBreakdown.difference, 6290)
  assert.equal(normalized.budgetBreakdown.withinBudget, true)
})

test('3. normalizeTravelPlan parses rawOutput JSON wrapped in Markdown fences when structuredOutput is null', () => {
  const raw = `Final coordinator response:\n\`\`\`json\n${JSON.stringify({
    summary: 'Fenced Udaipur plan',
    destinations: [sampleUdaipurDestinations],
    itinerary: sampleUdaipurItinerary.days,
    budgetBreakdown: { estimated_total: 28710, per_person_estimate: 14355, transport_total: 6000 },
  })}\n\`\`\``

  const normalized = normalizeTravelPlan({ rawOutput: raw, structuredOutput: null }, 'INR')
  assert.equal(normalized.destinations.length, 1)
  assert.equal(normalized.itinerary.length, 4)
  assert.equal(normalized.budgetBreakdown.estimatedTotal, 28710)
  assert.equal(normalized.budgetBreakdown.transportTotal, 6000)
})

test('4. Incomplete coordinator falls back to specialistOutputs and deterministic calculate_budget_breakdown tool', () => {
  const runResult = {
    networkId: 'tripgenie',
    frontAgent: 'travel_coordinator',
    rawOutput: 'Coordinator finished with truncated text...',
    structuredOutput: null,
    specialistOutputs: {
      destination_discovery: { structured: sampleUdaipurDestinations },
      itinerary_planner: { structured: sampleUdaipurItinerary },
      budget_optimizer: { structured: { savingsSuggestions: ['Use shared auto'] } },
      travel_assistant: { structured: { travelTips: ['Hydrate well'] } },
    },
    toolOutputs: {
      calculate_budget_breakdown: sampleBudgetToolOutput,
      build_hotel_search_links: sampleHotelLinksToolOutput,
    },
  }

  const normalized = normalizeTravelPlan(runResult, 'INR')
  assert.equal(normalized.sources.destinations, 'specialist:destination_discovery')
  assert.equal(normalized.sources.itinerary, 'specialist:itinerary_planner')
  assert.equal(normalized.sources.budget, 'tool:calculate_budget_breakdown')
  assert.equal(normalized.destinations[0].name, 'Udaipur')
  assert.equal(normalized.itinerary.length, 4)
  assert.equal(normalized.budgetBreakdown.estimatedTotal, 28710)
  assert.equal(normalized.budgetBreakdown.accommodationTotal, 10500)
  assert.deepEqual(normalized.savingsSuggestions, ['Use shared auto'])
  assert.deepEqual(normalized.travelTips, ['Hydrate well'])
  assert.equal(normalized.hotelSearchLinks.length, 1)

  const planPayload = buildPlanRequestPayload(runResult, 9)
  assert.equal(planPayload.liveHotelVerified, false)
  assert.equal(JSON.parse(planPayload.itineraryJson).length, 4)
  assert.equal(JSON.parse(planPayload.budgetJson).estimatedTotal, 28710)
})

test('5. Missing budget fields remain null and format as "Not provided" (never fabricated)', () => {
  const normalized = normalizeTravelPlan({
    structuredOutput: { summary: 'No budget returned', destinations: [], itinerary: [] },
  })
  assert.equal(normalized.budgetBreakdown, null)
  assert.equal(formatCurrencyAmount(null, 'INR'), 'Not provided')
  assert.equal(formatCurrencyAmount(undefined, 'INR'), 'Not provided')
})

console.log(`\nALL ${passed} RESULTS PARSING REGRESSION CHECKS PASSED.`)
