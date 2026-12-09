import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { normalizeEmail } from '../utils/email';

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  /** Required to change the email of an account that has a password. */
  currentPassword?: string;
}

export class UserService {
  async getProfile(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        name: true,
        email: true,
        googleId: true,
        passwordHash: true,
        createdAt: true,
      },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const { passwordHash, ...profile } = user;

    return {
      ...profile,
      // False for accounts that only use Google: the app hides the password field then.
      hasPassword: passwordHash !== null,
    };
  }

  async updateProfile(userId: string, input: UpdateProfileInput) {
    const user = await prisma.user.findUnique({ where: { id: userId } });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const data: Prisma.UserUpdateInput = {};

    if (input.name !== undefined) {
      data.name = input.name;
    }

    if (input.email !== undefined) {
      const email = normalizeEmail(input.email);

      if (email !== user.email) {
        // The email is where password resets go, so changing it is as sensitive
        // as changing the password: prove it is really the account owner.
        if (!user.passwordHash) {
          throw new AppError(400, "This account signs in with Google, so its email can't be changed here.");
        }

        if (!input.currentPassword) {
          throw new AppError(400, 'currentPassword is required to change your email');
        }

        if (!(await bcrypt.compare(input.currentPassword, user.passwordHash))) {
          // 403, not 401: the session is fine, only this password is wrong.
          throw new AppError(403, 'Current password is incorrect');
        }

        if (await prisma.user.findUnique({ where: { email } })) {
          throw new AppError(409, 'Email already registered');
        }

        data.email = email;
      }
    }

    if (Object.keys(data).length > 0) {
      try {
        await prisma.user.update({ where: { id: userId }, data });
      } catch (error) {
        // Someone took the address between the check and the update.
        if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
          throw new AppError(409, 'Email already registered');
        }
        throw error;
      }
    }

    return this.getProfile(userId);
  }

  async deleteAccount(userId: string): Promise<void> {
    await prisma.user.delete({
      where: { id: userId },
    });
  }
}
