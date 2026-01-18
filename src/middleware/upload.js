import multer from 'multer';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import fs from 'fs/promises';
import { config } from '../config/config.js';
import logger from '../utils/logger.js';

// Ensure upload directory exists
const ensureUploadDir = async () => {
  try {
    await fs.access(config.upload.uploadDir);
  } catch {
    logger.info('📁 Creating upload directory', { path: config.upload.uploadDir });
    await fs.mkdir(config.upload.uploadDir, { recursive: true });
  }
};

// Configure multer storage
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    logger.debug('📂 Processing file destination', {
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: logger.formatBytes(file.size || 0)
    });
    await ensureUploadDir();
    cb(null, config.upload.uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const ext = path.extname(file.originalname);
    const generatedName = `${uniqueId}${ext}`;

    logger.info('🏷️ Generating unique filename', {
      originalName: file.originalname,
      generatedName,
      uniqueId: uniqueId.substring(0, 8),
      extension: ext
    });

    cb(null, generatedName);
  }
});

// File filter to validate file types
const fileFilter = (req, file, cb) => {
  const allowedTypes = config.upload.allowedTypes;
  const ext = path.extname(file.originalname).toLowerCase();

  logger.debug('🔍 Validating file type', {
    fileName: file.originalname,
    mimeType: file.mimetype,
    extension: ext,
    allowedTypes
  });

  // Check MIME type and extension
  if (allowedTypes.includes(file.mimetype) || ext === '.csv' || ext === '.pdf') {
    logger.success('✅ File validation passed', {
      fileName: file.originalname
    });
    cb(null, true);
  } else {
    logger.error('❌ File validation failed', {
      fileName: file.originalname,
      mimeType: file.mimetype,
      extension: ext
    });
    cb(new Error(`Invalid file type. Only PDF and CSV files are allowed. Received: ${file.mimetype}`), false);
  }
};

// Configure multer
export const upload = multer({
  storage: storage,
  limits: {
    fileSize: config.upload.maxFileSize,
    files: config.upload.maxFiles
  },
  fileFilter: fileFilter
});

// Error handler for multer
export const handleMulterError = (err, req, res, next) => {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({
        success: false,
        error: `File size exceeds the maximum limit of ${config.upload.maxFileSize / (1024 * 1024)}MB`
      });
    }
    if (err.code === 'LIMIT_FILE_COUNT') {
      return res.status(400).json({
        success: false,
        error: `Too many files. Maximum ${config.upload.maxFiles} files allowed`
      });
    }
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }

  if (err) {
    return res.status(400).json({
      success: false,
      error: err.message
    });
  }

  next();
};
