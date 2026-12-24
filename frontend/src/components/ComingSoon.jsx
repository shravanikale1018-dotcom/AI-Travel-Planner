export function ComingSoon({ title, onBack }) {
  return (
    <main className="page-content coming-page">
      <div className="coming-panel">
        <div className="coming-icon" aria-hidden="true">✦</div>
        <p className="eyebrow">ON THE HORIZON</p>
        <h1>{title}<br /><em>is coming soon.</em></h1>
        <p>This section is not connected to a data provider yet. We’ll keep it honest until its real features are ready.</p>
        <button className="button button-primary" type="button" onClick={onBack}>Back to Dashboard</button>
      </div>
    </main>
  )
}