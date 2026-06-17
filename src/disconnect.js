import { apiUrl, parseApiResponse } from './api.js';

/**
 * Clears saved LinkedIn browser cookies (Playwright profile) and optional Sharkdom session.
 */
export async function disconnectLinkedIn(resetSharkdom = true) {
  const response = await fetch(apiUrl('/api/linkedin/disconnect'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ reset_sharkdom: resetSharkdom }),
  });
  const data = await parseApiResponse(response);
  if (!response.ok) {
    throw new Error(data.error || data.message || 'Disconnect failed');
  }
  return data;
}

export function clearLocalAuthState() {
  sessionStorage.removeItem('linkedin_oauth_state');
  window.history.replaceState({}, '', window.location.pathname);
}
