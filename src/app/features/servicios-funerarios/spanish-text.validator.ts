export const spanishTextPattern = "^[\\p{L}\\p{M}\\d\\s'’\\-]+$";
export const spanishTextRegex = new RegExp(spanishTextPattern, 'u');

export function sanitizeSpanishText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[^\p{L}\p{M}\d\s'’\-]/gu, '')
    .normalize('NFC')
    .replace(/\s+/g, ' ')
    .trim();
}
