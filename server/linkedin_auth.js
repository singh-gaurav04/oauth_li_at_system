export function decodeIdTokenProfile(idToken) {
  if (!idToken || typeof idToken !== 'string') {
    return null;
  }
  const parts = idToken.split('.');
  if (parts.length < 2) {
    return null;
  }
  try {
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const payload = JSON.parse(Buffer.from(base64, 'base64').toString('utf8'));
    return {
      sub: payload.sub,
      name: payload.name,
      given_name: payload.given_name,
      family_name: payload.family_name,
      email: payload.email,
      email_verified: payload.email_verified,
      picture: payload.picture,
      locale: payload.locale,
      source: 'id_token',
    };
  } catch {
    return null;
  }
}

export async function exchangeLinkedInCode(code, redirectUri, credentials) {
  const clientId = credentials.clientId;
  const clientSecret = credentials.clientSecret;
  const tokenBody = new URLSearchParams({
    grant_type: 'authorization_code',
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri.replace(/\/$/, ''),
  });
  const tokenResponse = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: tokenBody,
  });
  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok) {
    const message = tokenData.error_description || tokenData.error || 'Token exchange failed';
    throw new Error(message);
  }
  const userInfoResponse = await fetch('https://api.linkedin.com/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.access_token}` },
  });
  let userInfo = null;
  let userInfoError = null;
  if (userInfoResponse.ok) {
    userInfo = await userInfoResponse.json();
  } else {
    const errorBody = await userInfoResponse.text();
    userInfoError = { status: userInfoResponse.status, body: errorBody };
    userInfo = decodeIdTokenProfile(tokenData.id_token);
  }
  return {
    token: tokenData,
    user: userInfo,
    ...(userInfoError ? { userInfoError } : {}),
  };
}
