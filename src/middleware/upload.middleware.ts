import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { AppError } from './error.middleware';

export const MAX_AVATAR_BYTES = 512 * 1024;

// The image is kept in memory (it is small) and then stored in the database.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_AVATAR_BYTES, files: 1, fields: 2 },
});

// Reads one image from the multipart field "avatar" into `req.file`.
// A request that is not multipart simply leaves `req.file` empty.
export function avatarUpload(req: Request, res: Response, next: NextFunction): void {
  upload.single('avatar')(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') {
        next(new AppError(413, `The image is too large. The limit is ${MAX_AVATAR_BYTES / 1024} KB.`));
        return;
      }

      next(new AppError(400, 'Upload one image in the "avatar" field.'));
      return;
    }

    next(error);
  });
}
