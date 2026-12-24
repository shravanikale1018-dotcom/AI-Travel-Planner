export function PeerConsentModal({ request, onApprove, onDeny }) {
  if (!request) return null

  return (
    <div className="tg-modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="peer-consent-title">
      <div className="tg-modal">
        <div className="tg-modal-head">
          <div>
            <p className="eyebrow">OPEN AGENTIC WEB CONSENT CHECK</p>
            <h2 id="peer-consent-title">Allow External Peer Network?</h2>
          </div>
          <button className="tg-close-btn" type="button" aria-label="Deny and close" onClick={onDeny}>×</button>
        </div>

        <p style={{ margin: '0 0 12px', color: '#4f6a70', fontSize: 10.5, lineHeight: 1.6 }}>
          An agent wants to load and run an external agent network inside your browser. Review what will be contacted before approving:
        </p>

        <ul className="tg-hero-meta-list" style={{ marginBottom: 14 }}>
          <li style={{ color: '#274d54', borderColor: '#e6eef0' }}>
            <span>Target Origin</span>
            <strong style={{ color: '#14444a' }}>{request.targetOrigin}</strong>
          </li>
          <li style={{ color: '#274d54', borderColor: '#e6eef0' }}>
            <span>Network ID</span>
            <strong style={{ color: '#14444a' }}>{request.networkId}</strong>
          </li>
          <li style={{ color: '#274d54', borderColor: '#e6eef0' }}>
            <span>Credentials Shared</span>
            <strong style={{ color: '#22694a' }}>No (strictly stripped)</strong>
          </li>
          <li style={{ color: '#274d54', borderColor: '#e6eef0' }}>
            <span>Private User Data Shared</span>
            <strong style={{ color: '#22694a' }}>No (strictly stripped)</strong>
          </li>
        </ul>

        <div className="tg-inline-banner is-info">
          <span><strong>Purpose:</strong> {request.purpose}</span>
        </div>

        {request.sharedDataSummary?.queryPreview && (
          <div>
            <p style={{ margin: '0 0 5px', fontSize: 9, fontWeight: 700, color: '#2b555c' }}>Sanitized Query Preview</p>
            <pre className="tg-code-block">{request.sharedDataSummary.queryPreview}</pre>
          </div>
        )}

        <div className="tg-modal-actions">
          <button className="tg-header-btn" type="button" onClick={onDeny}>Deny</button>
          <button className="button button-primary" type="button" onClick={onApprove}>
            Allow &amp; Run Peer Network
          </button>
        </div>
      </div>
    </div>
  )
}
