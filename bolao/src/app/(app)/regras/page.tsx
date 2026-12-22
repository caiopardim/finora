import type { Metadata } from 'next';
import { getContext } from '@/lib/data';
export const metadata: Metadata = { title: 'Regras' };
const EX = [['2 x 1', '2 x 1', 10], ['2 x 1', '3 x 2', 5], ['2 x 1', '1 x 0', 5], ['2 x 1', '1 x 2', 0], ['1 x 1', '2 x 2', 5], ['1 x 1', '1 x 1', 10], ['0 x 2', '1 x 2', 5]] as const;

export default async function Regras() {
  const { season } = await getContext();
  return (
    <div className="space-y-5"><h1 className="titulo">Regras</h1>
      <section className="card"><h2 className="subtitulo mb-3">Pontuação</h2>
        <ul className="grid gap-3 sm:grid-cols-3">{[['10', 'Placar exato'], ['5', 'Só o resultado (vitória ou empate)'], ['0', 'Errou o resultado']].map(([n, t]) => <li key={n} className="flex items-center gap-3 rounded-xl bg-relva p-3"><span className="num text-4xl text-ouro">{n}</span><span>{t}</span></li>)}</ul>
        <p className="my-3 text-sm text-nevoa">Os pontos não se somam: placar exato vale 10, e não 15.</p>
        <table className="w-full max-w-md text-left"><thead className="text-sm text-nevoa"><tr><th className="py-1 font-medium">Flamengo x Palmeiras</th><th className="font-medium">Palpite</th><th className="text-right font-medium">Pontos</th></tr></thead>
          <tbody>{EX.map(([o, p, n], i) => <tr key={i} className="border-t border-linha"><td className="num py-1.5">{o}</td><td className="num">{p}</td><td className="num text-right">{n}</td></tr>)}</tbody></table></section>
      <section className="card"><h2 className="subtitulo mb-3">Prazo dos palpites</h2><ul className="list-disc space-y-2 pl-5">
        <li>Cada jogo bloqueia sozinho no horário oficial de início. Num jogo das 15h, vale até 14h59min59s, no relógio do servidor.</li>
        <li>Até lá, você pode mudar o palpite quantas vezes quiser. Vale o último salvo.</li>
        <li>Todos os horários são de Brasília.</li>
        <li>Jogo com horário a definir bloqueia à 0h do primeiro dia previsto, até a CBF confirmar o horário.</li></ul></section>
      <section className="card"><h2 className="subtitulo mb-3">Palpites dos concorrentes</h2><p>{season.reveal_predictions ? 'Ficam visíveis para todos assim que o jogo começa. Antes disso, nenhum participante vê o palpite de outro.' : 'O administrador desativou a visualização dos palpites dos demais participantes.'} O administrador consegue consultar todos os palpites a qualquer momento, e toda alteração fica registrada com data e hora.</p></section>
      <section className="card"><h2 className="subtitulo mb-3">Jogos adiados, suspensos ou cancelados</h2><ul className="list-disc space-y-2 pl-5">
        <li>Adiado: os palpites são mantidos e voltam a poder ser alterados quando houver nova data.</li>
        <li>Suspenso com a bola rolando: os palpites continuam bloqueados até a conclusão.</li>
        <li>Cancelado: não vale pontos para ninguém.</li></ul></section>
      <section className="card"><h2 className="subtitulo mb-3">Classificação e título</h2><ul className="list-disc space-y-2 pl-5">
        <li>Vale a soma dos pontos das {season.total_rounds} rodadas, contando só resultados oficiais confirmados.</li>
        <li>Desempate: mais placares exatos, depois mais resultados corretos. Se continuar igual, a posição é dividida.</li>
        <li>Com o último resultado confirmado, o campeão é declarado automaticamente.</li></ul></section>
    </div>
  );
}
