import { logger } from '../utils/logger.js';

export const requestLoggerMiddleware = (req, res, next) => {
    const startTime = Date.now();

    logger.info('Incoming request', {
        method: req.method,
        path: req.path,
        query: req.query,
        body: req.method === 'POST' ? req.body : undefined
    });

    const originalJson = res.json;
    res.json = function(data) {
        const duration = Date.now() - startTime;

        logger.info('Request completed', {
            method: req.method,
            path: req.path,
            statusCode: req.statusCode,
            durationMs: duration
        });

        if (data && typeof data === 'object') {
            data.correlationId = logger.getCorrelationId();
        }

        originalJson.call(this, data);
    };

    next();
};