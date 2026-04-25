import { logger } from '../utils/logger.js';
import { processStore, idempotencyStore } from '../storage/inMemoryStorage.js';
import { duplicateEvents } from './metrics.js';
import { step1AcceptRequest, step2BookResource, step3GrantAccess, step4CompleteProcess, compensateBooking } from './bookingSteps.js';

export const States = {
    NEW: 'NEW',
    REQUEST_ACCEPTED: 'REQUEST_ACCEPTED',
    RESOURCE_BOOKED: 'RESOURCE_BOOKED',
    ACCESS_GRANTED: 'ACCESS_GRANTED',
    COMPLETED: 'COMPLETED',
    CANCELLED: 'CANCELLED',
    FAILED: 'FAILED'
};

export class BookingStateMachine {
    constructor(processId, correlationId) {
        this.processId = processId;
        this.correlationId = correlationId;
        this.currentState = processStore.get(processId) || States.NEW;
        this.result = {};
    }

    async execute(idempotencyKey) {
        const idempotencyKeyFull = `${this.processId}:${idempotencyKey}`;

        if (idempotencyStore.has(idempotencyKeyFull)) {
            logger.warn('Повторная доставка события, возвращаем кэшированный результат', {
                processId: this.processId,
                idempotencyKey
            });
            duplicateEvents.inc();
            return idempotencyStore.get(idempotencyKeyFull);
        }

        logger.info('Начало процесса бронирования', {
            processId: this.processId,
            currentState: this.currentState
        });

        let bookingData = null;

        try {
            if (this.currentState === States.NEW) {
                const acceptResult = await step1AcceptRequest(this.processId);
                this.result = { ...this.result, ...acceptResult };
                await this.transitionTo(States.REQUEST_ACCEPTED);
            }

            if (this.currentState === States.REQUEST_ACCEPTED) {
                bookingData = await step2BookResource(this.processId, this.result.requestId);
                this.result = { ...this.result, ...bookingData };
                await this.transitionTo(States.RESOURCE_BOOKED);
            }

            if (this.currentState === States.RESOURCE_BOOKED) {
                const grantResult = await step3GrantAccess(this.processId, this.result.bookkingId, this.result.roomId);
                this.result = { ...this.result, ...grantResult };
                await this.transitionTo(States.ACCESS_GRANTED);
            }

            if (this.currentState === States.ACCESS_GRANTED) {
                const completeResult = await step4CompleteProcess(this.processId, this.result.accessCode);
                this.result = { ...this.result, ...completeResult };
                await this.transitionTo(States.COMPLETED);
            }

            const finalResult = {
                success: true,
                result: this.result,
                finalState: this.currentState
            };

            idempotencyStore.set(idempotencyKeyFull, finalResult);
            return finalResult;
        } catch (error) {
            logger.error('Процесс завершился ошибкой, запускаем компенсацию', {
                processId: this.processId,
                error: error.message,
                currentState: this.currentState
            });

            if (this.currentState === States.RESOURCE_BOOKED && bookingData) {
                logger.info('Запуск компенсации: отмена брони', { processId: this.processId });
                await compensateBooking(this.processId, bookingData.bookingId);
                await this.transitionTo(States.CANCELLED);
            } else {
                await this.transitionTo(States.FAILED);
            }

            const errorResult = {
                success: false,
                error: error.message,
                finalState: this.currentState,
                partialResult: this.result
            };

            idempotencyStore.set(idempotencyKeyFull, errorResult);
            throw error;
        }
    }

    async transitionTo(newState) {
        const oldState = this.currentState;
        this.currentState = newState;
        processStore.set(this.processId, newState);

        logger.info('Переход состояния', {
            processId: this.processId,
            from: oldState,
            to: newState
        });
    }
}