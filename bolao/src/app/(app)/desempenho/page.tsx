import type { Metadata } from 'next';
import { RoundBars } from '@/components/Charts';
import { PointsBadge } from '@/components/Points';
import { getContext, getMyPredictions, getMyScores, getRanking, getRoundPoints, getRounds } from '@/lib/data';
import { accuracy, pct } from '@/lib/stats';
export const metadata: Metadata = { title: 'Meu desempenho' };

export default async function Desempenho() {
  const { me } = await getContext();
  if (!me) return <p className="card text-center text-nevoa">Sua conta é só de administração e não disputa o ranking.</p>;
  const [rounds, preds, scores, rp, ranking] = await Promise.all([getRounds(), getMyPredictions(), getMyScores(), getRoundPoints(), getRanking()]);
  const mine = ranking.find((r) => r.participant_id === me.id)!;
  const finished = rounds.flatMap((r) => r.matches).filter((m) => m.status === 'finished').length;
  const by = new Map(preds.map((p) => [p.match_id, p])); const pts = new Map(scores.map((s) => [s.match_id, s.points]));
  const own = new Map(rp.filter((x) => x.participant_id === me.id).map((x) => [x.round, x]));
  const bars = rounds.filter((r) => r.matches.some((m) => m.status === 'finished')).map((r) => own.get(r.number) ?? { round: r.number, points: 0, exact: 0, outcome: 0 });
  const history = rounds.map((r) => ({ r, ms: r.matches.filter((m) => by.has(m.id)) })).filter((x) => x.ms.length).reverse();
  const kpis: [string, string | number][] = [['Pontos', mine.points], ['Aproveitamento', pct(accuracy(mine.points, finished))], ['Jogos acertados', mine.exact_count + mine.outcome_count], ['Placares exatos', mine.exact_count]];
  return (
    <div className="space-y-5">
      <h1 className="titulo">Meu desempenho</h1>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{kpis.map(([l, v]) => <div key={l} className="card flex flex-col-reverse"><dt className="text-sm text-nevoa">{l}</dt><dd className="num text-4xl">{v}</dd></div>)}</dl>
      <p className="text-sm text-nevoa">Aproveitamento é o que você somou sobre o máximo possível ({finished} {finished === 1 ? 'jogo corrigido' : 'jogos corrigidos'} × 10). Jogo sem palpite conta como zero.</p>
      <section className="card"><h2 className="subtitulo mb-3">Pontuação por rodada</h2><RoundBars data={bars} /></section>
      <section className="card"><h2 className="subtitulo mb-2">Histórico de palpites</h2>
        {!history.length && <p className="py-4 text-center text-nevoa">Você ainda não fez palpites.</p>}
        {history.map(({ r, ms }, i) => (
          <details key={r.id} open={i === 0} className="border-t border-linha first-of-type:border-0">
            <summary className="flex min-h-12 cursor-pointer items-center justify-between font-semibold"><span>{r.number}ª rodada</span><span className="num text-lg">{own.get(r.number)?.points ?? 0} pts</span></summary>
            <ul className="divide-y divide-linha pb-2">{ms.map((m) => { const p = by.get(m.id)!; return (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2 text-sm">
                <span className="font-medium">{m.home.name} x {m.away.name}</span>
                <span className="flex flex-wrap items-center gap-3"><span className="text-nevoa">Palpite <strong className="num text-base text-white">{p.home_goals} x {p.away_goals}</strong></span>
                  {m.status === 'finished' && m.result ? <><span className="text-nevoa">Oficial <strong className="num text-base text-white">{m.result.home_goals} x {m.result.away_goals}</strong></span><PointsBadge points={pts.get(m.id)} /></>
                    : <span className="text-nevoa">{m.status === 'cancelled' ? 'Cancelado' : 'Aguardando resultado'}</span>}</span>
              </li>); })}</ul>
          </details>
        ))}
      </section>
    </div>
  );
}
