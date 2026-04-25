import { Router } from 'express';
import { metricsHandler, healthState } from '../services/metrics.js';
import { processStore, idempotencyStore } from '../storage/inMemoryStorage.js';
import { logger } from '../utils/logger.js';

const router = Router();

router.get('/live', (req, res) => {
    res.json({
        status: 'alive',
        timestamp: new Date().toISOString(),
        correlationId: req.correlationId,
        uptime: process.uptime()
    });
});

router.get('/ready', (req, res) => {
    const isDegraded = healthState.isDegraded();

    if (isDegraded) {
        logger.warn('Проверка готовности не пройдена - система деградирована', {
            consecutiveErrors: healthState.consecutiveErrors,
            lastErrorTime: healthState.lastErrorTime
        });

        res.status(503).json({
            status: 'not ready',
            reason: 'critical degradation detectde',
            consecutiveErrors: healthState.consecutiveErrors,
            lastError: healthState.lastErrorTime,
            correlationId: req.correlationId
        });
    } else {
        res.json({
            status: 'ready',
            timestamp: new Date().toISOString(),
            correlationId: req.correlationId
        });
    }
});

router.get('/metrics', metricsHandler);

router.post('/reset', (req, res) => {
    processStore.clear();
    idempotencyStore.clear();
    healthState.reset();

    logger.info('Система сброшена', { by: req.correlationId });

    res.json({
        message: 'System reset successfully',
        correlationId: req.correlationId,
        timestamp: new Date().toISOString()
    });
});

export default router;