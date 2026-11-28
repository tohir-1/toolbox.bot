import { getDb } from '../database/db.js';
import { v4 as uuidv4 } from 'uuid';
import config from '../config/env.js';
import logger from '../utils/logger.js';

const LEVELS = [
  { level: 1, name: 'Beginner', minXp: 0 },
  { level: 2, name: 'Explorer', minXp: 50 },
  { level: 3, name: 'Active User', minXp: 150 },
  { level: 4, name: 'Pro User', minXp: 400 },
  { level: 5, name: 'Master', minXp: 1000 },
  { level: 6, name: 'ToolBox Legend', minXp: 2500 },
];

export function getOrCreateUser(from, referralCode = null) {
  const db = getDb();
  let user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(from.id);

  if (!user) {
    const code = `ref_${from.id}_${uuidv4().slice(0, 6)}`;
    const stmt = db.prepare(`
      INSERT INTO users (telegram_id, username, first_name, last_name, referral_code, referred_by, xp)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    let referredBy = null;
    if (referralCode) {
      const referrer = db.prepare('SELECT telegram_id FROM users WHERE referral_code = ? OR telegram_id = ?').get(referralCode, referralCode.replace('ref_', ''));
      if (referrer && referrer.telegram_id !== from.id) {
        referredBy = referrer.telegram_id;
      }
    }
    stmt.run(from.id, from.username || null, from.first_name || null, from.last_name || null, code, referredBy, config.XP_FIRST_LOGIN);

    if (referredBy) {
      db.prepare('INSERT INTO referrals (referrer_id, referred_id) VALUES (?, ?)').run(referredBy, from.id);
      addXp(referredBy, config.REFERRAL_BONUS_REFERRER, 'referral');
      addXp(from.id, config.REFERRAL_BONUS_REFERRED, 'referred_bonus');
    }

    user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(from.id);
    logger.info({ telegramId: from.id }, 'New user registered');
  } else {
    db.prepare('UPDATE users SET last_active = datetime(\'now\'), username = ?, first_name = ? WHERE telegram_id = ?')
      .run(from.username || null, from.first_name || null, from.id);
  }

  return user;
}

export function addXp(telegramId, amount, reason) {
  const db = getDb();
  db.prepare('UPDATE users SET xp = xp + ? WHERE telegram_id = ?').run(amount, telegramId);
  db.prepare('INSERT INTO xp_transactions (user_id, amount, reason) VALUES (?, ?, ?)').run(telegramId, amount, reason);

  const user = db.prepare('SELECT xp, level FROM users WHERE telegram_id = ?').get(telegramId);
  const newLevel = LEVELS.slice().reverse().find(l => user.xp >= l.minXp)?.level || 1;
  if (newLevel > user.level) {
    db.prepare('UPDATE users SET level = ? WHERE telegram_id = ?').run(newLevel, telegramId);
  }
  return newLevel;
}

export function recordToolUse(telegramId, toolSlug, status = 'success') {
  const db = getDb();
  db.prepare('INSERT INTO tool_usage (user_id, tool_slug, status) VALUES (?, ?, ?)').run(telegramId, toolSlug, status);
  db.prepare('INSERT INTO history (user_id, tool_slug, status) VALUES (?, ?, ?)').run(telegramId, toolSlug, status);
  db.prepare('UPDATE users SET tools_used = tools_used + 1 WHERE telegram_id = ?').run(telegramId);
  db.prepare('UPDATE tools SET usage_count = usage_count + 1 WHERE slug = ?').run(toolSlug);
  addXp(telegramId, config.XP_TOOL_USE, `tool:${toolSlug}`);
}

export function getUserProfile(telegramId) {
  const db = getDb();
  const user = db.prepare('SELECT * FROM users WHERE telegram_id = ?').get(telegramId);
  if (!user) return null;
  const levelInfo = LEVELS.find(l => l.level === user.level) || LEVELS[0];
  const rank = db.prepare('SELECT COUNT(*) + 1 as rank FROM users WHERE xp > ?').get(user.xp).rank;
  const referralCount = db.prepare('SELECT COUNT(*) as c FROM referrals WHERE referrer_id = ?').get(telegramId).c;
  return { ...user, levelName: levelInfo.name, rank, referralCount };
}

export function getLeaderboard(type = 'all', limit = 10) {
  const db = getDb();
  if (type === 'referral') {
    return db.prepare(`
      SELECT u.telegram_id, u.username, u.first_name, COUNT(r.id) as score
      FROM users u
      LEFT JOIN referrals r ON r.referrer_id = u.telegram_id
      GROUP BY u.telegram_id
      ORDER BY score DESC
      LIMIT ?
    `).all(limit);
  }
  return db.prepare(`
    SELECT telegram_id, username, first_name, xp as score, level
    FROM users
    ORDER BY xp DESC
    LIMIT ?
  `).all(limit);
}

export function getLevelName(level) {
  return LEVELS.find(l => l.level === level)?.name || 'Beginner';
}

export { LEVELS };
