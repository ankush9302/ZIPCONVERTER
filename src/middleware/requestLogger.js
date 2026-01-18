import logger from '../utils/logger.js';

/**
 * Middleware to log request lifecycle and track performance
 */
export const requestLogger = (req, res, next) => {
  const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  const startTime = Date.now();

  // Attach request ID for tracking
  req.requestId = requestId;

  logger.separator(`🌐 INCOMING REQUEST [${requestId}]`);

  logger.info('📥 Request Details', {
    requestId,
    method: req.method,
    url: req.url,
    path: req.path,
    query: req.query,
    headers: {
      contentType: req.headers['content-type'],
      contentLength: req.headers['content-length'],
      userAgent: req.headers['user-agent'],
      origin: req.headers['origin']
    },
    ip: req.ip || req.connection.remoteAddress,
    timestamp: new Date().toISOString()
  });

  // Track request body size if present
  let bodySize = 0;
  const originalSend = res.send;
  const originalJson = res.json;

  // Monitor request data events (for file uploads)
  if (req.headers['content-type']?.includes('multipart/form-data')) {
    logger.info('📤 Multipart Upload Detected', {
      contentType: req.headers['content-type'],
      contentLength: req.headers['content-length']
    });

    let bytesReceived = 0;
    req.on('data', (chunk) => {
      bytesReceived += chunk.length;
      bodySize += chunk.length;

      // Log every 100KB
      if (bytesReceived % (100 * 1024) < chunk.length) {
        logger.debug('📊 Upload Progress', {
          bytesReceived: logger.formatBytes(bytesReceived),
          chunkSize: logger.formatBytes(chunk.length),
          memoryUsage: logger.getMemoryUsage()
        });
      }
    });

    req.on('end', () => {
      logger.success('✅ Request Body Received', {
        totalBytes: logger.formatBytes(bytesReceived)
      });
    });
  }

  // Intercept response to log it
  res.send = function(data) {
    bodySize = typeof data === 'string' ? Buffer.byteLength(data) : data?.length || 0;
    return originalSend.call(this, data);
  };

  res.json = function(data) {
    const jsonString = JSON.stringify(data);
    bodySize = Buffer.byteLength(jsonString);
    return originalJson.call(this, data);
  };

  // Log response when finished
  res.on('finish', () => {
    const duration = Date.now() - startTime;

    logger.separator(`📤 RESPONSE SENT [${requestId}]`);

    const logLevel = res.statusCode >= 400 ? 'error' : 'success';
    const emoji = res.statusCode >= 400 ? '❌' : '✅';

    logger[logLevel](`${emoji} Response Completed`, {
      requestId,
      statusCode: res.statusCode,
      statusMessage: res.statusMessage,
      duration: `${duration}ms`,
      responseSize: logger.formatBytes(bodySize),
      throughput: duration > 0 ? `${logger.formatBytes(Math.floor(bodySize / (duration / 1000)))}/s` : 'N/A',
      memoryUsage: logger.getMemoryUsage()
    });

    // Performance warning for slow requests
    if (duration > 1000) {
      logger.warning('⚠️ Slow Request Detected', {
        requestId,
        duration: `${duration}ms`,
        threshold: '1000ms',
        suggestion: 'Consider optimization'
      });
    }
  });

  // Log errors
  res.on('error', (error) => {
    logger.error('❌ Response Error', {
      requestId,
      error: error.message,
      stack: error.stack
    });
  });

  next();
};

/**
 * Middleware to log file upload progress with buffer details
 */
export const uploadProgressLogger = (req, res, next) => {
  if (!req.headers['content-type']?.includes('multipart/form-data')) {
    return next();
  }

  const uploadId = `upload_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  logger.separator(`📦 FILE UPLOAD STARTED [${uploadId}]`);

  logger.info('📋 Upload Session Initialized', {
    uploadId,
    requestId: req.requestId,
    contentLength: req.headers['content-length'],
    expectedSize: logger.formatBytes(parseInt(req.headers['content-length']) || 0)
  });

  // Override req.on to track streaming
  const originalOn = req.on.bind(req);
  let totalBytes = 0;
  let chunkCount = 0;

  req.on = function(event, handler) {
    if (event === 'data') {
      return originalOn(event, (chunk) => {
        totalBytes += chunk.length;
        chunkCount++;

        logger.debug('🔄 Streaming Chunk Received', {
          chunkNumber: chunkCount,
          chunkSize: logger.formatBytes(chunk.length),
          totalReceived: logger.formatBytes(totalBytes),
          bufferType: chunk.constructor.name,
          memorySnapshot: logger.getMemoryUsage()
        });

        return handler(chunk);
      });
    }

    return originalOn(event, handler);
  };

  next();
};
