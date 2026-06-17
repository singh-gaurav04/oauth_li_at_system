import { apiUrl, parseApiResponse } from './api.js';

/**
 * Calls Sharkdom POST /api/v1/auth/authenticate/cookie with li_at + user_agent.
 */
export async function authenticateCookieSession(session, country) {
  const response = await fetch(apiUrl('/api/linkedin/authenticate-cookie'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      li_at: session.li_at,
      user_agent: session.user_agent,
      country: country || import.meta.env.VITE_LINKEDIN_COUNTRY || 'US',
    }),
  });
  const data = await parseApiResponse(response);
  if (!response.ok) {
    throw new Error(data.error || data.message || 'Cookie authentication failed');
  }
  return data;
}
