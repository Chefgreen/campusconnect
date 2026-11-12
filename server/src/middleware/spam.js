import rateLimit from 'express-rate-limit';
import { HttpError } from '../utils/helpers.js';

/**
 * Honeypot middleware:
 * Rejects requests if hidden bot-trap fields are filled out.
 */
export function honeypotCheck(req, _res, next) {
  const trapFields = ['hp_check', 'website_url_hp', 'nickname_hp', 'bot_trap'];
  for (const field of trapFields) {
    if (req.body && req.body[field] && String(req.body[field]).trim() !== '') {
      return next(new HttpError(400, 'Automated request detected. Spam protection triggered.'));
    }
  }
  next();
}

/** Rate limiter for creating listings. */
export const listingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many listings created in a short period. Please slow down.' },
});

/** Rate limiter for sending messages. */
export const messageLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Message rate limit exceeded. Please wait a few minutes before sending more messages.' },
});

/** Rate limiter for job applications. */
export const applicationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Application rate limit exceeded. Please wait a short while before submitting more applications.' },
});
