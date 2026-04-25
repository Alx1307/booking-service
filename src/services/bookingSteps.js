import { logger } from '../utils/logger.js';
import { errorTransitions, successTransitions, stepDuration, compensations, healthState } from './metrics.js';
import { config } from '../config.js';

export async function step1AcceptRequest(processId) {
    const startTime = Date.now();
    logger.info('Step 1 started: Принять заявку', { processId });

    await new Promise(resolve => setTimeout(resolve, config.stepDelays.acceptRequest));

    if (Math.random() < config.errorRates.step1) {
        errorTransitions.inc({ step: 'accept_request', error_type: 'service_unavailable' });
        healthState.recordError();
        logger.error('Step 1 failed: Ошибка при принятии заявки', { processId });
        throw new Error('Request acceptance service failed');
    }

    const duration = (Date.now() - startTime) / 1000;
    stepDuration.observe({ step: 'accept_request' }, duration);
    successTransitions.inc({ from_state: 'NEW', to_state: 'REQUEST_ACCEPTED' });

    logger.info('Step 1 completed: Заявка принята', { processId, duration });
    return { success: true, requestId: `REQ_${processId}`, acceptedAt: new Date().toISOString() };
}

export async function step2BookResource(processId, requestId) {
    const startTime = Date.now();
    logger.info('Step 2 started: Забронировать ресурс', { processId, requestId });

    await new Promise(resolve =>    setTimeout(resolve, config.stepDelays.bookResource));

    if (Math.random() < config.errorRates.step2) {
        errorTransitions.inc({ step: 'book_resource', error_type: 'booking_failed' });
        healthState.recordError();
        logger.error('Step 2 failed: Ошибка при бронировании ресурса', { processId });
        throw new Error('Resource booking service failed');
    }

    const duration = (Date.now() - startTime) / 1000;
    stepDuration.observe({ step: 'book_resource' }, duration);
    successTransitions.inc({ from_state: 'REQUEST_ACCEPTED', to_state: 'RESOURCE_BOOKED' });

    logger.info('Step 2 completed: Ресурс забронирован', { processId, duration });
    return {
        success: true,
        bookingId: `BKG_${processId}_${Date.now()}`,
        roomId: `RM_${Math.floor(Math.random() * 100)}`,
        bookedUntil: Date.now() + 3600000
    };
}

export async function step3GrantAccess(processId, bookingId, roomId) {
    const startTime = Date.now();
    logger.info('Step 3 started: Выдать доступ', { processId, bookingId, roomId });

    await new Promise(resolve => setTimeout(resolve, config.stepDelays.grantAccess));

    if (Math.random() < config.errorRates.step3) {
        errorTransitions.inc({ step: 'grant_access', error_type: 'access_denied' });
        healthState.recordError();
        logger.error('Step 3 failed: Сбой при выдаче доступа', { processId });
        throw new Error('Access granting service failed');
    }

    const duration = (Date.now() - startTime) / 1000;
    stepDuration.observe({ step: 'grant_access' }, duration);
    successTransitions.inc({ from_state: 'RESOURCE_BOOKED', to_state: 'ACCESS_GRANTED' });
    healthState.recordSuccess();

    logger.info('Step 3 completed: Доступ выдан', { processId, duration });
    return {
        success: true,
        accessCode: `ACC${Math.floor(Math.random() * 9999)}`,
        grantedAt: new Date().toISOString(),
        validUntil: Date.now() + 7200000
    };
}

export async function step4CompleteProcess(processId, accessCode) {
    const startTime = Date.now();
    logger.info('Step 4 started: Завершить процесс', { processId, accessCode });

    await new Promise(resolve => setTimeout(resolve, config.stepDelays.completeProcess));

    if (Math.random() < config.errorRates.step4) {
        errorTransitions.inc({ step: 'complete_process', error_type: 'completion_failed' });
        healthState.recordError();
        logger.error('Step 4 failed: Ошибка при завершении процесса', { processId });
        throw new Error('Process completion service failed');
    }

    const duration = (Date.now() - startTime) / 1000;
    stepDuration.observe({ step: 'complete_process' }, duration);
    successTransitions.inc({ from_state: 'ACCESS_GRANTED', to_state: 'COMPLETED' });

    logger.info('Step 4 completed: Процесс завершен', { processId, duration });
    return {
        success: true,
        completedAt: new Date().toISOString(),
        finalStatus: 'done'
    };
}

export async function compensateBooking(processId, bookingId) {
    logger.warn('Компенсация: Отмена брони из-за сбоя на шаге "Выдать доступ"', { processId, bookingId });

    compensations.inc({ step_compensated: 'book_resource' });

    await new Promise(resolve => setTimeout(resolve, config.stepDelays.compensation));

    logger.info('Компенсация: бронь отменена успешно', { processId, bookingId });
    return {
        success: true,
        cancelled: true,
        cancelledAt: new Date().toISOString()
    };
}