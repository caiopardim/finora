import { createClient as createAdmin } from '@supabase/supabase-js';
import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { MIN_PASSWORD, isValidLogin, loginToEmail, normalizeLogin } from '@/lib/login';

/**
 * Só o que exige a service role: criar login, trocar senha/login e banir a conta.
 * As linhas nas tabelas são gravadas com a sessão do próprio admin, para o
 * RLS valer e o histórico registrar quem fez.
 */
const UUID = /^[0-9a-f-]{36}$/;
const fail = (error: string, status = 400) => NextResponse.json({ error }, { status });

async function setup(req: Request) {
  const db = await createClient();
  const { data: { user } } = await db.auth.getUser();
  if (!user) return { res: fail('Sessão expirada. Entre de novo', 401) };
  const { data: acc } = await db.from('app_users').select('role, active').eq('id', user.id).maybeSingle();
  if (!acc?.active || acc.role !== 'admin') return { res: fail('Acesso negado', 403) };
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) return { res: fail('Falta configurar SUPABASE_SERVICE_ROLE_KEY no servidor', 500) };
  const body = await req.json().catch(() => null) as Record<string, unknown> | null;
  if (!body || typeof body !== 'object') return { res: fail('Requisição inválida') };
  const admin = createAdmin(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, { auth: { persistSession: false, autoRefreshToken: false } });
  return { db, admin, body };
}
const dbMsg = (e: { code?: string; message: string }) => (e.code === 'P0001' ? e.message : e.code === '23505' ? 'Este login já está em uso' : 'Não foi possível salvar');
const authMsg = (e: { code?: string }) => (e.code === 'email_exists' ? 'Este login já está em uso' : e.code === 'weak_password' ? 'Senha fraca. Use uma mais longa' : 'Não foi possível atualizar o acesso');

export async function POST(req: Request) {
  const s = await setup(req); if (s.res) return s.res;
  const { db, admin, body } = s;
  const name = String(body.name ?? '').trim(); const login = normalizeLogin(String(body.login ?? '')); const password = String(body.password ?? '');
  const isAdmin = body.admin === true; const plays = body.plays !== false;
  if (name.length < 2 || name.length > 80) return fail('Informe um nome de 2 a 80 caracteres');
  if (!isValidLogin(login)) return fail('Informe um email válido ou um login com letras minúsculas, números, ponto, hífen ou sublinhado (mínimo 3)');
  if (password.length < MIN_PASSWORD) return fail(`A senha precisa de ao menos ${MIN_PASSWORD} caracteres`);
  if (!isAdmin && !plays) return fail('A conta precisa ser participante, administradora ou ambas');

  const { data, error } = await admin.auth.admin.createUser({ email: loginToEmail(login), password, email_confirm: true });
  if (error) return fail(authMsg(error));
  const id = data.user.id;
  const undo = async (e: { code?: string; message: string }) => {
    await admin.from('app_users').delete().eq('id', id);
    await admin.auth.admin.deleteUser(id);
    return fail(dbMsg(e));
  };
  const u = await db.from('app_users').insert({ id, login, role: isAdmin ? 'admin' : 'participant' });
  if (u.error) return undo(u.error);
  if (plays) { const p = await db.from('participants').insert({ user_id: id, name }); if (p.error) return undo(p.error); }
  return NextResponse.json({ ok: true });
}

export async function PATCH(req: Request) {
  const s = await setup(req); if (s.res) return s.res;
  const { db, admin, body } = s; const id = String(body.userId ?? '');
  if (!UUID.test(id)) return fail('Usuário inválido');

  if (typeof body.password === 'string') {
    if (body.password.length < MIN_PASSWORD) return fail(`A senha precisa de ao menos ${MIN_PASSWORD} caracteres`);
    const { error } = await admin.auth.admin.updateUserById(id, { password: body.password });
    return error ? fail(authMsg(error)) : NextResponse.json({ ok: true });
  }
  if (typeof body.login === 'string') {
    const login = normalizeLogin(body.login);
    if (!isValidLogin(login)) return fail('Email ou login inválido');
    const { data: old } = await db.from('app_users').select('login').eq('id', id).single();
    const r = await db.from('app_users').update({ login }).eq('id', id);
    if (r.error) return fail(dbMsg(r.error));
    const { error } = await admin.auth.admin.updateUserById(id, { email: loginToEmail(login), email_confirm: true });
    if (error) { if (old) await db.from('app_users').update({ login: old.login }).eq('id', id); return fail(authMsg(error)); }
    return NextResponse.json({ ok: true });
  }
  if (typeof body.active === 'boolean') {
    // O banco vem primeiro: ele recusa desativar o último admin, e já corta o acesso na hora via RLS.
    const u = await db.from('app_users').update({ active: body.active }).eq('id', id);
    if (u.error) return fail(dbMsg(u.error));
    const p = await db.from('participants').update({ active: body.active }).eq('user_id', id);
    if (p.error) return fail(dbMsg(p.error));
    const { error } = await admin.auth.admin.updateUserById(id, { ban_duration: body.active ? 'none' : '876000h' });
    return error ? fail(authMsg(error)) : NextResponse.json({ ok: true });
  }
  return fail('Nada para alterar');
}
