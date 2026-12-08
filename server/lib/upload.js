import crypto from 'node:crypto';
import multer from 'multer';
import { ALLOWED_EXTENSIONS, MAX_FILE_SIZE, UPLOAD_DIR } from '../config.js';
import { HttpError } from './errors.js';
import { extensionOf } from './filenames.js';

const storage = multer.diskStorage({
  destination: (_request, _file, callback) => {
    callback(null, UPLOAD_DIR);
  },
  filename: (_request, file, callback) => {
    const ext = extensionOf(file.originalname);
    callback(null, `${crypto.randomUUID()}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    files: 1,
    fileSize: MAX_FILE_SIZE,
  },
  fileFilter: (_request, file, callback) => {
    const ext = extensionOf(file.originalname);
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      callback(
        new HttpError(
          415,
          'Unsupported file type. Upload a PDF (.pdf), Word (.docx, .doc), or Markdown (.md) file.'
        )
      );
      return;
    }
    callback(null, true);
  },
});

export const uploadSingleFile = upload.single('file');
