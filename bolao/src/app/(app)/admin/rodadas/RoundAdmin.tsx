'use client';
import { useState } from 'react';
import { useAction } from '@/components/admin';
import { useNow } from '@/components/Clock';
import { Shield } from '@/components/Shield';
import type { RoundWithMatches } from '@/lib/data';
import { isRoundOpen } from '@/lib/rules';
import { fmtDay, fmtFull, fmtHour, fromBrasilia, toBrasilia } from '@/lib/time';
import type { Club, Match, MatchStatus } from '@/lib/types';

const STATUS: Record<MatchStatus, string> = { scheduled: 'Agendado', finished: 'Encerrado', postponed: 'Adiado', suspended: 'Suspenso', cancelled: 'Cancelado' };

export function RoundAdmin({ round, clubs }: { round: RoundWithMatches; clubs: Club[] }) {
  const { busy, run, note } = useAction(); const now = useNow(); const open = isRoundOpen(round, now);
  const at = round.opens_at ? toBrasilia(round.opens_at) : { date: '', time: '' };
  const patch = (v: object, ok: string) => run((db) => db.from('rounds').update(v).eq('id', round.id), ok);
  return (
    <>
      <section className="card space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="subtitulo">{round.number}ª rodada</h2>
          <p className="text-sm text-nevoa">{open ? 'Aberta para palpites' : round.status === 'closed' ? 'Fechada pelo administrador' : round.opens_at ? `Abre sozinha em ${fmtFull(round.opens_at).slice(0, 17)}` : 'Ainda não aberta'}</p></div>
          <div className="flex gap-2">{open ? <button className="btn-perigo" disabled={busy} onClick={() => patch({ status: 'closed' }, 'Rodada fechada')}>Fechar palpites</button> : <button className="btn-verde" disabled={busy} onClick={() => patch({ status: 'open' }, 'Rodada aberta')}>Abrir palpites agora</button>}</div></div>
        <form key={`${round.starts_on}${round.ends_on}${round.opens_at}`} className="grid grid-cols-2 items-end gap-3 md:grid-cols-5" onSubmit={(e) => {
          e.preventDefault(); const f = new FormData(e.currentTarget); const d = String(f.get('od')); const iso = d ? fromBrasilia(d, String(f.get('ot')) || '00:00') : null;
          // Só volta a "programada" se a abertura mudou; editar datas não reabre uma rodada fechada.
          const changed = (iso ? Date.parse(iso) : 0) !== (round.opens_at ? Date.parse(round.opens_at) : 0);
          patch({ starts_on: f.get('s') || null, ends_on: f.get('e') || null, ...(changed && { opens_at: iso, ...(iso && { status: 'scheduled' }) }) }, 'Rodada salva');
        }}>
          <F label="Início"><input type="date" name="s" className="campo" defaultValue={round.starts_on ?? ''} /></F><F label="Término"><input type="date" name="e" className="campo" defaultValue={round.ends_on ?? ''} /></F>
          <F label="Abrir palpites em"><input type="date" name="od" className="campo" defaultValue={at.date} /></F><F label="às"><input type="time" name="ot" className="campo" defaultValue={at.time} /></F>
          <button className="btn-borda" disabled={busy}>Salvar datas</button></form>{note}</section>
      <ul className="space-y-3">{round.matches.map((m) => <MatchAdmin key={m.id} m={m} now={now} />)}</ul>
      <NewMatch round={round} clubs={clubs} />
    </>
  );
}
function F({ label, children }: { label: string; children: React.ReactNode }) { return <label className="block min-w-0"><span className="rotulo">{label}</span>{children}</label>; }

/** Sem hora = horário a definir: guarda 00:00 do dia e marca como não confirmado. */
const kickoff = (f: FormData) => { const t = String(f.get('t') ?? ''); return { kickoff: fromBrasilia(String(f.get('d')), t || '00:00'), kickoff_confirmed: !!t, venue: String(f.get('v') ?? '').trim() || null }; };

function MatchAdmin({ m, now }: { m: Match; now: number }) {
  const { busy, run, note, setMsg } = useAction(); const [edit, setEdit] = useState(false); const [ask, setAsk] = useState('');
  const started = now >= Date.parse(m.kickoff); const at = toBrasilia(m.kickoff); const canScore = started && m.status !== 'postponed' && m.status !== 'cancelled';
  const live = m.status === 'scheduled' && started;
  function result(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const confirmed = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') !== 'parcial';
    run((db) => db.from('official_results').upsert({ match_id: m.id, home_goals: Number(f.get('h')), away_goals: Number(f.get('a')), confirmed }), confirmed ? 'Resultado oficial confirmado. Pontos recalculados.' : 'Placar parcial salvo. Ainda não vale pontos.');
  }
  function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const f = new FormData(e.currentTarget); const v = { ...kickoff(f), ...(m.status !== 'finished' && { status: f.get('st') as MatchStatus }), force_locked: f.get('lock') === 'on' };
    const reopens = started && Date.parse(v.kickoff) > now && !v.force_locked;
    if (reopens && ask !== 'reabrir') { setAsk('reabrir'); setMsg({ ok: false, t: 'Atenção: este jogo já tinha começado e os palpites podem ter sido vistos. A nova data reabre as edições. Salve de novo para confirmar, ou marque “Manter bloqueado”.' }); return; }
    setAsk(''); run((db) => db.from('matches').update(v).eq('id', m.id), 'Jogo salvo');
  }
  const change = (status: MatchStatus) => { if (ask !== status) { setAsk(status); return; } setAsk(''); run((db) => db.from('matches').update({ status }).eq('id', m.id), 'Resultado anulado e pontos retirados'); };
  return (
    <li id={`j-${m.id}`} className="card scroll-mt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm"><span className="text-nevoa">{fmtDay(m.kickoff)}{m.kickoff_confirmed ? `, ${fmtHour(m.kickoff)}` : ' · horário a definir'}{m.venue && ` · ${m.venue}`}</span>
        <span className={`selo ${live ? 'bg-ouro/15 text-ouro' : 'bg-relva text-nevoa'}`}>{live ? 'Aguardando resultado' : STATUS[m.status]}{m.force_locked && ' · bloqueado'}</span></div>
      <form key={JSON.stringify(m.result)} onSubmit={result} className="flex flex-wrap items-center justify-center gap-3">
        <span className="flex items-center gap-2 font-semibold"><Shield club={m.home} size={32} />{m.home.name}</span>
        {canScore ? <span className="flex items-center gap-2">{(['h', 'a'] as const).map((k, i) => <input key={k} name={k} type="number" inputMode="numeric" min={0} max={30} required aria-label={`Gols oficiais do ${i ? m.away.name : m.home.name}`} defaultValue={i ? m.result?.away_goals : m.result?.home_goals} className="num h-12 w-14 rounded-xl border border-linha bg-noite text-center text-2xl" />)}</span> : <span className="text-nevoa">x</span>}
        <span className="flex items-center gap-2 font-semibold"><Shield club={m.away} size={32} />{m.away.name}</span>
        {canScore && <span className="flex w-full flex-wrap justify-center gap-2"><button className="btn-verde" disabled={busy}>{m.status === 'finished' ? 'Corrigir resultado' : 'Confirmar resultado oficial'}</button>{m.status !== 'finished' && <button className="btn-borda" value="parcial" disabled={busy}>Salvar parcial</button>}</span>}
      </form>
      {note}
      <button type="button" className="flex min-h-11 items-center text-sm font-semibold text-verde" onClick={() => setEdit(!edit)} aria-expanded={edit}>{edit ? 'Fechar edição' : 'Editar jogo'}</button>
      {edit && <form onSubmit={save} className="space-y-3 rounded-xl bg-relva p-3">
        <div className="grid grid-cols-2 items-end gap-3 md:grid-cols-4"><F label="Data"><input type="date" name="d" className="campo" required defaultValue={at.date} /></F><F label="Hora (vazia = a definir)"><input type="time" name="t" className="campo" defaultValue={m.kickoff_confirmed ? at.time : ''} /></F><F label="Estádio"><input name="v" className="campo" defaultValue={m.venue ?? ''} /></F>
          {m.status !== 'finished' && <F label="Situação"><select name="st" className="campo" defaultValue={m.status}>{(['scheduled', 'postponed', 'suspended', 'cancelled'] as const).map((s) => <option key={s} value={s}>{STATUS[s]}</option>)}</select></F>}</div>
        <label className="flex min-h-11 items-center gap-2"><input type="checkbox" name="lock" className="h-5 w-5 accent-verde" defaultChecked={m.force_locked} />Manter bloqueado para palpites</label>
        <div className="flex flex-wrap gap-2"><button className="btn-borda" disabled={busy}>Salvar jogo</button>
          {m.status === 'finished' && <button type="button" className="btn-perigo" disabled={busy} onClick={() => change('scheduled')}>{ask === 'scheduled' ? 'Confirmar: anular resultado' : 'Anular resultado'}</button>}
          {m.status !== 'finished' && <button type="button" className="btn-perigo" disabled={busy} onClick={() => { if (ask !== 'del') setAsk('del'); else { setAsk(''); run((db) => db.from('matches').delete().eq('id', m.id), 'Jogo excluído'); } }}>{ask === 'del' ? 'Confirmar exclusão' : 'Excluir jogo'}</button>}</div></form>}
    </li>
  );
}

function NewMatch({ round, clubs }: { round: RoundWithMatches; clubs: Club[] }) {
  const { busy, run, note } = useAction(); const used = new Set(round.matches.flatMap((m) => [m.home.id, m.away.id]));
  const free = clubs.filter((c) => !used.has(c.id));
  if (free.length < 2) return null;
  const sel = (n: string) => <select name={n} className="campo" required defaultValue=""><option value="" disabled>Escolha</option>{free.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>;
  return <form className="card space-y-3" onSubmit={async (e) => { e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    if (f.get('h') === f.get('a')) { run(async () => 'Escolha dois clubes diferentes'); return; }
    if (await run((db) => db.from('matches').insert({ season_id: round.season_id, round_id: round.id, home_club_id: f.get('h'), away_club_id: f.get('a'), ...kickoff(f) }), 'Jogo cadastrado')) form.reset(); }}>
    <h2 className="subtitulo">Cadastrar jogo</h2><div className="grid grid-cols-2 gap-3 md:grid-cols-5"><F label="Mandante">{sel('h')}</F><F label="Visitante">{sel('a')}</F><F label="Data"><input type="date" name="d" className="campo" required defaultValue={round.starts_on ?? ''} /></F><F label="Hora (opcional)"><input type="time" name="t" className="campo" /></F><F label="Estádio"><input name="v" className="campo" /></F></div>{note}<button className="btn-verde" disabled={busy}>Cadastrar jogo</button></form>;
}
