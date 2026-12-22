import { requireAdmin } from '@/lib/data';
import type { Participant } from '@/lib/types';
import { People, type Person } from './People';
export default async function Page() {
  const { db, userId } = await requireAdmin();
  const [u, p] = await Promise.all([db.from('app_users').select('id, login, role, active'), db.from('participants').select('*')]);
  if (u.error || p.error) throw new Error((u.error ?? p.error)!.message);
  const by = new Map((p.data as Participant[]).map((x) => [x.user_id, x]));
  const people = u.data.map((x): Person => ({ ...x, participant: by.get(x.id) ?? null }))
    .sort((a, b) => Number(b.active) - Number(a.active) || (a.participant?.name ?? a.login).localeCompare(b.participant?.name ?? b.login, 'pt-BR'));
  return <People people={people} myId={userId} />;
}
