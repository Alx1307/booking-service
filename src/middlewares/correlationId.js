import { logger } from '../utils/logger.js';

function generateCorrelationId() {
    return `corr_${Date.now()}_${Math.random().toString(36).substring(2, 15)}`;
}

export const correlationIdMiddleware = (req, res, next) => {
    const correlationId = req.headers['x-correlation-id'] || generateCorrelationId();

    logger.setCorrelationId(correlationId);
    res.setHeader('X-Correlation-Id', correlationId);
    req.correlationId = correlationId;

    next();
};