import { useState } from 'react';
import { clearLocalAuthState, disconnectLinkedIn } from './disconnect.js';
import ErrorPanel from './components/ErrorPanel.jsx';
import Layout from './components/Layout.jsx';
import LoadingPanel from './components/LoadingPanel.jsx';
import SignInPanel from './components/SignInPanel.jsx';
import SuccessDashboard from './components/SuccessDashboard.jsx';
import { getBrowserRedirectUri, runBrowserLinkedInAuth } from './fetch_li_at.js';
import './App.css';

const LINKEDIN_CLIENT_ID = import.meta.env.VITE_LINKEDIN_CLIENT_ID;

function getScopes() {
  const configured = import.meta.env.VITE_LINKEDIN_SCOPE?.trim();
  if (configured) {
    return configured;
  }
  return 'openid profile email';
}

function isScopeError(message) {
  if (!message) {
    return false;
  }
  const lower = message.toLowerCase();
  return lower.includes('scope') || lower.includes('permission');
}

export default function App() {
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState(null);
  const [result, setResult] = useState(null);
  const [disconnectStatus, setDisconnectStatus] = useState('idle');
  const [disconnectMessage, setDisconnectMessage] = useState(null);

  const handleSignIn = async () => {
    if (!LINKEDIN_CLIENT_ID) {
      setError('Set VITE_LINKEDIN_CLIENT_ID in .env');
      setStatus('error');
      return;
    }
    setStatus('loading');
    setError(null);
    setResult(null);
    setDisconnectMessage(null);
    try {
      const data = await runBrowserLinkedInAuth(getScopes());
      setResult(data);
      setStatus('success');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
      setStatus('error');
    }
  };

  const handleReset = () => {
    setStatus('idle');
    setError(null);
    setResult(null);
    setDisconnectStatus('idle');
    setDisconnectMessage(null);
    clearLocalAuthState();
  };

  const handleDisconnect = async () => {
    setDisconnectStatus('loading');
    setDisconnectMessage(null);
    setError(null);
    try {
      const data = await disconnectLinkedIn(true);
      handleReset();
      setDisconnectStatus('success');
      setDisconnectMessage(data.message);
    } catch (err) {
      setDisconnectStatus('error');
      setDisconnectMessage(err instanceof Error ? err.message : 'Disconnect failed');
    }
  };

  return (
    <Layout status={status}>
      <div className="content-card">
        {status === 'idle' && (
          <SignInPanel
            onSignIn={handleSignIn}
            onDisconnect={handleDisconnect}
            disconnectStatus={disconnectStatus}
            disconnectMessage={disconnectMessage}
            hasClientId={Boolean(LINKEDIN_CLIENT_ID)}
            redirectUri={getBrowserRedirectUri()}
            scopes={getScopes()}
          />
        )}
        {status === 'loading' && <LoadingPanel />}
        {status === 'error' && (
          <ErrorPanel
            error={error}
            isScopeError={isScopeError(error)}
            onRetry={handleReset}
            onDisconnect={handleDisconnect}
            disconnectLoading={disconnectStatus === 'loading'}
          />
        )}
        {status === 'success' && result && (
          <SuccessDashboard
            result={result}
            onDisconnect={handleDisconnect}
            onClearScreen={handleReset}
            disconnectLoading={disconnectStatus === 'loading'}
            disconnectMessage={disconnectMessage}
          />
        )}
      </div>
    </Layout>
  );
}
