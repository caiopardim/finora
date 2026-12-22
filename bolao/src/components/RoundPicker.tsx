'use client';
import { useRouter } from 'next/navigation';
import { ChevronLeft, ChevronRight } from 'lucide-react';

export function RoundPicker({ current, total, base }: { current: number; total: number; base: string }) {
  const router = useRouter();
  const go = (n: number) => router.push(`${base}?rodada=${n}`);
  return (
    <div className="flex items-center gap-2">
      <button type="button" className="btn-borda !px-3" disabled={current <= 1} onClick={() => go(current - 1)} aria-label="Rodada anterior"><ChevronLeft size={20} /></button>
      <select className="campo !w-auto font-semibold" value={current} onChange={(e) => go(+e.target.value)} aria-label="Escolher rodada">
        {Array.from({ length: total }, (_, i) => <option key={i} value={i + 1}>{i + 1}ª rodada</option>)}
      </select>
      <button type="button" className="btn-borda !px-3" disabled={current >= total} onClick={() => go(current + 1)} aria-label="Próxima rodada"><ChevronRight size={20} /></button>
    </div>
  );
}
