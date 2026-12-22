import { RoundPicker } from '@/components/RoundPicker';
import { getRounds, requireAdmin } from '@/lib/data';
import { currentRound } from '@/lib/rules';
import type { Club } from '@/lib/types';
import { RoundAdmin } from './RoundAdmin';
export default async function Page({ searchParams }: { searchParams: Promise<{ rodada?: string }> }) {
  const { rodada } = await searchParams; const { db, now } = await requireAdmin();
  const [rounds, clubs] = await Promise.all([getRounds(), db.from('clubs').select('*').order('name')]);
  const round = rounds.find((r) => r.number === Number(rodada)) ?? currentRound(rounds, now)!;
  return <div className="space-y-5"><RoundPicker current={round.number} total={rounds.length} base="/admin/rodadas" /><RoundAdmin key={round.id} round={round} clubs={(clubs.data ?? []) as Club[]} /></div>;
}
