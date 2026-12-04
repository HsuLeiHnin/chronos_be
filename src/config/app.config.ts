import 'dotenv/config';

const jwtSecret = process.env.JWT_SECRET;

if (!jwtSecret) {
  throw new Error('JWT_SECRET environment variable is required');
}

const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';

// A bare number is read as milliseconds, so "15" would expire after 15 ms.
if (/^\d+$/.test(jwtExpiresIn)) {
  throw new Error('JWT_EXPIRES_IN needs a unit, e.g. "15m", "1d" or "7d" (a bare number means milliseconds)');
}

export const config = {
  port: parseInt(process.env.PORT || '3000', 10),
  nodeEnv: process.env.NODE_ENV || 'development',
  jwtSecret,
  jwtExpiresIn,
  // Number of reverse proxies in front of the app (Render, Azure App Service: 1).
  // Needed so rate limits see the real client IP. Leave 0 when not behind a proxy,
  // otherwise clients could fake their IP with the X-Forwarded-For header.
  trustProxy: parseInt(process.env.TRUST_PROXY || '0', 10) || 0,
  // Browser origins allowed to call the API, comma-separated. A native mobile
  // app does not need CORS. Empty = any origin in development, none in production.
  corsOrigins: (process.env.CORS_ORIGINS || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
  llmApiKey: process.env.LLM_API_KEY || '',
  // Comma-separated: the first is tried first, the rest are fallbacks used when
  // a model is overloaded or unavailable (common on the free tier).
  llmModels: (process.env.LLM_MODEL || 'gemini-3.5-flash-lite,gemini-3.5-flash')
    .split(',')
    .map((model) => model.trim())
    .filter(Boolean),
  // Optional relay for Gemini calls (see gemini-proxy/). Gemini refuses requests from
  // some server IPs ("User location is not supported"), so production can send them
  // through a small function in a US region instead.
  llmProxyUrl: process.env.LLM_PROXY_URL || '',
  llmProxySecret: process.env.LLM_PROXY_SECRET || '',
  googleClientId: process.env.GOOGLE_CLIENT_ID || '',
  // Email via Resend (https://resend.com). Without a key no email is sent.
  resendApiKey: process.env.RESEND_API_KEY || '',
  // Until a domain is verified at Resend, only onboarding@resend.dev works, and it can
  // only deliver to the email address of the Resend account itself.
  mailFrom: process.env.MAIL_FROM || 'Chronos <onboarding@resend.dev>',
  resendApiUrl: process.env.RESEND_API_URL || 'https://api.resend.com/emails',
  // Where the reset email sends the user. The token is appended as ?token=...
  // The app must open this address, e.g. the deep link of the Expo app.
  resetLinkBase: process.env.RESET_LINK_BASE || 'chronos://reset-password',
};
