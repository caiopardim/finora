'use client';
import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import type { MatchPrediction } from '@/lib/types';
import { Avatar } from './Avatar';
import { PointsBadge } from './Points';

/** Palpites de todos num jogo. O banco só responde depois do apito. `version` muda quando sai resultado. */
export function MatchPredictions({ matchId, me, version }: { matchId: string; me?: string; version: string }) {
  const [rows, setRows] = useState<MatchPrediction[] | null>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let on = true;
    createClient().rpc('get_match_predictions', { p_match: matchId }).then(({ data, error }) => { if (on) { setFailed(!!error); setRows(data); } });
    return () => { on = false; };
  }, [matchId, version]);
  if (failed) return <p className="py-3 text-sm text-red-300">Não foi possível carregar os palpites.</p>;
  if (rows === undefined) return <p className="py-3 text-sm text-nevoa">Carregando palpites…</p>;
  if (!rows) return <p className="py-3 text-sm text-nevoa">Os palpites ainda não foram liberados.</p>;
  return (
    <ul className="divide-y divide-linha">
      {rows.map((r) => (
        <li key={r.participant_id} className="flex items-center gap-2.5 py-2">
          <Avatar name={r.name} url={r.avatar_url} size={28} />
          <span className={`min-w-0 flex-1 truncate text-sm font-medium ${r.participant_id === me ? 'text-verde' : ''}`}>{r.name}</span>
          {r.home_goals == null ? <span className="text-sm text-nevoa">Não palpitou</span>
            : <><span className="num text-lg">{r.home_goals} x {r.away_goals}</span><PointsBadge points={r.points} /></>}
        </li>
      ))}
    </ul>
  );
}
