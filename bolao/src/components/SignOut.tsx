'use client';
import { createClient } from '@/lib/supabase/client';
export function SignOut() {
  return <button type="button" className="btn-borda" onClick={async () => { await createClient().auth.signOut({ scope: 'local' }); window.location.assign('/login'); }}>Sair</button>;
}
