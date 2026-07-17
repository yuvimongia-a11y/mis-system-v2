import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { Request } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';

const uploadRoot = path.resolve(process.cwd(), env.UPLOAD_DIR);
const receiptsDir = path.join(uploadRoot, 'receipts');
const documentsDir = path.join(uploadRoot, 'documents');

const requiredDirs: string[] = [uploadRoot, receiptsDir, documentsDir];
for (const dir of requiredDirs) {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req: Request, _file: Express.Multer.File, cb: (error: Error | null, destination: string) => void) => {
    cb(null, receiptsDir);
  },
  filename: (_req: Request, file: Express.Multer.File, cb: (error: Error | null, filename: string) => void) => {
    const ext = path.extname(file.originalname);
    cb(null, `${uuidv4()}${ext}`);
  },
});

const allowedMimeTypes: string[] = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

function fileFilter(_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void {
  if (allowedMimeTypes.indexOf(file.mimetype) === -1) {
    cb(new Error('Only JPEG, PNG, WEBP images and PDF files are allowed'));
    return;
  }
  cb(null, true);
}

export const uploadReceipt = multer({
  storage,
  limits: { fileSize: env.MAX_FILE_SIZE_MB * 1024 * 1024 },
  fileFilter,
});

export { receiptsDir, documentsDir, uploadRoot };
