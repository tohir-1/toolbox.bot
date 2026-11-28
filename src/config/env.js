import dotenv from 'dotenv';
import { z } from 'zod';
import path from 'path';
import { fileURLToPath } from 'url';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '../../');

const envSchema = z.object({
  BOT_TOKEN: z.string().min(10),
  ADMIN_IDS: z.string().default(''),
  BOT_USERNAME: z.string().default('ToolBoxUZBot'),
  DATABASE_PATH: z.string().default('./storage/toolbox.db'),
  AI_PROVIDER: z.enum(['none', 'groq', 'openrouter', 'openai']).default('none'),
  AI_API_KEY: z.string().optional().default(''),
  AI_MODEL: z.string().default('llama-3.1-8b-instant'),
  AI_DAILY_LIMIT: z.coerce.number().default(20),
  AI_MAX_TOKENS: z.coerce.number().default(1024),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().default(60000),
  RATE_LIMIT_MAX: z.coerce.number().default(30),
  MAX_FILE_SIZE_MB: z.coerce.number().default(15),
  TEMP_DIR: z.string().default('./storage/temp'),
  XP_FIRST_LOGIN: z.coerce.number().default(10),
  XP_TOOL_USE: z.coerce.number().default(2),
  XP_DAILY_ACTIVE: z.coerce.number().default(5),
  XP_REFERRAL: z.coerce.number().default(20),
  REFERRAL_BONUS_REFERRER: z.coerce.number().default(20),
  REFERRAL_BONUS_REFERRED: z.coerce.number().default(10),
  NODE_ENV: z.enum(['development', 'production']).default('production'),
  LOG_LEVEL: z.string().default('info'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('❌ Invalid environment variables:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const env = parsed.data;

export const config = {
  ...env,
  ADMIN_IDS: env.ADMIN_IDS.split(',').map(id => id.trim()).filter(Boolean).map(Number),
  DATABASE_PATH: path.isAbsolute(env.DATABASE_PATH)
    ? env.DATABASE_PATH
    : path.resolve(rootDir, env.DATABASE_PATH),
  TEMP_DIR: path.isAbsolute(env.TEMP_DIR)
    ? env.TEMP_DIR
    : path.resolve(rootDir, env.TEMP_DIR),
  MAX_FILE_SIZE: env.MAX_FILE_SIZE_MB * 1024 * 1024,
  isAdmin: (telegramId) => config.ADMIN_IDS.includes(Number(telegramId)),
};

export default config;
