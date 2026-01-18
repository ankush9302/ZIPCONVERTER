import util from 'util';

/**
 * Enhanced logger with memory tracking and detailed diagnostics
 */
class Logger {
  constructor() {
    this.colors = {
      reset: '\x1b[0m',
      bright: '\x1b[1m',
      dim: '\x1b[2m',
      red: '\x1b[31m',
      green: '\x1b[32m',
      yellow: '\x1b[33m',
      blue: '\x1b[34m',
      magenta: '\x1b[35m',
      cyan: '\x1b[36m',
      white: '\x1b[37m'
    };
  }

  /**
   * Get current memory usage with detailed breakdown
   */
  getMemoryUsage() {
    const usage = process.memoryUsage();
    return {
      rss: this.formatBytes(usage.rss), // Resident Set Size - total memory allocated
      heapTotal: this.formatBytes(usage.heapTotal), // Total heap allocated
      heapUsed: this.formatBytes(usage.heapUsed), // Heap actually used
      external: this.formatBytes(usage.external), // C++ objects bound to JS
      arrayBuffers: this.formatBytes(usage.arrayBuffers || 0), // ArrayBuffers and SharedArrayBuffers
      raw: usage
    };
  }

  /**
   * Format bytes to human-readable format
   */
  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }

  /**
   * Get timestamp
   */
  getTimestamp() {
    return new Date().toISOString();
  }

  /**
   * Log with color and memory info
   */
  log(level, message, data = {}) {
    const colors = {
      INFO: this.colors.blue,
      SUCCESS: this.colors.green,
      WARNING: this.colors.yellow,
      ERROR: this.colors.red,
      DEBUG: this.colors.magenta,
      PERFORMANCE: this.colors.cyan
    };

    const color = colors[level] || this.colors.white;
    const timestamp = this.getTimestamp();
    const memory = this.getMemoryUsage();

    console.log(`${color}${this.colors.bright}[${level}]${this.colors.reset} ${this.colors.dim}${timestamp}${this.colors.reset}`);
    console.log(`${color}└─${this.colors.reset} ${message}`);

    if (Object.keys(data).length > 0) {
      console.log(`${color}   Data:${this.colors.reset}`, util.inspect(data, {
        depth: 3,
        colors: true,
        compact: false
      }));
    }

    console.log(`${this.colors.dim}   Memory: RSS=${memory.rss} | Heap Used=${memory.heapUsed}/${memory.heapTotal} | External=${memory.external}${this.colors.reset}\n`);
  }

  info(message, data) {
    this.log('INFO', message, data);
  }

  success(message, data) {
    this.log('SUCCESS', message, data);
  }

  warning(message, data) {
    this.log('WARNING', message, data);
  }

  error(message, data) {
    this.log('ERROR', message, data);
  }

  debug(message, data) {
    this.log('DEBUG', message, data);
  }

  performance(message, data) {
    this.log('PERFORMANCE', message, data);
  }

  /**
   * Log separator for visual clarity
   */
  separator(title = '') {
    const line = '═'.repeat(80);
    const color = this.colors.cyan;
    console.log(`\n${color}${line}${this.colors.reset}`);
    if (title) {
      console.log(`${color}${this.colors.bright}  ${title}${this.colors.reset}`);
      console.log(`${color}${line}${this.colors.reset}\n`);
    }
  }

  /**
   * Log buffer details
   */
  logBuffer(bufferName, buffer) {
    this.debug(`Buffer Analysis: ${bufferName}`, {
      length: buffer.length,
      formatted: this.formatBytes(buffer.length),
      type: buffer.constructor.name,
      firstBytes: buffer.slice(0, 16).toString('hex'),
      lastBytes: buffer.slice(-16).toString('hex')
    });
  }

  /**
   * Log stream statistics
   */
  logStream(streamName, stats) {
    this.performance(`Stream Statistics: ${streamName}`, {
      bytesProcessed: this.formatBytes(stats.bytesProcessed || 0),
      chunksProcessed: stats.chunksProcessed || 0,
      averageChunkSize: stats.chunksProcessed ?
        this.formatBytes(Math.floor((stats.bytesProcessed || 0) / stats.chunksProcessed)) : 'N/A',
      duration: stats.duration ? `${stats.duration}ms` : 'N/A',
      throughput: stats.duration ?
        `${this.formatBytes(Math.floor((stats.bytesProcessed || 0) / (stats.duration / 1000)))}/s` : 'N/A'
    });
  }
}

export default new Logger();
