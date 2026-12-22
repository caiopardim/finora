import Link from 'next/link';
import { Countdown } from '@/components/Clock';
import { PointsBadge } from '@/components/Points';
import { Podium } from '@/components/Podium';
import { RankingTable } from '@/components/RankingTable';
import { Shield } from '@/components/Shield';
import { getContext, getMyPredictions, getMyScores, getRanking, getRounds } from '@/lib/data';
import { currentRound, lockCode } from '@/lib/rules';
import { fmtDay, fmtFull, fmtHour } from '@/lib/time';

export default async function Dashboard() {
  const { me, season, now, account } = await getContext();
  const [rounds, ranking, preds, scores] = await Promise.all([getRounds(), getRanking(), getMyPredictions(), getMyScores()]);
  const mine = ranking.find((r) => r.participant_id === me?.id);
  const round = currentRound(rounds, now);
  const done = new Set(preds.map((p) => p.match_id));
  const pending = rounds.flatMap((r) => r.matches.filter((m) => !done.has(m.id) && !lockCode(m, r, season, now)));
  const next = rounds.flatMap((r) => r.matches).filter((m) => m.status === 'scheduled' && Date.parse(m.kickoff) > now)
    .sort((a, b) => a.kickoff.localeCompare(b.kickoff))[0];
  const last = rounds.flatMap((r) => r.matches).filter((m) => m.status === 'finished').sort((a, b) => b.kickoff.localeCompare(a.kickoff)).slice(0, 5);
  const top = ranking.slice(0, 5);
  const pts = new Map(scores.map((s) => [s.match_id, s.points]));
  return (
    <div className="space-y-5">
      <section className="gramado -mx-4 -mt-6 px-4 pb-6 pt-8 lg:mx-0 lg:mt-0 lg:rounded-2xl lg:p-8">
        <h1 className="titulo">Olá, {me?.name.split(' ')[0] ?? account?.login}</h1>
        {me && (
          <dl className="mt-5 grid grid-cols-3 gap-2 sm:max-w-lg">
            {[[mine && mine.points > 0 ? `${mine.position}º` : '–', 'no ranking'], [mine?.points ?? 0, 'pontos'], [pending.length, pending.length === 1 ? 'palpite pendente' : 'palpites pendentes']].map(([v, l]) => (
              <div key={String(l)} className="flex flex-col-reverse justify-end"><dt className="text-sm text-nevoa">{l}</dt><dd className="num text-5xl leading-none">{v}</dd></div>
            ))}
          </dl>
        )}
        {me && pending.length > 0 && <Link href={`/palpites?rodada=${rounds.find((r) => r.matches.includes(pending[0]))!.number}`} className="btn-verde mt-5">Fazer palpites</Link>}
      </section>

      {season.status === 'finished' && <Link href="/temporada" className="card block border-ouro text-center"><span className="subtitulo text-ouro">Temporada encerrada: veja o campeão</span></Link>}

      <div className="grid items-start gap-5 md:grid-cols-2">
        <section className="card">
          <h2 className="subtitulo mb-3">{round ? `${round.number}ª rodada` : 'Próxima rodada'}</h2>
          {next ? (
            <>
              <div className="flex items-center justify-center gap-5 py-2">
                <div className="flex w-24 flex-col items-center gap-1 text-center text-sm font-semibold"><Shield club={next.home} size={56} />{next.home.name}</div>
                <span className="font-placar text-2xl text-nevoa">x</span>
                <div className="flex w-24 flex-col items-center gap-1 text-center text-sm font-semibold"><Shield club={next.away} size={56} />{next.away.name}</div>
              </div>
              <p className="mt-2 text-center text-sm text-nevoa">{fmtDay(next.kickoff)}{next.kickoff_confirmed ? `, ${fmtHour(next.kickoff)}` : ' · horário a definir'}</p>
              <p className="mt-1 text-center text-2xl text-ouro"><Countdown to={next.kickoff} /></p>
              {round?.status === 'scheduled' && round.opens_at && Date.parse(round.opens_at) > now && <p className="mt-2 text-center text-sm text-nevoa">Palpites abrem em {fmtFull(round.opens_at).slice(0, 17)}</p>}
            </>
          ) : <p className="py-4 text-center text-nevoa">{rounds.some((r) => r.matches.length) ? 'Nenhum jogo futuro marcado.' : 'A tabela de jogos ainda não foi cadastrada.'}</p>}
        </section>

        <section className="card">
          <h2 className="subtitulo mb-3">Últimos resultados</h2>
          {last.length === 0 && <p className="py-4 text-center text-nevoa">Nenhum resultado confirmado ainda.</p>}
          <ul className="divide-y divide-linha">
            {last.map((m) => (
              <li key={m.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                <span className="flex items-center gap-2"><Shield club={m.home} size={26} /><span className="num text-xl">{m.home.abbr} {m.result?.home_goals} x {m.result?.away_goals} {m.away.abbr}</span><Shield club={m.away} size={26} /></span>
                {me && (done.has(m.id) ? <PointsBadge points={pts.get(m.id)} /> : <span className="text-sm text-nevoa">Sem palpite</span>)}
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="card">
        <div className="mb-4 flex items-center justify-between"><h2 className="subtitulo">Classificação</h2><Link href="/ranking" className="flex min-h-11 items-center text-sm font-semibold text-verde">Ver ranking completo</Link></div>
        <Podium rows={ranking} />
        <div className="mt-4"><RankingTable rows={mine && !top.includes(mine) ? [...top, mine] : top} me={me?.id} compact /></div>
      </section>
    </div>
  );
}
