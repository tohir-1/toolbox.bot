import pino from 'pino';
import config from '../config/env.js';

const logger = pino({
  level: config.LOG_LEVEL || 'info',
  transport: config.NODE_ENV === 'development' ? {
    target: 'pino-pretty',
    options: { colorize: true, translateTime: 'SYS:standard' }
  } : undefined,
});

export default logger;
