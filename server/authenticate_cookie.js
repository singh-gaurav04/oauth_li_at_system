const defaultApiBase =
  'https://sharkdom-dweep-agent-g8hhhrhhcghjdmb9.canadacentral-01.azurewebsites.net';

/**
 * POST /api/v1/auth/authenticate/cookie — Connect LinkedIn Cookie (Sharkdom agent API)
 */
export async function authenticateLinkedInCookie({ li_at, user_agent, country }) {
  if (!li_at || !user_agent) {
    throw new Error('li_at and user_agent are required for cookie authentication');
  }
  const apiBase = (process.env.SHARKDOM_API_BASE || defaultApiBase).replace(/\/$/, '');
  const url = `${apiBase}/api/v1/auth/authenticate/cookie`;
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      li_at,
      user_agent,
      country: country || process.env.LINKEDIN_COUNTRY || 'US',
    }),
  });
  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = { raw: text };
    }
  }
  if (!response.ok) {
    const detail =
      data?.detail ||
      data?.message ||
      data?.error ||
      (typeof data === 'string' ? data : null) ||
      `Cookie authentication failed (${response.status})`;
    const err = new Error(
      typeof detail === 'string' ? detail : JSON.stringify(detail),
    );
    err.status = response.status;
    err.body = data;
    throw err;
  }
  return data;
}
