'use client';
import { createBrowserClient } from '@supabase/ssr';

export const createClient = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);

/** Mensagens das regras do banco (P0001) já vêm em português; o resto vira texto genérico. */
export function errorText(e: { code?: string; message?: string } | null | undefined): string {
  if (!e) return '';
  if (e.code === 'P0001') return e.message ?? 'Operação não permitida';
  if (e.code === '42501') return 'Você não tem permissão para isso';
  if (e.code === '23505') return 'Já existe um registro igual';
  if (e.code === '23503') return 'Há palpites ou resultados ligados a este registro. Use o status Cancelado em vez de excluir';
  if (e.code === '23514') return 'Valor inválido em algum campo';
  return 'Não foi possível concluir. Verifique a conexão e tente de novo';
}
