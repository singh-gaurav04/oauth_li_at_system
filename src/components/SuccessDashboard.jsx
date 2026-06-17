import { useState } from 'react';
import { maskLiAt } from '../fetch_li_at.js';

function StatusCard({ title, status, children }) {
  const statusClass =
    status === 'success' ? 'ok' : status === 'error' ? 'fail' : 'pending';
  return (
    <article className={`status-card status-card--${statusClass}`}>
      <header className="status-card-head">
        <h3>{title}</h3>
        <span className={`badge badge--${statusClass}`}>
          {status === 'success' && 'Connected'}
          {status === 'error' && 'Failed'}
          {status === 'pending' && '—'}
        </span>
      </header>
      {children}
    </article>
  );
}

export default function SuccessDashboard({
  result,
  onDisconnect,
  onClearScreen,
  disconnectLoading,
  disconnectMessage,
}) {
  const [showJson, setShowJson] = useState(false);
  const user = result.user;
  const token = result.token;
  const session = result.li_at;
  const cookieOk = Boolean(result.cookieAuth);
  const cookieFail = Boolean(result.cookieAuthError);

  return (
    <div className="panel dashboard-panel">
      <section className="profile-hero">
        {user?.picture ? (
          <img src={user.picture} alt="" className="profile-hero-avatar" />
        ) : (
          <div className="profile-hero-avatar placeholder">
            {(user?.name || 'U').charAt(0)}
          </div>
        )}
        <div className="profile-hero-info">
          <span className="welcome-label">Welcome back</span>
          <h2 className="profile-name">{user?.name || 'LinkedIn member'}</h2>
          {user?.email && <p className="profile-email">{user.email}</p>}
          {user?.sub && <p className="profile-meta">ID · {user.sub}</p>}
        </div>
        <div className="profile-hero-badge">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <path d="M20 6L9 17l-5-5" />
          </svg>
          Verified
        </div>
      </section>

      <div className="status-grid">
        <StatusCard title="OAuth tokens" status="success">
          <ul className="token-list">
            <li>
              <span>Access token</span>
              <code>{maskLiAt(token?.access_token)}</code>
            </li>
            <li>
              <span>Expires in</span>
              <strong>{token?.expires_in ? `${Math.round(token.expires_in / 86400)} days` : '—'}</strong>
            </li>
            <li>
              <span>Scope</span>
              <code className="scope-chip">{token?.scope || '—'}</code>
            </li>
          </ul>
        </StatusCard>

        <StatusCard title="Browser session" status={session?.li_at ? 'success' : 'error'}>
          {session?.li_at ? (
            <ul className="token-list">
              <li>
                <span>li_at</span>
                <code>{maskLiAt(session.li_at)}</code>
              </li>
              <li className="ua-row">
                <span>User agent</span>
                <code className="ua-preview">
                  {session.user_agent && session.user_agent.length > 60
                    ? `${session.user_agent.slice(0, 60)}…`
                    : session.user_agent}
                </code>
              </li>
            </ul>
          ) : (
            <p className="card-empty">Session cookie not captured</p>
          )}
        </StatusCard>

        <StatusCard
          title="Sharkdom cookie API"
          status={cookieOk ? 'success' : cookieFail ? 'error' : 'pending'}
        >
          {cookieOk && (
            <p className="card-success-text">authenticate/cookie completed successfully</p>
          )}
          {cookieFail && (
            <p className="card-error-text">{result.cookieAuthError.message}</p>
          )}
        </StatusCard>
      </div>

      <button
        type="button"
        className="accordion-trigger"
        onClick={() => setShowJson(!showJson)}
        aria-expanded={showJson}
      >
        Technical response (JSON)
        <span className={`chevron ${showJson ? 'open' : ''}`}>›</span>
      </button>
      {showJson && (
        <pre className="json-block">{JSON.stringify(result, null, 2)}</pre>
      )}

      <div className="action-bar action-bar--footer">
        <button
          type="button"
          className="btn btn-danger"
          onClick={onDisconnect}
          disabled={disconnectLoading}
        >
          {disconnectLoading ? 'Disconnecting…' : 'Disconnect & reconnect'}
        </button>
        <button type="button" className="btn btn-ghost" onClick={onClearScreen}>
          Clear view
        </button>
      </div>
      {disconnectMessage && <p className="form-note center">{disconnectMessage}</p>}
    </div>
  );
}
