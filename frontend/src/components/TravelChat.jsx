import { useState } from 'react'
import { loadLlmConfig, isLlmConfigured } from '../agentic'

const SUGGESTED_QUESTIONS = [
  'How can I lower the budget for this trip by 15%?',
  'Suggest a rainy-day backup plan for Day 2.',
  'What local etiquette or dress norms should I know?',
  'What should I pack for this destination and travel style?',
]

export function TravelChat({ runtime, latestPlanResult, plannerForm, onConsentRequest, onOpenSettings }) {
  const [messages, setMessages] = useState(() => [
    {
      id: 'welcome',
      role: 'assistant',
      text: latestPlanResult?.structuredOutput?.summary
        ? `I have your latest plan for ${plannerForm?.destination || 'your trip'} in context. Ask a follow-up question — I will run through the TripGenie AI agent network in your browser.`
        : 'Ask any travel planning question. Your message runs directly through the TripGenie AI Open Agentic Web browser runtime using your configured BYOK LLM.',
    },
  ])
  const [input, setInput] = useState('')
  const [isSending, setIsSending] = useState(false)
  const [lastError, setLastError] = useState('')

  const llmConfig = loadLlmConfig()
  const configured = isLlmConfigured(llmConfig)

  async function sendQuestion(rawText) {
    const question = String(rawText || input).trim()
    if (!question || isSending) return

    setLastError('')
    setInput('')
    setMessages((prev) => [...prev, { id: `u-${Date.now()}`, role: 'user', text: question }])

    const activeConfig = loadLlmConfig()
    if (!isLlmConfigured(activeConfig)) {
      const msg = 'LLM inference is not configured. Open LLM Settings to add your provider endpoint, model, and API key (stored locally in your browser only).'
      setLastError(msg)
      setMessages((prev) => [...prev, { id: `e-${Date.now()}`, role: 'error', text: msg }])
      return
    }

    setIsSending(true)
    try {
      const bundle = runtime.getBundle() || await runtime.initialize()
      const tripContext = latestPlanResult?.structuredOutput
        ? {
            destination: plannerForm?.destination || '',
            origin: plannerForm?.origin || '',
            dates: plannerForm?.startDate && plannerForm?.endDate
              ? `${plannerForm.startDate} to ${plannerForm.endDate}`
              : '',
            budget: plannerForm?.budget ? `${plannerForm.budget} ${plannerForm.currency || 'INR'}` : '',
            summary: latestPlanResult.structuredOutput.summary || '',
          }
        : undefined

      const result = await runtime.run({
        bundle,
        input: {
          query: question,
          ...(plannerForm?.destination ? { destination: plannerForm.destination } : {}),
          ...(tripContext ? { tripContext } : {}),
          language: plannerForm?.language || 'English',
        },
        slyData: {
          preferred_language: plannerForm?.language || 'English',
          currency: plannerForm?.currency || 'INR',
        },
        llmConfig: activeConfig,
        onConsentRequest,
      })

      const replyText = result.structuredOutput?.answer
        || result.structuredOutput?.summary
        || result.rawOutput
        || 'The agent network returned an empty response.'

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: replyText,
          meta: `Agents: ${result.metrics?.agentCalls || 0} · Delegations: ${result.metrics?.delegations || 0} · Tools: ${result.metrics?.toolCalls || 0} · ${result.metrics?.durationMs || 0}ms`,
        },
      ])
    } catch (error) {
      const safeMessage = error?.message || 'Unable to get a response from the agent network.'
      setLastError(safeMessage)
      setMessages((prev) => [...prev, { id: `e-${Date.now()}`, role: 'error', text: safeMessage }])
    } finally {
      setIsSending(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendQuestion(input)
  }

  return (
    <main className="page-content inner-page">
      <div className="page-heading inner-page-heading">
        <div>
          <p className="eyebrow">POWERED BY /TRIPGENIE.NETWORK.JSON</p>
          <h1>AI Travel <em>Assistant.</em></h1>
          <p className="page-subtitle">Context-aware follow-up chat executed through the live browser agent runtime.</p>
        </div>
        <button className="tg-header-btn" type="button" onClick={onOpenSettings}>
          {configured ? `LLM: ${llmConfig.model}` : 'Configure LLM Key'}
        </button>
      </div>

      {!configured && (
        <div className="tg-inline-banner" role="status">
          <span>Configure your BYOK LLM provider before sending messages. Credentials stay strictly in browser localStorage.</span>
          <button className="tg-link-btn" type="button" onClick={onOpenSettings}>Open LLM Settings</button>
        </div>
      )}

      <div className="tg-chat-shell">
        <section className="tg-chat-box" aria-label="Travel assistant conversation">
          <div className="tg-chat-messages" role="log" aria-live="polite">
            {messages.map((msg) => (
              <div className={`tg-msg is-${msg.role}`} key={msg.id}>
                <div>{msg.text}</div>
                {msg.meta && (
                  <div style={{ marginTop: 6, fontSize: 8.5, opacity: 0.72 }}>{msg.meta}</div>
                )}
              </div>
            ))}
            {isSending && (
              <div className="tg-msg is-assistant" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <span className="spinner dark-spinner" /> Coordinating agents...
              </div>
            )}
          </div>

          <form className="tg-chat-input-row" onSubmit={handleSubmit}>
            <input
              value={input}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Ask about your itinerary, budget, etiquette, or packing..."
              disabled={isSending}
              aria-label="Ask the AI Travel Assistant"
            />
            <button className="button button-primary" type="submit" disabled={isSending || !input.trim()}>
              Send
            </button>
          </form>
        </section>

        <aside className="tg-card" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <p className="eyebrow" style={{ margin: 0 }}>SUGGESTED QUESTIONS</p>
          {SUGGESTED_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              className="tg-suggest-btn"
              disabled={isSending}
              onClick={() => sendQuestion(q)}
            >
              {q}
            </button>
          ))}
          {lastError && (
            <p style={{ margin: '4px 0 0', fontSize: 9, color: '#943c30' }}>
              Last error: {lastError}
            </p>
          )}
          <div style={{ marginTop: 6, fontSize: 9, color: '#6b8085', lineHeight: 1.5 }}>
            {latestPlanResult
              ? `Context active: ${plannerForm?.destination || 'Latest generated plan'}.`
              : 'Tip: Generate a plan in Smart Planner to give the assistant full trip context.'}
          </div>
        </aside>
      </div>
    </main>
  )
}
