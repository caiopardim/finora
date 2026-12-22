'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { CheckCircle2, Lock, Minus, Plus, Users } from 'lucide-react';
import { createClient, errorText } from '@/lib/supabase/client';
import type { Match, Prediction, Round, Season } from '@/lib/types';
import type { RoundWithMatches } from '@/lib/data';
import { LOCK_LABEL, isRevealed, isRoundOpen, lockCode } from '@/lib/rules';
import { fmtDay, fmtFull, fmtHour } from '@/lib/time';
import { Countdown, useNow } from './Clock';
import { MatchPredictions } from './MatchPredictions';
import { PointsBadge } from './Points';
import { Shield } from './Shield';

type Draft = { h: string; a: string };
interface Props { round: RoundWithMatches; season: Season; meId?: string; predictions: Prediction[]; scores: { match_id: string; points: number }[] }

export function PredictionForm({ round, season, meId, predictions, scores }: Props) {
  const router = useRouter();
  const now = useNow();
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  // Gravados nesta tela: valem até a recarga trazer a versão do servidor.
  const [stored, setStored] = useState<Record<string, Draft>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const saved: Record<string, Draft> = { ...Object.fromEntries(predictions.map((p) => [p.match_id, { h: String(p.home_goals), a: String(p.away_goals) }])), ...stored };
  const lock = (m: Match) => lockCode(m, round as Round, season, now);
  const dirty = round.matches.filter((m) => {
    const d = drafts[m.id]; const s = saved[m.id];
    return d && !lock(m) && (d.h !== (s?.h ?? '') || d.a !== (s?.a ?? ''));
  });
  const ready = dirty.filter((m) => drafts[m.id].h !== '' && drafts[m.id].a !== '');
  const hasDirty = dirty.length > 0;

  useEffect(() => {
    if (!hasDirty) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [hasDirty]);

  function set(id: string, side: 'h' | 'a', v: string) {
    setMsg(null); setErrors(({ [id]: _, ...rest }) => rest);
    setDrafts((d) => ({ ...d, [id]: { ...(d[id] ?? saved[id] ?? { h: '', a: '' }), [side]: v } }));
  }

  async function save() {
    setBusy(true); setMsg(null);
    const sent = Object.fromEntries(ready.map((m) => [m.id, drafts[m.id]]));
    const { data, error } = await createClient().rpc('save_predictions', {
      p: Object.entries(sent).map(([match_id, d]) => ({ match_id, home: Number(d.h), away: Number(d.a) })),
    });
    setBusy(false);
    if (error) { setMsg({ ok: false, text: `${errorText(error)}. Nenhum palpite foi salvo.` }); return; }
    const res = data as { match_id: string; ok: boolean; error: string | null }[];
    const good = res.filter((r) => r.ok); const bad = res.filter((r) => !r.ok);
    setStored((s) => ({ ...s, ...Object.fromEntries(good.map((r) => [r.match_id, sent[r.match_id]])) }));
    setErrors(Object.fromEntries(bad.map((r) => [r.match_id, r.error?.startsWith('Palpite bloqueado') ? 'Este jogo já está bloqueado. O palpite não foi salvo.' : r.error ?? 'Não foi salvo'])));
    setMsg(bad.length ? { ok: false, text: `Salvos: ${good.length}. Não salvos: ${bad.length}. Veja o aviso em cada jogo.` }
      : { ok: true, text: good.length === 1 ? 'Palpite salvo' : `${good.length} palpites salvos` });
    router.refresh();
  }

  if (!round.matches.length) return <p className="card text-center text-nevoa">Os jogos da {round.number}ª rodada ainda não foram cadastrados.</p>;
  const canPlay = round.matches.some((m) => !lock(m));
  return (
    <>
      {!isRoundOpen(round, now) && season.status === 'active' && (
        <p className="card flex items-center gap-2 text-sm text-nevoa"><Lock size={18} aria-hidden />
          {round.status === 'closed' ? 'O administrador fechou os palpites desta rodada.'
            : round.opens_at ? `Os palpites desta rodada abrem em ${fmtFull(round.opens_at).slice(0, 17)}.` : 'Esta rodada ainda não foi aberta para palpites.'}</p>
      )}
      <ul className="grid gap-4 md:grid-cols-2">
        {round.matches.map((m) => (
          <MatchCard key={m.id} m={m} season={season} meId={meId} now={now} locked={lock(m)} saved={saved[m.id]} draft={drafts[m.id]}
            dirty={dirty.includes(m)} error={errors[m.id]} points={scores.find((s) => s.match_id === m.id)?.points} onChange={(s, v) => set(m.id, s, v)} />
        ))}
      </ul>
      {meId && (canPlay || msg) && (
        <div className="sticky bottom-20 z-10 flex items-center justify-between gap-3 rounded-2xl border border-linha bg-campo p-3 shadow-xl shadow-black/40 lg:bottom-4">
          <p role="status" className={`text-sm ${msg ? (msg.ok ? 'text-verde' : 'text-red-300') : 'text-nevoa'}`}>
            {msg?.text ?? (dirty.length > ready.length ? 'Preencha os dois placares do jogo' : ready.length ? `${ready.length} ${ready.length === 1 ? 'palpite não salvo' : 'palpites não salvos'}` : 'Tudo salvo')}</p>
          <button type="button" className="btn-verde shrink-0" onClick={save} disabled={busy || !ready.length}>{busy ? 'Salvando…' : 'Salvar palpites'}</button>
        </div>
      )}
      {!meId && <p className="text-center text-sm text-nevoa">Sua conta é só de administração. Para palpitar, cadastre-se também como participante.</p>}
    </>
  );
}

interface CardProps {
  m: Match; season: Season; meId?: string; now: number; locked: ReturnType<typeof lockCode>; saved?: Draft; draft?: Draft;
  dirty: boolean; error?: string; points?: number; onChange: (side: 'h' | 'a', v: string) => void;
}

function MatchCard({ m, season, meId, now, locked, saved, draft, dirty, error, points, onChange }: CardProps) {
  const [open, setOpen] = useState(false);
  const v = locked ? saved : draft ?? saved;
  const revealed = isRevealed(m, season, now);
  return (
    <li className={`card flex flex-col gap-3 ${error ? '!border-red-400/60' : ''}`}>
      <div className="flex items-center justify-between gap-2 text-sm">
        <span className="text-nevoa">{fmtDay(m.kickoff)}{m.kickoff_confirmed ? `, ${fmtHour(m.kickoff)}` : m.status === 'finished' ? '' : ' · horário a definir'}</span>
        {locked ? <span className="selo bg-relva text-nevoa"><Lock size={13} aria-hidden />{LOCK_LABEL[locked]}</span>
          : <span className="selo bg-ouro/15 text-sm text-ouro"><span className="sr-only">Bloqueia em</span><Countdown to={m.kickoff} /></span>}
      </div>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Team club={m.home} />
        <div className="flex items-center gap-1.5">
          {locked || !meId ? (
            <div className="text-center">
              {m.result && <p className="num text-4xl leading-none">{m.result.home_goals} x {m.result.away_goals}</p>}
              {m.result && !m.result.confirmed && <p className="text-xs text-ouro">Placar parcial</p>}
              {meId && <p className={m.result ? 'mt-1 text-sm text-nevoa' : 'text-sm text-nevoa'}>{v ? <>Seu palpite <strong className={`num text-white ${m.result ? 'text-base' : 'block text-3xl'}`}>{v.h} x {v.a}</strong></> : 'Sem palpite'}</p>}
            </div>
          ) : <>
            <Score label={`Gols do ${m.home.name}`} value={v?.h ?? ''} onChange={(x) => onChange('h', x)} />
            <span className="text-nevoa">x</span>
            <Score label={`Gols do ${m.away.name}`} value={v?.a ?? ''} onChange={(x) => onChange('a', x)} />
          </>}
        </div>
        <Team club={m.away} />
      </div>
      <div className="flex min-h-7 flex-wrap items-center justify-center gap-2 text-sm">
        {error ? <span role="alert" className="text-red-300">{error}</span> : <>
          <PointsBadge points={points} />
          {!locked && meId && (dirty ? <span className="text-ouro">Alteração não salva</span> : saved ? <span className="inline-flex items-center gap-1 text-verde"><CheckCircle2 size={16} aria-hidden />Palpite salvo</span> : <span className="text-nevoa">Sem palpite</span>)}
          {!!m.venue && points == null && <span className="text-nevoa">{m.venue}</span>}
        </>}
      </div>
      {revealed && (
        <div className="border-t border-linha pt-1">
          <button type="button" className="flex min-h-11 w-full items-center justify-center gap-2 text-sm font-semibold text-verde" onClick={() => setOpen(!open)} aria-expanded={open}>
            <Users size={16} aria-hidden />{open ? 'Esconder palpites' : 'Ver palpites de todos'}</button>
          {open && <MatchPredictions matchId={m.id} me={meId} version={JSON.stringify(m.result)} />}
        </div>
      )}
    </li>
  );
}

function Team({ club }: { club: Match['home'] }) {
  return <div className="flex min-w-0 flex-col items-center gap-1.5 text-center"><Shield club={club} size={52} /><span className="text-sm font-semibold leading-tight">{club.name}</span></div>;
}

function Score({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const step = (d: number) => onChange(String(Math.min(20, Math.max(0, (value === '' ? 0 : Number(value)) + d))));
  const b = 'flex h-11 w-12 items-center justify-center rounded-lg text-nevoa hover:bg-relva hover:text-white';
  return (
    <div className="flex flex-col items-center">
      <button type="button" className={b} onClick={() => step(1)} aria-label={`${label}: mais um`}><Plus size={18} /></button>
      <input type="number" inputMode="numeric" min={0} max={20} aria-label={label} value={value} onFocus={(e) => e.target.select()}
        onChange={(e) => { const x = e.target.value.replace(/\D/g, ''); onChange(x === '' ? '' : String(Math.min(20, Number(x)))); }}
        className="num h-14 w-12 rounded-xl border border-linha bg-noite text-center text-3xl" />
      <button type="button" className={b} onClick={() => step(-1)} aria-label={`${label}: menos um`}><Minus size={18} /></button>
    </div>
  );
}
