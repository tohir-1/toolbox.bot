import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import config from '../config/env.js';
import logger from '../utils/logger.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

let db;

export function initDatabase() {
  const dir = path.dirname(config.DATABASE_PATH);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  db = new Database(config.DATABASE_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  const schemaPath = path.join(__dirname, 'schema.sql');
  const schema = fs.readFileSync(schemaPath, 'utf8');
  db.exec(schema);

  seedTools();
  logger.info('Database initialized successfully');
  return db;
}

function seedTools() {
  const tools = [
    // Text
    { slug: 'word-counter', name_uz: 'So‘z hisoblagich', name_en: 'Word Counter', name_ru: 'Счётчик слов', category: 'text', description_uz: 'So‘z, belgi, qator va gaplar sonini hisoblaydi', is_popular: 1 },
    { slug: 'case-converter', name_uz: 'Harf registri', name_en: 'Case Converter', name_ru: 'Регистр букв', category: 'text', description_uz: 'Matn registrini o‘zgartiradi', is_popular: 0 },
    { slug: 'remove-spaces', name_uz: 'Ortiqcha bo‘sh joylar', name_en: 'Remove Extra Spaces', name_ru: 'Удалить лишние пробелы', category: 'text', description_uz: 'Ortiqcha bo‘sh joy va qatorlarni olib tashlaydi', is_popular: 0 },
    { slug: 'reverse-text', name_uz: 'Matnni teskari qilish', name_en: 'Reverse Text', name_ru: 'Перевернуть текст', category: 'text', description_uz: 'Matnni teskari tartibda chiqaradi', is_popular: 0 },
    { slug: 'lorem-ipsum', name_uz: 'Lorem Ipsum', name_en: 'Lorem Ipsum', name_ru: 'Lorem Ipsum', category: 'text', description_uz: 'Namunaviy matn yaratadi', is_popular: 0 },
    // Dev
    { slug: 'json-formatter', name_uz: 'JSON formatlovchi', name_en: 'JSON Formatter', name_ru: 'Форматтер JSON', category: 'dev', description_uz: 'JSON ni formatlaydi, ixchamlaydi va tekshiradi', is_popular: 1 },
    { slug: 'base64', name_uz: 'Base64', name_en: 'Base64 Encode/Decode', name_ru: 'Base64', category: 'dev', description_uz: 'Matnni Base64 ga o‘giradi va qaytaradi', is_popular: 0 },
    { slug: 'url-encoder', name_uz: 'URL Encoder / Decoder', name_en: 'URL Encoder/Decoder', name_ru: 'URL Encoder/Decoder', category: 'dev', description_uz: 'URL matnini encode va decode qiladi', is_popular: 0 },
    // Security
    { slug: 'password-generator', name_uz: 'Parol generatori', name_en: 'Password Generator', name_ru: 'Генератор паролей', category: 'security', description_uz: 'Xavfsiz tasodifiy parol yaratadi', is_popular: 1 },
    { slug: 'password-strength', name_uz: 'Parol kuchini tekshirish', name_en: 'Password Strength', name_ru: 'Проверка силы пароля', category: 'security', description_uz: 'Parol kuchini tekshiradi', is_popular: 0 },
    { slug: 'uuid-generator', name_uz: 'UUID generatori', name_en: 'UUID Generator', name_ru: 'Генератор UUID', category: 'security', description_uz: 'UUID v4 yaratadi', is_popular: 0 },
    { slug: 'random-number', name_uz: 'Tasodifiy son', name_en: 'Random Number', name_ru: 'Случайное число', category: 'security', description_uz: 'Berilgan oraliqda tasodifiy son yaratadi', is_popular: 0 },
    // Color
    { slug: 'color-picker', name_uz: 'Rang tanlash', name_en: 'Color Picker', name_ru: 'Выбор цвета', category: 'color', description_uz: 'Rangni HEX, RGB va HSL formatida ko‘rsatadi', is_popular: 1 },
    { slug: 'hex-rgb', name_uz: 'HEX ↔ RGB', name_en: 'HEX ↔ RGB', name_ru: 'HEX ↔ RGB', category: 'color', description_uz: 'HEX ni RGB ga yoki aksincha o‘giradi', is_popular: 0 },
    { slug: 'gradient-generator', name_uz: 'Gradient generatori', name_en: 'Gradient Generator', name_ru: 'Генератор градиентов', category: 'color', description_uz: 'CSS gradient kodini yaratadi', is_popular: 0 },
    { slug: 'palette-generator', name_uz: 'Palitra generatori', name_en: 'Palette Generator', name_ru: 'Генератор палитры', category: 'color', description_uz: '5 ta tasodifiy rangli palitra', is_popular: 0 },
    // Calculator
    { slug: 'calculator', name_uz: 'Kalkulyator', name_en: 'Calculator', name_ru: 'Калькулятор', category: 'calculator', description_uz: '+ − × ÷ % va qavslar bilan hisoblaydi', is_popular: 1 },
    { slug: 'percentage', name_uz: 'Foiz kalkulyatori', name_en: 'Percentage Calculator', name_ru: 'Калькулятор процентов', category: 'calculator', description_uz: 'Foiz topish, o‘zgarish, qo‘shish va ayirish', is_popular: 0 },
    { slug: 'age-calculator', name_uz: 'Yosh hisoblagich', name_en: 'Age Calculator', name_ru: 'Калькулятор возраста', category: 'calculator', description_uz: 'Yosh va keyingi tug‘ilgan kungacha qolgan vaqt', is_popular: 0 },
    { slug: 'bmi', name_uz: 'BMI kalkulyatori', name_en: 'BMI Calculator', name_ru: 'Калькулятор ИМТ', category: 'calculator', description_uz: 'Tana massa indeksini hisoblaydi', is_popular: 0 },
    { slug: 'unit-converter', name_uz: 'Birliklar konvertori', name_en: 'Unit Converter', name_ru: 'Конвертер единиц', category: 'calculator', description_uz: 'Uzunlik, massa, hajm va haroratni o‘giradi', is_popular: 0 },
    { slug: 'date-calculator', name_uz: 'Sana kalkulyatori', name_en: 'Date Calculator', name_ru: 'Калькулятор дат', category: 'calculator', description_uz: 'Sanalar orasidagi kunlar; sana qo‘shish/ayirish', is_popular: 0 },
    // Image
    { slug: 'image-compress', name_uz: 'Rasm siqish', name_en: 'Image Compress', name_ru: 'Сжатие изображения', category: 'image', description_uz: 'Rasm hajmini kichraytiradi', is_popular: 1 },
    { slug: 'image-resize', name_uz: 'Rasm o‘lchamini o‘zgartirish', name_en: 'Image Resize', name_ru: 'Изменение размера', category: 'image', description_uz: 'Rasm kengligi va balandligini o‘zgartiradi', is_popular: 0 },
    { slug: 'image-convert', name_uz: 'Rasm konvertori', name_en: 'Image Converter', name_ru: 'Конвертер изображений', category: 'image', description_uz: 'JPG, PNG va WebP orasida o‘giradi', is_popular: 0 },
    { slug: 'image-base64', name_uz: 'Rasm → Base64', name_en: 'Image to Base64', name_ru: 'Изображение → Base64', category: 'image', description_uz: 'Rasmni Base64 (data URL) ga aylantiradi', is_popular: 0 },
    // Extra useful for Telegram
    { slug: 'qr-code', name_uz: 'QR kod yaratish', name_en: 'QR Code Generator', name_ru: 'Генератор QR-кода', category: 'qr', description_uz: 'Matn yoki URL dan QR kod yaratadi', is_popular: 1 },
    { slug: 'pdf-merge', name_uz: 'PDF birlashtirish', name_en: 'PDF Merge', name_ru: 'Объединение PDF', category: 'pdf', description_uz: 'Bir nechta PDF ni birlashtiradi', is_popular: 0 },
  ];

  const insert = db.prepare(`
    INSERT OR IGNORE INTO tools (slug, name_uz, name_en, name_ru, category, description_uz, is_popular)
    VALUES (@slug, @name_uz, @name_en, @name_ru, @category, @description_uz, @is_popular)
  `);

  const insertMany = db.transaction((items) => {
    for (const item of items) insert.run(item);
  });

  insertMany(tools);
}

export function getDb() {
  if (!db) throw new Error('Database not initialized');
  return db;
}

export default { initDatabase, getDb };
