const API_BASE = import.meta.env.VITE_API_BASE || '';

export async function parseApiResponse(response) {
  const text = await response.text();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    const preview = text.slice(0, 80).replace(/\s+/g, ' ');
    if (preview.startsWith('<!DOCTYPE') || preview.startsWith('<html')) {
      throw new Error(
        'API returned HTML instead of JSON. Is the server running? Use: npm run dev',
      );
    }
    throw new Error(`Unexpected response (${response.status}): ${preview}`);
  }
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('Invalid JSON from API');
  }
}

export function apiUrl(path) {
  return `${API_BASE}${path}`;
}
