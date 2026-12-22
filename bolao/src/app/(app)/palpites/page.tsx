import type { Metadata } from 'next';
import { PredictionForm } from '@/components/PredictionForm';
import { RoundPicker } from '@/components/RoundPicker';
import { getContext, getMyPredictions, getMyScores, getRounds } from '@/lib/data';
import { currentRound } from '@/lib/rules';
import { fmtDate } from '@/lib/time';
export const metadata: Metadata = { title: 'Palpites' };

export default async function Palpites({ searchParams }: { searchParams: Promise<{ rodada?: string }> }) {
  const { rodada } = await searchParams;
  const { me, season, now } = await getContext();
  const [rounds, preds, scores] = await Promise.all([getRounds(), getMyPredictions(), getMyScores()]);
  const round = rounds.find((r) => r.number === Number(rodada)) ?? currentRound(rounds, now)!;
  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div><h1 className="titulo">Palpites</h1>
          <p className="mt-1 text-sm text-nevoa">{round.starts_on ? `${fmtDate(round.starts_on)}${round.ends_on && round.ends_on !== round.starts_on ? ` a ${fmtDate(round.ends_on)}` : ''} · ` : ''}Horários de Brasília</p></div>
        <RoundPicker current={round.number} total={rounds.length} base="/palpites" />
      </header>
      <PredictionForm key={round.id} round={round} season={season} meId={me?.id}
        predictions={preds.filter((p) => round.matches.some((m) => m.id === p.match_id))} scores={scores} />
    </div>
  );
}
