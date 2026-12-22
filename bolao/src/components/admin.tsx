'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useState } from 'react';
import { createClient, errorText } from '@/lib/supabase/client';

const TABS = [['/admin', 'Painel'], ['/admin/rodadas', 'Rodadas e resultados'], ['/admin/participantes', 'Participantes'], ['/admin/palpites', 'Palpites'], ['/admin/clubes', 'Clubes'], ['/admin/temporada', 'Temporada'], ['/admin/historico', 'Histórico']];
export function AdminTabs() {
  const path = usePathname();
  return <nav aria-label="Administração" className="-mx-4 mb-5 flex gap-1 overflow-x-auto px-4 pb-1">{TABS.map(([h, l]) => <Link key={h} href={h} aria-current={path === h ? 'page' : undefined}
    className={`flex min-h-11 items-center whitespace-nowrap rounded-xl px-3 text-sm font-semibold ${path === h ? 'bg-verde text-noite' : 'bg-campo text-nevoa hover:text-white'}`}>{l}</Link>)}</nav>;
}

type DB = ReturnType<typeof createClient>;
/** Executa uma gravação, mostra o retorno e recarrega a tela. */
export function useAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false); const [msg, setMsg] = useState<{ ok: boolean; t: string } | null>(null);
  async function run(fn: (db: DB) => PromiseLike<{ error: { code?: string; message?: string } | null } | string | void>, ok = 'Salvo') {
    setBusy(true); setMsg(null);
    let err = '';
    try { const r = await fn(createClient()); err = typeof r === 'string' ? r : r?.error ? errorText(r.error) : ''; } catch { err = errorText({}); }
    setBusy(false); setMsg(err ? { ok: false, t: err } : { ok: true, t: ok }); router.refresh();
    return !err;
  }
  return { busy, run, setMsg, note: msg && <p role="status" className={`text-sm ${msg.ok ? 'text-verde' : 'text-red-300'}`}>{msg.t}</p> };
}
