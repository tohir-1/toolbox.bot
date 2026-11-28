import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getDb } from '../database/db.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const localesDir = path.join(__dirname, '../locales');

const cache = {};

function loadLocale(lang) {
  if (cache[lang]) return cache[lang];
  const file = path.join(localesDir, `${lang}.json`);
  if (fs.existsSync(file)) {
    cache[lang] = JSON.parse(fs.readFileSync(file, 'utf8'));
  } else {
    cache[lang] = cache['uz'] || JSON.parse(fs.readFileSync(path.join(localesDir, 'uz.json'), 'utf8'));
  }
  return cache[lang];
}

export function t(lang, key, params = {}) {
  const locale = loadLocale(lang || 'uz');
  let text = locale[key] || key;
  for (const [k, v] of Object.entries(params)) {
    text = text.replace(`{${k}}`, v);
  }
  return text;
}

export function languageMiddleware() {
  return async (ctx, next) => {
    const telegramId = ctx.from?.id;
    let lang = 'uz';
    if (telegramId) {
      try {
        const db = getDb();
        const user = db.prepare('SELECT language FROM users WHERE telegram_id = ?').get(telegramId);
        if (user?.language) lang = user.language;
      } catch {}
    }
    ctx.lang = lang;
    ctx.t = (key, params) => t(lang, key, params);
    await next();
  };
}
