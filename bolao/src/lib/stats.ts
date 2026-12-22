import type { RankingRow, RoundPoints } from './types';

export interface EvolutionSeries { id: string; name: string; points: { round: number; position: number; total: number }[] }

/** Posição acumulada após cada rodada, com os mesmos critérios de desempate do ranking. */
export function evolution(rows: Pick<RankingRow, 'participant_id' | 'name'>[], rp: RoundPoints[]): EvolutionSeries[] {
  const rounds = [...new Set(rp.map((x) => x.round))].sort((a, b) => a - b);
  const by = new Map(rp.map((x) => [`${x.participant_id}|${x.round}`, x]));
  const acc = new Map(rows.map((r) => [r.participant_id, [0, 0, 0]]));
  const out = rows.map((r) => ({ id: r.participant_id, name: r.name, points: [] as EvolutionSeries['points'] }));
  for (const round of rounds) {
    for (const [id, a] of acc) {
      const x = by.get(`${id}|${round}`);
      if (x) { a[0] += x.points; a[1] += x.exact; a[2] += x.outcome; }
    }
    const cmp = (a: number[], b: number[]) => b[0] - a[0] || b[1] - a[1] || b[2] - a[2];
    const sorted = [...acc.values()].sort(cmp);
    for (const s of out) {
      const mine = acc.get(s.id)!;
      s.points.push({ round, total: mine[0], position: sorted.findIndex((o) => cmp(o, mine) === 0) + 1 });
    }
  }
  return out;
}

export interface RoundWinner { round: number; points: number; ids: string[] }

export function roundWinners(rp: RoundPoints[]): RoundWinner[] {
  const m = new Map<number, RoundWinner>();
  for (const x of rp) {
    const w = m.get(x.round);
    if (!w || x.points > w.points) m.set(x.round, { round: x.round, points: x.points, ids: [x.participant_id] });
    else if (x.points === w.points) w.ids.push(x.participant_id);
  }
  return [...m.values()].filter((w) => w.points > 0).sort((a, b) => a.round - b.round);
}

/** Todos os empatados no maior valor; vazio se ninguém pontuou. */
export function leaders<T>(items: T[], value: (t: T) => number): { value: number; items: T[] } {
  const max = Math.max(0, ...items.map(value));
  return { value: max, items: max > 0 ? items.filter((i) => value(i) === max) : [] };
}

/** % dos pontos possíveis em todos os jogos já corrigidos. Jogo sem palpite conta como zero. */
export const accuracy = (points: number, finishedMatches: number) =>
  finishedMatches ? Math.round((points / (finishedMatches * 10)) * 1000) / 10 : 0;

export const pct = (n: number) => `${n.toLocaleString('pt-BR')}%`;
