import { useState } from 'react'
import {
  LLM_PROVIDER_PRESETS,
  clearLlmConfig,
  loadLlmConfig,
  saveLlmConfig,
  testLlmConnection,
} from '../agentic'

export function LlmSettingsModal({ isOpen, onClose, onConfigChange }) {
  const existing = loadLlmConfig()
  const [provider, setProvider] = useState(existing?.provider || 'openrouter')
  const [endpoint, setEndpoint] = useState(existing?.endpoint || LLM_PROVIDER_PRESETS[0].endpoint)
  const [model, setModel] = useState(existing?.model || LLM_PROVIDER_PRESETS[0].defaultModel)
  const [apiKey, setApiKey] = useState(existing?.apiKey || '')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [isTesting, setIsTesting] = useState(false)

  if (!isOpen) return null

  function handlePresetChange(nextProvider) {
    setProvider(nextProvider)
    const preset = LLM_PROVIDER_PRESETS.find((item) => item.id === nextProvider)
    if (preset && preset.endpoint) setEndpoint(preset.endpoint)
    if (preset && preset.defaultModel) setModel(preset.defaultModel)
    setError('')
    setMessage('')
  }

  function handleSave(event) {
    event.preventDefault()
    setError('')
    setMessage('')
    try {
      const summary = saveLlmConfig({ provider, endpoint, model, apiKey })
      setMessage(`Saved locally for ${summary.model}. Your API key never leaves your browser except to the selected router.`)
      onConfigChange?.(summary)
    } catch (err) {
      setError(err.message)
    }
  }

  async function handleTest() {
    setError('')
    setMessage('')
    setIsTesting(true)
    try {
      const check = await testLlmConnection({ provider, endpoint, model, apiKey })
      setMessage(`Connection OK (${check.latencyMs}ms) via ${check.modelUsed}.`)
    } catch (err) {
      setError(err.message)
    } finally {
      setIsTesting(false)
    }
  }

  function handleClear() {
    clearLlmConfig()
    setApiKey('')
    setMessage('Stored LLM credentials removed from browser storage.')
    setError('')
    onConfigChange?.({ configured: false })
  }

  return (
    <div className="tg-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="llm-settings-title">
      <div className="tg-modal">
        <div className="tg-modal-head">
          <div>
            <p className="eyebrow">BRING YOUR OWN KEY (BYOK)</p>
            <h2 id="llm-settings-title">LLM Configuration</h2>
          </div>
          <button className="tg-close-btn" type="button" aria-label="Close LLM settings" onClick={onClose}>×</button>
        </div>

        <div className="tg-inline-banner is-info">
          <span>
            Credentials are stored strictly in browser <code>localStorage</code> and are <strong>never</strong> written to your backend database, public JSON manifests, logs, or external peer networks.
          </span>
        </div>

        <form onSubmit={handleSave}>
          <label className="field tg-field field-wide">
            <span>Provider / Router</span>
            <select value={provider} onChange={(e) => handlePresetChange(e.target.value)}>
              {LLM_PROVIDER_PRESETS.map((preset) => (
                <option key={preset.id} value={preset.id}>{preset.label}</option>
              ))}
            </select>
          </label>

          <label className="field tg-field field-wide">
            <span>OpenAI-compatible Endpoint</span>
            <input
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
              placeholder="https://openrouter.ai/api/v1"
              required
            />
          </label>

          <label className="field tg-field field-wide">
            <span>Model Name</span>
            <input
              value={model}
              onChange={(e) => setModel(e.target.value)}
              placeholder="openai/gpt-4o-mini"
              required
            />
          </label>

          <label className="field tg-field field-wide">
            <span>API Key (optional only for local Ollama)</span>
            <input
              type="password"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste your key (stored locally only)"
              autoComplete="off"
            />
          </label>

          {error && <p className="form-message error-message" role="alert">{error}</p>}
          {message && <p className="form-message success-message" role="status">{message}</p>}

          <div className="tg-modal-actions">
            <button className="tg-mini-btn is-danger" type="button" onClick={handleClear}>
              Remove Credentials
            </button>
            <button className="tg-header-btn" type="button" disabled={isTesting} onClick={handleTest}>
              {isTesting ? 'Testing...' : 'Test Connection'}
            </button>
            <button className="button button-primary" type="submit">Save in Browser</button>
          </div>
        </form>
      </div>
    </div>
  )
}
