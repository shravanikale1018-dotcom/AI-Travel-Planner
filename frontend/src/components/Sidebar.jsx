export function Sidebar({ items, activeSection, isOpen, onNavigate, onClose, isAuthenticated, userRole }) {
  const publicItems = items.filter((item) => !item.requiresAuth)
  const accountItems = items.filter((item) =>
    item.requiresAuth && (!item.adminOnly || userRole === 'ADMIN'))

  return (
    <>
      <button
        className={`sidebar-backdrop${isOpen ? ' is-visible' : ''}`}
        type="button"
        aria-label="Close navigation menu"
        onClick={onClose}
      />
      <aside className={`sidebar${isOpen ? ' is-open' : ''}`}>
        <div className="sidebar-brand">
          <span className="brand-emblem" aria-hidden="true"><i /><i /><i /></span>
          <span className="brand-name">TripGenie AI<span>OPEN AGENTIC WEB</span></span>
          <button className="sidebar-close" type="button" aria-label="Close navigation menu" onClick={onClose}>×</button>
        </div>

        <div className="sidebar-label">TRIPGENIE WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Main navigation">
          {publicItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item${activeSection === item.id ? ' is-active' : ''}`}
              aria-current={activeSection === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-label explore-label">SAVED ACCOUNT</div>
        <nav className="sidebar-nav" aria-label="Account navigation">
          {accountItems.map((item) => (
            <button
              key={item.id}
              type="button"
              className={`nav-item${activeSection === item.id ? ' is-active' : ''}`}
              aria-current={activeSection === item.id ? 'page' : undefined}
              onClick={() => onNavigate(item.id)}
            >
              <span className="nav-icon" aria-hidden="true">{item.icon}</span>
              <span>{item.label}</span>
              {!isAuthenticated && <span className="nav-soon">Sign in</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="sidebar-tip-mark" aria-hidden="true">✦</div>
          <p>Six agents.<br />One smart journey.</p>
          <span>POWERED BY NEURO SAN DATA</span>
        </div>
      </aside>
    </>
  )
}
