'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ImageUpload } from '@/components/ImageUpload';
import { MIN_PASSWORD, loginToEmail } from '@/lib/login';
import { createClient, errorText } from '@/lib/supabase/client';

export function PhotoForm({ userId }: { userId: string }) {
  const router = useRouter();
  return <ImageUpload bucket="fotos" folder={userId} square label="Trocar foto" onDone={async (url) => {
    const { error } = await createClient().rpc('set_my_avatar', { p_url: url }); router.refresh(); return error ? errorText(error) : null; }} />;
}

export function PasswordForm({ login }: { login: string }) {
  const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null); const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); const form = e.currentTarget; const f = new FormData(form); const nova = String(f.get('nova'));
    if (nova !== f.get('repete')) { setMsg({ ok: false, t: 'As senhas novas não são iguais.' }); return; }
    setBusy(true); const auth = createClient().auth;
    const check = await auth.signInWithPassword({ email: loginToEmail(login), password: String(f.get('atual')) });
    const { error } = check.error ? { error: check.error } : await auth.updateUser({ password: nova });
    setBusy(false);
    if (error) setMsg({ ok: false, t: check.error ? 'A senha atual está incorreta.' : error.code === 'same_password' ? 'A senha nova precisa ser diferente da atual.' : 'Não foi possível trocar a senha. Tente uma mais longa.' });
    else { form.reset(); setMsg({ ok: true, t: 'Senha alterada.' }); }
  }
  return (
    <form onSubmit={submit} className="space-y-3"><input type="hidden" autoComplete="username" value={login} readOnly />
      <div><label className="rotulo" htmlFor="atual">Senha atual</label><input className="campo" id="atual" name="atual" type="password" autoComplete="current-password" required /></div>
      <div><label className="rotulo" htmlFor="nova">Senha nova (mínimo {MIN_PASSWORD} caracteres)</label><input className="campo" id="nova" name="nova" type="password" minLength={MIN_PASSWORD} autoComplete="new-password" required /></div>
      <div><label className="rotulo" htmlFor="repete">Repita a senha nova</label><input className="campo" id="repete" name="repete" type="password" autoComplete="new-password" required /></div>
      {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-verde' : 'text-red-300'}`}>{msg.t}</p>}
      <button className="btn-verde" disabled={busy}>Trocar senha</button></form>
  );
}
