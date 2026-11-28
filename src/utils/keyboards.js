import { Markup } from 'telegraf';

export function mainMenuKeyboard(t) {
  return Markup.keyboard([
    [t('all_tools'), t('popular')],
    [t('text'), t('images'), t('calculator')],
    [t('ai_assistant'), t('qr_code') || '📱 QR kod'],
    [t('favorites'), t('history'), t('leaderboard')],
    [t('referral'), t('profile'), t('settings')],
    [t('help'), t('language')]
  ]).resize();
}

export function categoriesKeyboard(t) {
  return Markup.inlineKeyboard([
    [Markup.button.callback('📝 Matn', 'cat:text'), Markup.button.callback('🖼 Rasm', 'cat:image')],
    [Markup.button.callback('🧮 Kalkulyator', 'cat:calculator'), Markup.button.callback('🔐 Xavfsizlik', 'cat:security')],
    [Markup.button.callback('🎨 Rang', 'cat:color'), Markup.button.callback('💻 Dasturchi', 'cat:dev')],
    [Markup.button.callback('📱 QR', 'cat:qr'), Markup.button.callback('📄 PDF', 'cat:pdf')],
    [Markup.button.callback(t('back'), 'menu:main')]
  ]);
}

export function toolsKeyboard(tools, lang = 'uz', page = 0, pageSize = 8) {
  const start = page * pageSize;
  const slice = tools.slice(start, start + pageSize);
  const buttons = slice.map(tool => {
    const name = tool[`name_${lang}`] || tool.name_uz || tool.slug;
    return [Markup.button.callback(name, `tool:${tool.slug}`)];
  });

  const nav = [];
  if (page > 0) nav.push(Markup.button.callback('⬅️', `tools:page:${page - 1}`));
  if (start + pageSize < tools.length) nav.push(Markup.button.callback('➡️', `tools:page:${page + 1}`));
  if (nav.length) buttons.push(nav);
  buttons.push([Markup.button.callback('◀️ Orqaga', 'menu:main')]);

  return Markup.inlineKeyboard(buttons);
}

export function languageKeyboard() {
  return Markup.inlineKeyboard([
    [Markup.button.callback('🇺🇿 O‘zbek', 'lang:uz'), Markup.button.callback('🇬🇧 English', 'lang:en')],
    [Markup.button.callback('🇷🇺 Русский', 'lang:ru'), Markup.button.callback('🇹🇷 Türkçe', 'lang:tr')],
    [Markup.button.callback('🇪🇸 Español', 'lang:es'), Markup.button.callback('🇸🇦 العربية', 'lang:ar')]
  ]);
}

export function cancelKeyboard(t) {
  return Markup.keyboard([[t('cancel')]]).resize();
}

export function backKeyboard(t) {
  return Markup.inlineKeyboard([[Markup.button.callback(t('back'), 'menu:main')]]);
}
