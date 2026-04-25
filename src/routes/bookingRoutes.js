import { Router } from 'express';
import { logger } from '../utils/logger.js';
import { BookingStateMachine, States } from '../services/stateMachine.js';
import { processStore } from '../storage/inMemoryStorage.js';

const router = Router();

router.post('/book', async (req, res, next) => {
    const { process_id, idempotency_key } = req.body;
    const correlationId = req.correlationId;

    if (!process_id || !idempotency_key) {
        logger.error('Отсутствуют обязательные поля', {
            hasProcessId: !!process_id,
            hasIdempotencyKey: !!idempotency_key
        });

        return res.status(400).json({
            error: 'Missing required fields',
            details: 'process_id and idempotency_key are required',
            correlationId
        });
    }

    logger.info('Получен запрос на бронирование', { process_id, idempotency_key });

    try {
        const stateMachine = new BookingStateMachine(process_id, correlationId);
        const result = await stateMachine.execute(idempotency_key);

        res.json({
            correlationId,
            success: true,
            process_id,
            result: result.result,
            state: result.finalState
        });
    } catch (error) {
        logger.error('Запрос на бронирование завершился ошибкой', { error: error.message });

        res.status(500).json({
            correlationId,
            success: false,
            process_id,
            error: error.message,
            state: processStore.get(process_id) || States.FAILED
        });
    }
});

router.get('/process/:processId', (req, res) => {
    const { processId } = req.params;
    const state = processStore.get(processId);

    logger.info('Запрос состояния процесса', { processId, state: state || 'NOT_FOUND' });

    res.json({
        correlationId: req.correlationId,
        processId,
        state: state || 'NOT_FOUND',
        exists: processStore.get(processId)
    });
});

router.get('/processes', (req, res) => {
    const allProcesses = processStore.getAll();

    res.json({
        correlationId: req.correlationId,
        total: Object.keys(allProcesses).length,
        processes: allProcesses
    });
});

export default router;