export function toTrainNumber(trainId: string): string {
  const raw = decodeURIComponent(trainId || '').trim();
  const digits = raw.replace(/^train[_-]?/i, '');
  const match = digits.match(/\d{3,5}/);
  return match ? match[0] : digits;
}
