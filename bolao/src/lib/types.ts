export type RoundStatus = 'scheduled' | 'open' | 'closed';
export type MatchStatus = 'scheduled' | 'finished' | 'postponed' | 'suspended' | 'cancelled';

export interface Club {
  id: string; name: string; abbr: string; state: string | null;
  color1: string; color2: string; pattern: 'solid' | 'stripes' | 'hoops' | 'half' | 'sash'; crest_url: string | null;
}
export interface Season {
  id: string; name: string; year: number; total_rounds: number; matches_per_round: number;
  reveal_predictions: boolean; status: 'active' | 'finished'; finished_at: string | null;
}
export interface Round {
  id: string; season_id: string; number: number; starts_on: string | null; ends_on: string | null;
  status: RoundStatus; opens_at: string | null;
}
export interface Result { home_goals: number; away_goals: number; confirmed: boolean }
export interface Match {
  id: string; season_id: string; round_id: string; kickoff: string; kickoff_confirmed: boolean; venue: string | null;
  status: MatchStatus; force_locked: boolean; home: Club; away: Club; result: Result | null;
}
export interface Prediction { id: string; match_id: string; participant_id: string; home_goals: number; away_goals: number; updated_at: string }
export interface Participant { id: string; user_id: string; name: string; avatar_url: string | null; active: boolean }
export interface RankingRow {
  participant_id: string; name: string; avatar_url: string | null; position: number; points: number;
  exact_count: number; outcome_count: number; predictions_count: number;
}
export interface RoundPoints { participant_id: string; round: number; points: number; exact: number; outcome: number }
export interface MatchPrediction {
  participant_id: string; name: string; avatar_url: string | null;
  home_goals: number | null; away_goals: number | null; updated_at: string | null; points: number | null;
}
