export default function ErrorPanel({ error, isScopeError, onRetry, onDisconnect, disconnectLoading }) {
  return (
    <div className="panel error-panel">
      <div className="error-icon" aria-hidden="true">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="12" r="10" />
          <path d="M12 8v4M12 16h.01" />
        </svg>
      </div>
      <h2 className="error-title">Authentication failed</h2>
      <p className="error-message">{error}</p>
      {isScopeError && (
        <div className="callout callout-warn">
          <strong>OpenID Connect required</strong>
          <p>
            Add the product <em>Sign In with LinkedIn using OpenID Connect</em> on the LinkedIn
            Developers Products tab.
          </p>
        </div>
      )}
      <div className="action-bar">
        <button type="button" className="btn btn-primary" onClick={onRetry}>
          Try again
        </button>
        <button
          type="button"
          className="btn btn-ghost-danger"
          onClick={onDisconnect}
          disabled={disconnectLoading}
        >
          Clear session & retry
        </button>
      </div>
    </div>
  );
}
