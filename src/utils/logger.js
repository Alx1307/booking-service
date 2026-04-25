let currentCorrelationId = null;

export const logger = {
    setCorrelationId(id) {
        currentCorrelationId = id;
    },

    getCorrelationId() {
        return currentCorrelationId;
    },

    info(message, data = {}) {
        this.log('INFO', message, data);
    },

    error(message, data = {}) {
        this.log('ERROR', message, data);
    },

    warn(message, data = {}) {
        this.log('WARN', message, data);
    },

    debug(message, data = {}) {
        if (process.env.NODE_ENV !== 'production') {
            this.log('DEBUG', message, data);
        }
    },

    log(level, message, data = {}) {
        const logEntry = {
            timestamp: new Date().toISOString(),
            level,
            correlationId: currentCorrelationId || 'no-correlation-id',
            message,
            ...data
        };

        if (level === 'ERROR') {
            console.error(JSON.stringify(logEntry));
        } else {
            console.log(JSON.stringify(logEntry));
        }
    }
};