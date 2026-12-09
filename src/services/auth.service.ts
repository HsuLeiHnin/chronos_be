import crypto from 'crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { OAuth2Client } from 'google-auth-library';
import prisma from '../config/database';
import { config } from '../config/app.config';
import { AppError } from '../middleware/error.middleware';
import { normalizeEmail } from '../utils/email';
import { MailService } from './mail.service';

const RESET_TOKEN_TTL_MS = 60 * 60 * 1000;
const VERIFY_CODE_TTL_MS = 15 * 60 * 1000;
// A new code is not sent again within this time, however often it is asked for.
const VERIFY_RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

// Reset tokens are 256 bits of randomness, so a fast hash is enough and lets us
// look the token up directly instead of bcrypt-comparing against every row.
function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

type UserForMail = { id: string; email: string; name: string | null };

export class AuthService {
  private oauth2Client = new OAuth2Client(config.googleClientId);
  private mail = new MailService();

  /**
   * Creates the account and emails a 6-digit code. There is no session until the code is
   * confirmed with verifyEmail.
   */
  async register(name: string, email: string, password: string): Promise<void> {
    email = normalizeEmail(email);
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser?.emailVerifiedAt) {
      throw new AppError(409, 'Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    // An account that never confirmed its email has no data and no session, and may have been
    // started by someone else. Signing up again takes it over instead of locking the real owner out.
    const user = existingUser
      ? await prisma.user.update({ where: { id: existingUser.id }, data: { name, passwordHash, tokenVersion: { increment: 1 } } })
      : await prisma.user.create({ data: { name, email, passwordHash } });

    await this.issueVerificationCode(user);
  }

  /** Confirms the emailed code and signs the person in. */
  async verifyEmail(email: string, code: string): Promise<string> {
    const user = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });
    const wrong = new AppError(400, 'That code is not right');

    if (!user) {
      throw wrong;
    }

    if (user.emailVerifiedAt) {
      throw new AppError(409, 'This email is already verified');
    }

    const record = await prisma.emailVerificationCode.findFirst({ where: { userId: user.id } });

    if (!record || record.expiresAt <= new Date()) {
      throw new AppError(400, 'This code has expired. Request a new one');
    }

    // Counted before it is checked, so parallel guesses can't beat the limit.
    const { attempts } = await prisma.emailVerificationCode.update({
      where: { id: record.id },
      data: { attempts: { increment: 1 } },
    });

    if (attempts > MAX_VERIFY_ATTEMPTS) {
      await prisma.emailVerificationCode.deleteMany({ where: { userId: user.id } });
      throw new AppError(429, 'Too many wrong codes. Request a new one');
    }

    if (!this.codeMatches(user.id, code, record.codeHash)) {
      if (attempts >= MAX_VERIFY_ATTEMPTS) {
        await prisma.emailVerificationCode.deleteMany({ where: { userId: user.id } });
        throw new AppError(429, 'Too many wrong codes. Request a new one');
      }
      throw wrong;
    }

    const [verified] = await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { emailVerifiedAt: new Date() } }),
      prisma.emailVerificationCode.deleteMany({ where: { userId: user.id } }),
    ]);

    return this.generateToken(verified);
  }

  /** Sends a new code. Says nothing about whether the email has an account. */
  async resendVerification(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });

    if (user && !user.emailVerifiedAt) {
      await this.issueVerificationCode(user);
    }
  }

  async login(email: string, password: string): Promise<string> {
    const user = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });

    if (!user || !user.passwordHash) {
      throw new AppError(401, 'Invalid email or password');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);

    if (!isValid) {
      throw new AppError(401, 'Invalid email or password');
    }

    // Checked after the password, so only the owner of the account learns it is waiting for a code.
    if (!user.emailVerifiedAt) {
      await this.issueVerificationCode(user);
      throw new AppError(403, 'Verify your email to continue');
    }

    return this.generateToken(user);
  }

  async googleLogin(tokenId: string): Promise<string> {
    let payload;

    try {
      const ticket = await this.oauth2Client.verifyIdToken({
        idToken: tokenId,
        audience: config.googleClientId,
      });
      payload = ticket.getPayload();
    } catch {
      throw new AppError(401, 'Invalid Google token');
    }

    if (!payload) {
      throw new AppError(401, 'Invalid Google token');
    }

    const googleId = payload.sub;
    const email = payload.email && payload.email_verified ? normalizeEmail(payload.email) : null;

    const name = payload.name?.trim() || null;

    let user = await prisma.user.findUnique({ where: { googleId } });

    if (!user && email) {
      // Link a Google identity to an existing email account (verified email only).
      const existing = await prisma.user.findUnique({ where: { email } });

      if (existing) {
        user = await prisma.user.update({
          where: { id: existing.id },
          data: {
            googleId,
            ...(existing.name ? {} : { name }),
            // Google has confirmed the email. If the account was started with a password and never
            // verified, that password may belong to someone else, so it stops working.
            ...(existing.emailVerifiedAt
              ? {}
              : { emailVerifiedAt: new Date(), passwordHash: null, tokenVersion: { increment: 1 } }),
          },
        });
      }
    }

    if (!user) {
      user = await prisma.user.create({
        data: {
          name,
          email: email ?? `${googleId}@google.oauth`,
          googleId,
          emailVerifiedAt: new Date(),
        },
      });
    }

    return this.generateToken(user);
  }

  async forgotPassword(email: string): Promise<void> {
    const user = await prisma.user.findUnique({ where: { email: normalizeEmail(email) } });

    if (!user) {
      return;
    }

    const token = crypto.randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + RESET_TOKEN_TTL_MS);

    // Only the newest reset token for a user is valid.
    await prisma.$transaction([
      prisma.passwordResetToken.deleteMany({ where: { userId: user.id } }),
      prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: hashResetToken(token),
          expiresAt,
        },
      }),
    ]);

    // Sent in the background so the response is the same, and as fast, whether or not
    // the email exists. MailService logs its own failures.
    void this.mail.sendPasswordReset(user.email, user.name, token, RESET_TOKEN_TTL_MS / 60000);
  }

  async resetPassword(token: string, password: string): Promise<void> {
    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        tokenHash: hashResetToken(token),
        expiresAt: { gt: new Date() },
      },
      include: { user: { select: { emailVerifiedAt: true } } },
    });

    if (!resetToken) {
      throw new AppError(400, 'Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.$transaction([
      // Changing the password also signs the account out everywhere: tokens
      // issued with the old tokenVersion stop working.
      // Opening the reset email also proves the email is theirs.
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash, tokenVersion: { increment: 1 }, emailVerifiedAt: resetToken.user.emailVerifiedAt ?? new Date() },
      }),
      // Single use: remove every outstanding token for this user.
      prisma.passwordResetToken.deleteMany({
        where: { userId: resetToken.userId },
      }),
    ]);
  }

  /** Sign out every device: all tokens issued so far stop working. */
  async logoutAll(userId: string): Promise<void> {
    await prisma.user.update({ where: { id: userId }, data: { tokenVersion: { increment: 1 } } });
  }

  private hashCode(userId: string, code: string): string {
    return crypto.createHmac('sha256', config.jwtSecret).update(`${userId}:${code}`).digest('hex');
  }

  private codeMatches(userId: string, code: string, expectedHash: string): boolean {
    const given = Buffer.from(this.hashCode(userId, code));
    const expected = Buffer.from(expectedHash);
    return given.length === expected.length && crypto.timingSafeEqual(given, expected);
  }

  /** Replaces the user's code with a new one and emails it, unless one was sent a moment ago. */
  private async issueVerificationCode(user: UserForMail): Promise<void> {
    const latest = await prisma.emailVerificationCode.findFirst({ where: { userId: user.id }, orderBy: { createdAt: 'desc' } });

    if (latest && Date.now() - latest.createdAt.getTime() < VERIFY_RESEND_COOLDOWN_MS) {
      return;
    }

    const code = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

    // Only the newest code for a user is valid.
    await prisma.$transaction([
      prisma.emailVerificationCode.deleteMany({ where: { userId: user.id } }),
      prisma.emailVerificationCode.create({
        data: { userId: user.id, codeHash: this.hashCode(user.id, code), expiresAt: new Date(Date.now() + VERIFY_CODE_TTL_MS) },
      }),
    ]);

    // Sent in the background; MailService logs its own failures.
    void this.mail.sendVerificationCode(user.email, user.name, code, VERIFY_CODE_TTL_MS / 60000);
  }

  private generateToken(user: { id: string; tokenVersion: number }): string {
    return jwt.sign({ userId: user.id, tv: user.tokenVersion }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}
