import { Avatar } from '@/components/Avatar';
import { RoundPicker } from '@/components/RoundPicker';
import { getMatchPredictions, getRounds, requireAdmin } from '@/lib/data';
import { currentRound } from '@/lib/rules';
export default async function Page({ searchParams }: { searchParams: Promise<{ rodada?: string }> }) {
  const { rodada } = await searchParams; const { now } = await requireAdmin(); const rounds = await getRounds();
  const round = rounds.find((r) => r.number === Number(rodada)) ?? currentRound(rounds, now)!;
  const lists = await Promise.all(round.matches.map((m) => getMatchPredictions(m.id)));
  const people = [...(lists[0] ?? [])].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR')); const cells = lists.map((l) => new Map(l.map((p) => [p.participant_id, p])));
  return (
    <div className="space-y-5"><RoundPicker current={round.number} total={rounds.length} base="/admin/palpites" />
      <section className="card overflow-x-auto">{!round.matches.length ? <p className="text-center text-nevoa">Rodada sem jogos cadastrados.</p> : !people.length ? <p className="text-center text-nevoa">Nenhum participante cadastrado.</p> :
        <table className="w-full"><thead><tr className="text-sm text-nevoa"><th className="sticky left-0 bg-campo py-2 pr-3 text-left font-medium">Participante</th>{round.matches.map((m) => <th key={m.id} className="px-2 font-medium" title={`${m.home.name} x ${m.away.name}`}><span className="block whitespace-nowrap">{m.home.abbr} x {m.away.abbr}</span><span className="num text-white">{m.result ? `${m.result.home_goals}-${m.result.away_goals}` : '–'}</span></th>)}</tr></thead>
          <tbody>{people.map((p) => <tr key={p.participant_id} className="border-t border-linha"><th scope="row" className="sticky left-0 bg-campo py-2 pr-3 text-left font-semibold"><span className="flex items-center gap-2 whitespace-nowrap"><Avatar name={p.name} url={p.avatar_url} size={28} />{p.name}</span></th>
            {cells.map((c, i) => { const x = c.get(p.participant_id); return <td key={i} className="px-2 text-center">{x?.home_goals == null ? <span className="text-nevoa">–</span> : <span className={`num rounded-md px-2 py-0.5 ${x.points === 10 ? 'bg-ouro text-noite' : x.points === 5 ? 'bg-verde/20 text-verde' : ''}`} title={x.points == null ? undefined : `${x.points} pontos`}>{x.home_goals}-{x.away_goals}</span>}</td>; })}</tr>)}</tbody></table>}
        <p className="mt-3 text-sm text-nevoa">Dourado: placar exato. Verde: acertou o resultado. Traço: sem palpite.</p></section></div>
  );
}
