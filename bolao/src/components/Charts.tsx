'use client';
import { useEffect, useRef, useState } from 'react';
import type { EvolutionSeries } from '@/lib/stats';

// Paleta categórica validada (daltonismo e contraste) sobre #101c16.
const COLORS = ['#199e70', '#c98500', '#3987e5', '#d55181'];

/** Posição por rodada. Destaca até 4 participantes; os demais ficam como contexto cinza. */
export function EvolutionChart({ series, initial }: { series: EvolutionSeries[]; initial: string[] }) {
  // Cada escolhido mantém sua cor (o slot) enquanto estiver selecionado.
  const [slots, setSlots] = useState<(string | null)[]>(() => COLORS.map((_, i) => initial[i] ?? null));
  const [hover, setHover] = useState<number | null>(null);
  // Desenha na largura real da tela, para o texto dos eixos não encolher no celular.
  const box = useRef<HTMLDivElement>(null); const [W, setW] = useState(720);
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    o.observe(box.current); return () => o.disconnect();
  }, []);
  const rounds = series[0]?.points.map((p) => p.round) ?? [];
  if (rounds.length < 2) return <p className="py-6 text-center text-nevoa">O gráfico começa a partir da segunda rodada com resultados.</p>;
  const H = 300, L = 34, R = 16, T = 14, B = 28;
  const n = Math.max(2, series.length);
  const x = (i: number) => L + (i * (W - L - R)) / (rounds.length - 1);
  const y = (p: number) => T + ((p - 1) * (H - T - B)) / (n - 1);
  const path = (s: EvolutionSeries) => s.points.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.position).toFixed(1)}`).join('');
  const picked = slots.flatMap((id, i) => { const s = series.find((v) => v.id === id); return s ? [{ s, color: COLORS[i] }] : []; });
  const at = hover ?? rounds.length - 1;
  const yStep = Math.max(1, Math.ceil(n / 8)); const xStep = Math.max(1, Math.ceil(rounds.length / Math.max(3, Math.floor(W / 60))));
  const move = (e: React.PointerEvent<SVGSVGElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    const vx = ((e.clientX - b.left) / b.width) * W;
    setHover(Math.min(rounds.length - 1, Math.max(0, Math.round(((vx - L) / (W - L - R)) * (rounds.length - 1)))));
  };
  return (
    <div ref={box}>
      <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {slots.map((id, i) => (
          <label key={i} className="flex items-center gap-2 text-sm">
            <span className="h-3 w-3 shrink-0 rounded-full" style={{ background: COLORS[i] }} aria-hidden />
            <select className="campo !min-h-10 !px-2 !text-sm" value={id ?? ''} aria-label={`Participante ${i + 1} em destaque`}
              onChange={(e) => setSlots(slots.map((v, j) => (j === i ? e.target.value || null : v)))}>
              <option value="">Ninguém</option>
              {series.map((s) => <option key={s.id} value={s.id} disabled={slots.includes(s.id) && s.id !== id}>{s.name}</option>)}
            </select>
          </label>
        ))}
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full touch-pan-y" role="img" aria-label="Posição no ranking após cada rodada" onPointerMove={move} onPointerDown={move} onPointerLeave={() => setHover(null)}>
        {Array.from({ length: n }, (_, i) => i + 1).filter((p) => (p - 1) % yStep === 0).map((p) => (
          <g key={p}><line x1={L} x2={W - R} y1={y(p)} y2={y(p)} stroke="#26402f" /><text x={L - 8} y={y(p) + 4} textAnchor="end" fontSize="12" fill="#a3b8ab">{p}º</text></g>
        ))}
        {rounds.map((r, i) => i % xStep === 0 && <text key={r} x={x(i)} y={H - 8} textAnchor="middle" fontSize="12" fill="#a3b8ab">R{r}</text>)}
        {series.filter((s) => !slots.includes(s.id)).map((s) => <path key={s.id} d={path(s)} fill="none" stroke="#4b6455" strokeWidth="1" />)}
        <line x1={x(at)} x2={x(at)} y1={T} y2={H - B} stroke="#a3b8ab" strokeDasharray="3 3" opacity={hover == null ? 0 : 0.7} />
        {picked.map(({ s, color }) => (
          <g key={s.id}><path d={path(s)} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx={x(at)} cy={y(s.points[at].position)} r="5" fill={color} stroke="#101c16" strokeWidth="2" /></g>
        ))}
      </svg>
      <div className="mt-2 rounded-xl bg-relva p-3 text-sm" aria-live="polite">
        <p className="mb-1 font-semibold">Após a {rounds[at]}ª rodada</p>
        <ul className="grid gap-x-6 gap-y-1 sm:grid-cols-2">
          {picked.map(({ s, color }) => (
            <li key={s.id} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: color }} aria-hidden />
              <span className="min-w-0 flex-1 truncate">{s.name}</span><span className="num">{s.points[at].position}º</span><span className="w-16 text-right text-nevoa">{s.points[at].total} pts</span></li>
          ))}
        </ul>
      </div>
    </div>
  );
}

export function RoundBars({ data }: { data: { round: number; points: number; exact: number; outcome: number }[] }) {
  const [sel, setSel] = useState<number | null>(null);
  if (!data.length) return <p className="py-6 text-center text-nevoa">Seus pontos por rodada aparecem aqui após o primeiro resultado.</p>;
  const max = Math.max(10, ...data.map((d) => d.points));
  const cur = data[sel ?? data.length - 1];
  return (
    <div>
      <p className="mb-3 text-sm text-nevoa" aria-live="polite"><strong className="text-white">{cur.round}ª rodada: {cur.points} pts</strong> · Exatos: {cur.exact} · Resultados: {cur.outcome}</p>
      <div className="flex h-40 items-end gap-0.5 border-b border-linha">
        {data.map((d, i) => (
          <button key={d.round} type="button" onPointerEnter={() => setSel(i)} onFocus={() => setSel(i)} onClick={() => setSel(i)}
            aria-label={`${d.round}ª rodada: ${d.points} pontos`} className="group flex h-full min-w-0 max-w-10 flex-1 items-end">
            <span className={`w-full rounded-t ${cur === d ? 'bg-verde' : 'bg-verde/50 group-hover:bg-verde'}`} style={{ height: `${Math.max(1, (d.points / max) * 100)}%` }} />
          </button>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-xs text-nevoa"><span>R{data[0].round}</span>{data.length > 1 && <span>R{data.at(-1)!.round}</span>}</div>
    </div>
  );
}
