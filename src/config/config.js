import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config();

export const config = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',

  upload: {
    maxFileSize: parseInt(process.env.MAX_FILE_SIZE) || 10 * 1024 * 1024, // 10MB
    maxFiles: parseInt(process.env.MAX_FILES) || 10,
    uploadDir: process.env.UPLOAD_DIR || path.join(process.cwd(), 'uploads'),
    tempDir: process.env.TEMP_DIR || path.join(process.cwd(), 'temp'),
    allowedTypes: ['application/pdf', 'text/csv', 'application/vnd.ms-excel']
  },

  rateLimit: {
    windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS) || 15 * 60 * 1000, // 15 minutes
    max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS) || 100
  },

  app: {
    name: process.env.APP_NAME || 'ZipConverter',
    url: process.env.APP_URL || `http://localhost:${process.env.PORT || 3000}`
  },

  email: {
    user: process.env.EMAIL_USER || '',
    password: process.env.EMAIL_PASSWORD || '',
    recipient: process.env.EMAIL_RECIPIENT || 'jayshreekanth9302@gmail.com'
  }
};
