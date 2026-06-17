import fs from 'fs/promises';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const defaultSessionDir = path.join(__dirname, '..', '.linkedin-session');

const defaultApiBase =
  'https://sharkdom-dweep-agent-g8hhhrhhcghjdmb9.canadacentral-01.azurewebsites.net';

export async function clearLinkedInBrowserSession() {
  const sessionDir = process.env.LINKEDIN_SESSION_DIR || defaultSessionDir;
  try {
    await fs.rm(sessionDir, { recursive: true, force: true });
    return { cleared: true, path: sessionDir };
  } catch (err) {
    if (err && typeof err === 'object' && 'code' in err && err.code === 'ENOENT') {
      return { cleared: true, path: sessionDir, note: 'Session folder did not exist' };
    }
    throw err;
  }
}

export async function resetSharkdomSession() {
  const apiBase = (process.env.SHARKDOM_API_BASE || defaultApiBase).replace(/\/$/, '');
  const url = `${apiBase}/dweep/reset`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { Accept: 'application/json' },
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
    const message =
      data?.detail || data?.message || `Sharkdom reset failed (${response.status})`;
    const err = new Error(typeof message === 'string' ? message : JSON.stringify(message));
    err.status = response.status;
    err.body = data;
    throw err;
  }
  return data;
}

export async function disconnectLinkedInSession(options = {}) {
  const sessionResult = await clearLinkedInBrowserSession();
  let sharkdomReset = null;
  let sharkdomResetError = null;
  if (options.resetSharkdom !== false) {
    try {
      sharkdomReset = await resetSharkdomSession();
    } catch (err) {
      sharkdomResetError = {
        message: err instanceof Error ? err.message : 'Sharkdom reset failed',
        status: err.status,
        body: err.body,
      };
    }
  }
  return {
    message: 'Session cleared. You can sign in again with OAuth.',
    browserSession: sessionResult,
    sharkdomReset,
    sharkdomResetError,
  };
}
