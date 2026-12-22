/** Horário de Brasília pela base IANA, e não por um "-3" fixo: se a regra oficial mudar, acompanha. */
export const TZ = 'America/Sao_Paulo';

const fmt = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, ...o });
const DAY = fmt({ weekday: 'short', day: '2-digit', month: '2-digit' });
const HOUR = fmt({ hour: '2-digit', minute: '2-digit' });
const FULL = fmt({ day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' });
const PARTS = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit',
});

export const fmtDay = (iso: string) => DAY.format(new Date(iso)).replace('.', '');
export const fmtHour = (iso: string) => HOUR.format(new Date(iso));
export const fmtFull = (iso: string) => FULL.format(new Date(iso));
/** Coluna `date` (YYYY-MM-DD) sem passar por fuso. */
export const fmtDate = (d: string) => d.slice(0, 10).split('-').reverse().join('/');

function wall(ms: number) {
  const p = Object.fromEntries(PARTS.formatToParts(new Date(ms)).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}`,
    utc: Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) };
}

/** Data/hora de parede em Brasília → instante ISO em UTC. */
export function fromBrasilia(date: string, time = '00:00'): string {
  const target = Date.parse(`${date}T${time}:00Z`);
  if (Number.isNaN(target)) throw new Error('Data ou hora inválida');
  let ms = target;
  for (let i = 0; i < 3; i++) ms += target - wall(ms).utc;
  return new Date(ms).toISOString();
}

/** Instante → valores para inputs date/time, em Brasília. */
export function toBrasilia(iso: string): { date: string; time: string } {
  const { date, time } = wall(Date.parse(iso));
  return { date, time };
}

export function countdown(ms: number): string {
  if (ms <= 0) return '00:00:00';
  const s = Math.ceil(ms / 1000);
  const d = Math.floor(s / 86400);
  const hms = [Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0')).join(':');
  return d > 0 ? `${d}d ${hms}` : hms;
}
