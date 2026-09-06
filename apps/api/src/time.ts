export function formatClock(value?: string | number | null): string | undefined {
  if (value === null || value === undefined || value === '') return undefined;
  const raw = String(value);
  if (/^\d{1,2}:\d{2}/.test(raw)) return raw.slice(0, 5);

  const parsed = new Date(raw);
  if (Number.isNaN(parsed.getTime())) return raw;

  return parsed.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'Asia/Kolkata'
  });
}

export function ageSeconds(timestamp?: string | null): number {
  if (!timestamp) return 0;
  const parsed = new Date(timestamp);
  if (Number.isNaN(parsed.getTime())) return 0;
  return Math.max(0, Math.round((Date.now() - parsed.getTime()) / 1000));
}

export function todayIst(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
}
