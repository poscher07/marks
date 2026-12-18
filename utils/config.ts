export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL || 'https://gradescope-api-wa8y.onrender.com';

export const API_FALLBACK_URL = 'http://localhost:3000';

export function resolveApiUrl(url: string): string {
  if (!url) return API_BASE_URL;
  try {
    const parsed = new URL(url);
    if (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') {
      return url;
    }
  } catch {}
  return url;
}
