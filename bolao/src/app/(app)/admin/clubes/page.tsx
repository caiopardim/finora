import { requireAdmin } from '@/lib/data';
import type { Club } from '@/lib/types';
import { Clubs } from './Clubs';
export default async function Page() { const { db } = await requireAdmin(); const { data, error } = await db.from('clubs').select('*').order('name'); if (error) throw new Error(error.message); return <Clubs clubs={data as Club[]} />; }
