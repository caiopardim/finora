'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BarChart3, Home, ListChecks, Medal, Menu, ScrollText, Settings2, Trophy, UserRound, X } from 'lucide-react';
import { useEffect, useState } from 'react';

const MAIN = [
  { href: '/', label: 'Início', icon: Home }, { href: '/palpites', label: 'Palpites', icon: ListChecks },
  { href: '/ranking', label: 'Ranking', icon: Trophy }, { href: '/desempenho', label: 'Desempenho', icon: BarChart3 },
];
const MORE = [
  { href: '/estatisticas', label: 'Estatísticas', icon: Medal }, { href: '/temporada', label: 'Temporada', icon: Trophy },
  { href: '/regras', label: 'Regras', icon: ScrollText }, { href: '/perfil', label: 'Meu perfil', icon: UserRound },
];
const ADMIN = { href: '/admin', label: 'Administração', icon: Settings2 };

export function Nav({ isAdmin }: { isAdmin: boolean }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  const active = (h: string) => (h === '/' ? path === '/' : path.startsWith(h));
  const more = isAdmin ? [...MORE, ADMIN] : MORE;
  const side = (i: (typeof MAIN)[number]) => (
    <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}
      className={`flex min-h-11 items-center gap-3 rounded-xl px-3 font-medium ${active(i.href) ? 'bg-relva text-verde' : 'text-nevoa hover:bg-relva hover:text-white'}`}>
      <i.icon size={20} aria-hidden /> {i.label}
    </Link>
  );
  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col gap-1 border-r border-linha bg-campo p-4 lg:flex">
        <Link href="/" className="mb-6 px-3 pt-2 font-placar text-2xl font-bold leading-none">Bolão Brasileirão <span className="text-ouro">2027</span></Link>
        {[...MAIN, ...more].map(side)}
      </aside>
      {open && (
        <div className="fixed inset-x-0 bottom-16 z-30 border-t border-linha bg-campo p-3 lg:hidden" id="menu-mais">{more.map(side)}</div>
      )}
      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 grid h-16 grid-cols-5 border-t border-linha bg-campo lg:hidden">
        {MAIN.map((i) => (
          <Link key={i.href} href={i.href} aria-current={active(i.href) ? 'page' : undefined}
            className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium ${active(i.href) ? 'text-verde' : 'text-nevoa'}`}>
            <i.icon size={22} aria-hidden />{i.label}
          </Link>
        ))}
        <button type="button" onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="menu-mais"
          className={`flex flex-col items-center justify-center gap-0.5 text-xs font-medium ${open || more.some((i) => active(i.href)) ? 'text-verde' : 'text-nevoa'}`}>
          {open ? <X size={22} aria-hidden /> : <Menu size={22} aria-hidden />}Mais
        </button>
      </nav>
    </>
  );
}
