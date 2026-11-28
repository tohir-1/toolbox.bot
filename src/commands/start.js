import { getOrCreateUser } from '../services/user.service.js';
import { mainMenuKeyboard } from '../utils/keyboards.js';
import config from '../config/env.js';

export async function startCommand(ctx) {
  const payload = ctx.startPayload || '';
  let referralCode = null;
  if (payload.startsWith('ref_') || payload.startsWith('ref')) {
    referralCode = payload;
  }

  const user = getOrCreateUser(ctx.from, referralCode);

  const welcome = ctx.t('welcome');
  await ctx.replyWithMarkdown(welcome, mainMenuKeyboard(ctx.t));
}
