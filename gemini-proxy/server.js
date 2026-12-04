import http from 'node:http';
import relay from './api/gemini.js';

// Plain Node server around the relay, for hosts like Render (Vercel uses api/gemini.js directly).
// Routes: GET /health for the host's health check, POST /api/gemini for the relay.

const PORT = Number(process.env.PORT) || 10000;
const MAX_BODY_BYTES = 1_000_000;

async function readBody(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_BODY_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? '/', 'http://localhost');

    if (url.pathname === '/health') {
      res.writeHead(200, { 'content-type': 'text/plain' });
      return res.end('ok');
    }
    if (url.pathname !== '/api/gemini') {
      res.writeHead(404, { 'content-type': 'text/plain' });
      return res.end('Not found');
    }

    const body = await readBody(req);
    if (body === null) {
      res.writeHead(413, { 'content-type': 'text/plain' });
      return res.end('Request too large');
    }

    const headers = new Headers();
    for (const [name, value] of Object.entries(req.headers)) {
      if (typeof value === 'string') headers.set(name, value);
    }

    const hasBody = req.method !== 'GET' && req.method !== 'HEAD';
    const response = await relay.fetch(new Request(url, { method: req.method, headers, body: hasBody ? body : undefined }));

    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  } catch (error) {
    console.error('Relay error:', error?.name);
    if (!res.headersSent) res.writeHead(500, { 'content-type': 'text/plain' });
    res.end('Relay error');
  }
});

server.listen(PORT, () => console.log(`Gemini relay listening on port ${PORT}`));
