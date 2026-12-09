import { config } from '../config/app.config';

const escapeHtml = (text: string) =>
  text.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);

export function buildResetLink(token: string): string {
  const base = config.resetLinkBase;
  return `${base}${base.includes('?') ? '&' : '?'}token=${encodeURIComponent(token)}`;
}

// Sends one email through Resend's HTTP API. It never throws: callers send mail in the
// background, so a failure is logged (without the link or token) and otherwise ignored.
async function send(to: string, subject: string, text: string, html: string): Promise<void> {
  try {
    const response = await fetch(config.resendApiUrl, {
      method: 'POST',
      headers: { Authorization: `Bearer ${config.resendApiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from: config.mailFrom, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(10_000),
    });

    if (!response.ok) {
      console.error(`[mail] Resend rejected the email (${response.status}): ${(await response.text()).slice(0, 300)}`);
    }
  } catch (error) {
    console.error('[mail] Could not reach Resend:', error instanceof Error ? error.message : error);
  }
}

export class MailService {
  async sendVerificationCode(to: string, name: string | null, code: string, validForMinutes: number): Promise<void> {
    const greeting = name ? `Hi ${name},` : 'Hi,';

    if (!config.resendApiKey) {
      console.warn('[mail] RESEND_API_KEY is not set, so the verification email was not sent.');

      // Lets development flows be tested without email. Never done in production.
      if (config.nodeEnv !== 'production') {
        console.log(`[dev] Verification code for ${to}: ${code}`);
      }
      return;
    }

    const text =
      `${greeting}\n\n` +
      `Your Chronos verification code is ${code}\n\n` +
      `Type it into the app to finish creating your account. It expires in ${validForMinutes} minutes. ` +
      `If you did not sign up, you can ignore this email.\n\n` +
      `Chronos`;

    const html =
      `<p>${escapeHtml(greeting)}</p>` +
      `<p>Your Chronos verification code is</p>` +
      `<p style="font-size:28px;font-weight:bold;letter-spacing:6px">${escapeHtml(code)}</p>` +
      `<p>Type it into the app to finish creating your account. It expires in ${validForMinutes} minutes. ` +
      `If you did not sign up, you can ignore this email.</p><p>Chronos</p>`;

    await send(to, `${code} is your Chronos verification code`, text, html);
  }

  async sendPasswordReset(to: string, name: string | null, token: string, validForMinutes: number): Promise<void> {
    const link = buildResetLink(token);
    const greeting = name ? `Hi ${name},` : 'Hi,';

    if (!config.resendApiKey) {
      console.warn('[mail] RESEND_API_KEY is not set, so the password reset email was not sent.');

      // Lets development flows be tested without email. Never done in production.
      if (config.nodeEnv !== 'production') {
        console.log(`[dev] Password reset link for ${to}: ${link}`);
      }
      return;
    }

    const text =
      `${greeting}\n\n` +
      `Open this link on your phone to choose a new password:\n${link}\n\n` +
      `It works once and expires in ${validForMinutes} minutes. ` +
      `If you did not ask for this, you can ignore this email; your password stays the same.\n\n` +
      `Chronos`;

    const html =
      `<p>${escapeHtml(greeting)}</p>` +
      `<p><a href="${escapeHtml(link)}">Choose a new password</a></p>` +
      `<p>Or paste this link into your browser:<br>${escapeHtml(link)}</p>` +
      `<p>It works once and expires in ${validForMinutes} minutes. If you did not ask for this, ` +
      `you can ignore this email; your password stays the same.</p><p>Chronos</p>`;

    await send(to, 'Reset your Chronos password', text, html);
  }
}
