import QRCode from 'qrcode';

export async function generateQR(text, options = {}) {
  const { width = 400, color = '#000000', bg = '#ffffff' } = options;
  try {
    const buffer = await QRCode.toBuffer(text, {
      width,
      color: { dark: color, light: bg },
      margin: 2,
      errorCorrectionLevel: 'M'
    });
    return buffer;
  } catch (e) {
    throw new Error('QR kod yaratib bo‘lmadi');
  }
}
