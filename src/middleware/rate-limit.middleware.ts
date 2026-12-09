import { Request, RequestHandler, Response } from 'express';
import rateLimit, { ipKeyGenerator } from 'express-rate-limit';
import { AuthRequest } from './auth.middleware';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

interface LimiterOptions {
  name: string;
  windowMs: number;
  limit: number;
  message: string;
  key: (req: Request) => string;
  /** Count only failed requests (status 400 and above), so normal use is never blocked. */
  failuresOnly?: boolean;
}

function limiter({ name, windowMs, limit, message, key, failuresOnly = false }: LimiterOptions): RequestHandler {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: 'draft-8',
    identifier: name,
    legacyHeaders: false,
    skipSuccessfulRequests: failuresOnly,
    keyGenerator: key,
    handler: (_req, res: Response) => {
      res.status(429).json({ success: false, message });
    },
  });
}

// Client IP. Behind a proxy this is only the real client when TRUST_PROXY is set.
const byIp = (req: Request) => ipKeyGenerator(req.ip ?? '');

// The account being targeted, so attackers can't get around the IP limit by
// switching addresses. Falls back to the IP when the body has no email.
const byEmail = (req: Request) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase().slice(0, 254) : '';
  return email ? `email:${email}` : byIp(req);
};

// ---------------------------------------------------------------------------
// Login, sign-up and password reset
// ---------------------------------------------------------------------------

const TOO_MANY_ATTEMPTS = 'Too many attempts. Please try again later.';

export const registerLimiter = limiter({
  name: 'register',
  windowMs: HOUR,
  limit: 10,
  message: 'Too many sign-ups from this network. Please try again later.',
  key: byIp,
});

// Failed logins only: a correct password never uses up the allowance.
export const loginLimiters = [
  limiter({ name: 'login-ip', windowMs: 15 * MINUTE, limit: 10, message: TOO_MANY_ATTEMPTS, key: byIp, failuresOnly: true }),
  limiter({ name: 'login-email', windowMs: 15 * MINUTE, limit: 10, message: TOO_MANY_ATTEMPTS, key: byEmail, failuresOnly: true }),
];

export const googleLoginLimiter = limiter({
  name: 'google-login',
  windowMs: 15 * MINUTE,
  limit: 20,
  message: TOO_MANY_ATTEMPTS,
  key: byIp,
  failuresOnly: true,
});

// Always answers 200, so every request counts. Keeps email spam in check.
export const forgotPasswordLimiters = [
  limiter({ name: 'forgot-ip', windowMs: 15 * MINUTE, limit: 5, message: TOO_MANY_ATTEMPTS, key: byIp }),
  limiter({ name: 'forgot-email', windowMs: HOUR, limit: 3, message: TOO_MANY_ATTEMPTS, key: byEmail }),
];

// Wrong codes only: someone typing the right code is never blocked.
export const verifyEmailLimiters = [
  limiter({ name: 'verify-ip', windowMs: 15 * MINUTE, limit: 20, message: TOO_MANY_ATTEMPTS, key: byIp, failuresOnly: true }),
  limiter({ name: 'verify-email', windowMs: 15 * MINUTE, limit: 10, message: TOO_MANY_ATTEMPTS, key: byEmail, failuresOnly: true }),
];

// Always answers 200, so every request counts. Keeps email spam in check.
export const resendVerificationLimiters = [
  limiter({ name: 'resend-ip', windowMs: 15 * MINUTE, limit: 10, message: TOO_MANY_ATTEMPTS, key: byIp }),
  limiter({ name: 'resend-email', windowMs: HOUR, limit: 6, message: TOO_MANY_ATTEMPTS, key: byEmail }),
];

export const resetPasswordLimiter = limiter({
  name: 'reset-password',
  windowMs: 15 * MINUTE,
  limit: 10,
  message: TOO_MANY_ATTEMPTS,
  key: byIp,
  failuresOnly: true,
});

// Per logged-in user. These must run after `authenticate`.
const byUser = (req: Request) => (req as AuthRequest).userId ?? 'anonymous';

// ---------------------------------------------------------------------------
// Profile
// ---------------------------------------------------------------------------

// Changing the email needs the current password, so failed attempts are counted
// to stop someone with a stolen token from guessing it.
export const profileUpdateLimiter = limiter({
  name: 'profile-update',
  windowMs: 15 * MINUTE,
  limit: 10,
  message: TOO_MANY_ATTEMPTS,
  key: byUser,
  failuresOnly: true,
});

export const avatarUploadLimiter = limiter({
  name: 'avatar-upload',
  windowMs: HOUR,
  limit: 20,
  message: 'Too many photo uploads. Please try again later.',
  key: byUser,
});

// ---------------------------------------------------------------------------
// AI assistant
// ---------------------------------------------------------------------------

// Every /ai/chat call costs money (and uses the free-tier quota), so limit it per user.

export const aiPerMinuteLimiter = limiter({
  name: 'ai-minute',
  windowMs: MINUTE,
  limit: 8,
  message: 'You are sending messages too quickly. Please wait a moment.',
  key: byUser,
});

export const aiPerDayLimiter = limiter({
  name: 'ai-day',
  windowMs: DAY,
  limit: 150,
  message: 'You have reached the daily limit for the assistant. Please try again tomorrow.',
  key: byUser,
});
