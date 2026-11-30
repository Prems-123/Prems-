// Formats français du design system : espace fine insécable (U+202F) pour les
// milliers, virgule décimale, signe moins typographique (−).

const NNBSP = ' ';

export function fmtInt(n: number): string {
  const s = String(Math.round(Math.abs(n))).replace(/\B(?=(\d{3})+(?!\d))/g, NNBSP);
  return n < 0 ? `−${s}` : s;
}

export function fmtSigned(n: number): string {
  return n > 0 ? `+${fmtInt(n)}` : fmtInt(n);
}

/** 0.07 → "7,0 %" ; signed ajoute + / −. */
export function fmtPct(ratio: number, opts: { signed?: boolean; digits?: number } = {}): string {
  const v = Math.abs(ratio * 100).toFixed(opts.digits ?? 1).replace('.', ',');
  const sign = opts.signed ? (ratio > 0 ? '+' : ratio < 0 ? '−' : '') : ratio < 0 ? '−' : '';
  return `${sign}${v}${NNBSP}%`;
}

/** Retire tout sauf les chiffres. "12 345" → 12345 ; "" → null. */
export function parseCount(s: string): number | null {
  const digits = s.replace(/\D/g, '');
  if (!digits) return null;
  return Math.min(9_999_999, parseInt(digits, 10));
}

const DAYS = ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];

/** Parties d'une date à l'heure de Paris, quel que soit le fuseau du téléphone. */
function paris(d: Date) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Paris', year: 'numeric', month: 'numeric', day: 'numeric',
    hour: '2-digit', minute: '2-digit', weekday: 'short', hourCycle: 'h23',
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  const wd = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'));
  return { y: +get('year'), m: +get('month'), d: +get('day'), h: get('hour'), min: get('minute'), wd };
}

/** "ven. 27 nov." */
export function fmtDay(d: Date): string {
  const p = paris(d);
  return `${DAYS[p.wd]} ${p.d} ${MONTHS[p.m - 1]}`;
}

/** "jeu. 26 nov., 23:59" */
export function fmtDayTime(d: Date): string {
  const p = paris(d);
  return `${fmtDay(d)}, ${p.h}:${p.min}`;
}

/** Semaine du lundi au dimanche (heure de Paris) : "du 23 au 29 nov." ou "du 30 nov. au 6 déc.". */
/** Lundi (à midi UTC) de la semaine de `d`, à l'heure de Paris. */
export function weekMonday(d: Date): Date {
  const p = paris(d);
  return new Date(Date.UTC(p.y, p.m - 1, p.d - ((p.wd + 6) % 7), 12));
}

export function fmtWeekRange(d: Date): string {
  const mon = weekMonday(d);
  const sun = new Date(mon.getTime() + 6 * 86400000);
  const a = { d: mon.getUTCDate(), m: MONTHS[mon.getUTCMonth()] };
  const b = { d: sun.getUTCDate(), m: MONTHS[sun.getUTCMonth()] };
  return a.m === b.m ? `du ${a.d} au ${b.d} ${b.m}` : `du ${a.d} ${a.m} au ${b.d} ${b.m}`;
}

/** Date SQL "2026-11-27" → Date à midi UTC (évite les décalages de fuseau). */
export function fromSqlDate(s: string): Date {
  return new Date(`${s}T12:00:00Z`);
}

/** Numéro de semaine ISO. */
export function isoWeek(d: Date): number {
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const yearStart = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
}

export type Countdown = { d: number; h: string; m: string; s: string; totalMs: number };

export function countdown(target: Date, now: number): Countdown {
  const ms = Math.max(0, target.getTime() - now);
  const left = Math.floor(ms / 1000);
  const p2 = (n: number) => String(Math.floor(n)).padStart(2, '0');
  return { d: Math.floor(left / 86400), h: p2((left % 86400) / 3600), m: p2((left % 3600) / 60), s: p2(left % 60), totalMs: ms };
}

export function initials(pseudo: string): string {
  const parts = pseudo.split(/[._\-\s]+/).filter(Boolean);
  const s = parts.length > 1 ? parts[0][0] + parts[1][0] : pseudo.slice(0, 2);
  return s.toUpperCase();
}
