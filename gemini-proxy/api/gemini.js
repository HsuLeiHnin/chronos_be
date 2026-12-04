import { timingSafeEqual } from 'node:crypto';

// Relays Gemini API calls from the Chronos backend to Google from a US region.
// Gemini refuses some server IPs ("User location is not supported"), so the
// backend sends POST /api/gemini?path=v1beta/models/<model>:generateContent here.

const UPSTREAM = 'https://generativelanguage.googleapis.com/';
const ALLOWED_PATH = /^v1(alpha|beta)?\/models\/[A-Za-z0-9._-]+:(generateContent|countTokens)$/;
const FORWARDED_HEADERS = ['content-type', 'x-goog-api-key', 'x-goog-api-client'];

function json(status, message) {
  return Response.json({ error: { code: status, message } }, { status });
}

function secretMatches(given) {
  const expected = Buffer.from(process.env.PROXY_SECRET ?? '');
  const actual = Buffer.from(given ?? '');
  return expected.length > 0 && actual.length === expected.length && timingSafeEqual(actual, expected);
}

export default {
  async fetch(request) {
    if (!process.env.PROXY_SECRET) {
      return json(500, 'Proxy is not configured');
    }
    if (!secretMatches(request.headers.get('x-proxy-secret'))) {
      return json(401, 'Unauthorized');
    }
    if (request.method !== 'POST') {
      return json(405, 'Method not allowed');
    }

    const path = new URL(request.url).searchParams.get('path') ?? '';
    if (!ALLOWED_PATH.test(path)) {
      return json(400, 'Path not allowed');
    }

    const headers = new Headers();
    for (const name of FORWARDED_HEADERS) {
      const value = request.headers.get(name);
      if (value) headers.set(name, value);
    }

    try {
      const upstream = await fetch(UPSTREAM + path, {
        method: 'POST',
        headers,
        body: await request.arrayBuffer(),
        signal: AbortSignal.timeout(25_000),
      });

      // fetch has already decompressed the body, so pass on only the content type.
      return new Response(upstream.body, {
        status: upstream.status,
        headers: { 'content-type': upstream.headers.get('content-type') ?? 'application/json' },
      });
    } catch (error) {
      console.error('Gemini request failed:', error?.name);
      return json(502, 'Could not reach Gemini');
    }
  },
};
