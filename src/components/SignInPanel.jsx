import { useState } from 'react';

export default function SignInPanel({
  onSignIn,
  onDisconnect,
  disconnectStatus,
  disconnectMessage,
  hasClientId,
  redirectUri,
  scopes,
}) {
  const [showSetup, setShowSetup] = useState(false);

  return (
    <div className="panel sign-in-panel">
      <div className="hero">
        <h2 className="hero-title">Connect your LinkedIn account</h2>
        <p className="hero-text">
          One secure browser flow collects OAuth tokens, session cookies, and registers your
          account with Sharkdom.
        </p>
      </div>

      <div className="cta-block">
        <button
          type="button"
          className="btn btn-primary btn-lg"
          onClick={onSignIn}
          disabled={!hasClientId}
        >
          <svg className="btn-icon" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
            <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z" />
          </svg>
          Sign in with LinkedIn
        </button>
        {!hasClientId && (
          <p className="inline-alert">Add <code>VITE_LINKEDIN_CLIENT_ID</code> to .env and restart.</p>
        )}
        <button
          type="button"
          className="btn btn-ghost"
          onClick={onDisconnect}
          disabled={disconnectStatus === 'loading'}
        >
          {disconnectStatus === 'loading' ? 'Clearing session…' : 'Clear saved session'}
        </button>
        {disconnectMessage && <p className="form-note">{disconnectMessage}</p>}
      </div>

      <button
        type="button"
        className="accordion-trigger"
        onClick={() => setShowSetup(!showSetup)}
        aria-expanded={showSetup}
      >
        Developer setup
        <span className={`chevron ${showSetup ? 'open' : ''}`}>›</span>
      </button>
      {showSetup && (
        <div className="setup-card">
          <dl className="meta-list">
            <dt>Redirect URL</dt>
            <dd><code>{redirectUri}</code></dd>
            <dt>Scopes</dt>
            <dd><code>{scopes}</code></dd>
          </dl>
          <p className="setup-note">
            Enable <strong>Sign In with LinkedIn using OpenID Connect</strong>, add the redirect
            URL above, and run <code>npm run dev</code>.
          </p>
        </div>
      )}
    </div>
  );
}
