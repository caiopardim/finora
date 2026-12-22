import { getRounds, requireAdmin } from '@/lib/data';
import type { Club } from '@/lib/types';
import { SeasonAdmin } from './SeasonAdmin';
export default async function Page() { const { db, season } = await requireAdmin(); const [rounds, clubs] = await Promise.all([getRounds(), db.from('clubs').select('*')]); return <SeasonAdmin season={season} rounds={rounds} clubs={(clubs.data ?? []) as Club[]} />; }
