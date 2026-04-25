import express from 'express';

import { config } from './config.js';
import { logger } from './utils/logger.js';
import { correlationIdMiddleware } from './middlewares/correlationId.js';
import { requestLoggerMiddleware } from './middlewares/logging.js';
import { errorHandlerMiddleware, notFoundMiddleware } from './middlewares/errorHandler.js';
import bookingRoutes from './routes/bookingRoutes.js';
import healthRoutes from './routes/healthRoutes.js';

const app = express();

app.use(express.json());
app.use(correlationIdMiddleware);
app.use(requestLoggerMiddleware);

app.use('/api', bookingRoutes);
app.use('/', healthRoutes);

app.use(notFoundMiddleware);
app.use(errorHandlerMiddleware);

const server = app.listen(config.port, () => {
    logger.info(`Сервер запущен на http://localhost:${config.port}`);
});

