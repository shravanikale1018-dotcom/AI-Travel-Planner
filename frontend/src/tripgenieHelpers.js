/**
 * Shared pure helpers for TripGenie AI Phase 3.
 * Maps UI forms directly to Phase 2 backend DTOs and maps live Phase 1
 * browser runtime events to agent execution state cards.
 */

import { tryParseStructuredJson } from './agentic/browserRuntime.js'

export const SUPPORTED_CURRENCIES = ['INR', 'USD', 'EUR', 'GBP', 'JPY', 'AED', 'SGD']
export const TRAVEL_STYLES = ['Solo', 'Family', 'Friends', 'Couple', 'Business']
export const SUPPORTED_LANGUAGES = ['English', 'Hindi', 'Marathi']

export function formatCurrencyAmount(amount, currency = 'INR') {
  if (amount === null || amount === undefined || amount === '') return 'Not provided'
  const numeric = Number(amount)
  if (!Number.isFinite(numeric)) return 'Not provided'
  const code = String(currency || 'INR').toUpperCase()
  try {
    return new Intl.NumberFormat(code === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency: code,
      maximumFractionDigits: 0,
    }).format(numeric)
  } catch {
    return `${code} ${Math.round(numeric).toLocaleString()}`
  }
}

function toFiniteNumber(value) {
  if (value === null || value === undefined || value === '' || typeof value === 'boolean') return null
  if (typeof value === 'number') return Number.isFinite(value) ? value : null
  if (typeof value === 'string') {
    const cleaned = value.replace(/[,\s]/g, '').replace(/^[^0-9.-]+/, '')
    if (!cleaned) return null
    const parsed = Number(cleaned)
    return Number.isFinite(parsed) ? parsed : null
  }
  return null
}

function toStringArray(value) {
  if (!Array.isArray(value)) {
    if (typeof value === 'string' && value.trim()) return [value.trim()]
    return []
  }
  return value
    .map((item) => {
      if (typeof item === 'string') return item.trim()
      if (item && typeof item === 'object') {
        return String(item.name || item.title || item.label || item.text || '').trim()
      }
      return ''
    })
    .filter(Boolean)
}

function parseObject(candidate) {
  if (!candidate) return null
  if (typeof candidate === 'string') return tryParseStructuredJson(candidate)
  if (typeof candidate === 'object' && !Array.isArray(candidate)) return candidate
  return null
}

function unwrapRootObject(obj) {
  if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return null
  const wrapperKeys = ['travelPlan', 'travel_plan', 'plan', 'result', 'data', 'output']
  for (const key of wrapperKeys) {
    const candidate = parseObject(obj[key])
    if (
      candidate
      && (candidate.destinations !== undefined
        || candidate.itinerary !== undefined
        || candidate.budgetBreakdown !== undefined
        || candidate.budget_breakdown !== undefined
        || candidate.recommendations !== undefined
        || candidate.days !== undefined)
    ) {
      const merged = { ...candidate }
      for (const [entryKey, entryVal] of Object.entries(obj)) {
        if (entryVal !== null && entryVal !== undefined) {
          merged[entryKey] = entryVal
        }
      }
      return merged
    }
  }
  return obj
}

function normalizeDestinationItem(item, fallbackName = '') {
  if (typeof item === 'string') {
    return item.trim()
      ? {
          name: item.trim(),
          countryOrRegion: '',
          whyItFits: '',
          bestTimeNote: '',
          topAttractions: [],
          suggestedActivities: [],
          budgetFit: '',
        }
      : null
  }
  if (!item || typeof item !== 'object') return null

  const name = String(item.name || item.destination || item.primaryDestination || fallbackName || '').trim()
  const countryOrRegion = String(item.countryOrRegion || item.country_or_region || item.region || item.country || '').trim()
  const whyItFits = String(item.whyItFits || item.why_it_fits || item.description || item.reason || item.rationale || '').trim()
  const bestTimeNote = String(item.bestTimeNote || item.best_time_note || item.bestTimeToVisit || item.bestTime || item.seasonality || '').trim()
  const topAttractions = toStringArray(item.topAttractions || item.top_attractions || item.attractions)
  const suggestedActivities = toStringArray(item.suggestedActivities || item.suggested_activities || item.activities)
  const budgetFit = String(item.budgetFit || item.budget_fit || '').trim()

  if (!name && !whyItFits && topAttractions.length === 0 && suggestedActivities.length === 0) {
    return null
  }

  return {
    name: name || 'Recommended destination',
    countryOrRegion,
    whyItFits,
    bestTimeNote,
    topAttractions,
    suggestedActivities,
    budgetFit,
  }
}

function extractDestinations(source) {
  if (!source) return { primaryDestination: '', items: [] }
  const parsed = typeof source === 'string' ? tryParseStructuredJson(source) : source
  if (!parsed) return { primaryDestination: '', items: [] }

  // Case A: { primaryDestination, recommendations: [...] }
  if (!Array.isArray(parsed) && typeof parsed === 'object') {
    const primary = String(parsed.primaryDestination || parsed.primary_destination || '').trim()
    const nestedList = parsed.recommendations || parsed.destinations || parsed.items
    if (Array.isArray(nestedList)) {
      const items = []
      for (const entry of nestedList) {
        if (entry && typeof entry === 'object' && Array.isArray(entry.recommendations)) {
          const innerPrimary = String(entry.primaryDestination || entry.primary_destination || primary || '').trim()
          for (const rec of entry.recommendations) {
            const norm = normalizeDestinationItem(rec, innerPrimary)
            if (norm) items.push(norm)
          }
        } else {
          const norm = normalizeDestinationItem(entry, primary)
          if (norm) items.push(norm)
        }
      }
      return { primaryDestination: primary || items[0]?.name || '', items }
    }
    const single = normalizeDestinationItem(parsed, primary)
    return { primaryDestination: primary || single?.name || '', items: single ? [single] : [] }
  }

  // Case B: Array of destinations OR array wrapping { primaryDestination, recommendations }
  if (Array.isArray(parsed)) {
    let primary = ''
    const items = []
    for (const entry of parsed) {
      const obj = typeof entry === 'string' ? parseObject(entry) || entry : entry
      if (obj && typeof obj === 'object' && Array.isArray(obj.recommendations)) {
        primary = primary || String(obj.primaryDestination || obj.primary_destination || '').trim()
        for (const rec of obj.recommendations) {
          const norm = normalizeDestinationItem(rec, primary)
          if (norm) items.push(norm)
        }
      } else {
        const norm = normalizeDestinationItem(obj, primary)
        if (norm) items.push(norm)
      }
    }
    return { primaryDestination: primary || items[0]?.name || '', items }
  }

  return { primaryDestination: '', items: [] }
}

function normalizeActivity(act) {
  if (typeof act === 'string') {
    return act.trim()
      ? { timeSlot: 'Flexible', title: act.trim(), duration: '', details: '', transportNote: '' }
      : null
  }
  if (!act || typeof act !== 'object') return null
  const title = String(act.title || act.name || act.activity || act.place || '').trim()
  const details = String(act.details || act.description || act.notes || '').trim()
  if (!title && !details) return null
  return {
    timeSlot: String(act.timeSlot || act.time_slot || act.time || 'Flexible').trim(),
    title: title || details,
    duration: String(act.duration || act.estimatedDuration || '').trim(),
    details: title ? details : '',
    transportNote: String(act.transportNote || act.transport_note || act.transport || '').trim(),
  }
}

function normalizeDayItem(day, idx) {
  if (!day || typeof day !== 'object') return null
  const rawActivities = Array.isArray(day.activities)
    ? day.activities
    : Array.isArray(day.schedule)
      ? day.schedule
      : Array.isArray(day.stops)
        ? day.stops
        : []
  const activities = rawActivities.map(normalizeActivity).filter(Boolean)
  const dayNumber = toFiniteNumber(day.dayNumber ?? day.day_number ?? day.day) ?? (idx + 1)
  const theme = String(day.theme || day.title || day.summary || `Day ${dayNumber}`).trim()
  const date = String(day.date || '').trim()
  const areaFocus = String(day.areaFocus || day.area_focus || day.area || day.neighborhood || '').trim()
  const mealSuggestion = String(day.mealSuggestion || day.meal_suggestion || day.meals || day.dining || '').trim()

  if (!theme && activities.length === 0 && !mealSuggestion) return null

  return {
    dayNumber,
    date,
    theme,
    areaFocus,
    activities,
    mealSuggestion,
  }
}

function extractItinerary(source) {
  if (!source) return []
  const parsed = typeof source === 'string' ? tryParseStructuredJson(source) : source
  if (!parsed) return []

  if (!Array.isArray(parsed) && typeof parsed === 'object') {
    const rawDays = Array.isArray(parsed.days)
      ? parsed.days
      : Array.isArray(parsed.itinerary)
        ? parsed.itinerary
        : []
    return rawDays.map((day, idx) => normalizeDayItem(day, idx)).filter(Boolean)
  }

  if (Array.isArray(parsed)) {
    const expanded = []
    for (const entry of parsed) {
      const obj = typeof entry === 'string' ? parseObject(entry) : entry
      if (obj && typeof obj === 'object' && Array.isArray(obj.days)) {
        for (const innerDay of obj.days) {
          expanded.push(innerDay)
        }
      } else if (obj && typeof obj === 'object') {
        expanded.push(obj)
      }
    }
    return expanded.map((day, idx) => normalizeDayItem(day, idx)).filter(Boolean)
  }

  return []
}

function normalizeHotelItem(hotel) {
  if (!hotel || typeof hotel !== 'object') return null
  const nameOrCategory = String(hotel.nameOrCategory || hotel.name_or_category || hotel.name || hotel.title || '').trim()
  const neighborhood = String(hotel.neighborhood || hotel.area || hotel.location || '').trim()
  const propertyType = String(hotel.propertyType || hotel.property_type || hotel.type || '').trim()
  const whySuitable = String(hotel.whySuitable || hotel.why_suitable || hotel.description || hotel.reason || '').trim()
  const suggestedAmenities = toStringArray(hotel.suggestedAmenities || hotel.suggested_amenities || hotel.amenities || hotel.facilities)
  const estimatedNightlyRange = String(hotel.estimatedNightlyRange || hotel.estimated_nightly_range || hotel.priceRange || '').trim()
  const searchLinks = Array.isArray(hotel.searchLinks || hotel.search_links)
    ? (hotel.searchLinks || hotel.search_links).filter((l) => l && typeof l === 'object' && l.url)
    : []

  if (!nameOrCategory && !neighborhood && !whySuitable) return null

  return {
    nameOrCategory: nameOrCategory || 'Suggested Stay Category',
    neighborhood,
    propertyType,
    whySuitable,
    suggestedAmenities,
    estimatedNightlyRange,
    isLiveVerified: false, // Never claim verified live hotel inventory
    searchLinks,
  }
}

function extractHotels(source) {
  if (!source) return { recommendations: [], searchLinks: [], verificationNotice: '' }
  const parsed = typeof source === 'string' ? tryParseStructuredJson(source) : source
  if (!parsed) return { recommendations: [], searchLinks: [], verificationNotice: '' }

  if (!Array.isArray(parsed) && typeof parsed === 'object') {
    const rawList = parsed.recommendations || parsed.hotels || parsed.items || []
    const recs = Array.isArray(rawList)
      ? rawList.map(normalizeHotelItem).filter(Boolean)
      : []
    const links = Array.isArray(parsed.searchLinks || parsed.search_links)
      ? (parsed.searchLinks || parsed.search_links).filter((l) => l && typeof l === 'object' && l.url)
      : []
    return {
      recommendations: recs,
      searchLinks: links,
      verificationNotice: String(parsed.verificationNotice || parsed.verification_notice || '').trim(),
    }
  }

  if (Array.isArray(parsed)) {
    const recs = []
    const links = []
    let notice = ''
    for (const entry of parsed) {
      const obj = typeof entry === 'string' ? parseObject(entry) : entry
      if (obj && typeof obj === 'object' && Array.isArray(obj.recommendations)) {
        recs.push(...obj.recommendations.map(normalizeHotelItem).filter(Boolean))
        if (Array.isArray(obj.searchLinks)) links.push(...obj.searchLinks.filter((l) => l?.url))
        notice = notice || String(obj.verificationNotice || '').trim()
      } else {
        const item = normalizeHotelItem(obj)
        if (item) recs.push(item)
      }
    }
    return { recommendations: recs, searchLinks: links, verificationNotice: notice }
  }

  return { recommendations: [], searchLinks: [], verificationNotice: '' }
}

function normalizeBudgetObject(rawBudget, fallbackCurrency = 'INR') {
  const parsed = parseObject(rawBudget)
  if (!parsed) return null

  const nested = parseObject(parsed.breakdown || parsed.categories || parsed.estimatedExpenses)
  const merged = nested ? { ...nested, ...parsed } : parsed

  const userBudget = toFiniteNumber(merged.userBudget ?? merged.user_budget ?? merged.targetBudget ?? merged.totalBudget ?? merged.budget)
  const transportTotal = toFiniteNumber(merged.transportTotal ?? merged.transport_total ?? merged.transportation ?? merged.transport)
  const accommodationTotal = toFiniteNumber(merged.accommodationTotal ?? merged.accommodation_total ?? merged.accommodation ?? merged.lodging ?? merged.hotels)
  const foodTotal = toFiniteNumber(merged.foodTotal ?? merged.food_total ?? merged.food ?? merged.dining)
  const activitiesTotal = toFiniteNumber(merged.activitiesTotal ?? merged.activities_total ?? merged.activities)
  const localTransitTotal = toFiniteNumber(merged.localTransitTotal ?? merged.local_transit_total ?? merged.localTransit ?? merged.localTransport)
  const subtotal = toFiniteNumber(merged.subtotal ?? merged.subTotal ?? merged.sub_total)
  const contingencyPercent = toFiniteNumber(merged.contingencyPercent ?? merged.contingency_percent)
  const contingencyTotal = toFiniteNumber(merged.contingencyTotal ?? merged.contingency_total ?? merged.contingency ?? merged.buffer)
  const estimatedTotal = toFiniteNumber(merged.estimatedTotal ?? merged.estimated_total ?? merged.totalEstimatedCost ?? merged.total_estimated_cost ?? merged.grandTotal ?? merged.total)
  const perPersonEstimate = toFiniteNumber(merged.perPersonEstimate ?? merged.per_person_estimate ?? merged.perPerson ?? merged.costPerPerson)
  const difference = toFiniteNumber(merged.difference ?? merged.remainingBudget ?? merged.remaining ?? merged.variance)
  const withinBudget = typeof merged.withinBudget === 'boolean'
    ? merged.withinBudget
    : typeof merged.within_budget === 'boolean'
      ? merged.within_budget
      : difference !== null
        ? difference >= 0
        : null

  const hasAnyValue = [
    userBudget,
    transportTotal,
    accommodationTotal,
    foodTotal,
    activitiesTotal,
    localTransitTotal,
    contingencyTotal,
    estimatedTotal,
    perPersonEstimate,
  ].some((v) => v !== null)

  if (!hasAnyValue) return null

  return {
    currency: String(merged.currency || fallbackCurrency || 'INR').toUpperCase(),
    userBudget,
    transportTotal,
    accommodationTotal,
    foodTotal,
    activitiesTotal,
    localTransitTotal,
    subtotal,
    contingencyPercent,
    contingencyTotal,
    estimatedTotal,
    perPersonEstimate,
    difference,
    withinBudget,
    budgetStatus: merged.budgetStatus || merged.budget_status || (withinBudget === null ? '' : withinBudget ? 'WITHIN_BUDGET' : 'OVER_BUDGET'),
    estimateNotice: String(merged.estimateNotice || merged.estimate_notice || '').trim(),
    savingsSuggestions: toStringArray(merged.savingsSuggestions || merged.savings_suggestions),
  }
}

/**
 * Normalizes a TripGenie AI `AgentBrowserRuntime` result into a consistent,
 * predictable structure for both UI rendering and MySQL persistence.
 *
 * Precedence:
 * 1. Parsed coordinator response (`structuredOutput`, or re-parsed `rawOutput`).
 * 2. Preserved specialist outputs (`runResult.specialistOutputs`) for any section
 *    the coordinator omitted or returned empty.
 * 3. Deterministic tool outputs (`toolOutputs.calculate_budget_breakdown`,
 *    `toolOutputs.build_hotel_search_links`) for exact verified numbers/links.
 *
 * Never invents missing figures — absent budget fields remain `null`.
 */
export function normalizeTravelPlan(runResult, fallbackCurrency = 'INR') {
  const empty = {
    summary: '',
    primaryDestination: '',
    destinations: [],
    itinerary: [],
    hotels: [],
    hotelSearchLinks: [],
    hotelVerificationNotice: '',
    budgetBreakdown: null,
    savingsSuggestions: [],
    travelTips: [],
    delegationNotes: [],
    sources: {
      destinations: 'none',
      itinerary: 'none',
      hotels: 'none',
      budget: 'none',
    },
  }
  if (!runResult) return empty

  const parsedCoord = unwrapRootObject(
    parseObject(runResult.structuredOutput) || parseObject(runResult.rawOutput),
  ) || {}

  const specialists = runResult.specialistOutputs || {}
  const toolOutputs = runResult.toolOutputs || {}

  const destSpecialist = parseObject(specialists.destination_discovery?.structured)
    || parseObject(specialists.destination_discovery?.rawText)
  const itinSpecialist = parseObject(specialists.itinerary_planner?.structured)
    || parseObject(specialists.itinerary_planner?.rawText)
  const hotelSpecialist = parseObject(specialists.hotel_recommender?.structured)
    || parseObject(specialists.hotel_recommender?.rawText)
  const budgetSpecialist = parseObject(specialists.budget_optimizer?.structured)
    || parseObject(specialists.budget_optimizer?.rawText)
  const assistantSpecialist = parseObject(specialists.travel_assistant?.structured)
    || parseObject(specialists.travel_assistant?.rawText)

  // 1. Destinations
  let destResult = extractDestinations(parsedCoord.destinations)
  if (destResult.items.length === 0 && parsedCoord.recommendations) {
    destResult = extractDestinations(parsedCoord.recommendations)
  }
  let destSource = destResult.items.length > 0 ? 'coordinator' : 'none'
  if (destResult.items.length === 0 && parsedCoord.primaryDestination) {
    destResult = extractDestinations(parsedCoord)
    if (destResult.items.length > 0) destSource = 'coordinator'
  }
  if (destResult.items.length === 0 && destSpecialist) {
    destResult = extractDestinations(destSpecialist)
    if (destResult.items.length > 0) destSource = 'specialist:destination_discovery'
  }

  // 2. Itinerary
  let itinerary = extractItinerary(parsedCoord.itinerary)
  if (itinerary.length === 0 && parsedCoord.days) {
    itinerary = extractItinerary(parsedCoord.days)
  }
  let itinerarySource = itinerary.length > 0 ? 'coordinator' : 'none'
  if (itinerary.length === 0 && itinSpecialist) {
    itinerary = extractItinerary(itinSpecialist)
    if (itinerary.length > 0) itinerarySource = 'specialist:itinerary_planner'
  }

  // 3. Hotels + honest external search links
  let hotelData = extractHotels(parsedCoord.hotels ?? parsedCoord.hotelRecommendations)
  let hotelSource = hotelData.recommendations.length > 0 ? 'coordinator' : 'none'
  if (hotelSpecialist) {
    const specHotels = extractHotels(hotelSpecialist)
    if (hotelData.recommendations.length === 0 && specHotels.recommendations.length > 0) {
      hotelData = {
        recommendations: specHotels.recommendations,
        searchLinks: hotelData.searchLinks.length > 0 ? hotelData.searchLinks : specHotels.searchLinks,
        verificationNotice: hotelData.verificationNotice || specHotels.verificationNotice,
      }
      hotelSource = 'specialist:hotel_recommender'
    } else if (hotelData.searchLinks.length === 0 && specHotels.searchLinks.length > 0) {
      hotelData.searchLinks = specHotels.searchLinks
    }
    if (!hotelData.verificationNotice && specHotels.verificationNotice) {
      hotelData.verificationNotice = specHotels.verificationNotice
    }
  }
  const hotelTool = parseObject(toolOutputs.build_hotel_search_links)
  const hotelSearchLinks = hotelData.searchLinks.length > 0
    ? hotelData.searchLinks
    : Array.isArray(hotelTool?.searchLinks)
      ? hotelTool.searchLinks.filter((l) => l?.url)
      : []

  // 4. Budget — prefer deterministic tool values for any missing numeric fields
  const coordBudget = normalizeBudgetObject(
    parsedCoord.budgetBreakdown ?? parsedCoord.budget_breakdown ?? parsedCoord.budget ?? parsedCoord.estimatedExpenses,
    fallbackCurrency,
  )
  const specBudget = normalizeBudgetObject(budgetSpecialist, fallbackCurrency)
  const toolBudget = normalizeBudgetObject(toolOutputs.calculate_budget_breakdown, fallbackCurrency)

  let budgetBreakdown = null
  let budgetSource = 'none'
  if (coordBudget || specBudget || toolBudget) {
    const baseKeys = [
      'userBudget',
      'transportTotal',
      'accommodationTotal',
      'foodTotal',
      'activitiesTotal',
      'localTransitTotal',
      'subtotal',
      'contingencyPercent',
      'contingencyTotal',
      'estimatedTotal',
      'perPersonEstimate',
      'difference',
      'withinBudget',
    ]
    const merged = {
      currency: toolBudget?.currency || coordBudget?.currency || specBudget?.currency || String(fallbackCurrency || 'INR').toUpperCase(),
      budgetStatus: toolBudget?.budgetStatus || coordBudget?.budgetStatus || specBudget?.budgetStatus || '',
      estimateNotice: toolBudget?.estimateNotice || specBudget?.estimateNotice || coordBudget?.estimateNotice || '',
    }
    for (const key of baseKeys) {
      if (toolBudget && toolBudget[key] !== null && toolBudget[key] !== undefined) {
        merged[key] = toolBudget[key]
      } else if (coordBudget && coordBudget[key] !== null && coordBudget[key] !== undefined) {
        merged[key] = coordBudget[key]
      } else if (specBudget && specBudget[key] !== null && specBudget[key] !== undefined) {
        merged[key] = specBudget[key]
      } else {
        merged[key] = null
      }
    }
    budgetBreakdown = merged
    budgetSource = toolBudget
      ? 'tool:calculate_budget_breakdown'
      : coordBudget
        ? 'coordinator'
        : 'specialist:budget_optimizer'
  }

  // 5. Savings, tips & delegation notes
  const savingsSuggestions = [
    ...toStringArray(parsedCoord.savingsSuggestions ?? parsedCoord.savings_suggestions),
  ]
  if (savingsSuggestions.length === 0 && specBudget?.savingsSuggestions?.length) {
    savingsSuggestions.push(...specBudget.savingsSuggestions)
  }

  const travelTips = toStringArray(parsedCoord.travelTips ?? parsedCoord.travel_tips)
  if (travelTips.length === 0 && assistantSpecialist) {
    travelTips.push(...toStringArray(assistantSpecialist.travelTips ?? assistantSpecialist.travel_tips))
  }

  const delegationNotes = toStringArray(parsedCoord.delegationNotes ?? parsedCoord.delegation_notes)
  const summary = String(
    parsedCoord.summary
      || assistantSpecialist?.answer
      || (destResult.primaryDestination ? `Coordinated multi-agent plan for ${destResult.primaryDestination}.` : ''),
  ).trim()

  return {
    summary,
    primaryDestination: destResult.primaryDestination,
    destinations: destResult.items,
    itinerary,
    hotels: hotelData.recommendations,
    hotelSearchLinks,
    hotelVerificationNotice: hotelData.verificationNotice || hotelTool?.verificationNotice || '',
    budgetBreakdown,
    savingsSuggestions,
    travelTips,
    delegationNotes,
    sources: {
      destinations: destSource,
      itinerary: itinerarySource,
      hotels: hotelSource,
      budget: budgetSource,
    },
  }
}

export function validatePlannerForm(form) {
  const errors = {}
  const origin = String(form.origin || '').trim()
  const destination = String(form.destination || '').trim()
  const adults = Number(form.adults)
  const children = Number(form.children)
  const rooms = Number(form.rooms)
  const budget = Number(form.budget)

  if (!origin) errors.origin = 'Enter your starting location.'
  if (!destination) errors.destination = 'Enter a destination.'
  if (!form.startDate) errors.startDate = 'Choose a departure date.'
  if (!form.endDate) errors.endDate = 'Choose a return date.'
  if (form.startDate && form.endDate && form.endDate <= form.startDate) {
    errors.endDate = 'Return date must be after departure date.'
  }
  if (form.budget === '' || !Number.isFinite(budget) || budget <= 0) {
    errors.budget = 'Enter a positive travel budget greater than 0.'
  }
  if (!Number.isInteger(adults) || adults < 1) {
    errors.adults = 'At least 1 adult is required.'
  }
  if (!Number.isInteger(children) || children < 0) {
    errors.children = 'Children count cannot be negative.'
  }
  const totalTravelers = (Number.isInteger(adults) ? adults : 0) + (Number.isInteger(children) ? children : 0)
  if (totalTravelers < 1 || totalTravelers > 50) {
    errors.adults = 'Total travellers must be between 1 and 50.'
  }
  if (!Number.isInteger(rooms) || rooms < 1 || rooms > 20) {
    errors.rooms = 'Rooms must be between 1 and 20.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    totalTravelers,
  }
}

/**
 * Exact match for Phase 2 backend `TripRequestDTO`.
 */
export function buildTripRequestPayload(form) {
  const adults = Math.max(1, Math.floor(Number(form.adults) || 1))
  const children = Math.max(0, Math.floor(Number(form.children) || 0))
  const totalTravelers = adults + children
  const preferenceParts = []
  if (form.interests && form.interests.trim()) {
    preferenceParts.push(`Interests: ${form.interests.trim()}`)
  }
  preferenceParts.push(`Party: ${adults} adult(s), ${children} child(ren)`)
  if (form.additionalRequirements && form.additionalRequirements.trim()) {
    preferenceParts.push(`Notes: ${form.additionalRequirements.trim()}`)
  }

  return {
    origin: String(form.origin || '').trim().slice(0, 120),
    destination: String(form.destination || '').trim().slice(0, 160),
    startDate: form.startDate,
    endDate: form.endDate,
    budget: Number(form.budget),
    currency: String(form.currency || 'INR').toUpperCase().slice(0, 8),
    numberOfTravelers: totalTravelers,
    rooms: Math.max(1, Math.floor(Number(form.rooms) || 1)),
    preferences: preferenceParts.join(' | ').slice(0, 1000),
    travelStyle: String(form.travelStyle || 'Solo').slice(0, 60),
    accommodationPreferences: String(form.accommodationPreferences || '').trim().slice(0, 500),
    language: String(form.language || 'English').slice(0, 40),
  }
}

/**
 * Exact match for Phase 2 backend `TripPlanRequestDTO`.
 */
export function buildPlanRequestPayload(runResult, tripId = null) {
  const normalized = normalizeTravelPlan(runResult)
  return {
    tripId: tripId || null,
    networkId: runResult?.networkId || 'tripgenie',
    frontAgent: runResult?.frontAgent || 'travel_coordinator',
    summary: String(normalized.summary || runResult?.rawOutput || '').slice(0, 2000),
    destinationsJson: JSON.stringify(normalized.destinations),
    itineraryJson: JSON.stringify(normalized.itinerary),
    hotelsJson: JSON.stringify(normalized.hotels),
    budgetJson: JSON.stringify(normalized.budgetBreakdown || {}),
    savingsJson: JSON.stringify(normalized.savingsSuggestions),
    tipsJson: JSON.stringify(normalized.travelTips),
    rawOutput: String(runResult?.rawOutput || '').slice(0, 300000),
    liveHotelVerified: false,
  }
}

/**
 * Exact match for Phase 2 backend `AgentExecutionLogRequestDTO`.
 */
export function buildAgentLogPayload(runResult, promptSummary, tripId = null, planId = null) {
  const metrics = runResult?.metrics || {}
  return {
    tripId: tripId || null,
    planId: planId || null,
    runId: runResult?.runId || `run_${Date.now()}`,
    networkId: runResult?.networkId || 'tripgenie',
    frontAgent: runResult?.frontAgent || 'travel_coordinator',
    status: runResult?.status === 'failed' ? 'failed' : 'completed',
    peerExecution: Boolean(runResult?.isPeerExecution),
    promptSummary: String(promptSummary || '').slice(0, 500),
    agentCalls: Number(metrics.agentCalls || 0),
    toolCalls: Number(metrics.toolCalls || 0),
    delegations: Number(metrics.delegations || 0),
    peerCalls: Number(metrics.peerCalls || 0),
    llmCalls: Number(metrics.llmCalls || 0),
    durationMs: Number(metrics.durationMs || 0),
    errorMessage: runResult?.error ? String(runResult.error).slice(0, 1000) : null,
    eventsJson: JSON.stringify(runResult?.events || []),
  }
}

/**
 * Initializes UI tracking cards strictly from the loaded network JSON agents.
 */
export function buildAgentInitialStates(agents = []) {
  return agents.map((agent) => ({
    name: agent.name,
    displayName: agent.displayName || agent.name,
    description: agent.description || '',
    role: agent.role || 'specialist',
    status: 'waiting',
    activeTools: [],
    delegationsFrom: [],
    delegationsTo: [],
    summary: '',
    error: '',
    durationMs: null,
  }))
}

/**
 * Pure reducer translating real Phase 1 browser runtime events into agent UI state.
 */
export function applyRuntimeEventToAgentStates(states, event) {
  if (!event || !event.type) return states

  return states.map((item) => {
    if (event.type === 'agent_started' && item.name === event.agent) {
      return {
        ...item,
        status: 'running',
        error: '',
        summary: `Processing (depth ${event.depth ?? 0})`,
      }
    }
    if (event.type === 'agent_completed' && item.name === event.agent) {
      return {
        ...item,
        status: 'completed',
        durationMs: event.durationMs ?? null,
        summary: `Completed in ${event.durationMs ?? 0}ms${event.modelUsed ? ` via ${event.modelUsed}` : ''}`,
      }
    }
    if (event.type === 'agent_failed' && item.name === event.agent) {
      return {
        ...item,
        status: 'failed',
        error: event.error || 'Agent execution failed.',
        summary: 'Execution failed',
      }
    }
    if (event.type === 'delegation') {
      if (item.name === event.from && !item.delegationsTo.includes(event.to)) {
        return { ...item, delegationsTo: [...item.delegationsTo, event.to] }
      }
      if (item.name === event.to && !item.delegationsFrom.includes(event.from)) {
        return { ...item, delegationsFrom: [...item.delegationsFrom, event.from] }
      }
    }
    if (event.type === 'tool_started' && item.name === event.agent) {
      const nextTools = item.activeTools.includes(event.tool)
        ? item.activeTools
        : [...item.activeTools, event.tool]
      return { ...item, activeTools: nextTools }
    }
    if (event.type === 'tool_completed' && item.name === event.agent) {
      return {
        ...item,
        summary: `Ran tool ${event.tool}${event.durationMs != null ? ` (${event.durationMs}ms)` : ''}`,
      }
    }
    if (event.type === 'tool_failed' && item.name === event.agent) {
      return {
        ...item,
        summary: `Tool ${event.tool} failed: ${event.error || 'error'}`,
      }
    }
    return item
  })
}

export function buildCoordinatorInput(form, durationResult) {
  const adults = Math.max(1, Math.floor(Number(form.adults) || 1))
  const children = Math.max(0, Math.floor(Number(form.children) || 0))
  const travelers = adults + children
  const interests = [
    form.interests?.trim(),
    form.additionalRequirements?.trim(),
    `Party: ${adults} adult(s), ${children} child(ren)`,
  ].filter(Boolean).join('; ')

  return {
    query: `Plan a ${durationResult.days}-day (${durationResult.nights}-night) ${form.travelStyle} trip from ${form.origin.trim()} to ${form.destination.trim()} for ${adults} adult(s) and ${children} child(ren) (${form.rooms} room(s)) with a total budget of ${form.budget} ${form.currency}. Interests and notes: ${interests || 'general sightseeing'}. Accommodation preferences: ${form.accommodationPreferences?.trim() || 'balanced comfort'}. Preferred language: ${form.language}.`,
    origin: form.origin.trim(),
    destination: form.destination.trim(),
    startDate: form.startDate,
    endDate: form.endDate,
    travelers,
    rooms: Number(form.rooms),
    budget: Number(form.budget),
    currency: form.currency,
    interests,
    travelStyle: form.travelStyle,
    accommodationPreferences: form.accommodationPreferences?.trim() || '',
    language: form.language,
  }
}
