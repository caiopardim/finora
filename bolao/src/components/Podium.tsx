import type { RankingRow } from '@/lib/types';
import { Avatar } from './Avatar';

export const MEDAL = {
  1: { label: 'Ouro', title: 'Campeão', color: 'text-ouro', bg: 'bg-ouro', ring: 'ring-ouro' },
  2: { label: 'Prata', title: 'Vice-campeão', color: 'text-prata', bg: 'bg-prata', ring: 'ring-prata' },
  3: { label: 'Bronze', title: 'Terceiro colocado', color: 'text-bronze', bg: 'bg-bronze', ring: 'ring-bronze' },
} as const;
const HEIGHT = { 1: 'h-28', 2: 'h-20', 3: 'h-14' } as const;

export function MedalBadge({ place }: { place: number }) {
  const m = MEDAL[place as 1 | 2 | 3];
  if (!m) return <span className="num text-lg text-nevoa">{place}</span>;
  return <span title={m.title} className={`num inline-flex h-8 w-8 items-center justify-center rounded-full text-lg text-noite ${m.bg}`}>{place}</span>;
}

/** Empatados dividem o mesmo degrau. */
export function Podium({ rows, final = false }: { rows: RankingRow[]; final?: boolean }) {
  if (!rows.some((r) => r.points > 0)) {
    return <p className="card text-center text-nevoa">O pódio aparece assim que o primeiro resultado for confirmado.</p>;
  }
  return (
    <ol className="grid grid-cols-3 items-end gap-2 sm:gap-4" aria-label="Pódio">
      {([2, 1, 3] as const).map((place) => {
        const who = rows.filter((r) => r.position === place && r.points > 0); const m = MEDAL[place];
        return (
          <li key={place} className="flex min-w-0 flex-col items-center text-center" style={{ order: place === 2 ? 1 : place === 1 ? 2 : 3 }}>
            {who.length > 0 && <>
              <div className="mb-2 flex -space-x-3">
                {who.slice(0, 3).map((r) => <span key={r.participant_id} className={`rounded-full ring-2 ${m.ring}`}><Avatar name={r.name} url={r.avatar_url} size={place === 1 ? 72 : 56} /></span>)}
              </div>
              {who.slice(0, 3).map((r) => <p key={r.participant_id} className="w-full truncate font-semibold" title={r.name}>{r.name}</p>)}
              {who.length > 3 && <p className="text-sm text-nevoa">e mais {who.length - 3}</p>}
              <p className="num mb-2 text-xl">{who[0].points} <span className="text-sm font-semibold text-nevoa">pts</span></p>
            </>}
            <div className={`flex w-full flex-col items-center justify-center rounded-t-xl border-t-4 bg-relva ${HEIGHT[place]} ${m.color}`} style={{ borderColor: 'currentColor' }}>
              <span className="num text-3xl leading-none">{place}º</span>
              <span className="text-xs font-semibold sm:text-sm">{final ? m.title : m.label}</span>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
