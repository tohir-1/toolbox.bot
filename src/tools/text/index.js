export function wordCounter(text) {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  const chars = text.length;
  const charsNoSpace = text.replace(/\s/g, '').length;
  const lines = text.split('\n').length;
  const sentences = (text.match(/[^.!?]+[.!?]+/g) || []).length;
  return { words, chars, charsNoSpace, lines, sentences };
}

export function caseConverter(text, mode) {
  switch (mode) {
    case 'upper': return text.toUpperCase();
    case 'lower': return text.toLowerCase();
    case 'title': return text.replace(/\w\S*/g, w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase());
    case 'sentence': return text.charAt(0).toUpperCase() + text.slice(1).toLowerCase();
    default: return text;
  }
}

export function removeExtraSpaces(text) {
  return text.replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
}

export function reverseText(text) {
  return text.split('').reverse().join('');
}

export function loremIpsum(paragraphs = 1) {
  const lorem = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.';
  return Array(Math.min(paragraphs, 10)).fill(lorem).join('\n\n');
}

export function formatJson(text) {
  try {
    const parsed = JSON.parse(text);
    return { success: true, result: JSON.stringify(parsed, null, 2) };
  } catch (e) {
    return { success: false, error: e.message };
  }
}

export function base64Encode(text) {
  return Buffer.from(text, 'utf8').toString('base64');
}

export function base64Decode(text) {
  try {
    return Buffer.from(text, 'base64').toString('utf8');
  } catch {
    return null;
  }
}

export function urlEncode(text) {
  return encodeURIComponent(text);
}

export function urlDecode(text) {
  try {
    return decodeURIComponent(text);
  } catch {
    return null;
  }
}
