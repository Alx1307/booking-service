import { logger } from '../utils/logger.js';

export const errorHandlerMiddleware = (err, req, res, next) => {
    logger.error('Unhandled error', {
        error: err.message,
        stack: err.stack,
        path: req.path,
        method: req.method
    });

    res.status(500).json({
        error: 'Internal server error',
        message: process.env.NODE_ENV === 'development' ? err.message : undefined,
        correlationId: req.correlationId
    });
};

export const notFoundMiddleware = (req, res) => {
    logger.warn('Route not found', {
        method: req.method,
        path: req.path
    });

    res.status(404).json({
        error: 'Route not found',
        path: req.path,
        method: req.method,
        correlationId: req.correlationId
    });
};