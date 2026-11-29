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

// Reset tokens are 256 bits of randomness, so a fast hash is enough and lets us
// look the token up directly instead of bcrypt-comparing against every row.
function hashResetToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export class AuthService {
  private oauth2Client = new OAuth2Client(config.googleClientId);
  private mail = new MailService();

  async register(name: string, email: string, password: string): Promise<string> {
    email = normalizeEmail(email);
    const existingUser = await prisma.user.findUnique({ where: { email } });

    if (existingUser) {
      throw new AppError(409, 'Email already registered');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await prisma.user.create({
      data: {
        name,
        email,
        passwordHash,
      },
    });

    return this.generateToken(user);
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
          data: { googleId, ...(existing.name ? {} : { name }) },
        });
      }
    }

    if (!user) {
      user = await prisma.user.create({
        data: {
          name,
          email: email ?? `${googleId}@google.oauth`,
          googleId,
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
    });

    if (!resetToken) {
      throw new AppError(400, 'Invalid or expired reset token');
    }

    const passwordHash = await bcrypt.hash(password, 10);

    await prisma.$transaction([
      // Changing the password also signs the account out everywhere: tokens
      // issued with the old tokenVersion stop working.
      prisma.user.update({
        where: { id: resetToken.userId },
        data: { passwordHash, tokenVersion: { increment: 1 } },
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

  private generateToken(user: { id: string; tokenVersion: number }): string {
    return jwt.sign({ userId: user.id, tv: user.tokenVersion }, config.jwtSecret, {
      expiresIn: config.jwtExpiresIn as jwt.SignOptions['expiresIn'],
    });
  }
}
