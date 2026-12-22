'use client';
import { useMemo, useState } from 'react';
import { useAction } from '@/components/admin';
import type { RoundWithMatches } from '@/lib/data';
import { checkFixtures, parseFixtures } from '@/lib/importer';
import { toBrasilia } from '@/lib/time';
import type { Club, Season } from '@/lib/types';

export function SeasonAdmin({ season, rounds, clubs }: { season: Season; rounds: RoundWithMatches[]; clubs: Club[] }) {
  const cfg = useAction(); const imp = useAction(); const sch = useAction();
  const [text, setText] = useState(''); const [days, setDays] = useState('7');
  const parsed = useMemo(() => parseFixtures(text, clubs, season.total_rounds), [text, clubs, season.total_rounds]);
  const warnings = useMemo(() => checkFixtures(parsed.rows, season.matches_per_round), [parsed, season.matches_per_round]);
  const total = rounds.reduce((s, r) => s + r.matches.length, 0); const expected = season.total_rounds * season.matches_per_round;
  const issues = useMemo(() => checkFixtures(rounds.flatMap((r) => r.matches.map((m) => ({ round: r.number, home: m.home.abbr, away: m.away.abbr }))), season.matches_per_round), [rounds, season.matches_per_round]);

  const doImport = async () => { if (await imp.run((db) => db.rpc('admin_import_matches', { p_season: season.id, p: parsed.rows }), `${parsed.rows.length} jogos importados`)) setText(''); };
  const schedule = () => sch.run(async (db) => {
    const n = Number(days); if (!Number.isInteger(n) || n < 0 || n > 120) return 'Informe de 0 a 120 dias';
    const jobs = rounds.filter((r) => r.matches.length).map((r) => {
      const ks = r.matches.filter((m) => m.status !== 'cancelled' && m.status !== 'postponed').map((m) => Date.parse(m.kickoff)); if (!ks.length) return null;
      const day = (ms: number) => toBrasilia(new Date(ms).toISOString()).date;
      return db.from('rounds').update({ starts_on: day(Math.min(...ks)), ends_on: day(Math.max(...ks)), ...(r.status === 'scheduled' && { opens_at: new Date(Math.min(...ks) - n * 86400_000).toISOString() }) }).eq('id', r.id);
    });
    const bad = (await Promise.all(jobs)).find((r) => r?.error); return bad ?? undefined;
  }, 'Datas e aberturas atualizadas');

  return (
    <div className="space-y-5">
      <section className="card space-y-3"><h2 className="subtitulo">{season.name}</h2><p className="text-nevoa">{total} de {expected} jogos cadastrados. {season.status === 'finished' ? 'Temporada encerrada.' : 'A temporada se encerra sozinha quando todos os jogos tiverem resultado confirmado ou forem cancelados.'}</p>
        {total > 0 && issues.length > 0 && <details className="text-sm text-ouro"><summary className="min-h-11 cursor-pointer py-2">{issues.length} aviso(s) na tabela cadastrada</summary><ul className="list-disc pl-5">{issues.map((i) => <li key={i}>{i}</li>)}</ul></details>}
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-verde" checked={season.reveal_predictions} disabled={cfg.busy} onChange={(e) => { const v = e.target.checked; cfg.run((db) => db.from('seasons').update({ reveal_predictions: v }).eq('id', season.id)); }} />Mostrar os palpites de todos depois que cada jogo começar</label>{cfg.note}</section>
      <section className="card space-y-3"><h2 className="subtitulo">Importar tabela de jogos</h2>
        <p className="text-sm text-nevoa">Uma linha por jogo, colada do Excel ou separada por ponto e vírgula: rodada; mandante; visitante; data; hora; estádio. Hora e estádio são opcionais. Importar de novo atualiza os jogos já cadastrados, sem perder palpites. Jogos encerrados não são alterados.</p>
        <label className="sr-only" htmlFor="tab">Tabela de jogos</label><textarea id="tab" className="campo h-44 py-2 font-mono !text-sm" value={text} onChange={(e) => setText(e.target.value)} placeholder={'1;Fluminense;Mirassol;27/01/2027\n1;Vasco;Corinthians;27/01/2027;21:30'} />
        {parsed.errors.length > 0 && <ul role="alert" className="list-disc pl-5 text-sm text-red-300">{parsed.errors.slice(0, 10).map((x) => <li key={x}>{x}</li>)}{parsed.errors.length > 10 && <li>e mais {parsed.errors.length - 10}</li>}</ul>}
        {parsed.rows.length > 0 && warnings.length > 0 && <ul className="list-disc pl-5 text-sm text-ouro">{warnings.slice(0, 10).map((x) => <li key={x}>{x}</li>)}{warnings.length > 10 && <li>e mais {warnings.length - 10}</li>}</ul>}
        {imp.note}<button className="btn-verde" disabled={imp.busy || !parsed.rows.length || !!parsed.errors.length} onClick={doImport}>Importar {parsed.rows.length || ''} jogos</button></section>
      <section className="card space-y-3"><h2 className="subtitulo">Abertura automática das rodadas</h2><p className="text-sm text-nevoa">Ajusta início e término de cada rodada pelos jogos cadastrados e programa a abertura dos palpites. Rodadas que você abriu ou fechou à mão mantêm a situação.</p>
        <div className="flex flex-wrap items-end gap-2"><label><span className="rotulo">Dias antes do primeiro jogo</span><input type="number" min={0} max={120} className="campo !w-28" value={days} onChange={(e) => setDays(e.target.value)} /></label><button className="btn-borda" disabled={sch.busy || !total} onClick={schedule}>Programar todas</button></div>{sch.note}</section>
    </div>
  );
}
