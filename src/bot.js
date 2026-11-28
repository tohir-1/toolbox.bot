import { Telegraf, session } from 'telegraf';
import config from './config/env.js';
import logger from './utils/logger.js';
import { initDatabase, getDb } from './database/db.js';
import { languageMiddleware } from './middleware/language.js';
import { rateLimitMiddleware } from './middleware/rate-limit.js';
import { startCommand } from './commands/start.js';
import { mainMenuKeyboard, categoriesKeyboard, toolsKeyboard, languageKeyboard, cancelKeyboard } from './utils/keyboards.js';
import { getOrCreateUser, getUserProfile, recordToolUse, getLeaderboard, addXp } from './services/user.service.js';
import * as textTools from './tools/text/index.js';
import * as calcTools from './tools/calculator/index.js';
import * as secTools from './tools/security/index.js';
import { generateQR } from './tools/qr/index.js';
import * as imageTools from './tools/image/index.js';
import fs from 'fs/promises';
import path from 'path';

const bot = new Telegraf(config.BOT_TOKEN);

bot.use(session());
bot.use(languageMiddleware());
bot.use(rateLimitMiddleware(config.RATE_LIMIT_WINDOW_MS, config.RATE_LIMIT_MAX));

// Start
bot.start(startCommand);

// Help
bot.help(async (ctx) => {
  await ctx.replyWithMarkdown(ctx.t('help_text'), mainMenuKeyboard(ctx.t));
});

// Language
bot.command('language', async (ctx) => {
  await ctx.reply(ctx.t('choose_language'), languageKeyboard());
});

bot.action(/lang:(.+)/, async (ctx) => {
  const lang = ctx.match[1];
  const db = getDb();
  db.prepare('UPDATE users SET language = ? WHERE telegram_id = ?').run(lang, ctx.from.id);
  ctx.lang = lang;
  ctx.t = (key, params) => {
    // reload
    // fixed('./middleware/language.js');
    return t(lang, key, params);
  };
  await ctx.answerCbQuery();
  await ctx.reply(ctx.t('language_changed', { lang }), mainMenuKeyboard(ctx.t));
});

// Profile
bot.command('profile', async (ctx) => {
  const profile = getUserProfile(ctx.from.id);
  if (!profile) return ctx.reply(ctx.t('error'));
  const text = `*${ctx.t('profile_title')}*\n\n` +
    `🆔 ID: \`${profile.telegram_id}\`\n` +
    `👤 ${profile.first_name || ''} ${profile.username ? '@' + profile.username : ''}\n` +
    `⭐ ${ctx.t('xp')}: *${profile.xp}*\n` +
    `🏅 ${ctx.t('level')}: *${profile.level}* (${profile.levelName})\n` +
    `📊 Reyting: *#${profile.rank}*\n` +
    `🛠 ${ctx.t('tools_used')}: *${profile.tools_used}*\n` +
    `🤖 ${ctx.t('ai_used')}: *${profile.ai_requests}*\n` +
    `🎁 ${ctx.t('referrals')}: *${profile.referralCount}*\n` +
    `📅 Ro‘yxatdan: ${profile.created_at}`;
  await ctx.replyWithMarkdown(text, mainMenuKeyboard(ctx.t));
});

// Referral
bot.command('referral', async (ctx) => {
  const user = getOrCreateUser(ctx.from);
  const link = `https://t.me/${config.BOT_USERNAME}?start=${user.referral_code}`;
  await ctx.replyWithMarkdown(ctx.t('referral_link', { link }), mainMenuKeyboard(ctx.t));
});

// Leaderboard
bot.command('leaderboard', async (ctx) => {
  const top = getLeaderboard('all', 10);
  let text = '🏆 *TOP 10*\n\n';
  top.forEach((u, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
    text += `${medal} ${u.first_name || u.username || 'User'} — *${u.score}* XP\n`;
  });
  await ctx.replyWithMarkdown(text, mainMenuKeyboard(ctx.t));
});

// Menu text handlers
bot.hears([/🧰|Barcha vositalar|All tools|Все инструменты/i], async (ctx) => {
  await ctx.reply(ctx.t('choose_tool'), categoriesKeyboard(ctx.t));
});

bot.hears([/🔥|Mashhur|Popular|Популярные/i], async (ctx) => {
  const db = getDb();
  const tools = db.prepare('SELECT * FROM tools WHERE is_popular = 1 AND is_active = 1').all();
  await ctx.reply(ctx.t('popular'), toolsKeyboard(tools, ctx.lang));
});

bot.hears([/📝|Matn|Text|Текст/i], async (ctx) => {
  const db = getDb();
  const tools = db.prepare('SELECT * FROM tools WHERE category = ? AND is_active = 1').all('text');
  await ctx.reply(ctx.t('text'), toolsKeyboard(tools, ctx.lang));
});

bot.hears([/🖼|Rasm|Image|Изображен/i], async (ctx) => {
  const db = getDb();
  const tools = db.prepare('SELECT * FROM tools WHERE category = ? AND is_active = 1').all('image');
  await ctx.reply(ctx.t('images'), toolsKeyboard(tools, ctx.lang));
});

bot.hears([/🧮|Hisob|Calculator|Калькулятор/i], async (ctx) => {
  const db = getDb();
  const tools = db.prepare('SELECT * FROM tools WHERE category = ? AND is_active = 1').all('calculator');
  await ctx.reply(ctx.t('calculator'), toolsKeyboard(tools, ctx.lang));
});

bot.hears([/📱 QR|QR kod/i], async (ctx) => {
  ctx.session = ctx.session || {};
  ctx.session.awaiting = 'qr';
  await ctx.reply('QR kod uchun matn yoki URL yuboring:', cancelKeyboard(ctx.t));
});

bot.hears([/🤖|AI yordamchi|AI Assistant|AI помощник/i], async (ctx) => {
  if (config.AI_PROVIDER === 'none' || !config.AI_API_KEY) {
    return ctx.reply(ctx.t('ai_disabled'), mainMenuKeyboard(ctx.t));
  }
  ctx.session = ctx.session || {};
  ctx.session.awaiting = 'ai';
  await ctx.reply('Savolingizni yozing (AI):', cancelKeyboard(ctx.t));
});

bot.hears([/⭐|Sevimli|Favorites|Избранное/i], async (ctx) => {
  const db = getDb();
  const favs = db.prepare('SELECT t.* FROM favorites f JOIN tools t ON t.slug = f.tool_slug WHERE f.user_id = ?').all(ctx.from.id);
  if (!favs.length) return ctx.reply(ctx.t('no_favorites'), mainMenuKeyboard(ctx.t));
  await ctx.reply(ctx.t('favorites'), toolsKeyboard(favs, ctx.lang));
});

bot.hears([/📜|Tarix|History|История/i], async (ctx) => {
  const db = getDb();
  const hist = db.prepare('SELECT * FROM history WHERE user_id = ? ORDER BY created_at DESC LIMIT 15').all(ctx.from.id);
  if (!hist.length) return ctx.reply(ctx.t('no_history'), mainMenuKeyboard(ctx.t));
  let text = '📜 *Tarix*\n\n';
  hist.forEach(h => {
    text += `• ${h.tool_slug} — ${h.created_at} (${h.status})\n`;
  });
  await ctx.replyWithMarkdown(text, mainMenuKeyboard(ctx.t));
});

bot.hears([/🏆|Reyting|Leaderboard|Рейтинг/i], async (ctx) => {
  const top = getLeaderboard('all', 10);
  let text = '🏆 *TOP 10*\n\n';
  top.forEach((u, i) => {
    const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : `${i + 1}.`;
    text += `${medal} ${u.first_name || u.username || 'User'} — *${u.score}* XP\n`;
  });
  await ctx.replyWithMarkdown(text, mainMenuKeyboard(ctx.t));
});

bot.hears([/🎁|Referal|Referral|Реферал/i], async (ctx) => {
  const user = getOrCreateUser(ctx.from);
  const link = `https://t.me/${config.BOT_USERNAME}?start=${user.referral_code}`;
  await ctx.replyWithMarkdown(ctx.t('referral_link', { link }), mainMenuKeyboard(ctx.t));
});

bot.hears([/👤|Profil|Profile|Профиль/i], async (ctx) => {
  const profile = getUserProfile(ctx.from.id);
  if (!profile) return ctx.reply(ctx.t('error'));
  const text = `*${ctx.t('profile_title')}*\n\n` +
    `🆔 ID: \`${profile.telegram_id}\`\n` +
    `👤 ${profile.first_name || ''} ${profile.username ? '@' + profile.username : ''}\n` +
    `⭐ XP: *${profile.xp}*\n` +
    `🏅 Level: *${profile.level}* (${profile.levelName})\n` +
    `📊 Rank: *#${profile.rank}*\n` +
    `🛠 Tools: *${profile.tools_used}*\n` +
    `🎁 Referrals: *${profile.referralCount}*`;
  await ctx.replyWithMarkdown(text, mainMenuKeyboard(ctx.t));
});

bot.hears([/⚙️|Sozlama|Settings|Настройки/i], async (ctx) => {
  await ctx.reply(ctx.t('choose_language'), languageKeyboard());
});

bot.hears([/ℹ️|Yordam|Help|Помощь/i], async (ctx) => {
  await ctx.replyWithMarkdown(ctx.t('help_text'), mainMenuKeyboard(ctx.t));
});

bot.hears([/❌|Bekor|Cancel|Отмена/i], async (ctx) => {
  ctx.session = {};
  await ctx.reply(ctx.t('main_menu'), mainMenuKeyboard(ctx.t));
});

// Category callbacks
bot.action(/cat:(.+)/, async (ctx) => {
  const cat = ctx.match[1];
  const db = getDb();
  const tools = db.prepare('SELECT * FROM tools WHERE category = ? AND is_active = 1').all(cat);
  await ctx.answerCbQuery();
  await ctx.editMessageText(ctx.t('choose_tool'), toolsKeyboard(tools, ctx.lang));
});

bot.action('menu:main', async (ctx) => {
  await ctx.answerCbQuery();
  await ctx.reply(ctx.t('main_menu'), mainMenuKeyboard(ctx.t));
});

// Tool selection
bot.action(/tool:(.+)/, async (ctx) => {
  const slug = ctx.match[1];
  ctx.session = ctx.session || {};
  ctx.session.currentTool = slug;
  await ctx.answerCbQuery();

  const prompts = {
    'word-counter': 'Matnni yuboring (so‘z hisoblash uchun):',
    'case-converter': 'Matnni yuboring. Keyin rejimni tanlang (upper/lower/title):',
    'remove-spaces': 'Matnni yuboring:',
    'reverse-text': 'Matnni yuboring:',
    'lorem-ipsum': 'Nechta paragraf kerak? (1-10):',
    'json-formatter': 'JSON matnini yuboring:',
    'base64': 'Matnni yuboring (encode uchun) yoki Base64 (decode uchun):',
    'url-encoder': 'URL yoki matnni yuboring:',
    'password-generator': 'Parol uzunligini yuboring (8-64, default 16):',
    'password-strength': 'Parolni yuboring (tekshirish uchun):',
    'uuid-generator': 'UUID yaratilmoqda...',
    'random-number': 'Min va max ni yuboring (masalan: 1 100):',
    'calculator': 'Ifodani yuboring (masalan: 2+2*3):',
    'percentage': 'Turini va sonlarni yuboring (of 20 150 yoki change 100 120):',
    'age-calculator': 'Tug‘ilgan sanani yuboring (YYYY-MM-DD):',
    'bmi': 'Vazn (kg) va bo‘y (cm) ni yuboring (masalan: 70 175):',
    'date-calculator': 'Ikki sanani yuboring (YYYY-MM-DD YYYY-MM-DD):',
    'qr-code': 'QR uchun matn yoki URL yuboring:',
    'image-compress': 'Rasmni yuboring (siqish uchun):',
    'image-resize': 'Rasmni yuboring, keyin width height (masalan: 800 600):',
    'image-convert': 'Rasmni yuboring, keyin format (png/jpg/webp):',
    'image-base64': 'Rasmni yuboring:',
  };

  if (slug === 'uuid-generator') {
    const uuid = secTools.generateUUID();
    recordToolUse(ctx.from.id, slug);
    await ctx.reply(`UUID:\n\`${uuid}\``, { parse_mode: 'Markdown', ...mainMenuKeyboard(ctx.t) });
    return;
  }

  const prompt = prompts[slug] || 'Ma\'lumot yuboring:';
  ctx.session.awaiting = slug;
  await ctx.reply(prompt, cancelKeyboard(ctx.t));
});

// Text input handler
bot.on('text', async (ctx) => {
  const session = ctx.session || {};
  if (!session.awaiting) return;

  const text = ctx.message.text;
  if (text.match(/❌|Bekor|Cancel|Отмена/i)) {
    ctx.session = {};
    return ctx.reply(ctx.t('main_menu'), mainMenuKeyboard(ctx.t));
  }

  const tool = session.awaiting;
  try {
    await ctx.reply(ctx.t('processing'));

    let result = '';
    switch (tool) {
      case 'word-counter': {
        const stats = textTools.wordCounter(text);
        result = `📊 *Natija:*\nSo‘zlar: *${stats.words}*\nBelgilar: *${stats.chars}*\nBelgilar (bo‘sh joysiz): *${stats.charsNoSpace}*\nQatorlar: *${stats.lines}*\nGaplar: *${stats.sentences}*`;
        break;
      }
      case 'case-converter': {
        result = `UPPER: \`${textTools.caseConverter(text, 'upper')}\`\n\nlower: \`${textTools.caseConverter(text, 'lower')}\`\n\nTitle: \`${textTools.caseConverter(text, 'title')}\``;
        break;
      }
      case 'remove-spaces':
        result = textTools.removeExtraSpaces(text);
        break;
      case 'reverse-text':
        result = textTools.reverseText(text);
        break;
      case 'lorem-ipsum': {
        const n = Math.min(Math.max(parseInt(text) || 1, 1), 10);
        result = textTools.loremIpsum(n);
        break;
      }
      case 'json-formatter': {
        const res = textTools.formatJson(text);
        result = res.success ? res.result : `Xato: ${res.error}`;
        break;
      }
      case 'base64': {
        if (/^[A-Za-z0-9+/=]+$/.test(text) && text.length % 4 === 0) {
          const decoded = textTools.base64Decode(text);
          result = decoded !== null ? `Decoded:\n${decoded}` : textTools.base64Encode(text);
        } else {
          result = `Encoded:\n\`${textTools.base64Encode(text)}\``;
        }
        break;
      }
      case 'url-encoder': {
        if (text.includes('%')) {
          result = textTools.urlDecode(text) || textTools.urlEncode(text);
        } else {
          result = textTools.urlEncode(text);
        }
        break;
      }
      case 'password-generator': {
        const len = Math.min(Math.max(parseInt(text) || 16, 8), 64);
        result = `Parol (${len}):\n\`${secTools.generatePassword(len)}\``;
        break;
      }
      case 'password-strength': {
        const s = secTools.checkPasswordStrength(text);
        result = `Kuch: *${s.level}* (${s.score}/6)\n${s.feedback.length ? 'Tavsiya: ' + s.feedback.join(', ') : 'Yaxshi!'}`;
        break;
      }
      case 'random-number': {
        const parts = text.split(/\s+/).map(Number);
        const min = parts[0] || 1;
        const max = parts[1] || 100;
        result = `Tasodifiy son: *${secTools.randomNumber(min, max)}*`;
        break;
      }
      case 'calculator': {
        const val = calcTools.safeEval(text);
        result = val !== null ? `Natija: *${val}*` : 'Noto‘g‘ri ifoda';
        break;
      }
      case 'percentage': {
        const parts = text.trim().split(/\s+/);
        const type = parts[0];
        const a = parts[1], b = parts[2];
        const val = calcTools.percentage(type, a, b);
        result = val !== null ? `Natija: *${Math.round(val * 100) / 100}*` : 'Format: of 20 150 | change 100 120';
        break;
      }
      case 'age-calculator': {
        const age = calcTools.calculateAge(text.trim());
        result = age ? `Yosh: *${age.years}* yil, *${age.months}* oy, *${age.days}* kun\nKeyingi tug‘ilgan kunga: *${age.daysToNext}* kun` : 'Format: YYYY-MM-DD';
        break;
      }
      case 'bmi': {
        const [w, h] = text.trim().split(/\s+/).map(Number);
        const bmi = calcTools.calculateBMI(w, h);
        result = bmi ? `BMI: *${bmi.bmi}* — ${bmi.category}` : 'Format: 70 175';
        break;
      }
      case 'date-calculator': {
        const [d1, d2] = text.trim().split(/\s+/);
        const diff = calcTools.dateDiff(d1, d2);
        result = diff ? `Farq: *${diff.days}* kun` : 'Format: YYYY-MM-DD YYYY-MM-DD';
        break;
      }
      case 'qr':
      case 'qr-code': {
        const buf = await generateQR(text);
        recordToolUse(ctx.from.id, 'qr-code');
        ctx.session = {};
        await ctx.replyWithPhoto({ source: buf }, { caption: 'QR kodingiz!', ...mainMenuKeyboard(ctx.t) });
        return;
      }
      default:
        result = 'Bu vosita hali to‘liq ulanmagan.';
    }

    recordToolUse(ctx.from.id, tool);
    ctx.session = {};
    await ctx.replyWithMarkdown(result, mainMenuKeyboard(ctx.t));
  } catch (e) {
    logger.error(e);
    ctx.session = {};
    await ctx.reply(ctx.t('error'), mainMenuKeyboard(ctx.t));
  }
});

// Photo handler for image tools
bot.on('photo', async (ctx) => {
  const session = ctx.session || {};
  if (!session.awaiting || !['image-compress', 'image-resize', 'image-convert', 'image-base64'].includes(session.awaiting)) {
    return;
  }

  try {
    await ctx.reply(ctx.t('processing'));
    const photo = ctx.message.photo[ctx.message.photo.length - 1];
    const link = await ctx.telegram.getFileLink(photo.file_id);
    const response = await fetch(link.href);
    const buffer = Buffer.from(await response.arrayBuffer());

    const inputPath = path.join(config.TEMP_DIR, `in_${Date.now()}.jpg`);
    await fs.writeFile(inputPath, buffer);

    let outputPath;
    const tool = session.awaiting;

    if (tool === 'image-compress') {
      outputPath = await imageTools.compressImage(inputPath, 70);
      recordToolUse(ctx.from.id, tool);
      await ctx.replyWithDocument({ source: outputPath, filename: 'compressed.jpg' }, mainMenuKeyboard(ctx.t));
    } else if (tool === 'image-base64') {
      const b64 = await imageTools.imageToBase64(inputPath);
      recordToolUse(ctx.from.id, tool);
      const short = b64.length > 500 ? b64.slice(0, 500) + '...' : b64;
      await ctx.reply(`Base64 (qisqa):\n\`${short}\`\n\nTo‘liq uzunlik: ${b64.length}`, { parse_mode: 'Markdown', ...mainMenuKeyboard(ctx.t) });
    } else {
      // For resize/convert we need extra text, so keep awaiting
      ctx.session.imagePath = inputPath;
      await ctx.reply(tool === 'image-resize' ? 'Width va height yuboring (masalan: 800 600):' : 'Format yuboring (png / jpg / webp):');
      return;
    }

    await imageTools.cleanupFile(inputPath);
    if (outputPath) await imageTools.cleanupFile(outputPath);
    ctx.session = {};
  } catch (e) {
    logger.error(e);
    ctx.session = {};
    await ctx.reply(ctx.t('error'), mainMenuKeyboard(ctx.t));
  }
});

// Admin simple
bot.command('admin', async (ctx) => {
  if (!config.isAdmin(ctx.from.id)) {
    return ctx.reply(ctx.t('admin_only'));
  }
  const db = getDb();
  const totalUsers = db.prepare('SELECT COUNT(*) as c FROM users').get().c;
  const totalTools = db.prepare('SELECT COUNT(*) as c FROM tool_usage').get().c;
  const text = `📊 *Admin Dashboard*\n\nFoydalanuvchilar: *${totalUsers}*\nOperatsiyalar: *${totalTools}*`;
  await ctx.replyWithMarkdown(text);
});

// Error handling
bot.catch((err, ctx) => {
  logger.error({ err, update: ctx.update }, 'Bot error');
  ctx.reply(ctx.t ? ctx.t('error') : 'Error occurred').catch(() => {});
});

export function startBot() {
  initDatabase();
  // ensure temp dir
  fs.mkdir(config.TEMP_DIR, { recursive: true }).catch(() => {});
  bot.launch().then(() => {
    logger.info('ToolBox UZ Bot started successfully');
  });
  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));
}

export default bot;
