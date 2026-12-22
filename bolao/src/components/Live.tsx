'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

/** Recarrega os dados da tela quando sai resultado ou muda jogo, rodada ou temporada. */
export function Live() {
  const router = useRouter();
  useEffect(() => {
    const db = createClient();
    let t: ReturnType<typeof setTimeout> | undefined;
    let dropped = false;
    const refresh = () => { clearTimeout(t); t = setTimeout(() => router.refresh(), 600); };
    const ch = db.channel('campeonato');
    for (const table of ['official_results', 'matches', 'rounds', 'seasons']) {
      ch.on('postgres_changes', { event: '*', schema: 'public', table }, refresh);
    }
    ch.subscribe((status) => {
      if (status === 'SUBSCRIBED' && dropped) { dropped = false; refresh(); }
      else if (status !== 'SUBSCRIBED') dropped = true;
    });
    const visible = () => { if (document.visibilityState === 'visible') refresh(); };
    document.addEventListener('visibilitychange', visible);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', visible); db.removeChannel(ch); };
  }, [router]);
  return null;
}
