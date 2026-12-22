'use client';
import { createContext, useContext, useEffect, useState } from 'react';
import { countdown } from '@/lib/time';

const Ctx = createContext<number>(0);

/** Relógio da interface acertado pelo servidor: mudar a hora do celular não reabre nada. */
export function ClockProvider({ serverNow, children }: { serverNow: number; children: React.ReactNode }) {
  const [now, setNow] = useState(serverNow);
  useEffect(() => {
    // performance.now() não anda para trás se o usuário mexer no relógio.
    const base = serverNow - performance.now();
    const tick = () => setNow(base + performance.now());
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [serverNow]);
  return <Ctx.Provider value={now}>{children}</Ctx.Provider>;
}
export const useNow = () => useContext(Ctx);

export function Countdown({ to }: { to: string }) {
  const now = useNow();
  return <span className="num tabular-nums" suppressHydrationWarning>{countdown(Date.parse(to) - now)}</span>;
}
