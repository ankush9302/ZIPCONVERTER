import archiver from 'archiver';
import fs from 'fs';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { promises as fsPromises } from 'fs';
import { config } from '../config/config.js';
import logger from '../utils/logger.js';

class ZipService {
  constructor() {
    this.ensureTempDir();
    this.streamStats = new Map(); // Track stream statistics
  }

  async ensureTempDir() {
    try {
      await fsPromises.access(config.upload.tempDir);
    } catch {
      await fsPromises.mkdir(config.upload.tempDir, { recursive: true });
    }
  }

  /**
   * Create a ZIP file from multiple files
   * @param {Array} files - Array of file objects with path and originalname
   * @param {String} customName - Optional custom name for the ZIP file
   * @returns {Promise<Object>} - Object containing ZIP file path and name
   */
  async createZip(files, customName = null) {
    const startTime = Date.now();
    const operationId = uuidv4().substring(0, 8);

    logger.separator(`🚀 ZIP CREATION STARTED [${operationId}]`);

    if (!files || files.length === 0) {
      throw new Error('No files provided for zipping');
    }

    // Log initial state
    const totalInputSize = files.reduce((sum, file) => sum + file.size, 0);
    logger.info('📋 ZIP Operation Initialized', {
      operationId,
      filesCount: files.length,
      totalInputSize: logger.formatBytes(totalInputSize),
      customName: customName || 'auto-generated',
      compressionLevel: 9,
      memoryBefore: logger.getMemoryUsage()
    });

    const zipFileName = customName
      ? `${this.sanitizeFileName(customName)}.zip`
      : `archive_${uuidv4()}.zip`;

    const zipFilePath = path.join(config.upload.tempDir, zipFileName);

    // Log file details being processed
    files.forEach((file, index) => {
      logger.debug(`📄 Input File #${index + 1}`, {
        name: file.originalname,
        size: logger.formatBytes(file.size),
        type: file.mimetype,
        diskPath: file.path
      });
    });

    return new Promise((resolve, reject) => {
      const output = fs.createWriteStream(zipFilePath);
      const archive = archiver('zip', {
        zlib: { level: 9 } // Maximum compression
      });

      // Track compression statistics
      let bytesProcessed = 0;
      let chunksProcessed = 0;
      const fileStats = [];

      // Monitor archive data event to track compression in real-time
      archive.on('data', (chunk) => {
        bytesProcessed += chunk.length;
        chunksProcessed++;

        // Log every 10 chunks to avoid spam
        if (chunksProcessed % 10 === 0) {
          logger.performance('📊 Compression Progress', {
            chunksProcessed,
            bytesProcessed: logger.formatBytes(bytesProcessed),
            currentChunkSize: logger.formatBytes(chunk.length),
            memorySnapshot: logger.getMemoryUsage()
          });
        }
      });

      // Monitor archive progress
      archive.on('progress', (progress) => {
        logger.performance('⚡ Archive Progress Event', {
          entriesTotal: progress.entries.total,
          entriesProcessed: progress.entries.processed,
          bytesProcessed: logger.formatBytes(progress.fs.processedBytes),
          percentComplete: `${((progress.entries.processed / progress.entries.total) * 100).toFixed(2)}%`
        });
      });

      // Monitor archive entry events (each file being added)
      archive.on('entry', (entry) => {
        const stats = {
          name: entry.name,
          uncompressedSize: logger.formatBytes(entry.stats ? entry.stats.size : 0),
          timestamp: new Date().toISOString()
        };
        fileStats.push(stats);

        logger.success('✅ File Added to Archive', stats);
      });

      // Monitor output stream
      let outputBytesWritten = 0;
      let outputChunks = 0;

      output.on('drain', () => {
        logger.debug('🌊 Output Stream Drained', {
          message: 'Buffer emptied, ready for more data'
        });
      });

      output.on('pipe', () => {
        logger.info('🔗 Stream Pipe Established', {
          message: 'Archive -> Output WriteStream connected',
          destination: zipFilePath
        });
      });

      // Track actual bytes written to disk
      const originalWrite = output.write.bind(output);
      output.write = function(chunk, encoding, callback) {
        outputBytesWritten += chunk.length;
        outputChunks++;

        if (outputChunks % 10 === 0) {
          logger.debug('💾 Writing to Disk', {
            chunk: outputChunks,
            bytesWritten: logger.formatBytes(outputBytesWritten),
            chunkSize: logger.formatBytes(chunk.length),
            bufferEncoding: encoding || 'buffer'
          });
        }

        return originalWrite(chunk, encoding, callback);
      };

      output.on('close', () => {
        const duration = Date.now() - startTime;
        const finalSize = archive.pointer();
        const compressionRatio = ((1 - (finalSize / totalInputSize)) * 100).toFixed(2);

        logger.separator(`✨ ZIP CREATION COMPLETED [${operationId}]`);

        logger.success('🎉 Archive Finalized Successfully', {
          zipFileName,
          outputPath: zipFilePath,
          finalSize: logger.formatBytes(finalSize),
          originalSize: logger.formatBytes(totalInputSize),
          compressionRatio: `${compressionRatio}%`,
          spaceSaved: logger.formatBytes(totalInputSize - finalSize),
          duration: `${duration}ms`,
          throughput: `${logger.formatBytes(Math.floor(totalInputSize / (duration / 1000)))}/s`,
          filesProcessed: files.length,
          totalChunks: outputChunks,
          memoryAfter: logger.getMemoryUsage()
        });

        logger.performance('📈 Compression Statistics', {
          averageCompressionPerFile: `${(compressionRatio / files.length).toFixed(2)}%`,
          averageChunkSize: logger.formatBytes(Math.floor(outputBytesWritten / outputChunks)),
          efficiency: finalSize < totalInputSize ? 'Compression Achieved' : 'No Compression Benefit'
        });

        resolve({
          path: zipFilePath,
          name: zipFileName,
          size: finalSize
        });
      });

      archive.on('error', (err) => {
        logger.error('❌ Archive Error', {
          error: err.message,
          stack: err.stack,
          operationId
        });
        reject(err);
      });

      archive.on('warning', (err) => {
        if (err.code === 'ENOENT') {
          logger.warning('⚠️ Archive Warning', {
            code: err.code,
            message: err.message,
            note: 'Non-critical warning, continuing...'
          });
        } else {
          logger.error('❌ Critical Archive Warning', {
            error: err.message,
            code: err.code
          });
          reject(err);
        }
      });

      logger.info('🔗 Piping Archive to Output Stream', {
        message: 'Beginning stream pipeline...'
      });

      archive.pipe(output);

      // Add files to the archive
      logger.info('📦 Adding Files to Archive', {
        count: files.length,
        compressionLevel: 9
      });

      files.forEach((file, index) => {
        if (fs.existsSync(file.path)) {
          logger.debug(`➕ Queuing File #${index + 1}`, {
            name: file.originalname,
            path: file.path
          });
          archive.file(file.path, { name: file.originalname });
        } else {
          logger.warning(`⚠️ File Not Found #${index + 1}`, {
            name: file.originalname,
            path: file.path
          });
        }
      });

      logger.info('🏁 Finalizing Archive', {
        message: 'Calling archive.finalize() to complete compression...'
      });

      archive.finalize();
    });
  }

  /**
   * Clean up uploaded files
   * @param {Array} filePaths - Array of file paths to delete
   */
  async cleanupFiles(filePaths) {
    const deletePromises = filePaths.map(async (filePath) => {
      try {
        if (fs.existsSync(filePath)) {
          await fsPromises.unlink(filePath);
        }
      } catch (error) {
        console.error(`Error deleting file ${filePath}:`, error);
      }
    });

    await Promise.all(deletePromises);
  }

  /**
   * Clean up old files from temp directory (older than 1 hour)
   */
  async cleanupOldFiles() {
    try {
      const files = await fsPromises.readdir(config.upload.tempDir);
      const now = Date.now();
      const oneHour = 60 * 60 * 1000;

      for (const file of files) {
        const filePath = path.join(config.upload.tempDir, file);
        const stats = await fsPromises.stat(filePath);

        if (now - stats.mtimeMs > oneHour) {
          await fsPromises.unlink(filePath);
          console.log(`Cleaned up old file: ${file}`);
        }
      }
    } catch (error) {
      console.error('Error cleaning up old files:', error);
    }
  }

  /**
   * Sanitize file name to prevent directory traversal
   * @param {String} fileName
   * @returns {String}
   */
  sanitizeFileName(fileName) {
    return fileName
      .replace(/[^a-zA-Z0-9-_]/g, '_')
      .substring(0, 100);
  }

  /**
   * Get file information
   * @param {Object} file - File object from multer
   * @returns {Object} - File information
   */
  getFileInfo(file) {
    return {
      name: file.originalname,
      size: file.size,
      type: file.mimetype,
      path: file.path
    };
  }
}

export default new ZipService();
