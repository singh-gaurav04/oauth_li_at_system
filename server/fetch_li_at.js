import path from 'path';
import { fileURLToPath } from 'url';
import { chromium } from 'playwright';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultSessionDir = path.join(__dirname, '..', '.linkedin-session');

/**
 * Reads li_at and user_agent from linkedin.com using a saved browser profile.
 * OAuth access_token is separate — li_at only exists on www.linkedin.com after a web login.
 */
export async function fetchLiAtCookie(options = {}) {
  const sessionDir = options.sessionDir || process.env.LINKEDIN_SESSION_DIR || defaultSessionDir;
  const headless = options.headless ?? process.env.LINKEDIN_HEADLESS === 'true';
  const timeoutMs = options.timeoutMs ?? 120000;
  const userAgent = options.userAgent || process.env.LINKEDIN_USER_AGENT;
  const context = await chromium.launchPersistentContext(sessionDir, {
    headless,
    viewport: { width: 1280, height: 800 },
    ...(userAgent ? { userAgent } : {}),
  });
  try {
    const page = context.pages()[0] ?? (await context.newPage());
    await page.goto('https://www.linkedin.com/feed/', {
      waitUntil: 'domcontentloaded',
      timeout: timeoutMs,
    });
    if (!headless) {
      await waitForLiAtOrLogin(page, timeoutMs);
    }
    const cookies = await context.cookies('https://www.linkedin.com');
    const liAtCookie = cookies.find((cookie) => cookie.name === 'li_at');
    if (!liAtCookie?.value) {
      throw new Error(
        'li_at cookie not found. Log in to LinkedIn in the opened browser window (first run), then retry.',
      );
    }
    const browserUserAgent = await page.evaluate(() => navigator.userAgent);
    return {
      li_at: liAtCookie.value,
      user_agent: browserUserAgent,
      expires: liAtCookie.expires,
      domain: liAtCookie.domain,
      httpOnly: liAtCookie.httpOnly,
      secure: liAtCookie.secure,
    };
  } finally {
    await context.close();
  }
}

async function waitForLiAtOrLogin(page, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    const cookies = await page.context().cookies('https://www.linkedin.com');
    const hasLiAt = cookies.some((cookie) => cookie.name === 'li_at' && cookie.value);
    if (hasLiAt) {
      return;
    }
    const url = page.url();
    const isLoggedInFeed = /linkedin\.com\/(feed|in\/)/.test(url);
    if (isLoggedInFeed) {
      await page.waitForTimeout(1500);
      const retryCookies = await page.context().cookies('https://www.linkedin.com');
      if (retryCookies.some((cookie) => cookie.name === 'li_at' && cookie.value)) {
        return;
      }
    }
    await page.waitForTimeout(1000);
  }
  throw new Error('Timed out waiting for LinkedIn login and li_at cookie.');
}
