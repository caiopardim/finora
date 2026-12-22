import type { Match, Round, Season } from './types';

export type LockCode = 'temporada' | 'encerrado' | 'adiado' | 'suspenso' | 'cancelado' | 'iniciado' | 'admin' | 'rodada' | 'futura';

export const LOCK_LABEL: Record<LockCode, string> = {
  temporada: 'Temporada encerrada', encerrado: 'Encerrado', adiado: 'Adiado', suspenso: 'Suspenso', cancelado: 'Cancelado',
  iniciado: 'Em andamento', admin: 'Bloqueado', rodada: 'Rodada fechada', futura: 'Ainda não abriu',
};

export const isRoundOpen = (r: Pick<Round, 'status' | 'opens_at'>, now: number) =>
  r.status === 'open' || (r.status === 'scheduled' && !!r.opens_at && now >= Date.parse(r.opens_at));

/** Espelho visual de private.lock_reason (SQL). Quem decide de fato é o banco. */
export function lockCode(m: Match, r: Round, s: Pick<Season, 'status'>, now: number): LockCode | null {
  if (s.status === 'finished' && m.status !== 'finished') return m.status === 'cancelled' ? 'cancelado' : 'temporada';
  if (m.status === 'finished') return 'encerrado';
  if (m.status === 'postponed') return 'adiado';
  if (m.status === 'suspended') return 'suspenso';
  if (m.status === 'cancelled') return 'cancelado';
  if (now >= Date.parse(m.kickoff)) return 'iniciado';
  if (m.force_locked) return 'admin';
  if (r.status === 'closed') return 'rodada';
  return isRoundOpen(r, now) ? null : 'futura';
}

export const isRevealed = (m: Match, s: Pick<Season, 'reveal_predictions'>, now: number) =>
  s.reveal_predictions && ['scheduled', 'finished', 'suspended'].includes(m.status) && now >= Date.parse(m.kickoff);

/** Rodada atual: a que tem o próximo jogo a começar; sem jogos futuros, a última com jogos. */
export function currentRound<R extends { number: number; matches: Pick<Match, 'kickoff' | 'status'>[] }>(rounds: R[], now: number): R | undefined {
  let best: R | undefined; let bestAt = Infinity;
  for (const r of rounds) for (const m of r.matches) {
    const at = Date.parse(m.kickoff);
    // 3h de tolerância: a rodada segue "atual" enquanto seu último jogo está em campo.
    if (m.status === 'scheduled' && at > now - 3 * 3600_000 && at < bestAt) { best = r; bestAt = at; }
  }
  return best ?? rounds.filter((r) => r.matches.length).at(-1) ?? rounds[0];
}
