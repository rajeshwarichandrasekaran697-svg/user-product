import rateLimit from 'express-rate-limit';

// General API limiter
export const apiLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    message: {
        message: 'Too many requests. Please try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});

// Authentication limiter
export const authLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 100,
    message: {
        message: 'Too many login attempts. Try again later.'
    },
    standardHeaders: 'draft-8',
    legacyHeaders: false
});