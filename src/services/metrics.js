import client from 'prom-client';
import { config } from '../config.js';

client.collectDefaultMetrics();

export const successTransitions = new client.Counter({
    name: 'booking_success_transitions_total',
    help: 'Total number of successful state transitions',
    labelNames: ['from_state', 'to_state']
});

export const errorTransitions = new client.Counter({
    name: 'booking_error_transitions_total',
    help: 'Total number of failed state transitions',
    labelNames: ['step', 'error_type']
});

export const duplicateEvents = new client.Counter({
    name: 'booking_duplicates_event_total',
    help: 'Total number of duplicate events (idempotency)'
});

export const compensations = new client.Counter({
    name: 'booking_compensations_total',
    help: 'Total number of compensations performed',
    labelNames: ['step_compensated']
});

export const stepDuration = new client.Histogram({
    name: 'booking_step_duration_seconds',
    help: 'Duration of each step',
    labelNames: ['step'],
    buckets: [0.1, 0.5, 1, 2, 5]
});

export const consecutiveErrorsGauge = new client.Gauge({
    name: 'booking_consecutive_errors',
    help: 'Number of consecutive errors'
});

class HealthState {
    constructor() {
        this.consecutiveErrors = 0;
        this.lastErrorTime = null;
    }

    recordError() {
        this.consecutiveErrors++;
        this.lastErrorTime = new Date();
        consecutiveErrorsGauge.set(this.consecutiveErrors);
    }

    recordSuccess() {
        this.consecutiveErrors = Math.max(0, this.consecutiveErrors - 1);
        consecutiveErrorsGauge.set(this.consecutiveErrors);
    }

    isDegraded() {
        const tooManyErrors = this.consecutiveErrors > config.health.maxConsecutiveErrors;
        const recentError = this.lastErrorTime && (new Date() - this.lastErrorTime) < config.health.errorWindowMs;

        return tooManyErrors || recentError;
    }

    reset() {
        this.consecutiveErrors = 0;
        this.lastErrorTime = null;
        consecutiveErrorsGauge.set(0);
    }
}

export const healthState = new HealthState();

export const metricsHandler = async (req, res) => {
    res.set('Content-Type', client.register.contentType);
    res.end(await client.register.metrics());
};