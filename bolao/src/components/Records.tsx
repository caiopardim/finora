import type { RankingRow, RoundPoints } from '@/lib/types';
import { leaders, roundWinners } from '@/lib/stats';

/** Recordes da competição. Usado em Estatísticas e na retrospectiva. */
export function Records({ rows, rp }: { rows: RankingRow[]; rp: RoundPoints[] }) {
  const name = new Map(rows.map((r) => [r.participant_id, r.name]));
  const names = (ids: string[]) => { const n = [...new Set(ids)].map((i) => name.get(i) ?? '?'); return n.length > 3 ? `${n.slice(0, 3).join(', ')} e mais ${n.length - 3}` : n.join(', '); };
  const wins = roundWinners(rp);
  const winCount = rows.map((r) => ({ id: r.participant_id, n: wins.filter((w) => w.ids.includes(r.participant_id)).length }));
  const exact = leaders(rows, (r) => r.exact_count); const best = leaders(rp, (x) => x.points);
  const won = leaders(winCount, (x) => x.n); const hits = leaders(rows, (r) => r.exact_count + r.outcome_count);
  const items = [
    { t: 'Mais placares exatos', who: names(exact.items.map((r) => r.participant_id)), v: `${exact.value}` },
    { t: 'Melhor desempenho numa rodada', who: names(best.items.map((x) => x.participant_id)), v: `${best.value} pts`, extra: best.items.length === 1 ? `${best.items[0].round}ª rodada` : '' },
    { t: 'Mais rodadas vencidas', who: names(won.items.map((x) => x.id)), v: `${won.value}` },
    { t: 'Mais jogos acertados', who: names(hits.items.map((r) => r.participant_id)), v: `${hits.value}`, extra: 'exatos e resultados' },
  ];
  if (!wins.length) return <p className="card text-center text-nevoa">As estatísticas aparecem depois do primeiro resultado confirmado.</p>;
  return (
    <div className="space-y-5">
      <ul className="grid gap-3 sm:grid-cols-2">{items.map((i) => (
        <li key={i.t} className="card flex items-center justify-between gap-3"><div className="min-w-0"><p className="text-sm text-nevoa">{i.t}</p><p className="font-semibold">{i.who}</p>{i.extra && <p className="text-sm text-nevoa">{i.extra}</p>}</div><span className="num shrink-0 text-3xl text-ouro">{i.v}</span></li>
      ))}</ul>
      <section className="card"><h2 className="subtitulo mb-2">Quem venceu cada rodada</h2>
        <ul className="divide-y divide-linha">{[...wins].reverse().map((w) => <li key={w.round} className="flex items-center gap-3 py-2.5"><span className="w-24 shrink-0 text-sm text-nevoa">{w.round}ª rodada</span><span className="min-w-0 flex-1 font-semibold">{names(w.ids)}</span><span className="num text-lg">{w.points} pts</span></li>)}</ul></section>
    </div>
  );
}
