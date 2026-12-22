import Link from 'next/link';
import { CsvButton } from '@/components/CsvButton';
import { getRanking, getRounds, requireAdmin } from '@/lib/data';
import { pct } from '@/lib/stats';
import { fmtDay, fmtHour } from '@/lib/time';

interface Overview { participants: number; predictions: number; finished: number; matches: number; exact: number; outcome: number; miss: number; rounds: { number: number; matches: number; predictions: number }[] }

export default async function Painel() {
  const { db, season, now } = await requireAdmin();
  const [{ data, error }, rounds, ranking] = await Promise.all([db.rpc('admin_overview', { p_season: season.id }), getRounds(), getRanking()]);
  if (error) throw new Error(error.message);
  const o = data as Overview; const scored = o.exact + o.outcome + o.miss;
  const waiting = rounds.flatMap((r) => r.matches.filter((m) => (m.status === 'scheduled' && Date.parse(m.kickoff) < now) || m.status === 'postponed' || m.status === 'suspended').map((m) => ({ m, n: r.number })));
  const share = (n: number) => (scored ? pct(Math.round((n / scored) * 1000) / 10) : '–');
  return (
    <div className="space-y-5">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{[['Participantes ativos', o.participants], ['Palpites registrados', o.predictions.toLocaleString('pt-BR')], ['Jogos encerrados', `${o.finished}/${o.matches}`], ['Placares exatos', share(o.exact)]].map(([l, v]) => <div key={l} className="card flex flex-col-reverse"><dt className="text-sm text-nevoa">{l}</dt><dd className="num text-3xl">{v}</dd></div>)}</dl>
      <section className="card"><h2 className="subtitulo mb-2">Precisam de atenção</h2>
        {!waiting.length && <p className="text-nevoa">Nenhum jogo aguardando resultado ou nova data.</p>}
        <ul className="divide-y divide-linha">{waiting.map(({ m, n }) => <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2"><span><strong>{m.home.name} x {m.away.name}</strong> <span className="text-sm text-nevoa">{n}ª rodada, {fmtDay(m.kickoff)}{m.kickoff_confirmed && ` ${fmtHour(m.kickoff)}`}</span></span>
          <Link className="btn-borda !min-h-10 text-sm" href={`/admin/rodadas?rodada=${n}#j-${m.id}`}>{m.status === 'postponed' ? 'Remarcar' : m.status === 'suspended' ? 'Resolver suspensão' : 'Lançar resultado'}</Link></li>)}</ul></section>
      <section className="card"><h2 className="subtitulo mb-3">Acertos no geral</h2><p className="text-nevoa">Dos {scored.toLocaleString('pt-BR')} palpites corrigidos: <strong className="text-white">{share(o.exact)}</strong> placares exatos, <strong className="text-white">{share(o.outcome)}</strong> só o resultado e <strong className="text-white">{share(o.miss)}</strong> erros.</p></section>
      <section className="card"><div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 className="subtitulo">Relatório por rodada</h2>
        <CsvButton name="ranking-bolao-2027.csv" rows={[['Posição', 'Participante', 'Pontos', 'Placares exatos', 'Resultados', 'Palpites'], ...ranking.map((r) => [r.position, r.name, r.points, r.exact_count, r.outcome_count, r.predictions_count])]}>Baixar ranking (CSV)</CsvButton></div>
        <table className="w-full"><thead className="text-sm text-nevoa"><tr><th className="py-1 text-left font-medium">Rodada</th><th className="text-right font-medium">Jogos</th><th className="text-right font-medium">Palpites</th><th className="text-right font-medium">Preenchido</th></tr></thead>
          <tbody>{o.rounds.filter((r) => r.matches).map((r) => { const max = r.matches * o.participants; return <tr key={r.number} className="border-t border-linha"><td className="py-1.5">{r.number}ª</td><td className="num text-right">{r.matches}</td><td className="num text-right">{r.predictions}</td><td className="num text-right">{max ? pct(Math.round((r.predictions / max) * 100)) : '–'}</td></tr>; })}</tbody></table></section>
    </div>
  );
}
