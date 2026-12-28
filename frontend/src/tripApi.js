const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

let csrfToken = null
let csrfHeaderName = 'X-CSRF-TOKEN'

async function readResponse(response) {
  if (response.status === 204) return null

  const responseText = await response.text()
  let responseBody
  try {
    responseBody = responseText ? JSON.parse(responseText) : null
  } catch {
    responseBody = null
  }

  if (!response.ok) {
    const message = responseBody?.message
      || (responseBody?.status && responseBody?.error
        ? `The server returned ${responseBody.status} (${responseBody.error}).`
        : responseText)
      || `The request failed with status ${response.status}.`
    throw new ApiError(message, response.status)
  }

  return responseBody
}

export async function refreshCsrfToken() {
  let response
  try {
    response = await fetch(`${API_BASE_URL}/auth/csrf`, {
      method: 'GET',
      credentials: 'same-origin',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new ApiError('Could not reach the travel service. Check that the backend is running.', 0)
  }

  const body = await readResponse(response)
  csrfToken = body?.token || null
  csrfHeaderName = body?.headerName || 'X-CSRF-TOKEN'
  if (!csrfToken) throw new ApiError('Could not establish a secure session. Please refresh and try again.', response.status)
  return csrfToken
}

async function ensureCsrfToken() {
  if (!csrfToken) await refreshCsrfToken()
}

async function request(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase()
  const headers = {
    Accept: 'application/json',
    ...options.headers,
  }

  if (options.body !== undefined) headers['Content-Type'] = 'application/json'
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    await ensureCsrfToken()
    headers[csrfHeaderName] = csrfToken
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      method,
      credentials: 'same-origin',
      headers,
    })
  } catch {
    throw new ApiError('Could not reach the travel service. Check that the backend is running and try again.', 0)
  }

  if (response.status === 401) csrfToken = null
  return readResponse(response)
}

export function requestOtp(email) {
  return request('/auth/request-otp', {
    method: 'POST',
    body: JSON.stringify({ email }),
  })
}

export async function verifyOtp(email, otp) {
  const user = await request('/auth/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ email, otp }),
  })
  csrfToken = null
  await refreshCsrfToken()
  return user
}

export async function register(email, password, displayName, phone) {
  const user = await request('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ email, password, displayName, phone }),
  })
  csrfToken = null
  await refreshCsrfToken()
  return user
}

export async function login(email, password) {
  const user = await request('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  })
  csrfToken = null
  await refreshCsrfToken()
  return user
}

export function updateProfile(profile) {
  return request('/auth/profile', {
    method: 'PUT',
    body: JSON.stringify(profile),
  })
}

export function getCurrentUser() {
  return request('/auth/me')
}

export async function logout() {
  try {
    await request('/auth/logout', { method: 'POST' })
  } finally {
    csrfToken = null
  }
}

export function getTrips() {
  return request('/trips')
}

export function getTripById(id) {
  return request(`/trips/${id}`)
}

export function createTrip(trip) {
  return request('/trips', {
    method: 'POST',
    body: JSON.stringify(trip),
  })
}

export function updateTrip(id, trip) {
  return request(`/trips/${id}`, {
    method: 'PUT',
    body: JSON.stringify(trip),
  })
}

export function deleteTrip(id) {
  return request(`/trips/${id}`, {
    method: 'DELETE',
  })
}

export function getPlans(tripId = null) {
  const query = tripId ? `?tripId=${encodeURIComponent(tripId)}` : ''
  return request(`/plans${query}`)
}

export function createPlan(plan) {
  return request('/plans', {
    method: 'POST',
    body: JSON.stringify(plan),
  })
}

export function deletePlan(id) {
  return request(`/plans/${id}`, {
    method: 'DELETE',
  })
}

export function getAgentLogs(params = {}) {
  const query = new URLSearchParams()
  if (params.tripId) query.set('tripId', String(params.tripId))
  if (params.runId) query.set('runId', String(params.runId))
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return request(`/agent-logs${suffix}`)
}

export function createAgentLog(log) {
  return request('/agent-logs', {
    method: 'POST',
    body: JSON.stringify(log),
  })
}

export function deleteAgentLog(id) {
  return request(`/agent-logs/${id}`, {
    method: 'DELETE',
  })
}

export function searchHotels(params = {}) {
  const query = new URLSearchParams()
  Object.entries(params).forEach(([key, value]) => {
    if (value !== '' && value !== null && value !== undefined) query.set(key, String(value))
  })
  const suffix = query.toString() ? `?${query.toString()}` : ''
  return request(`/hotels${suffix}`)
}

export function getHotel(id) {
  return request(`/hotels/${id}`)
}

export function getTripExpenses(tripId) {
  return request(`/trips/${tripId}/expenses`)
}

export function getBudgetSummary(tripId) {
  return request(`/trips/${tripId}/expenses/summary`)
}

export function addTripExpense(tripId, expense) {
  return request(`/trips/${tripId}/expenses`, {
    method: 'POST',
    body: JSON.stringify(expense),
  })
}

export function deleteTripExpense(tripId, expenseId) {
  return request(`/trips/${tripId}/expenses/${expenseId}`, { method: 'DELETE' })
}

export function getBookings() {
  return request('/bookings')
}

export function createBooking(booking) {
  return request('/bookings', {
    method: 'POST',
    body: JSON.stringify(booking),
  })
}

export function cancelBooking(id) {
  return request(`/bookings/${id}/cancel`, { method: 'POST' })
}

export function generateGeminiItinerary(input) {
  return request('/ai/itinerary', {
    method: 'POST',
    body: JSON.stringify(input),
  })
}

export function getAdminBookings() {
  return request('/admin/bookings')
}

export function cancelAdminBooking(id) {
  return request(`/admin/bookings/${id}/cancel`, { method: 'POST' })
}

export function createAdminHotel(hotel) {
  return request('/admin/hotels', {
    method: 'POST',
    body: JSON.stringify(hotel),
  })
}
