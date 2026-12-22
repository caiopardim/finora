import Link from 'next/link';
import { getRounds, requireAdmin } from '@/lib/data';
import type { Participant } from '@/lib/types';
import { fmtFull } from '@/lib/time';
const TABLES: Record<string, string> = { predictions: 'Palpites', official_results: 'Resultados', matches: 'Jogos', rounds: 'Rodadas', participants: 'Participantes', app_users: 'Contas', seasons: 'Temporada', clubs: 'Clubes' };
const ACTIONS: Record<string, string> = { INSERT: 'criou', UPDATE: 'alterou', DELETE: 'excluiu' };
const LABEL: Record<string, string> = { home_goals: 'gols mandante', away_goals: 'gols visitante', confirmed: 'confirmado', kickoff: 'início', kickoff_confirmed: 'horário confirmado', venue: 'estádio', status: 'situação', force_locked: 'bloqueado', name: 'nome', avatar_url: 'foto', active: 'ativo', role: 'papel', login: 'login', opens_at: 'abertura', starts_on: 'data de início', ends_on: 'data de término', reveal_predictions: 'mostrar palpites', crest_url: 'escudo', color1: 'cor 1', color2: 'cor 2', finished_at: 'encerrada em', round_id: 'rodada' };
const SIZE = 50;
type Row = { id: number; at: string; actor_id: string | null; table_name: string; action: string; old_data: Record<string, unknown> | null; new_data: Record<string, unknown> | null };
const show = (v: unknown) => (v === null || v === undefined ? 'vazio' : v === true ? 'sim' : v === false ? 'não' : typeof v === 'string' && /^\d{4}-\d\d-\d\dT/.test(v) ? fmtFull(v) : String(v));

export default async function Page({ searchParams }: { searchParams: Promise<{ tipo?: string; pagina?: string }> }) {
  const { tipo, pagina } = await searchParams; const { db } = await requireAdmin();
  const type = tipo && TABLES[tipo] ? tipo : undefined; const page = Math.max(0, Math.trunc(Number(pagina)) || 0);
  let q = db.from('audit_log').select('*').order('id', { ascending: false }).range(page * SIZE, page * SIZE + SIZE);
  if (type) q = q.eq('table_name', type);
  const [log, users, people, rounds] = await Promise.all([q, db.from('app_users').select('id, login'), db.from('participants').select('*'), getRounds()]);
  if (log.error) throw new Error(log.error.message);
  const byUser = new Map([...(users.data ?? []).map((u) => [u.id, u.login] as const), ...((people.data ?? []) as Participant[]).map((p) => [p.user_id, p.name] as const)]);
  const match = new Map(rounds.flatMap((r) => r.matches.map((m) => [m.id, `${m.home.abbr} x ${m.away.abbr} (R${r.number})`] as const)));
  const subject = (r: Row) => { const d = (r.new_data ?? r.old_data)!; if (r.table_name === 'matches') return match.get(String(d.id)) ?? 'jogo'; if (d.match_id) return match.get(String(d.match_id)) ?? 'jogo'; if (r.table_name === 'rounds') return `${d.number}ª rodada`; return String(d.name ?? d.login ?? ''); };
  const changes = (r: Row) => { if (r.table_name === 'predictions' || r.table_name === 'official_results') { const f = (d: Record<string, unknown> | null) => d && `${d.home_goals} x ${d.away_goals}${d.confirmed === false ? ' (parcial)' : ''}`; return [f(r.old_data), f(r.new_data)].filter(Boolean).join(' → '); }
    if (r.action !== 'UPDATE') return ''; return Object.keys(r.new_data!).filter((k) => LABEL[k] && r.old_data![k] !== r.new_data![k]).map((k) => `${LABEL[k]}: ${show(r.old_data![k])} → ${show(r.new_data![k])}`).join('; '); };
  const all = log.data as Row[]; const rows = all.slice(0, SIZE); const href = (p: number, t = type) => `/admin/historico?${new URLSearchParams({ ...(t && { tipo: t }), pagina: String(p) })}`;
  return (
    <div className="space-y-4"><nav aria-label="Filtrar" className="flex flex-wrap gap-2">{[['', 'Tudo'], ...Object.entries(TABLES)].map(([k, l]) => <Link key={k} href={k ? `/admin/historico?tipo=${k}` : '/admin/historico'} className={`flex min-h-10 items-center rounded-full border px-3 text-sm ${(type ?? '') === k ? 'border-verde text-verde' : 'border-linha text-nevoa'}`}>{l}</Link>)}</nav>
      <ul className="card divide-y divide-linha !py-1">{!rows.length && <li className="py-4 text-center text-nevoa">Nenhum registro.</li>}{rows.map((r) => <li key={r.id} className="py-2.5 text-sm"><p><strong>{r.actor_id ? byUser.get(r.actor_id) ?? 'Usuário' : 'Sistema'}</strong> {ACTIONS[r.action]} <span className="text-nevoa">{TABLES[r.table_name].toLowerCase()}</span> {subject(r)} <strong className="break-words">{changes(r)}</strong></p><p className="text-nevoa">{fmtFull(r.at)}</p></li>)}</ul>
      <div className="flex justify-between">{page > 0 ? <Link className="btn-borda" href={href(page - 1)}>Mais recentes</Link> : <span />}{all.length > SIZE && <Link className="btn-borda" href={href(page + 1)}>Mais antigos</Link>}</div></div>
  );
}
