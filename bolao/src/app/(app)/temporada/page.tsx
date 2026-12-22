import type { Metadata } from 'next';
import { Trophy } from 'lucide-react';
import { Avatar } from '@/components/Avatar';
import { EvolutionChart } from '@/components/Charts';
import { Podium } from '@/components/Podium';
import { RankingTable } from '@/components/RankingTable';
import { Records } from '@/components/Records';
import { getContext, getRanking, getRoundPoints, getRounds } from '@/lib/data';
import { evolution } from '@/lib/stats';
import { fmtFull } from '@/lib/time';
import type { RankingRow } from '@/lib/types';
export const metadata: Metadata = { title: 'Temporada' };

export default async function Temporada() {
  const { db, season, me } = await getContext();
  const [rounds, live, rp] = await Promise.all([getRounds(), getRanking(), getRoundPoints()]);
  const matches = rounds.flatMap((r) => r.matches);
  const total = season.total_rounds * season.matches_per_round;
  const done = matches.filter((m) => m.status === 'finished' || m.status === 'cancelled').length;
  if (season.status !== 'finished') {
    return (
      <div className="space-y-5"><h1 className="titulo">Temporada 2027</h1>
        <section className="card"><p className="subtitulo">{done} de {total} jogos decididos</p>
          <div className="my-3 h-3 overflow-hidden rounded-full bg-relva" role="progressbar" aria-label="Jogos decididos" aria-valuenow={done} aria-valuemax={total}><div className="h-full rounded-full bg-verde" style={{ width: `${(done / total) * 100}%` }} /></div>
          <p className="text-nevoa">Quando o último resultado da {season.total_rounds}ª rodada for confirmado, o campeão é declarado aqui, com a retrospectiva da competição.</p></section>
        <Podium rows={live} />
      </div>
    );
  }
  const { data, error } = await db.from('final_standings').select('*').eq('season_id', season.id).order('position').order('name');
  if (error) throw new Error(error.message);
  const photo = new Map(live.map((r) => [r.participant_id, r.avatar_url]));
  const rows = (data as Omit<RankingRow, 'avatar_url'>[]).map((r) => ({ ...r, avatar_url: photo.get(r.participant_id) ?? null }));
  const champs = rows.filter((r) => r.position === 1 && r.points > 0);
  const goals = matches.reduce((s, m) => s + (m.status === 'finished' && m.result ? m.result.home_goals + m.result.away_goals : 0), 0);
  const sum = (f: (r: RankingRow) => number) => rows.reduce((s, r) => s + f(r), 0).toLocaleString('pt-BR');
  return (
    <div className="space-y-6">
      <section className="gramado relative overflow-hidden rounded-2xl border border-ouro/50 px-4 py-10 text-center">
        <div aria-hidden className="pointer-events-none absolute inset-0">{Array.from({ length: 28 }, (_, i) => <span key={i} className="papel absolute top-0 h-3 w-2" style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 9) * 0.25}s`, background: ['#f5c542', '#2ecc71', '#fff'][i % 3] }} />)}</div>
        <Trophy className="mx-auto mb-4 text-ouro" size={72} strokeWidth={1.5} aria-hidden />
        <h1 className="font-placar text-3xl font-bold leading-none text-ouro sm:text-5xl">{champs.length > 1 ? 'Campeões' : 'Campeão'} do Bolão Brasileirão 2027</h1>
        <div className="mt-6 flex flex-wrap justify-center gap-8">{champs.map((c) => (
          <div key={c.participant_id} className="flex flex-col items-center"><span className="rounded-full ring-4 ring-ouro"><Avatar name={c.name} url={c.avatar_url} size={112} /></span>
            <p className="titulo mt-3">{c.name}</p><p className="mt-1 text-nevoa">{c.points} pontos, {c.exact_count} placares exatos</p></div>))}</div>
        {!champs.length && <p className="mt-4 text-nevoa">Ninguém pontuou nesta temporada.</p>}
      </section>
      <Podium rows={rows} final />
      <section className="card !px-2 sm:!px-5"><h2 className="subtitulo mb-2 px-2">Classificação final</h2><RankingTable rows={rows} me={me?.id} />
        <p className="px-2 pt-3 text-sm text-nevoa">Consolidada em {fmtFull(season.finished_at!)}.</p></section>
      <h2 className="titulo">Retrospectiva</h2>
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">{[['Jogos disputados', matches.filter((m) => m.status === 'finished').length], ['Gols', goals.toLocaleString('pt-BR')], ['Palpites feitos', sum((r) => r.predictions_count)], ['Placares exatos', sum((r) => r.exact_count)]].map(([l, v]) => <div key={l} className="card flex flex-col-reverse"><dt className="text-sm text-nevoa">{l}</dt><dd className="num text-4xl">{v}</dd></div>)}</dl>
      <section className="card"><h2 className="subtitulo mb-4">A corrida pelo título</h2><EvolutionChart series={evolution(live, rp)} initial={rows.slice(0, 4).map((r) => r.participant_id)} /></section>
      <Records rows={live} rp={rp} />
    </div>
  );
}
