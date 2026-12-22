import type { RankingRow } from '@/lib/types';
import { Avatar } from './Avatar';
import { MedalBadge } from './Podium';

export function RankingTable({ rows, me, compact = false }: { rows: RankingRow[]; me?: string; compact?: boolean }) {
  if (!rows.length) return <p className="py-6 text-center text-nevoa">Nenhum participante cadastrado ainda.</p>;
  const th = 'px-2 py-2 text-right text-xs font-semibold text-nevoa';
  return (
    <table className="w-full border-collapse">
      <thead><tr>
        <th className={`${th} w-12 text-center`} scope="col">Pos.</th><th className={`${th} !text-left`} scope="col">Participante</th>
        <th className={th} scope="col">Pontos</th>
        {!compact && <><th className={th} scope="col">Exatos</th><th className={th} scope="col"><span className="sm:hidden">Result.</span><span className="hidden sm:inline">Resultados</span></th>
          <th className={`${th} hidden sm:table-cell`} scope="col">Palpites</th></>}
      </tr></thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.participant_id} className={`border-t border-linha ${r.participant_id === me ? 'bg-verde/10' : ''}`}>
            <td className="py-2.5 text-center">{r.points > 0 ? <MedalBadge place={r.position} /> : <span className="num text-lg text-nevoa">{r.position}</span>}</td>
            <td className="max-w-0 px-2 py-2.5 sm:max-w-none" style={{ width: '99%' }}>
              <div className="flex items-center gap-2.5"><Avatar name={r.name} url={r.avatar_url} size={compact ? 30 : 36} />
                <span className="line-clamp-2 min-w-0 break-words font-semibold leading-tight">{r.name}{r.participant_id === me && <span className="ml-1.5 text-sm font-medium text-verde">você</span>}</span></div>
            </td>
            <td className="num px-2 py-2.5 text-right text-2xl">{r.points}</td>
            {!compact && <><td className="num px-2 py-2.5 text-right text-lg">{r.exact_count}</td><td className="num px-2 py-2.5 text-right text-lg">{r.outcome_count}</td>
              <td className="num hidden px-2 py-2.5 text-right text-lg text-nevoa sm:table-cell">{r.predictions_count}</td></>}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
