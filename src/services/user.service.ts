import bcrypt from 'bcrypt';
import { Prisma } from '@prisma/client';
import prisma from '../config/database';
import { AppError } from '../middleware/error.middleware';
import { MAX_AVATAR_BYTES } from '../middleware/upload.middleware';
import { normalizeEmail } from '../utils/email';

export interface UpdateProfileInput {
  name?: string;
  email?: string;
  /** Required to change the email of an account that has a password. */
  currentPassword?: string;
}

// The type is read from the file's first bytes, never from what the client claims.
function detectImageType(bytes: Uint8Array): 'image/jpeg' | 'image/png' | 'image/webp' | null {
  const startsWith = (signature: number[], offset = 0) => signature.every((byte, i) => bytes[offset + i] === byte);

  if (startsWith([0xff, 0xd8, 0xff])) return 'image/jpeg';
  if (startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return 'image/png';
  // WebP: "RIFF" .... "WEBP"
  if (startsWith([0x52, 0x49, 0x46, 0x46]) && startsWith([0x57, 0x45, 0x42, 0x50], 8)) return 'image/webp';

  return null;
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
        avatar: { select: { updatedAt: true } },
      },
    });

    if (!user) {
      throw new AppError(404, 'User not found');
    }

    const { passwordHash, avatar, ...profile } = user;

    return {
      ...profile,
      // False for accounts that only use Google: the app hides the password field then.
      hasPassword: passwordHash !== null,
      // Relative to the API address. The version changes when the picture does, so apps can cache it.
      avatarUrl: avatar ? `/users/me/avatar?v=${avatar.updatedAt.getTime()}` : null,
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

  async setAvatar(userId: string, file: { buffer: Uint8Array } | undefined) {
    if (!file) {
      throw new AppError(400, 'Choose an image to upload in the "avatar" field.');
    }

    if (file.buffer.length > MAX_AVATAR_BYTES) {
      throw new AppError(413, `The image is too large. The limit is ${MAX_AVATAR_BYTES / 1024} KB.`);
    }

    const contentType = detectImageType(file.buffer);

    if (!contentType) {
      throw new AppError(400, 'Use a JPEG, PNG or WebP image.');
    }

    const data = Uint8Array.from(file.buffer);

    await prisma.userAvatar.upsert({
      where: { userId },
      create: { userId, data, contentType },
      update: { data, contentType },
    });

    return this.getProfile(userId);
  }

  async getAvatar(userId: string) {
    const avatar = await prisma.userAvatar.findUnique({ where: { userId } });

    if (!avatar) {
      throw new AppError(404, 'No profile picture');
    }

    return avatar;
  }

  async removeAvatar(userId: string): Promise<void> {
    await prisma.userAvatar.deleteMany({ where: { userId } });
  }

  async deleteAccount(userId: string): Promise<void> {
    await prisma.user.delete({
      where: { id: userId },
    });
  }
}
