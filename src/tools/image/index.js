import sharp from 'sharp';
import fs from 'fs/promises';
import path from 'path';
import config from '../../config/env.js';

export async function compressImage(inputPath, quality = 70) {
  const outputPath = path.join(config.TEMP_DIR, `compressed_${Date.now()}.jpg`);
  await sharp(inputPath)
    .jpeg({ quality, mozjpeg: true })
    .toFile(outputPath);
  return outputPath;
}

export async function resizeImage(inputPath, width, height) {
  const outputPath = path.join(config.TEMP_DIR, `resized_${Date.now()}.jpg`);
  await sharp(inputPath)
    .resize(width, height, { fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85 })
    .toFile(outputPath);
  return outputPath;
}

export async function convertImage(inputPath, format = 'png') {
  const outputPath = path.join(config.TEMP_DIR, `converted_${Date.now()}.${format}`);
  const img = sharp(inputPath);
  if (format === 'png') await img.png().toFile(outputPath);
  else if (format === 'webp') await img.webp({ quality: 80 }).toFile(outputPath);
  else await img.jpeg({ quality: 85 }).toFile(outputPath);
  return outputPath;
}

export async function imageToBase64(inputPath) {
  const buffer = await fs.readFile(inputPath);
  const meta = await sharp(inputPath).metadata();
  const mime = meta.format === 'png' ? 'image/png' : meta.format === 'webp' ? 'image/webp' : 'image/jpeg';
  return `data:${mime};base64,${buffer.toString('base64')}`;
}

export async function cleanupFile(filePath) {
  try {
    await fs.unlink(filePath);
  } catch {}
}
