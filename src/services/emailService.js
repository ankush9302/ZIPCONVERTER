import nodemailer from 'nodemailer';
import { config } from '../config/config.js';
import logger from '../utils/logger.js';

class EmailService {
  constructor() {
    this.transporter = null;
    this.initializeTransporter();
  }

  /**
   * Initialize email transporter with Gmail
   */
  initializeTransporter() {
    logger.separator('📧 EMAIL SERVICE INITIALIZATION');

    try {
      // Check if credentials are configured
      if (!config.email.user || !config.email.password) {
        logger.warning('⚠️ Email credentials not configured', {
          hasUser: !!config.email.user,
          hasPassword: !!config.email.password,
          note: 'Please configure EMAIL_USER and EMAIL_PASSWORD in .env file'
        });
        return;
      }

      // Create transporter
      this.transporter = nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: config.email.user,
          pass: config.email.password
        }
      });

      logger.success('✅ Email transporter created', {
        service: 'gmail',
        user: config.email.user,
        userMasked: config.email.user.replace(/(.{3})(.*)(@.*)/, '$1***$3'),
        passwordConfigured: config.email.password.length > 0,
        recipient: config.email.recipient
      });

      // Verify connection
      this.verifyConnection();
    } catch (error) {
      logger.error('❌ Failed to create email transporter', {
        error: error.message,
        stack: error.stack
      });
    }
  }

  /**
   * Verify email connection
   */
  async verifyConnection() {
    try {
      await this.transporter.verify();
      logger.success('✅ Email connection verified', {
        message: 'SMTP connection is ready'
      });
      return true;
    } catch (error) {
      logger.warning('⚠️ Email connection verification failed', {
        error: error.message,
        code: error.code,
        command: error.command,
        note: 'Emails may not be sent. Check credentials in .env'
      });
      return false;
    }
  }

  /**
   * Send feedback email
   * @param {Object} feedback - Feedback data
   * @returns {Promise<Object>}
   */
  async sendFeedback(feedback) {
    const startTime = Date.now();
    const feedbackId = `feedback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    logger.separator(`📨 SENDING FEEDBACK EMAIL [${feedbackId}]`);

    logger.info('📋 Feedback Details', {
      feedbackId,
      name: feedback.name,
      email: feedback.email,
      type: feedback.type,
      messageLength: feedback.message.length,
      timestamp: new Date().toISOString()
    });

    // Create email content
    const mailOptions = {
      from: `"ZipConverter Feedback" <${config.email.user}>`,
      to: config.email.recipient,
      subject: `[ZipConverter] ${feedback.type}: ${feedback.name}`,
      text: this.createTextEmail(feedback),
      html: this.createHtmlEmail(feedback)
    };

    logger.debug('📧 Email Configuration', {
      from: mailOptions.from,
      to: mailOptions.to,
      subject: mailOptions.subject,
      hasHtml: !!mailOptions.html,
      hasText: !!mailOptions.text
    });

    try {
      logger.info('🚀 Sending email via SMTP', {
        service: 'gmail',
        memoryBefore: logger.getMemoryUsage()
      });

      const info = await this.transporter.sendMail(mailOptions);

      const duration = Date.now() - startTime;

      logger.success('✅ Email sent successfully', {
        feedbackId,
        messageId: info.messageId,
        accepted: info.accepted,
        rejected: info.rejected,
        response: info.response,
        duration: `${duration}ms`,
        memoryAfter: logger.getMemoryUsage()
      });

      return {
        success: true,
        messageId: info.messageId,
        feedbackId
      };
    } catch (error) {
      const duration = Date.now() - startTime;

      logger.error('❌ Failed to send email', {
        feedbackId,
        error: error.message,
        errorCode: error.code,
        errorCommand: error.command,
        errorResponse: error.response,
        errorResponseCode: error.responseCode,
        duration: `${duration}ms`,
        stack: error.stack
      });

      // More specific error messages
      let errorMessage = 'Failed to send feedback email. Please try again later.';

      if (error.code === 'EAUTH') {
        errorMessage = 'Email authentication failed. Please check your email credentials.';
      } else if (error.code === 'ECONNECTION' || error.code === 'ETIMEDOUT') {
        errorMessage = 'Cannot connect to email server. Please check your internet connection.';
      } else if (error.responseCode === 535) {
        errorMessage = 'Invalid email credentials. Please verify your App Password.';
      }

      throw new Error(errorMessage);
    }
  }

  /**
   * Create plain text email
   */
  createTextEmail(feedback) {
    return `
New Feedback Received from ZipConverter

Type: ${feedback.type}
Name: ${feedback.name}
Email: ${feedback.email}
Timestamp: ${new Date().toISOString()}

Message:
${feedback.message}

---
Sent from ZipConverter SaaS
    `.trim();
  }

  /**
   * Create HTML email
   */
  createHtmlEmail(feedback) {
    const typeColors = {
      'Feedback': '#10b981',
      'Query': '#3b82f6',
      'Bug Report': '#ef4444',
      'Feature Request': '#8b5cf6',
      'Other': '#6b7280'
    };

    const color = typeColors[feedback.type] || '#6b7280';

    return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
      line-height: 1.6;
      color: #1f2937;
      background-color: #f9fafb;
      margin: 0;
      padding: 20px;
    }
    .container {
      max-width: 600px;
      margin: 0 auto;
      background: white;
      border-radius: 8px;
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
      overflow: hidden;
    }
    .header {
      background: ${color};
      color: white;
      padding: 20px;
      text-align: center;
    }
    .header h1 {
      margin: 0;
      font-size: 24px;
    }
    .content {
      padding: 30px;
    }
    .field {
      margin-bottom: 20px;
    }
    .label {
      font-weight: 600;
      color: #6b7280;
      font-size: 12px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      margin-bottom: 5px;
    }
    .value {
      color: #1f2937;
      font-size: 16px;
    }
    .message-box {
      background: #f9fafb;
      border-left: 4px solid ${color};
      padding: 15px;
      margin-top: 10px;
      border-radius: 4px;
    }
    .footer {
      background: #f9fafb;
      padding: 20px;
      text-align: center;
      color: #6b7280;
      font-size: 14px;
      border-top: 1px solid #e5e7eb;
    }
    .badge {
      display: inline-block;
      background: ${color};
      color: white;
      padding: 4px 12px;
      border-radius: 12px;
      font-size: 14px;
      font-weight: 600;
    }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🗜️ ZipConverter Feedback</h1>
    </div>

    <div class="content">
      <div class="field">
        <div class="label">Type</div>
        <div class="value"><span class="badge">${feedback.type}</span></div>
      </div>

      <div class="field">
        <div class="label">Name</div>
        <div class="value">${this.escapeHtml(feedback.name)}</div>
      </div>

      <div class="field">
        <div class="label">Email</div>
        <div class="value"><a href="mailto:${feedback.email}">${feedback.email}</a></div>
      </div>

      <div class="field">
        <div class="label">Timestamp</div>
        <div class="value">${new Date().toLocaleString()}</div>
      </div>

      <div class="field">
        <div class="label">Message</div>
        <div class="message-box">
          ${this.escapeHtml(feedback.message).replace(/\n/g, '<br>')}
        </div>
      </div>
    </div>

    <div class="footer">
      <p>Sent from <strong>ZipConverter</strong> SaaS Application</p>
      <p style="margin: 5px 0; font-size: 12px;">Free PDF & CSV to ZIP Converter</p>
    </div>
  </div>
</body>
</html>
    `.trim();
  }

  /**
   * Escape HTML to prevent XSS
   */
  escapeHtml(text) {
    const map = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
  }
}

export default new EmailService();
