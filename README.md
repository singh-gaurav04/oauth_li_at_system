# LinkedIn OAuth + li_at Session Connector

1. signs in with LinkedIn (OIDC),
2. fetches LinkedIn session cookie `li_at` and `user_agent` using Playwright,
3. calls Sharkdom `authenticate/cookie` API automatically.

## Setup

1. Create an app at [LinkedIn Developers](https://www.linkedin.com/developers/apps).
2. Enable **Sign In with LinkedIn using OpenID Connect**.
3. Add this redirect URL in LinkedIn Auth settings (must match exactly):
  - `http://localhost:5173`
4. Copy `.env.example` to `.env` and fill values:

```env
VITE_LINKEDIN_CLIENT_ID=your_client_id
LINKEDIN_CLIENT_ID=your_client_id
LINKEDIN_CLIENT_SECRET=your_client_secret
LINKEDIN_REDIRECT_URI=http://localhost:5173
LINKEDIN_BROWSER_REDIRECT_URI=http://localhost:5173
VITE_LINKEDIN_REDIRECT_URI=http://localhost:5173
VITE_LINKEDIN_BROWSER_REDIRECT_URI=http://localhost:5173
PORT=3001
SHARKDOM_API_BASE=https://sharkdom-dweep-agent-g8hhhrhhcghjdmb9.canadacentral-01.azurewebsites.net
LINKEDIN_COUNTRY=US
```

1. Install and run:

```bash
npm install
npx playwright install chromium
npm run dev
```

Open `http://localhost:5173` and click **Sign in with LinkedIn**.

## How we fetch `li_at` token

`li_at` is not returned by OAuth token endpoints. It is a browser session cookie, so we fetch it from a real browser context:

1. Frontend calls `POST /api/linkedin/browser-auth`.
2. Backend launches Playwright persistent Chromium (`.linkedin-session`).
3. Browser opens LinkedIn OAuth URL.
4. After successful redirect, backend exchanges authorization code for access token.
5. In the same browser context, backend reads cookies from `linkedin.com` and extracts:
  - `li_at`
  - `user_agent` (via `navigator.userAgent`)
6. Backend returns `{ token, user, li_at }` and then calls Sharkdom cookie auth.

Relevant files:

- `server/browser_auth.js` (OAuth + cookie capture in same browser session)
- `server/fetch_li_at.js` (cookie extraction helper)
- `server/authenticate_cookie.js` (Sharkdom API call)
- `server/index.js` (API routes)

## API called after li_at fetch

After `li_at` and `user_agent` are available, backend calls:

`POST {SHARKDOM_API_BASE}/api/v1/auth/authenticate/cookie`

Payload:

```json
{
  "li_at": "...",
  "user_agent": "...",
  "country": "US"
}
```

## Request and response samples

### 1) Browser auth API

Endpoint:

`POST http://localhost:3001/api/linkedin/browser-auth`

Request body (input):

```json
{
  "redirect_uri": "http://localhost:5173",
  "scopes": "openid profile email",
  "country": "US"
}
```

Response body (success output):

```json
{
  "token": {
    "access_token": "AQV...",
    "expires_in": 5183999,
    "scope": "email,openid,profile",
    "token_type": "Bearer",
    "id_token": "eyJ..."
  },
  "user": {
    "sub": "abc123",
    "name": "Jane Doe",
    "given_name": "Jane",
    "family_name": "Doe",
    "email": "jane@example.com",
    "email_verified": true,
    "picture": "https://media.licdn.com/...",
    "locale": "en-US"
  },
  "li_at": {
    "li_at": "AQEDAR...",
    "user_agent": "Mozilla/5.0 (...)",
    "expires": 1735689600,
    "domain": ".www.linkedin.com",
    "httpOnly": true,
    "secure": true
  },
  "cookieAuth": {
    "status": "ok"
  }
}
```

Response body (error output):

```json
{
  "error": "Browser authentication failed",
  "message": "The redirect_uri does not match the registered value"
}
```

### 2) Cookie auth API (manual call)

Endpoint:

`POST http://localhost:3001/api/linkedin/authenticate-cookie`

Request body (input):

```json
{
  "li_at": "AQEDAR...",
  "user_agent": "Mozilla/5.0 (...)",
  "country": "US"
}
```

Response body (success output):

```json
{
  "status": "ok",
  "message": "LinkedIn cookie connected"
}
```

Response body (error output):

```json
{
  "error": "Cookie authentication failed",
  "message": "Invalid LinkedIn session"
}
```

### 3) Disconnect API

Endpoint:

`POST http://localhost:3001/api/linkedin/disconnect`

Request body (input):

```json
{
  "reset_sharkdom": true
}
```

Response body (success output):

```json
{
  "message": "Session cleared. You can sign in again with OAuth.",
  "browserSession": {
    "cleared": true,
    "path": "C:\\DEVELOPMENT\\test\\oauth\\.linkedin-session"
  },
  "sharkdomReset": {
    "status": "ok"
  },
  "sharkdomResetError": null
}
```

## Response shown in UI

The success screen shows combined response data:

- `token` (`access_token`, `id_token`, `expires_in`, `scope`)
- `user` (from LinkedIn `userinfo` or `id_token` fallback)
- `li_at` (`li_at`, `user_agent`, cookie metadata)
- `cookieAuth` (Sharkdom response) or `cookieAuthError`

## Reconnect / clear session

Use **Disconnect & reconnect** button in UI. It:

- deletes Playwright session folder (`.linkedin-session`),
- clears local auth view/state,
- calls Sharkdom `POST /dweep/reset` (best effort).

## Notes

- Scope should be `openid profile email`.
- `redirect_uri` must exactly match LinkedIn app settings (`localhost` vs `127.0.0.1`, trailing slash, and port all matter).
- Never expose `LINKEDIN_CLIENT_SECRET` in frontend code.

