import { startBot } from './src/bot.js';
import logger from './src/utils/logger.js';

try {
  startBot();
} catch (e) {
  logger.error(e, 'Failed to start bot');
  process.exit(1);
}
