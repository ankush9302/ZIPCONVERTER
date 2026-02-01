/**
 * Production-level logger
 * Simplified logging for production environments
 */
class ProductionLogger {
  constructor() {
    this.isDevelopment = process.env.NODE_ENV === 'development';
  }

  info(message, data = {}) {
    if (this.isDevelopment) {
      console.log(`[INFO] ${message}`, data);
    }
  }

  success(message, data = {}) {
    console.log(`✅ ${message}`);
    if (this.isDevelopment && Object.keys(data).length > 0) {
      console.log(data);
    }
  }

  warning(message, data = {}) {
    console.warn(`⚠️  ${message}`);
    if (this.isDevelopment && Object.keys(data).length > 0) {
      console.warn(data);
    }
  }

  error(message, data = {}) {
    console.error(`❌ ${message}`);
    if (Object.keys(data).length > 0) {
      console.error(data);
    }
  }

  // Minimal versions of other methods
  debug() {
    if (this.isDevelopment) {
      console.log(...arguments);
    }
  }

  performance() {
    if (this.isDevelopment) {
      console.log(...arguments);
    }
  }

  separator() {
    if (this.isDevelopment) {
      console.log('\n' + '='.repeat(50) + '\n');
    }
  }

  formatBytes(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${(bytes / Math.pow(k, i)).toFixed(2)} ${sizes[i]}`;
  }

  getMemoryUsage() {
    return {}; // Disabled in production
  }

  logBuffer() {}
  logStream() {}
}

export default new ProductionLogger();
