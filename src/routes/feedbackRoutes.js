import express from 'express';
import emailService from '../services/emailService.js';
import logger from '../utils/logger.js';

const router = express.Router();

/**
 * POST /api/feedback
 * Submit feedback/query
 */
router.post('/feedback', async (req, res, next) => {
  try {
    logger.separator('📝 PROCESSING FEEDBACK SUBMISSION');

    const { name, email, type, message } = req.body;

    // Validation
    if (!name || !email || !type || !message) {
      logger.warning('⚠️ Incomplete feedback submission', {
        hasName: !!name,
        hasEmail: !!email,
        hasType: !!type,
        hasMessage: !!message
      });

      return res.status(400).json({
        success: false,
        error: 'All fields are required'
      });
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      logger.warning('⚠️ Invalid email format', { email });
      return res.status(400).json({
        success: false,
        error: 'Invalid email format'
      });
    }

    // Validate message length
    if (message.length < 10) {
      logger.warning('⚠️ Message too short', {
        length: message.length,
        minimum: 10
      });
      return res.status(400).json({
        success: false,
        error: 'Message must be at least 10 characters'
      });
    }

    if (message.length > 5000) {
      logger.warning('⚠️ Message too long', {
        length: message.length,
        maximum: 5000
      });
      return res.status(400).json({
        success: false,
        error: 'Message must be less than 5000 characters'
      });
    }

    logger.info('✅ Validation passed', {
      name,
      email,
      type,
      messageLength: message.length
    });

    // Send email
    const result = await emailService.sendFeedback({
      name,
      email,
      type,
      message
    });

    logger.success('✅ Feedback processed successfully', {
      feedbackId: result.feedbackId,
      messageId: result.messageId
    });

    res.json({
      success: true,
      message: 'Thank you for your feedback! We will get back to you soon.',
      feedbackId: result.feedbackId
    });
  } catch (error) {
    logger.error('❌ Feedback submission error', {
      error: error.message,
      stack: error.stack
    });

    res.status(500).json({
      success: false,
      error: error.message || 'Failed to submit feedback. Please try again later.'
    });
  }
});

export default router;
