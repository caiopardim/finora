'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAction } from '@/components/admin';
import { Avatar } from '@/components/Avatar';
import { ImageUpload } from '@/components/ImageUpload';
import { MIN_PASSWORD } from '@/lib/login';
import { createClient, errorText } from '@/lib/supabase/client';
import type { Participant } from '@/lib/types';

export interface Person { id: string; login: string; role: 'admin' | 'participant'; active: boolean; participant: Participant | null }

async function api(method: 'POST' | 'PATCH', body: object): Promise<string | void> {
  const r = await fetch('/api/admin/participantes', { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
  if (!r.ok) return (await r.json().catch(() => null))?.error ?? 'Não foi possível concluir';
}

export function People({ people, myId }: { people: Person[]; myId: string }) {
  const { busy, run, note } = useAction(); const [open, setOpen] = useState<string | null>(null);
  async function create(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form);
    if (await run(() => api('POST', { name: f.get('name'), login: f.get('login'), password: f.get('password'), admin: f.get('admin') === 'on', plays: f.get('plays') === 'on' }), `${f.get('name')} cadastrado(a). Envie o email (ou login) e a senha para a pessoa.`)) form.reset();
  }
  return (
    <div className="space-y-5">
      <form onSubmit={create} className="card space-y-3"><h2 className="subtitulo">Cadastrar participante</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div><label className="rotulo" htmlFor="n">Nome</label><input id="n" name="name" className="campo" required minLength={2} maxLength={80} autoComplete="off" /></div>
          <div><label className="rotulo" htmlFor="l">Email ou login</label><input id="l" name="login" className="campo" required autoCapitalize="none" autoComplete="off" placeholder="ex.: joao@gmail.com" /></div>
          <div><label className="rotulo" htmlFor="s">Senha inicial</label><input id="s" name="password" className="campo" required minLength={MIN_PASSWORD} autoComplete="off" /></div></div>
        <div className="flex flex-wrap gap-x-6 gap-y-1"><Check name="plays" defaultChecked>Disputa o bolão</Check><Check name="admin">É administrador</Check></div>
        {note}<button className="btn-verde" disabled={busy}>Cadastrar</button></form>
      <ul className="card divide-y divide-linha !py-1">{people.map((p) => (
        <li key={p.id} className="py-3"><div className="flex items-center gap-3"><Avatar name={p.participant?.name ?? p.login} url={p.participant?.avatar_url ?? null} />
          <div className={`min-w-0 flex-1 ${p.active ? '' : 'opacity-60'}`}><p className="truncate font-semibold">{p.participant?.name ?? p.login}</p><p className="truncate text-sm text-nevoa">{p.login}{p.role === 'admin' && ' · administrador'}{!p.participant && ' · não disputa'}{!p.active && ' · removido'}</p></div>
          <button type="button" className="btn-borda !min-h-10 text-sm" onClick={() => setOpen(open === p.id ? null : p.id)} aria-expanded={open === p.id}>Editar</button></div>
          {open === p.id && <Edit p={p} self={p.id === myId} />}</li>))}</ul>
    </div>
  );
}

function Check({ children, ...p }: React.InputHTMLAttributes<HTMLInputElement>) {
  return <label className="flex min-h-11 items-center gap-2"><input type="checkbox" className="h-5 w-5 accent-verde" {...p} />{children}</label>;
}

function Edit({ p, self }: { p: Person; self: boolean }) {
  const { busy, run, note } = useAction(); const router = useRouter(); const [sure, setSure] = useState(false);
  const submit = (fn: (f: FormData) => void) => (e: React.FormEvent<HTMLFormElement>) => { e.preventDefault(); fn(new FormData(e.currentTarget)); };
  return (
    <div className="mt-3 space-y-3 rounded-xl bg-relva p-3">
      <form className="flex items-end gap-2" onSubmit={submit((f) => { const name = String(f.get('v')).trim(); run((db) => p.participant ? db.from('participants').update({ name }).eq('id', p.participant.id) : db.from('participants').insert({ user_id: p.id, name }), p.participant ? 'Nome salvo' : 'Agora disputa o bolão'); })}>
        <div className="flex-1"><label className="rotulo" htmlFor={`n${p.id}`}>Nome</label><input id={`n${p.id}`} name="v" className="campo" defaultValue={p.participant?.name} required minLength={2} maxLength={80} /></div><button className="btn-borda" disabled={busy}>{p.participant ? 'Salvar' : 'Incluir no bolão'}</button></form>
      <form className="flex items-end gap-2" onSubmit={submit((f) => run(() => api('PATCH', { userId: p.id, login: f.get('v') }), 'Login alterado'))}>
        <div className="flex-1"><label className="rotulo" htmlFor={`l${p.id}`}>Email ou login</label><input id={`l${p.id}`} name="v" className="campo" defaultValue={p.login} autoCapitalize="none" required /></div><button className="btn-borda" disabled={busy}>Salvar</button></form>
      <form className="flex items-end gap-2" onSubmit={submit((f) => run(() => api('PATCH', { userId: p.id, password: f.get('v') }), 'Senha alterada. Envie a nova senha para a pessoa.'))}>
        <div className="flex-1"><label className="rotulo" htmlFor={`s${p.id}`}>Nova senha</label><input id={`s${p.id}`} name="v" className="campo" minLength={MIN_PASSWORD} autoComplete="off" required /></div><button className="btn-borda" disabled={busy}>Trocar</button></form>
      <div className="flex flex-wrap items-start gap-2">
        {p.participant && <ImageUpload bucket="fotos" folder={p.id} square label="Trocar foto" onDone={async (url) => { const { error } = await createClient().from('participants').update({ avatar_url: url }).eq('id', p.participant!.id); router.refresh(); return error ? errorText(error) : null; }} />}
        {!self && <button type="button" className="btn-borda" disabled={busy} onClick={() => run((db) => db.from('app_users').update({ role: p.role === 'admin' ? 'participant' : 'admin' }).eq('id', p.id), 'Permissão alterada')}>{p.role === 'admin' ? 'Retirar administração' : 'Tornar administrador'}</button>}
        {!self && (p.active ? (sure ? <button type="button" className="btn-perigo" disabled={busy} onClick={() => run(() => api('PATCH', { userId: p.id, active: false }), 'Participante removido')}>Confirmar remoção</button> : <button type="button" className="btn-perigo" onClick={() => setSure(true)}>Remover</button>)
          : <button type="button" className="btn-borda" disabled={busy} onClick={() => run(() => api('PATCH', { userId: p.id, active: true }), 'Participante reativado')}>Reativar</button>)}</div>
      {sure && p.active && <p className="text-sm text-nevoa">A pessoa perde o acesso e sai do ranking. Os palpites ficam guardados, e você pode reativar depois.</p>}
      {note}</div>
  );
}
