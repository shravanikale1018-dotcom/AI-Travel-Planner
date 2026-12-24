/**
 * Deterministic, browser-safe local tools referenced by `tripgenie.network.json`
 * and declared in `agent-manifest.json -> actions.agentTools`.
 *
 * Honesty & Grounding Guarantee:
 * - Math/date/schedule tools perform real deterministic computation.
 * - Hotel link builder creates unverified public search URLs ONLY — it NEVER
 *   invents live room availability, prices, ratings, or booking confirmations.
 */

function parseIsoDate(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr.trim())) {
    return null
  }
  const [year, month, day] = dateStr.trim().split('-').map(Number)
  const date = new Date(Date.UTC(year, month - 1, day))
  if (
    date.getUTCFullYear() !== year
    || date.getUTCMonth() !== month - 1
    || date.getUTCDate() !== day
  ) {
    return null
  }
  return date
}

function formatIsoDate(date) {
  return date.toISOString().slice(0, 10)
}

function roundCurrency(amount) {
  return Math.round((Number(amount) || 0) * 100) / 100
}

/**
 * Tool: calculate_trip_duration
 */
export function calculateTripDuration(args = {}) {
  const start = parseIsoDate(args.startDate)
  const end = parseIsoDate(args.endDate)

  if (!start || !end) {
    throw new Error('Provide valid startDate and endDate in YYYY-MM-DD format.')
  }

  const diffMs = end.getTime() - start.getTime()
  if (diffMs < 0) {
    throw new Error('Return date (endDate) must be on or after departure date (startDate).')
  }

  const nights = Math.round(diffMs / 86_400_000)
  const days = nights + 1
  if (days > 60) {
    throw new Error('Trip duration exceeds the 60-day planning limit.')
  }

  const dates = []
  for (let i = 0; i < days; i += 1) {
    const cursor = new Date(start.getTime() + i * 86_400_000)
    dates.push(formatIsoDate(cursor))
  }

  return {
    startDate: formatIsoDate(start),
    endDate: formatIsoDate(end),
    days,
    nights,
    dates,
  }
}

/**
 * Tool: calculate_budget_breakdown
 */
export function calculateBudgetBreakdown(args = {}) {
  const currency = String(args.currency || 'INR').toUpperCase().slice(0, 6)
  const totalBudget = Math.max(0, Number(args.totalBudget) || 0)
  const days = Math.max(1, Math.floor(Number(args.days) || 1))
  const nights = args.nights !== undefined
    ? Math.max(0, Math.floor(Number(args.nights) || 0))
    : Math.max(0, days - 1)
  const travelers = Math.max(1, Math.floor(Number(args.travelers) || 1))
  const rooms = Math.max(1, Math.floor(Number(args.rooms) || Math.ceil(travelers / 2)))
  const contingencyPercent = Math.min(30, Math.max(0, Number(args.contingencyPercent ?? 10)))

  const transportTotal = roundCurrency(Math.max(0, Number(args.transportEstimate) || 0))
  const accommodationPerRoomNight = Math.max(0, Number(args.accommodationPerRoomNight) || 0)
  const foodPerPersonPerDay = Math.max(0, Number(args.foodPerPersonPerDay) || 0)
  const activitiesPerPersonPerDay = Math.max(0, Number(args.activitiesPerPersonPerDay) || 0)
  const localTransitPerPersonPerDay = Math.max(0, Number(args.localTransitPerPersonPerDay) || 0)

  const accommodationTotal = roundCurrency(accommodationPerRoomNight * rooms * nights)
  const foodTotal = roundCurrency(foodPerPersonPerDay * travelers * days)
  const activitiesTotal = roundCurrency(activitiesPerPersonPerDay * travelers * days)
  const localTransitTotal = roundCurrency(localTransitPerPersonPerDay * travelers * days)

  const subtotal = roundCurrency(
    transportTotal + accommodationTotal + foodTotal + activitiesTotal + localTransitTotal,
  )
  const contingencyTotal = roundCurrency((subtotal * contingencyPercent) / 100)
  const estimatedTotal = roundCurrency(subtotal + contingencyTotal)
  const perPersonEstimate = roundCurrency(estimatedTotal / travelers)
  const difference = roundCurrency(totalBudget - estimatedTotal)
  const withinBudget = difference >= 0

  return {
    currency,
    days,
    nights,
    travelers,
    rooms,
    userBudget: roundCurrency(totalBudget),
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
    budgetStatus: withinBudget ? 'WITHIN_BUDGET' : 'OVER_BUDGET',
    estimateNotice: 'Planning estimates computed deterministically from category inputs. These are NOT live ticket, hotel, or vendor quotes.',
  }
}

/**
 * Tool: estimate_daily_schedule
 */
export function estimateDailySchedule(args = {}) {
  const days = Math.min(60, Math.max(1, Math.floor(Number(args.days) || 1)))
  const style = String(args.travelStyle || 'balanced').toLowerCase()

  const templates = {
    relaxed: {
      maxStopsPerDay: 3,
      windows: [
        { timeSlot: 'Morning (09:30 - 12:00)', focus: 'One signature landmark or calm neighborhood walk' },
        { timeSlot: 'Afternoon (14:00 - 17:00)', focus: 'Leisurely lunch plus one museum, garden, or scenic stop' },
        { timeSlot: 'Evening (18:30 - 20:30)', focus: 'Sunset viewpoint or relaxed local dinner' },
      ],
      bufferNote: 'Include generous rest buffers and avoid scheduling more than one cross-city transfer per day.',
    },
    packed: {
      maxStopsPerDay: 5,
      windows: [
        { timeSlot: 'Morning (08:00 - 12:00)', focus: 'Two clustered major attractions before midday crowds' },
        { timeSlot: 'Afternoon (13:00 - 17:30)', focus: 'Two nearby sights plus quick local lunch' },
        { timeSlot: 'Evening (18:30 - 21:30)', focus: 'Night market, cultural show, or panoramic viewpoint' },
      ],
      bufferNote: 'Keep stops geographically clustered so transit between blocks stays under 25 minutes.',
    },
    balanced: {
      maxStopsPerDay: 4,
      windows: [
        { timeSlot: 'Morning (09:00 - 12:00)', focus: 'Primary attraction or guided walking tour' },
        { timeSlot: 'Afternoon (13:30 - 17:00)', focus: 'Two nearby cultural or nature stops with café break' },
        { timeSlot: 'Evening (18:30 - 21:00)', focus: 'Local dining district, market, or waterfront stroll' },
      ],
      bufferNote: 'Reserve arrival/departure days for light exploration and hotel check-in buffers.',
    },
  }

  let selectedKey = 'balanced'
  if (style.includes('relax') || style.includes('slow') || style.includes('luxury')) {
    selectedKey = 'relaxed'
  } else if (style.includes('pack') || style.includes('fast') || style.includes('adventure')) {
    selectedKey = 'packed'
  }

  return {
    days,
    styleMatched: selectedKey,
    ...templates[selectedKey],
  }
}

/**
 * Tool: build_hotel_search_links
 * Builds real, unverified search URLs so travelers can check live rates/availability directly.
 */
export function buildHotelSearchLinks(args = {}) {
  const destination = String(args.destination || '').trim()
  if (!destination) {
    throw new Error('Destination is required to build accommodation search links.')
  }

  const travelers = Math.max(1, Math.floor(Number(args.travelers) || 1))
  const rooms = Math.max(1, Math.floor(Number(args.rooms) || 1))
  const checkIn = parseIsoDate(args.checkIn) ? args.checkIn.trim() : ''
  const checkOut = parseIsoDate(args.checkOut) ? args.checkOut.trim() : ''

  const encodedDest = encodeURIComponent(destination)

  const bookingParams = new URLSearchParams({
    ss: destination,
    group_adults: String(travelers),
    no_rooms: String(rooms),
  })
  if (checkIn) bookingParams.set('checkin', checkIn)
  if (checkOut) bookingParams.set('checkout', checkOut)

  const googleQuery = checkIn && checkOut
    ? `hotels in ${destination} from ${checkIn} to ${checkOut}`
    : `hotels in ${destination}`

  const airbnbParams = new URLSearchParams({
    adults: String(travelers),
  })
  if (checkIn) airbnbParams.set('checkin', checkIn)
  if (checkOut) airbnbParams.set('checkout', checkOut)

  return {
    destination,
    checkIn: checkIn || null,
    checkOut: checkOut || null,
    travelers,
    rooms,
    isLiveVerified: false,
    verificationNotice: 'These are unverified public search links — live prices, ratings, and availability must be checked directly on each provider before booking.',
    searchLinks: [
      {
        provider: 'Booking.com (Search)',
        url: `https://www.booking.com/searchresults.html?${bookingParams.toString()}`,
        isBookingConfirmed: false,
      },
      {
        provider: 'Google Hotels (Search)',
        url: `https://www.google.com/travel/hotels?q=${encodeURIComponent(googleQuery)}`,
        isBookingConfirmed: false,
      },
      {
        provider: 'Airbnb (Search)',
        url: `https://www.airbnb.com/s/${encodedDest}/homes?${airbnbParams.toString()}`,
        isBookingConfirmed: false,
      },
    ],
  }
}

export const LOCAL_TOOL_HANDLERS = {
  calculate_trip_duration: calculateTripDuration,
  calculate_budget_breakdown: calculateBudgetBreakdown,
  estimate_daily_schedule: estimateDailySchedule,
  build_hotel_search_links: buildHotelSearchLinks,
}
