export function safeEval(expression) {
  // Very basic safe calculator - only numbers and operators
  const cleaned = expression.replace(/[^0-9+\-*/().%\s]/g, '');
  if (!cleaned) return null;
  try {
    // Use Function with restricted scope
    const result = Function('"use strict"; return (' + cleaned + ')')();
    if (typeof result === 'number' && isFinite(result)) return result;
    return null;
  } catch {
    return null;
  }
}

export function percentage(type, a, b) {
  a = Number(a); b = Number(b);
  switch (type) {
    case 'of': return (a / 100) * b; // a% of b
    case 'what': return (a / b) * 100; // a is what % of b
    case 'change': return ((b - a) / a) * 100; // % change from a to b
    case 'add': return a + (a * b / 100);
    case 'sub': return a - (a * b / 100);
    default: return null;
  }
}

export function calculateAge(birthDateStr) {
  const birth = new Date(birthDateStr);
  if (isNaN(birth)) return null;
  const now = new Date();
  let years = now.getFullYear() - birth.getFullYear();
  let months = now.getMonth() - birth.getMonth();
  let days = now.getDate() - birth.getDate();
  if (days < 0) {
    months--;
    days += new Date(now.getFullYear(), now.getMonth(), 0).getDate();
  }
  if (months < 0) {
    years--;
    months += 12;
  }
  const nextBirthday = new Date(now.getFullYear(), birth.getMonth(), birth.getDate());
  if (nextBirthday < now) nextBirthday.setFullYear(now.getFullYear() + 1);
  const daysToNext = Math.ceil((nextBirthday - now) / (1000 * 60 * 60 * 24));
  return { years, months, days, daysToNext };
}

export function calculateBMI(weightKg, heightCm) {
  const h = heightCm / 100;
  const bmi = weightKg / (h * h);
  let category = 'Normal';
  if (bmi < 18.5) category = 'Underweight';
  else if (bmi < 25) category = 'Normal';
  else if (bmi < 30) category = 'Overweight';
  else category = 'Obese';
  return { bmi: Math.round(bmi * 10) / 10, category };
}

export function dateDiff(date1, date2) {
  const d1 = new Date(date1);
  const d2 = new Date(date2);
  if (isNaN(d1) || isNaN(d2)) return null;
  const diffMs = Math.abs(d2 - d1);
  const days = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  return { days };
}
