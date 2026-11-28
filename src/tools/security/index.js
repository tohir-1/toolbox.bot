import { randomBytes, randomInt } from 'crypto';
import { v4 as uuidv4 } from 'uuid';

export function generatePassword(length = 16, options = {}) {
  const { upper = true, lower = true, numbers = true, symbols = true } = options;
  let chars = '';
  if (upper) chars += 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  if (lower) chars += 'abcdefghijklmnopqrstuvwxyz';
  if (numbers) chars += '0123456789';
  if (symbols) chars += '!@#$%^&*()_+-=[]{}|;:,.<>?';
  if (!chars) chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  const bytes = randomBytes(length);
  for (let i = 0; i < length; i++) {
    result += chars[bytes[i] % chars.length];
  }
  return result;
}

export function checkPasswordStrength(password) {
  let score = 0;
  const feedback = [];
  if (password.length >= 8) score += 1; else feedback.push('Kamida 8 belgi');
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password)) score += 1; else feedback.push('Kichik harf');
  if (/[A-Z]/.test(password)) score += 1; else feedback.push('Katta harf');
  if (/[0-9]/.test(password)) score += 1; else feedback.push('Raqam');
  if (/[^a-zA-Z0-9]/.test(password)) score += 1; else feedback.push('Maxsus belgi');
  const levels = ['Juda zaif', 'Zaif', 'O‘rtacha', 'Yaxshi', 'Kuchli', 'Juda kuchli'];
  return { score, level: levels[Math.min(score, 5)], feedback };
}

export function generateUUID() {
  return uuidv4();
}

export function randomNumber(min = 1, max = 100) {
  return randomInt(min, max + 1);
}
