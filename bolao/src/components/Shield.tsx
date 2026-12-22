'use client';
import { useEffect, useRef, useState } from 'react';
import type { Club } from '@/lib/types';

/** Escudo: imagem cadastrada pelo admin ou, na falta dela (ou se o link cair), um brasão com as cores e a sigla do clube. */
export function Shield({ club, size = 48 }: { club: Club; size?: number }) {
  const [broken, setBroken] = useState<string | null>(null);
  const img = useRef<HTMLImageElement>(null);
  // A imagem pode falhar antes da hidratação, quando onError ainda não existe.
  useEffect(() => { const i = img.current; if (i?.complete && !i.naturalWidth) setBroken(club.crest_url); }, [club.crest_url]);
  if (club.crest_url && broken !== club.crest_url) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img ref={img} src={club.crest_url} onError={() => setBroken(club.crest_url)} referrerPolicy="no-referrer" alt="" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />;
  }
  const id = `s-${club.abbr}`;
  const { color1: a, color2: b, pattern: p } = club;
  return (
    <svg viewBox="0 0 48 52" width={size} height={size} className="shrink-0" aria-hidden>
      <clipPath id={id}><path d="M4 4h40v22c0 12-9 19-20 24C13 45 4 38 4 26z" /></clipPath>
      <g clipPath={`url(#${id})`}>
        <rect width="48" height="52" fill={a} />
        {p === 'stripes' && [10, 26, 42].map((x) => <rect key={x} x={x - 4} width="8" height="52" fill={b} />)}
        {p === 'hoops' && [10, 26, 42].map((y) => <rect key={y} y={y - 4} width="48" height="8" fill={b} />)}
        {p === 'half' && <rect x="24" width="24" height="52" fill={b} />}
        {p === 'sash' && <path d="M0 0h12l36 40v12H40L0 10z" fill={b} />}
        <rect y="17" width="48" height="16" fill="#08110d" />
      </g>
      <path d="M4 4h40v22c0 12-9 19-20 24C13 45 4 38 4 26z" fill="none" stroke="#e8efe9" strokeWidth="2" />
      <text x="24" y="29.5" textAnchor="middle" fontSize="13" fontWeight="700" fill="#fff" style={{ fontFamily: 'var(--font-placar)' }}>{club.abbr}</text>
    </svg>
  );
}
