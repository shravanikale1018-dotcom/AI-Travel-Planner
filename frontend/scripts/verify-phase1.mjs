/**
 * Phase 1 Verification Script — Open Agentic Web Artifacts & Browser Runtime
 *
 * Run from `frontend/` directory:
 *   node scripts/verify-phase1.mjs
 */

import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  AgentBrowserRuntime,
  buildHotelSearchLinks,
  calculateBudgetBreakdown,
  calculateTripDuration,
  describeNetworkGraph,
  estimateDailySchedule,
  filterSlyData,
  findEmbeddedSecrets,
  invokePeerNetwork,
  isLlmConfigured,
  loadAgentNetworkBundle,
  sanitizeForLog,
  sanitizeForPeer,
  validateAgentManifest,
  validateAgentNetwork,
  validateLinksMap,
  validateLlmEndpoint,
} from '../src/agentic/index.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const publicDir = path.resolve(__dirname, '../public')
const BASE_ORIGIN = 'https://tripgenie.local'

async function readPublicJson(relativePath) {
  const fullPath = path.join(publicDir, relativePath)
  return JSON.parse(await readFile(fullPath, 'utf8'))
}

/**
 * Serves local `frontend/public/` files through a mock fetch() so we can test
 * manifestLoader, peerClient, and AgentBrowserRuntime end-to-end without a live server.
 */
function createStaticFileFetch(llmResponder = null) {
  return async (url, init = {}) => {
    const parsed = new URL(url)

    if (parsed.hostname === 'mock-llm.local') {
      assert.equal(init.method, 'POST')
      assert.equal(init.headers?.Authorization, 'Bearer mock-test-key-1234567890')
      const body = JSON.parse(init.body)
      const responsePayload = llmResponder ? llmResponder(body) : {
        choices: [{ message: { role: 'assistant', content: 'OK' } }],
      }
      return new Response(JSON.stringify(responsePayload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    if (parsed.origin === BASE_ORIGIN || parsed.origin === 'https://peer-demo.example') {
      const relPath = parsed.pathname.replace(/^\/+/, '')
      const json = await readPublicJson(relPath)
      return new Response(JSON.stringify(json), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    }

    return new Response(JSON.stringify({ error: `Unexpected URL: ${url}` }), { status: 404 })
  }
}

let passed = 0
async function test(name, fn) {
  await fn()
  passed += 1
  console.log(`PASS  ${name}`)
}

await test('1. Public agent-manifest.json validates cleanly with zero secrets', async () => {
  const manifest = await readPublicJson('agent-manifest.json')
  const result = validateAgentManifest(manifest, `${BASE_ORIGIN}/agent-manifest.json`)
  assert.equal(result.valid, true, result.errors.join('; '))
  assert.equal(manifest.version, '0.3')
  assert.equal(manifest.networks.tripgenie.front_agent, 'travel_coordinator')
  assert.deepEqual(findEmbeddedSecrets(manifest), [])
})

await test('2. Public tripgenie.network.json validates cleanly with all 6 agents + 5 tools', async () => {
  const network = await readPublicJson('tripgenie.network.json')
  const result = validateAgentNetwork(network, 'travel_coordinator')
  assert.equal(result.valid, true, result.errors.join('; '))
  assert.equal(result.agentCount, 6)
  assert.equal(result.toolCount, 5)
  assert.deepEqual(findEmbeddedSecrets(network), [])

  const graph = describeNetworkGraph(network)
  const expectedAgents = [
    'travel_coordinator',
    'destination_discovery',
    'itinerary_planner',
    'hotel_recommender',
    'budget_optimizer',
    'travel_assistant',
  ]
  for (const name of expectedAgents) {
    assert.ok(graph.agents.some((a) => a.name === name), `Missing agent: ${name}`)
  }
  assert.ok(graph.edges.length >= 10, 'Expected agent delegation edges')
})

await test('3. Public links.json and peer-demo network validate cleanly', async () => {
  const links = await readPublicJson('links.json')
  const linksCheck = validateLinksMap(links, `${BASE_ORIGIN}/links.json`)
  assert.equal(linksCheck.valid, true, linksCheck.errors.join('; '))
  assert.ok(links.links.local_guide_peer)

  const peerManifest = await readPublicJson('peer-demo/agent-manifest.json')
  const peerNetwork = await readPublicJson('peer-demo/local_guide.network.json')
  assert.equal(
    validateAgentManifest(peerManifest, `${BASE_ORIGIN}/peer-demo/agent-manifest.json`).valid,
    true,
  )
  assert.equal(validateAgentNetwork(peerNetwork, 'local_guide_coordinator').valid, true)
})

await test('4. Negative validation rejects bad manifests, unresolved tools, and leaked secrets', async () => {
  const badManifest = {
    version: '0.3',
    networks: {
      bad: { front_agent: 'home', definition_url: 'javascript:alert(1)' },
    },
    peer_policy: { forward_credentials: true },
  }
  const mCheck = validateAgentManifest(badManifest, `${BASE_ORIGIN}/agent-manifest.json`)
  assert.equal(mCheck.valid, false)

  const badNetwork = {
    tools: [
      {
        name: 'front',
        instructions: 'Run helper',
        tools: ['missing_agent'],
        api_key: 'sk-should-be-rejected-1234567890',
      },
    ],
  }
  const nCheck = validateAgentNetwork(badNetwork, 'front')
  assert.equal(nCheck.valid, false)
  assert.ok(nCheck.errors.some((e) => e.includes('unknown tool')))
  assert.ok(nCheck.errors.some((e) => e.includes('Forbidden credential field')))
})

await test('5. Private-context filter strips API keys, emails, tokens, and session IDs', async () => {
  const raw = {
    destination: 'Jaipur',
    apiKey: 'sk-secretvalue1234567890',
    csrf_token: 'csrf-abc',
    email: 'student@example.com',
    note: 'Contact me at student@example.com with Bearer secret-token-abcdef',
  }
  const peerSafe = sanitizeForPeer(raw, ['my-custom-secret'])
  assert.equal(peerSafe.destination, 'Jaipur')
  assert.equal(peerSafe.apiKey, undefined)
  assert.equal(peerSafe.csrf_token, undefined)
  assert.equal(peerSafe.email, undefined)
  assert.ok(!peerSafe.note.includes('student@example.com'))
  assert.ok(!peerSafe.note.includes('secret-token-abcdef'))

  const filteredSly = filterSlyData(
    { preferred_language: 'English', currency: 'INR', api_key: 'sk-123', email: 'a@b.com' },
    ['preferred_language', 'currency', 'api_key', 'email'],
  )
  assert.deepEqual(filteredSly, { preferred_language: 'English', currency: 'INR' })

  const logSafe = sanitizeForLog({ sessionId: 'abc', destination: 'Goa' })
  assert.equal(logSafe.sessionId, undefined)
  assert.equal(logSafe.destination, 'Goa')
})

await test('6. Deterministic local tools compute exact values with honest hotel links', async () => {
  const duration = calculateTripDuration({ startDate: '2027-02-10', endDate: '2027-02-13' })
  assert.equal(duration.days, 4)
  assert.equal(duration.nights, 3)
  assert.equal(duration.dates.length, 4)

  const budget = calculateBudgetBreakdown({
    currency: 'INR',
    totalBudget: 30000,
    days: 4,
    nights: 3,
    travelers: 2,
    rooms: 1,
    transportEstimate: 6000,
    accommodationPerRoomNight: 3000,
    foodPerPersonPerDay: 600,
    activitiesPerPersonPerDay: 400,
    localTransitPerPersonPerDay: 200,
    contingencyPercent: 10,
  })
  // transport 6000 + hotel 9000 + food 4800 + activities 3200 + transit 1600 = 24600; +10% = 27060
  assert.equal(budget.subtotal, 24600)
  assert.equal(budget.contingencyTotal, 2460)
  assert.equal(budget.estimatedTotal, 27060)
  assert.equal(budget.withinBudget, true)
  assert.equal(budget.difference, 2940)

  const schedule = estimateDailySchedule({ days: 4, travelStyle: 'relaxed' })
  assert.equal(schedule.styleMatched, 'relaxed')
  assert.equal(schedule.windows.length, 3)

  const hotels = buildHotelSearchLinks({
    destination: 'Kyoto, Japan',
    checkIn: '2027-04-01',
    checkOut: '2027-04-05',
    travelers: 2,
    rooms: 1,
  })
  assert.equal(hotels.isLiveVerified, false)
  assert.equal(hotels.searchLinks.length, 3)
  assert.ok(hotels.searchLinks.every((l) => l.isBookingConfirmed === false && l.url.startsWith('https://')))
})

await test('7. LLM endpoint validation blocks insecure non-local HTTP URLs', async () => {
  assert.equal(validateLlmEndpoint('https://openrouter.ai/api/v1').valid, true)
  assert.equal(validateLlmEndpoint('http://localhost:11434/v1').valid, true)
  assert.equal(validateLlmEndpoint('http://example.com/v1').valid, false)
  assert.equal(isLlmConfigured(null), false)
})

await test('8. Browser runtime executes manifest load, delegation, and tool calls end-to-end', async () => {
  let step = 0
  const llmResponder = (body) => {
    const sys = body.messages[0]?.content || ''
    if (sys.includes('Travel Coordinator Agent')) {
      step += 1
      if (step === 1) {
        return {
          choices: [{
            message: {
              role: 'assistant',
              content: null,
              tool_calls: [
                {
                  id: 'tc_dur',
                  type: 'function',
                  function: {
                    name: 'calculate_trip_duration',
                    arguments: JSON.stringify({ startDate: '2027-03-01', endDate: '2027-03-03' }),
                  },
                },
                {
                  id: 'tc_dest',
                  type: 'function',
                  function: {
                    name: 'destination_discovery',
                    arguments: JSON.stringify({ destination: 'Udaipur', interests: 'heritage, lakes', days: 3 }),
                  },
                },
              ],
            },
          }],
        }
      }
      return {
        choices: [{
          message: {
            role: 'assistant',
            content: JSON.stringify({
              summary: '3-day Udaipur heritage trip coordinated.',
              destinations: [{ name: 'Udaipur' }],
              itinerary: [{ dayNumber: 1, theme: 'City Palace & Lake Pichola' }],
              hotels: [],
              budgetBreakdown: { currency: 'INR', estimatedTotal: 18000 },
              savingsSuggestions: ['Walk between Old City ghats'],
              travelTips: ['Book sunset boat tickets on site'],
            }),
          },
        }],
      }
    }

    if (sys.includes('Destination Discovery Agent')) {
      return {
        choices: [{
          message: {
            role: 'assistant',
            content: JSON.stringify({
              primaryDestination: 'Udaipur',
              recommendations: [{ name: 'Udaipur', whyItFits: 'Lakes & heritage', topAttractions: ['City Palace'] }],
            }),
          },
        }],
      }
    }

    return { choices: [{ message: { role: 'assistant', content: '{}' } }] }
  }

  const runtime = new AgentBrowserRuntime({ fetchImpl: createStaticFileFetch(llmResponder) })
  const bundle = await runtime.initialize({ manifestUrl: `${BASE_ORIGIN}/agent-manifest.json` })
  assert.equal(bundle.networkId, 'tripgenie')

  const events = []
  const runResult = await runtime.run({
    input: { query: 'Plan a 3-day heritage trip to Udaipur', email: 'secret@example.com' },
    slyData: { preferred_language: 'English', currency: 'INR', api_key: 'sk-never-forward' },
    llmConfig: {
      provider: 'custom',
      endpoint: 'https://mock-llm.local/v1',
      model: 'mock-model',
      apiKey: 'mock-test-key-1234567890',
    },
    onEvent: (evt) => events.push(evt),
  })

  assert.equal(runResult.status, 'completed')
  assert.equal(runResult.structuredOutput.summary, '3-day Udaipur heritage trip coordinated.')
  assert.equal(runResult.metrics.agentCalls, 2)
  assert.equal(runResult.metrics.delegations, 1)
  assert.equal(runResult.metrics.toolCalls, 1)
  assert.ok(events.some((e) => e.type === 'delegation' && e.to === 'destination_discovery'))
  assert.ok(!JSON.stringify(events).includes('mock-test-key-1234567890'), 'API key leaked into events!')
  assert.ok(!JSON.stringify(events).includes('secret@example.com'), 'Email leaked into events!')
})

await test('9. Peer network blocks unconsented calls and sandboxes approved peer output', async () => {
  const denied = await invokePeerNetwork({
    manifestUrl: `${BASE_ORIGIN}/peer-demo/agent-manifest.json`,
    networkId: 'local_guide',
    purpose: 'Test consent denial',
    query: 'Neighborhoods in Kyoto',
    onConsentRequest: async () => false,
    executeNetwork: async () => ({ status: 'completed', rawOutput: 'should never run' }),
    fetchImpl: createStaticFileFetch(),
  })
  assert.equal(denied.status, 'DENIED_BY_USER')

  const approved = await invokePeerNetwork({
    manifestUrl: `${BASE_ORIGIN}/peer-demo/agent-manifest.json`,
    networkId: 'local_guide',
    purpose: 'Test consent approval',
    query: 'Neighborhoods in Kyoto for user@example.com',
    onConsentRequest: async () => true,
    executeNetwork: async ({ input }) => {
      assert.ok(!input.query.includes('user@example.com'), 'Email leaked to peer!')
      return {
        status: 'completed',
        structuredOutput: { destination: 'Kyoto', neighborhoods: [{ name: 'Gion' }] },
        metrics: { agentCalls: 1, toolCalls: 0, durationMs: 12 },
      }
    },
    fetchImpl: createStaticFileFetch(),
  })
  assert.equal(approved.__trust_boundary, 'UNTRUSTED_EXTERNAL_PEER_DATA')
  assert.equal(approved.sourceNetwork, 'local_guide')
})

await test('10. Browser runtime rejects missing LLM config cleanly', async () => {
  const runtime = new AgentBrowserRuntime({ fetchImpl: createStaticFileFetch() })
  await runtime.initialize({ manifestUrl: `${BASE_ORIGIN}/agent-manifest.json` })
  await assert.rejects(
    () => runtime.run({ input: { query: 'Plan Goa' }, llmConfig: null }),
    /No LLM configuration found/i,
  )
})

await test('11. Browser runtime loads bundle via loadAgentNetworkBundle helper', async () => {
  const bundle = await loadAgentNetworkBundle({
    manifestUrl: `${BASE_ORIGIN}/agent-manifest.json`,
    fetchImpl: createStaticFileFetch(),
  })
  assert.equal(bundle.manifestValidation.valid, true)
  assert.equal(bundle.networkValidation.valid, true)
  assert.equal(bundle.linksValidation.valid, true)
})

console.log(`\nALL ${passed} PHASE 1 CHECKS PASSED.`)
