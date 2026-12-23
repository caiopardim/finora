'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { loginToEmail, normalizeLogin } from '@/lib/login';

export function LoginForm() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true); setError('');
    const { error } = await createClient().auth.signInWithPassword({ email: loginToEmail(normalizeLogin(String(f.get('login')))), password: String(f.get('senha')) });
    // Navegação completa: garante que o servidor já receba os cookies da sessão.
    if (!error) { window.location.assign('/'); return; }
    setBusy(false);
    setError(error.code === 'user_banned' ? 'Seu acesso está desativado. Fale com o administrador.'
      : error.status === 429 ? 'Muitas tentativas. Aguarde um pouco e tente de novo.'
      : error.status === 400 ? 'Email, login ou senha incorretos.' : 'Não foi possível entrar. Verifique a conexão.');
  }
  return (
    <form onSubmit={submit} method="post" className="card space-y-4">
      <div><label className="rotulo" htmlFor="login">Email ou login</label><input className="campo" id="login" name="login" autoComplete="username" autoCapitalize="none" required /></div>
      <div><label className="rotulo" htmlFor="senha">Senha</label><input className="campo" id="senha" name="senha" type="password" autoComplete="current-password" required /></div>
      {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
      <button className="btn-verde w-full" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</button>
    </form>
  );
}
