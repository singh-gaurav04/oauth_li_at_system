# LinkedIn OAuth — React single page

Minimal demo: one React page for LinkedIn OpenID Connect sign-in, plus a small Express API to exchange the authorization code (client secret stays on the server).

## Setup

1. Create an app at [LinkedIn Developers](https://www.linkedin.com/developers/apps).
2. Enable **Sign In with LinkedIn using OpenID Connect**.
3. Add redirect URL: `http://localhost:5173`
4. Copy `.env.example` to `.env` and fill in values:

```env
LINKEDIN_CLIENT_ID=...
LINKEDIN_CLIENT_SECRET=...
LINKEDIN_REDIRECT_URI=http://localhost:5173
VITE_LINKEDIN_CLIENT_ID=...          # same as LINKEDIN_CLIENT_ID
VITE_LINKEDIN_REDIRECT_URI=http://localhost:5173
PORT=3001
```

5. Install and run:

```bash
npm install
npm run dev
```

Open http://localhost:5173 and click **Sign in with LinkedIn**.

## What result OAuth provides

After a successful sign-in, the app shows two parts:

### 1. Token response (`POST https://www.linkedin.com/oauth/v2/accessToken`)

| Field | Description |
|-------|-------------|
| `access_token` | Bearer token for LinkedIn APIs (e.g. userinfo) |
| `expires_in` | Lifetime in seconds (~60 days) |
| `scope` | Granted scopes, e.g. `"openid profile email"` |
| `token_type` | Usually `"Bearer"` |
| `id_token` | JWT with OpenID claims (sub, name, email, picture, etc.) |

Example:

```json
{
  "access_token": "AQV...",
  "expires_in": 5183999,
  "scope": "openid profile email",
  "token_type": "Bearer",
  "id_token": "eyJhbGciOiJSUzI1NiIs..."
}
```

### 2. User profile (`GET https://api.linkedin.com/v2/userinfo`)

| Field | Description |
|-------|-------------|
| `sub` | Stable LinkedIn member ID (use as primary key) |
| `name` | Full display name |
| `given_name` | First name |
| `family_name` | Last name |
| `email` | Email (if scope `email` granted) |
| `email_verified` | Whether email is verified |
| `picture` | Profile photo URL |
| `locale` | Locale string |

Example:

```json
{
  "sub": "abc123",
  "name": "Jane Doe",
  "given_name": "Jane",
  "family_name": "Doe",
  "email": "jane@example.com",
  "email_verified": true,
  "picture": "https://media.licdn.com/...",
  "locale": "en-US"
}
```

The UI displays the combined `{ token, user }` JSON after login.

## Flow

```
User → LinkedIn authorize → redirect with ?code=...&state=...
     → React reads code → POST /api/linkedin/exchange
     → Server exchanges code → fetches userinfo → returns JSON
```

## Notes

- Scopes: `openid profile email` (current OIDC product; legacy `r_liteprofile` is deprecated).
- Never put `LINKEDIN_CLIENT_SECRET` in the React app; only `VITE_*` client id and redirect URI belong in the frontend.
