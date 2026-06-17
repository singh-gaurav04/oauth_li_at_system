import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';
import { exchangeLinkedInCode } from './linkedin_auth.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultSessionDir = path.join(__dirname, '..', '.linkedin-session');

async function extractLinkedInSession(context, page) {
  const readLiAt = async () => {
    const cookies = await context.cookies('https://www.linkedin.com');
    return cookies.find((cookie) => cookie.name === 'li_at');
  };
  let liAtCookie = await readLiAt();
  if (!liAtCookie?.value) {
    await page.goto('https://www.linkedin.com/feed/', {
      waitUntil: 'domcontentloaded',
      timeout: 90000,
    });
    for (let attempt = 0; attempt < 30; attempt += 1) {
      liAtCookie = await readLiAt();
      if (liAtCookie?.value) {
        break;
      }
      await page.waitForTimeout(2000);
    }
  }
  if (!liAtCookie?.value) {
    throw new Error(
      'li_at cookie not found. Finish LinkedIn login in the browser window and wait until the feed loads.',
    );
  }
  const userAgent = await page.evaluate(() => navigator.userAgent);
  return {
    li_at: liAtCookie.value,
    user_agent: userAgent,
    expires: liAtCookie.expires,
    domain: liAtCookie.domain,
    httpOnly: liAtCookie.httpOnly,
    secure: liAtCookie.secure,
  };
}

/**
 * One browser window: OAuth + li_at + user_agent in the same LinkedIn session.
 */
export async function runBrowserLinkedInAuth(options) {
  const {
    clientId,
    clientSecret,
    redirectUri,
    scopes,
    sessionDir = process.env.LINKEDIN_SESSION_DIR || defaultSessionDir,
  } = options;
  const normalizedRedirect = redirectUri.replace(/\/$/, '');
  const userAgent = process.env.LINKEDIN_USER_AGENT;
  let context;
  try {
    context = await chromium.launchPersistentContext(sessionDir, {
      headless: false,
      viewport: { width: 1280, height: 800 },
      ...(userAgent ? { userAgent } : {}),
    });
    const page = context.pages()[0] ?? (await context.newPage());
    const state = crypto.randomUUID();
    const authParams = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      redirect_uri: normalizedRedirect,
      scope: scopes,
      state,
    });
    console.log('Playwright OAuth redirect_uri:', normalizedRedirect);
    await page.goto(`https://www.linkedin.com/oauth/v2/authorization?${authParams}`, {
      waitUntil: 'domcontentloaded',
      timeout: 120000,
    });
    await page.waitForURL(
      (url) => {
        const href = url.toString();
        return href.startsWith(normalizedRedirect) && href.includes('code=');
      },
      { timeout: 300000 },
    );
    const callbackUrl = new URL(page.url());
    const code = callbackUrl.searchParams.get('code');
    if (!code) {
      throw new Error('Authorization code missing from callback URL');
    }
    const oauthResult = await exchangeLinkedInCode(code, normalizedRedirect, {
      clientId,
      clientSecret,
    });
    const liAtData = await extractLinkedInSession(context, page);
    return {
      ...oauthResult,
      li_at: liAtData,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Browser auth failed';
    if (
      message.includes('Target page') ||
      message.includes('browser has been closed') ||
      message.includes('Context closed')
    ) {
      throw new Error(
        'Browser was closed too early. Sign in again and keep the window open until LinkedIn redirects back.',
      );
    }
    throw err;
  } finally {
    if (context) {
      await context.close();
    }
  }
}
