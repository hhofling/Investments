const nf = new Intl.NumberFormat('sv-SE', { maximumFractionDigits: 0 });

export function money(n: number, currency = 'SEK'): string {
  const suffix = currency === 'SEK' ? 'kr' : currency;
  return `${nf.format(Math.round(n))} ${suffix}`;
}

export function pct(n: number | null, digits = 1): string {
  if (n === null || !Number.isFinite(n)) return '–';
  return `${(n * 100).toLocaleString('sv-SE', { minimumFractionDigits: digits, maximumFractionDigits: digits })} %`;
}

export function todayIso(d: Date = new Date()): string {
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function uid(): string {
  return Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
}
