import type { Club } from './types';
import { fromBrasilia } from './time';

export interface ImportRow { round: number; home: string; away: string; kickoff: string; confirmed: boolean; venue: string }

const norm = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
const ALIASES: Record<string, string> = {
  athletico: 'CAP', athleticoparanaense: 'CAP', atletico: 'CAM', atleticomineiro: 'CAM', galo: 'CAM', bragantino: 'RBB',
  rbbragantino: 'RBB', vascodagama: 'VAS', gremionovorizontino: 'NOV', santosfc: 'SAN',
};

function clubFinder(clubs: Pick<Club, 'name' | 'abbr'>[]) {
  const map = new Map<string, string>(Object.entries(ALIASES).filter(([, a]) => clubs.some((c) => c.abbr === a)));
  for (const c of clubs) { map.set(norm(c.name), c.abbr); map.set(norm(c.abbr), c.abbr); }
  return (s: string) => map.get(norm(s));
}

function parseDate(s: string): string | null {
  const m = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(s) ?? null;
  const iso = m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : s;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}

/** Linhas: rodada; mandante; visitante; data; hora (vazia = a definir); local. Separador ; ou tab. */
export function parseFixtures(text: string, clubs: Pick<Club, 'name' | 'abbr'>[], totalRounds = 38): { rows: ImportRow[]; errors: string[] } {
  const find = clubFinder(clubs);
  const rows: ImportRow[] = []; const errors: string[] = [];
  text.split(/\r?\n/).forEach((line, i) => {
    if (!line.trim() || (i === 0 && /^\W*rodada/i.test(line))) return;
    const [r, h, a, d, t = '', v = ''] = line.split(/[;\t]/).map((x) => x.trim());
    const err = (msg: string) => errors.push(`Linha ${i + 1}: ${msg}`);
    const round = Number(r);
    if (!Number.isInteger(round) || round < 1 || round > totalRounds) return err(`rodada inválida "${r}"`);
    const home = find(h ?? ''); const away = find(a ?? '');
    if (!home) return err(`clube não encontrado "${h ?? ''}"`);
    if (!away) return err(`clube não encontrado "${a ?? ''}"`);
    if (home === away) return err('mandante e visitante iguais');
    const date = parseDate(d ?? '');
    if (!date) return err(`data inválida "${d ?? ''}" (use dd/mm/aaaa)`);
    const time = t.replace(/h$/i, ':00').replace(/^(\d{1,2})h(\d{2})$/i, '$1:$2').padStart(t ? 5 : 0, '0');
    if (time && !/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return err(`hora inválida "${t}"`);
    rows.push({ round, home, away, kickoff: fromBrasilia(date, time || '00:00'), confirmed: !!time, venue: v });
  });
  return { rows, errors };
}

/** Avisos estruturais: clube repetido na rodada, confronto repetido, rodada incompleta. */
export function checkFixtures(rows: Pick<ImportRow, 'round' | 'home' | 'away'>[], perRound = 10): string[] {
  const out: string[] = []; const pairs = new Set<string>(); const rounds = new Map<number, string[]>();
  for (const r of rows) {
    const k = `${r.home} x ${r.away}`;
    if (pairs.has(k)) out.push(`${k} aparece mais de uma vez`);
    pairs.add(k);
    rounds.set(r.round, [...(rounds.get(r.round) ?? []), r.home, r.away]);
  }
  for (const [n, teams] of [...rounds].sort((a, b) => a[0] - b[0])) {
    const dup = [...new Set(teams.filter((t, i) => teams.indexOf(t) !== i))];
    if (dup.length) out.push(`Rodada ${n}: ${dup.join(', ')} joga mais de uma vez`);
    if (teams.length / 2 !== perRound) out.push(`Rodada ${n}: ${teams.length / 2} de ${perRound} jogos`);
  }
  return out;
}
