import 'server-only';
import { cache } from 'react';
import { redirect } from 'next/navigation';
import { createClient } from './supabase/server';
import type { Match, MatchPrediction, Participant, Prediction, RankingRow, Round, RoundPoints, Season } from './types';

const MATCH = `*, home:clubs!matches_home_club_id_fkey(*), away:clubs!matches_away_club_id_fkey(*),
  result:official_results(home_goals, away_goals, confirmed)`;

function must<T>({ data, error }: { data: T | null; error: { message: string } | null }): T {
  if (error) throw new Error(`Falha ao ler dados: ${error.message}`);
  return data as T;
}

export const getContext = cache(async () => {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) redirect('/login');
  const [account, me, season, now] = await Promise.all([
    db.from('app_users').select('login, role, active').eq('id', user.id).maybeSingle(),
    db.from('participants').select('*').eq('user_id', user.id).eq('active', true).maybeSingle(),
    db.from('seasons').select('*').order('year', { ascending: false }).limit(1).maybeSingle(),
    db.rpc('server_now'),
  ]);
  const acc = must<{ login: string; role: 'admin' | 'participant'; active: boolean } | null>(account);
  return {
    db, userId: user.id, account: acc, allowed: !!acc?.active, isAdmin: !!acc?.active && acc.role === 'admin',
    me: must<Participant | null>(me), season: must<Season>(season), now: Date.parse(must<string>(now)),
  };
});

export async function requireAdmin() {
  const ctx = await getContext();
  if (!ctx.isAdmin) redirect('/');
  return ctx;
}

export type RoundWithMatches = Round & { matches: Match[] };

export const getRounds = cache(async (): Promise<RoundWithMatches[]> => {
  const { db, season } = await getContext();
  const [rounds, matches] = await Promise.all([
    db.from('rounds').select('*').eq('season_id', season.id).order('number'),
    db.from('matches').select(MATCH).eq('season_id', season.id).order('kickoff').order('id'),
  ]);
  const by = new Map<string, Match[]>();
  for (const m of must<Match[]>(matches as never)) by.set(m.round_id, [...(by.get(m.round_id) ?? []), m]);
  return must<Round[]>(rounds).map((r) => ({ ...r, matches: by.get(r.id) ?? [] }));
});

export const getRanking = cache(async (): Promise<RankingRow[]> => {
  const { db, season } = await getContext();
  return must<RankingRow[] | null>(await db.rpc('get_ranking', { p_season: season.id })) ?? [];
});

export const getRoundPoints = cache(async (): Promise<RoundPoints[]> => {
  const { db, season } = await getContext();
  return must<RoundPoints[] | null>(await db.rpc('get_round_points', { p_season: season.id })) ?? [];
});

export const getMyPredictions = cache(async (): Promise<Prediction[]> => {
  const { db, me } = await getContext();
  if (!me) return [];
  return must<Prediction[]>(await db.from('predictions').select('*').eq('participant_id', me.id));
});

export async function getMyScores(): Promise<{ match_id: string; points: number }[]> {
  const { db, me } = await getContext();
  if (!me) return [];
  return must(await db.from('scores').select('match_id, points').eq('participant_id', me.id));
}

export async function getMatchPredictions(id: string): Promise<MatchPrediction[]> {
  const { db } = await getContext();
  return must<MatchPrediction[] | null>(await db.rpc('get_match_predictions', { p_match: id })) ?? [];
}
