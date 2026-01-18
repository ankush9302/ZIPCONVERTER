import express from 'express';
import { upload, handleMulterError } from '../middleware/upload.js';
import zipService from '../services/zipService.js';
import path from 'path';
import fs from 'fs';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/upload
 * Upload multiple PDF and CSV files
 */
router.post('/upload', upload.array('files'), handleMulterError, async (req, res, next) => {
  try {
    logger.separator('📤 PROCESSING UPLOAD ENDPOINT');

    if (!req.files || req.files.length === 0) {
      logger.warning('⚠️ No files in upload request');
      return res.status(400).json({
        success: false,
        error: 'No files uploaded'
      });
    }

    logger.success('✅ Files uploaded successfully', {
      count: req.files.length,
      totalSize: logger.formatBytes(req.files.reduce((sum, f) => sum + f.size, 0))
    });

    const filesInfo = req.files.map(file => {
      const info = zipService.getFileInfo(file);
      logger.debug('📄 File processed', info);
      return info;
    });

    res.json({
      success: true,
      message: 'Files uploaded successfully',
      files: filesInfo,
      count: req.files.length
    });
  } catch (error) {
    logger.error('❌ Upload endpoint error', { error: error.message });
    next(error);
  }
});

/**
 * POST /api/convert
 * Convert uploaded files to ZIP
 */
router.post('/convert', upload.array('files'), handleMulterError, async (req, res, next) => {
  const uploadedFiles = req.files || [];

  try {
    logger.separator('🔄 PROCESSING CONVERT ENDPOINT');

    if (uploadedFiles.length === 0) {
      logger.warning('⚠️ No files provided for conversion');
      return res.status(400).json({
        success: false,
        error: 'No files provided for conversion'
      });
    }

    logger.info('📋 Conversion request received', {
      filesCount: uploadedFiles.length,
      totalSize: logger.formatBytes(uploadedFiles.reduce((sum, f) => sum + f.size, 0)),
      customName: req.body.zipName || 'auto-generated'
    });

    const customName = req.body.zipName || null;

    // Create ZIP file (this will have extensive logging)
    const zipInfo = await zipService.createZip(uploadedFiles, customName);

    // Clean up uploaded files
    logger.info('🧹 Cleaning up uploaded source files', {
      count: uploadedFiles.length
    });
    await zipService.cleanupFiles(uploadedFiles.map(f => f.path));
    logger.success('✅ Source files cleaned up');

    res.json({
      success: true,
      message: 'ZIP file created successfully',
      downloadUrl: `/api/download/${path.basename(zipInfo.path)}`,
      fileName: zipInfo.name,
      size: zipInfo.size
    });
  } catch (error) {
    logger.error('❌ Conversion error', {
      error: error.message,
      stack: error.stack
    });

    // Clean up uploaded files in case of error
    if (uploadedFiles.length > 0) {
      await zipService.cleanupFiles(uploadedFiles.map(f => f.path));
    }
    next(error);
  }
});

/**
 * GET /api/download/:fileName
 * Download the generated ZIP file
 */
router.get('/download/:fileName', async (req, res, next) => {
  try {
    logger.separator('📥 PROCESSING DOWNLOAD ENDPOINT');

    const { fileName } = req.params;

    // Sanitize filename to prevent directory traversal
    const sanitizedFileName = path.basename(fileName);
    const filePath = path.join(process.cwd(), 'temp', sanitizedFileName);

    logger.info('🔍 Looking for ZIP file', {
      requestedFile: fileName,
      sanitizedFile: sanitizedFileName,
      fullPath: filePath
    });

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      logger.error('❌ File not found', { filePath });
      return res.status(404).json({
        success: false,
        error: 'File not found'
      });
    }

    const fileStats = fs.statSync(filePath);
    logger.success('✅ File found', {
      fileName: sanitizedFileName,
      size: logger.formatBytes(fileStats.size),
      created: fileStats.birthtime,
      modified: fileStats.mtime
    });

    // Set headers for download
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${sanitizedFileName}"`);
    res.setHeader('Content-Length', fileStats.size);

    logger.info('📤 Starting file stream download', {
      fileName: sanitizedFileName,
      size: logger.formatBytes(fileStats.size)
    });

    // Stream the file with progress tracking
    const fileStream = fs.createReadStream(filePath);
    let bytesStreamed = 0;
    let chunkCount = 0;

    fileStream.on('data', (chunk) => {
      bytesStreamed += chunk.length;
      chunkCount++;

      // Log every 100 chunks
      if (chunkCount % 100 === 0) {
        const progress = ((bytesStreamed / fileStats.size) * 100).toFixed(2);
        logger.performance('📊 Download Progress', {
          chunk: chunkCount,
          bytesStreamed: logger.formatBytes(bytesStreamed),
          chunkSize: logger.formatBytes(chunk.length),
          progress: `${progress}%`,
          memoryUsage: logger.getMemoryUsage()
        });
      }
    });

    fileStream.on('end', async () => {
      logger.success('✅ File stream completed', {
        fileName: sanitizedFileName,
        totalBytes: logger.formatBytes(bytesStreamed),
        totalChunks: chunkCount,
        averageChunkSize: logger.formatBytes(Math.floor(bytesStreamed / chunkCount))
      });

      // Delete file after successful download
      logger.info('🧹 Cleaning up ZIP file after download');
      try {
        await zipService.cleanupFiles([filePath]);
        logger.success('✅ ZIP file cleaned up successfully');
      } catch (error) {
        logger.error('❌ Error cleaning up file after download', {
          error: error.message
        });
      }
    });

    fileStream.on('error', (error) => {
      logger.error('❌ File stream error', {
        error: error.message,
        fileName: sanitizedFileName
      });
      next(error);
    });

    fileStream.pipe(res);
  } catch (error) {
    logger.error('❌ Download endpoint error', {
      error: error.message,
      stack: error.stack
    });
    next(error);
  }
});

/**
 * GET /api/health
 * Health check endpoint
 */
router.get('/health', (req, res) => {
  res.json({
    success: true,
    status: 'healthy',
    timestamp: new Date().toISOString()
  });
});

export default router;
