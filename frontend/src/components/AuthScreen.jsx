import { useEffect, useState } from 'react'
import { login, register, requestOtp, verifyOtp } from '../tripApi'

function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${minutes}:${String(remainingSeconds).padStart(2, '0')}`
}

export function AuthScreen({ onAuthenticated, onRetry, connectionError = '' }) {
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [step, setStep] = useState('email')
  const [authMode, setAuthMode] = useState('otp')
  const [passwordMode, setPasswordMode] = useState('login')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [phone, setPhone] = useState('')
  const [isPasswordSubmitting, setIsPasswordSubmitting] = useState(false)
  const [isSending, setIsSending] = useState(false)
  const [isVerifying, setIsVerifying] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [secondsUntilResend, setSecondsUntilResend] = useState(0)
  const [secondsUntilExpiry, setSecondsUntilExpiry] = useState(0)
  const [resendAt, setResendAt] = useState(0)
  const [expiresAt, setExpiresAt] = useState(0)

  useEffect(() => {
    if (step !== 'verify') return undefined

    const timer = window.setInterval(() => {
      const now = Date.now()
      setSecondsUntilResend(Math.max(0, Math.ceil((resendAt - now) / 1000)))
      setSecondsUntilExpiry(Math.max(0, Math.ceil((expiresAt - now) / 1000)))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [step, resendAt, expiresAt])

  async function sendCode() {
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.')
      return
    }

    setError('')
    setNotice('')
    setIsSending(true)
    try {
      const response = await requestOtp(normalizedEmail)
      const now = Date.now()
      setEmail(normalizedEmail)
      setStep('verify')
      setOtp('')
      setNotice(response.message)
      setResendAt(now + response.resendAfterSeconds * 1000)
      setExpiresAt(now + response.expiresInSeconds * 1000)
    } catch (requestError) {
      setError(requestError.message)
    } finally {
      setIsSending(false)
    }
  }

  async function handleVerify(event) {
    event.preventDefault()
    if (!/^[0-9]{6}$/.test(otp)) {
      setError('Enter the six-digit code from your email.')
      return
    }

    setError('')
    setIsVerifying(true)
    try {
      const user = await verifyOtp(email, otp)
      onAuthenticated(user)
    } catch (verifyError) {
      setError(verifyError.message)
    } finally {
      setIsVerifying(false)
    }
  }

  async function handlePasswordSubmit(event) {
    event.preventDefault()
    const normalizedEmail = email.trim().toLowerCase()
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError('Enter a valid email address.')
      return
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.')
      return
    }

    setError('')
    setIsPasswordSubmitting(true)
    try {
      const user = passwordMode === 'register'
        ? await register(normalizedEmail, password, displayName, phone)
        : await login(normalizedEmail, password)
      onAuthenticated(user)
    } catch (passwordError) {
      setError(passwordError.message)
    } finally {
      setIsPasswordSubmitting(false)
    }
  }

  function changeEmail() {
    setStep('email')
    setOtp('')
    setError('')
    setNotice('')
  }

  return (
    <main className="auth-screen">
      <div className="auth-frame">
        <section className="auth-brand-panel">
          <div className="auth-brand-lockup">
            <span className="brand-emblem" aria-hidden="true"><i /><i /><i /></span>
            <span className="brand-name">smart travel<span>PLANNER</span></span>
          </div>
          <div className="auth-brand-message">
            <p className="eyebrow eyebrow-light">A MORE PERSONAL WAY TO GO</p>
            <h1>Your next<br />chapter is<br /><em>out there.</em></h1>
            <p>Sign in to keep your journeys, dates, and plans together.</p>
          </div>
          <div className="auth-brand-footer"><span /> Thoughtful travel starts here</div>
        </section>

        <section className="auth-form-panel" aria-labelledby="auth-title">
          <div className="auth-mobile-brand">
            <span className="brand-emblem" aria-hidden="true"><i /><i /><i /></span>
            <span className="brand-name">smart travel<span>PLANNER</span></span>
          </div>

          {connectionError ? (
            <div className="auth-content">
              <div className="auth-icon" aria-hidden="true">!</div>
              <p className="eyebrow">SERVICE CONNECTION</p>
              <h2 id="auth-title">We can’t reach<br />your travel desk.</h2>
              <p className="auth-description">{connectionError}</p>
              <button className="auth-submit" type="button" onClick={onRetry}>Try again <span aria-hidden="true">↗</span></button>
            </div>
          ) : step === 'email' ? (
            <div className="auth-content">
              <p className="eyebrow">WELCOME BACK</p>
              <h2 id="auth-title">Sign in to<br />your journey.</h2>
              <div className="auth-mode-tabs" role="tablist" aria-label="Sign-in method">
                <button type="button" className={authMode === 'otp' ? 'is-active' : ''} onClick={() => { setAuthMode('otp'); setError('') }}>Email code</button>
                <button type="button" className={authMode === 'password' ? 'is-active' : ''} onClick={() => { setAuthMode('password'); setError('') }}>Password</button>
              </div>
              {authMode === 'password' && (
                <div className="auth-mode-tabs auth-mode-tabs-secondary" role="tablist" aria-label="Password account action">
                  <button type="button" className={passwordMode === 'login' ? 'is-active' : ''} onClick={() => { setPasswordMode('login'); setError('') }}>Sign in</button>
                  <button type="button" className={passwordMode === 'register' ? 'is-active' : ''} onClick={() => { setPasswordMode('register'); setError('') }}>Create account</button>
                </div>
              )}
              <p className="auth-description">
                {authMode === 'otp'
                  ? 'Enter your email and we’ll send a one-time verification code.'
                  : passwordMode === 'register'
                    ? 'Create a secure account for your saved trips.'
                    : 'Sign in with your registered email and password.'}
              </p>
              {authMode === 'otp' ? (
                <form onSubmit={(event) => { event.preventDefault(); sendCode() }}>
                  <label className="auth-field">
                    <span>Email address</span>
                    <input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError('') }} placeholder="you@example.com" autoComplete="email" required />
                  </label>
                  {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                  <button className="auth-submit" type="submit" disabled={isSending}>
                    {isSending ? <><span className="spinner" /> Sending code...</> : <>Send OTP <span aria-hidden="true">↗</span></>}
                  </button>
                </form>
              ) : (
                <form onSubmit={handlePasswordSubmit}>
                  {passwordMode === 'register' && (
                    <label className="auth-field">
                      <span>Display name</span>
                      <input value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Your name" maxLength={80} />
                    </label>
                  )}
                  <label className="auth-field">
                    <span>Email address</span>
                    <input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setError('') }} placeholder="you@example.com" autoComplete="email" required />
                  </label>
                  {passwordMode === 'register' && (
                    <label className="auth-field">
                      <span>Phone (optional)</span>
                      <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="+91 98765 43210" maxLength={30} />
                    </label>
                  )}
                  <label className="auth-field">
                    <span>Password</span>
                    <input type="password" value={password} onChange={(event) => { setPassword(event.target.value); setError('') }} autoComplete={passwordMode === 'register' ? 'new-password' : 'current-password'} minLength={8} maxLength={100} required />
                  </label>
                  {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                  <button className="auth-submit" type="submit" disabled={isPasswordSubmitting}>
                    {isPasswordSubmitting
                      ? <><span className="spinner" /> Please wait...</>
                      : passwordMode === 'register'
                        ? <>Create account <span aria-hidden="true">↗</span></>
                        : <>Sign in <span aria-hidden="true">↗</span></>}
                  </button>
                </form>
              )}
              <p className="auth-privacy">We’ll only use this address to secure your account.</p>
            </div>
          ) : (
            <div className="auth-content">
              <button className="auth-back" type="button" onClick={changeEmail}>← Change email</button>
              <p className="eyebrow">CHECK YOUR INBOX</p>
              <h2 id="auth-title">Enter your<br />six-digit code.</h2>
              <p className="auth-description">We sent a verification code to <strong>{email}</strong>.</p>
              <form onSubmit={handleVerify}>
                <label className="auth-field">
                  <span>Verification code</span>
                  <input
                    className="otp-input"
                    type="text"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={otp}
                    onChange={(event) => { setOtp(event.target.value.replace(/\D/g, '').slice(0, 6)); setError('') }}
                    placeholder="000000"
                    aria-label="Six-digit verification code"
                    required
                  />
                </label>
                <div className="otp-timers">
                  <span>{secondsUntilExpiry > 0 ? `Code expires in ${formatDuration(secondsUntilExpiry)}` : 'This code may have expired. Request another.'}</span>
                  <button type="button" onClick={sendCode} disabled={isSending || secondsUntilResend > 0}>
                    {secondsUntilResend > 0 ? `Resend in ${secondsUntilResend}s` : 'Resend code'}
                  </button>
                </div>
                {notice && <p className="auth-message auth-notice" role="status">{notice}</p>}
                {error && <p className="auth-message auth-error" role="alert">{error}</p>}
                <button className="auth-submit" type="submit" disabled={isVerifying || secondsUntilExpiry === 0}>
                  {isVerifying ? <><span className="spinner" /> Verifying...</> : <>Verify and continue <span aria-hidden="true">↗</span></>}
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
      <p className="auth-footer">SMART TRAVEL PLANNER <span>·</span> YOUR PLANS STAY YOURS</p>
    </main>
  )
}
