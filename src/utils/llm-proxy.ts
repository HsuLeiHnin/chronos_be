const GEMINI_HOST = 'generativelanguage.googleapis.com';

export const PROXY_SECRET_HEADER = 'x-proxy-secret';

/**
 * A fetch for the Gemini SDK that sends Gemini API calls to the relay in gemini-proxy/
 * instead of calling Google directly. The API path goes in the `path` query parameter,
 * and the shared secret in a header so the relay only serves this backend.
 */
export function createProxyFetch(proxyUrl: string, secret: string) {
  const endpoint = new URL(proxyUrl);

  return (input: string | URL | Request, init?: RequestInit): Promise<Response> => {
    const target = new URL(input instanceof Request ? input.url : input.toString());

    if (target.hostname !== GEMINI_HOST) {
      return fetch(input, init);
    }

    const url = new URL(endpoint);
    url.searchParams.set('path', target.pathname.replace(/^\/+/, ''));

    const headers = new Headers(init?.headers);
    headers.set(PROXY_SECRET_HEADER, secret);

    return fetch(url, { ...init, headers });
  };
}
