import { apiUrl, parseApiResponse } from './api.js';

export function getBrowserRedirectUri() {
  const configured =
    import.meta.env.VITE_LINKEDIN_BROWSER_REDIRECT_URI?.trim() ||
    import.meta.env.VITE_LINKEDIN_REDIRECT_URI?.trim();
  if (configured) {
    return configured.replace(/\/$/, '');
  }
  return 'http://localhost:5173';
}

/**
 * Opens one Playwright browser: OAuth login + li_at + user_agent in the same session.
 */
export async function runBrowserLinkedInAuth(scopes) {
  const response = await fetch(apiUrl('/api/linkedin/browser-auth'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      redirect_uri: getBrowserRedirectUri(),
      scopes,
      country: import.meta.env.VITE_LINKEDIN_COUNTRY || 'US',
    }),
  });
  const data = await parseApiResponse(response);
  if (!response.ok) {
    throw new Error(data.error || data.message || 'Browser authentication failed');
  }
  return data;
}

export function maskLiAt(value) {
  if (!value || value.length < 12) {
    return '***';
  }
  return `${value.slice(0, 6)}…${value.slice(-4)}`;
}
