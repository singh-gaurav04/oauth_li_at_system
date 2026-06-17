import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { authenticateLinkedInCookie } from './authenticate_cookie.js';
import { runBrowserLinkedInAuth } from './browser_auth.js';
import { disconnectLinkedInSession } from './clear_session.js';
import { exchangeLinkedInCode } from './linkedin_auth.js';

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 3001;

const linkedInClientId = process.env.LINKEDIN_CLIENT_ID || process.env.VITE_LINKEDIN_CLIENT_ID;
const linkedInClientSecret = process.env.LINKEDIN_CLIENT_SECRET;
const defaultRedirectUri = (process.env.LINKEDIN_REDIRECT_URI || 'http://localhost:5173').replace(/\/$/, '');
const browserRedirectUri = (
  process.env.LINKEDIN_BROWSER_REDIRECT_URI ||
  process.env.LINKEDIN_REDIRECT_URI ||
  'http://localhost:5173'
).replace(/\/$/, '');
const defaultScopes = process.env.LINKEDIN_SCOPE || 'openid profile email';
const defaultCountry = process.env.LINKEDIN_COUNTRY || 'US';

async function attachCookieAuth(result, country) {
  if (!result?.li_at?.li_at || !result?.li_at?.user_agent) {
    return result;
  }
  try {
    const cookieAuth = await authenticateLinkedInCookie({
      li_at: result.li_at.li_at,
      user_agent: result.li_at.user_agent,
      country: country || defaultCountry,
    });
    return { ...result, cookieAuth };
  } catch (err) {
    return {
      ...result,
      cookieAuthError: {
        message: err instanceof Error ? err.message : 'Cookie authentication failed',
        status: err.status,
        body: err.body,
      },
    };
  }
}

app.use(cors({ origin: 'http://localhost:5173' }));
app.use(express.json());

app.get('/oauth/callback', (_req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.send(`<!DOCTYPE html>
<html><head><title>LinkedIn login</title></head>
<body style="font-family:system-ui;padding:2rem;text-align:center">
  <h1>LinkedIn authorization complete</h1>
  <p>You can close this tab. Return to the app window.</p>
</body></html>`);
});

app.post('/api/linkedin/browser-auth', async (req, res) => {
  if (!linkedInClientId || !linkedInClientSecret) {
    res.status(500).json({
      error: 'Server missing LINKEDIN_CLIENT_ID or LINKEDIN_CLIENT_SECRET in .env',
    });
    return;
  }
  const redirectUri = (req.body?.redirect_uri || browserRedirectUri).replace(/\/$/, '');
  const scopes = req.body?.scopes || defaultScopes;
  console.log('Browser auth redirect_uri:', redirectUri);
  try {
    const authResult = await runBrowserLinkedInAuth({
      clientId: linkedInClientId,
      clientSecret: linkedInClientSecret,
      redirectUri,
      scopes,
    });
    const result = await attachCookieAuth(authResult, req.body?.country);
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: 'Browser authentication failed',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.post('/api/linkedin/exchange', async (req, res) => {
  const code = req.body?.code;
  const redirectUri = (req.body?.redirect_uri || defaultRedirectUri).replace(/\/$/, '');
  if (!code || typeof code !== 'string') {
    res.status(400).json({ error: 'Missing authorization code' });
    return;
  }
  if (!linkedInClientId || !linkedInClientSecret) {
    res.status(500).json({
      error: 'Server missing LINKEDIN_CLIENT_ID or LINKEDIN_CLIENT_SECRET in .env',
    });
    return;
  }
  try {
    const result = await exchangeLinkedInCode(code, redirectUri, {
      clientId: linkedInClientId,
      clientSecret: linkedInClientSecret,
    });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: 'LinkedIn exchange failed',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.post('/api/linkedin/authenticate-cookie', async (req, res) => {
  const liAt = req.body?.li_at;
  const userAgent = req.body?.user_agent;
  const country = req.body?.country || defaultCountry;
  if (!liAt || !userAgent) {
    res.status(400).json({ error: 'li_at and user_agent are required' });
    return;
  }
  try {
    const cookieAuth = await authenticateLinkedInCookie({
      li_at: liAt,
      user_agent: userAgent,
      country,
    });
    res.json(cookieAuth);
  } catch (err) {
    res.status(err.status || 500).json({
      error: 'Cookie authentication failed',
      message: err instanceof Error ? err.message : 'Unknown error',
      body: err.body,
    });
  }
});

app.post('/api/linkedin/disconnect', async (req, res) => {
  try {
    const resetSharkdom = req.body?.reset_sharkdom !== false;
    const result = await disconnectLinkedInSession({ resetSharkdom });
    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: 'Disconnect failed',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.post('/api/linkedin/fetch-li-at', async (_req, res) => {
  try {
    const { fetchLiAtCookie } = await import('./fetch_li_at.js');
    const liAtData = await fetchLiAtCookie();
    res.json(liAtData);
  } catch (err) {
    res.status(500).json({
      error: 'Failed to fetch li_at and user_agent',
      message: err instanceof Error ? err.message : 'Unknown error',
    });
  }
});

app.listen(port, () => {
  console.log(`LinkedIn OAuth API running at http://localhost:${port}`);
  console.log(`Browser OAuth callback: ${browserRedirectUri}`);
});
