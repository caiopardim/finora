import type { Metadata } from 'next';
import { EvolutionChart } from '@/components/Charts';
import { Podium } from '@/components/Podium';
import { RankingTable } from '@/components/RankingTable';
import { getContext, getRanking, getRoundPoints } from '@/lib/data';
import { evolution } from '@/lib/stats';
export const metadata: Metadata = { title: 'Ranking' };

export default async function Ranking() {
  const { me } = await getContext();
  const [rows, rp] = await Promise.all([getRanking(), getRoundPoints()]);
  const featured = [...new Set([me?.id, ...rows.map((r) => r.participant_id)])].filter((id): id is string => rows.some((r) => r.participant_id === id)).slice(0, 4);
  return (
    <div className="space-y-5">
      <h1 className="titulo">Ranking geral</h1>
      <Podium rows={rows} />
      <section className="card !px-2 sm:!px-5"><RankingTable rows={rows} me={me?.id} />
        <p className="px-2 pt-4 text-sm text-nevoa">“Resultados” são os acertos de 5 pontos. Desempate: mais placares exatos, depois mais resultados. Persistindo, a posição é dividida.</p></section>
      <section className="card"><h2 className="subtitulo mb-4">Evolução da classificação</h2><EvolutionChart series={evolution(rows, rp)} initial={featured} /></section>
    </div>
  );
}
