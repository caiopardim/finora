import type { Metadata } from 'next';
import { Records } from '@/components/Records';
import { getRanking, getRoundPoints } from '@/lib/data';
export const metadata: Metadata = { title: 'Estatísticas' };
export default async function Estatisticas() {
  const [rows, rp] = await Promise.all([getRanking(), getRoundPoints()]);
  return <div className="space-y-5"><h1 className="titulo">Estatísticas</h1><Records rows={rows} rp={rp} /></div>;
}
