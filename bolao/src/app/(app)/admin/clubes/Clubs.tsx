'use client';
import { useAction } from '@/components/admin';
import { ImageUpload } from '@/components/ImageUpload';
import { Shield } from '@/components/Shield';
import { createClient, errorText } from '@/lib/supabase/client';
import { useRouter } from 'next/navigation';
import type { Club } from '@/lib/types';
export function Clubs({ clubs }: { clubs: Club[] }) {
  const { busy, run, note } = useAction(); const router = useRouter();
  return (
    <div className="space-y-4"><p className="text-nevoa">Cada clube usa um brasão com suas cores e sigla. Envie a imagem do escudo (PNG com fundo transparente) para substituir.</p>{note}
      <ul className="grid gap-3 sm:grid-cols-2">{clubs.map((c) => <li key={c.id} className="card flex items-center gap-4"><Shield club={c} size={60} />
        <form className="min-w-0 flex-1 space-y-2" onSubmit={(e) => { e.preventDefault(); const f = new FormData(e.currentTarget); run((db) => db.from('clubs').update({ name: String(f.get('name')).trim(), color1: f.get('c1'), color2: f.get('c2') }).eq('id', c.id), `${c.abbr} salvo`); }}>
          <input name="name" aria-label={`Nome do clube ${c.abbr}`} className="campo" defaultValue={c.name} required />
          <div className="flex flex-wrap items-center gap-2"><input type="color" name="c1" aria-label="Cor principal" defaultValue={c.color1} className="h-11 w-11 bg-transparent" /><input type="color" name="c2" aria-label="Cor secundária" defaultValue={c.color2} className="h-11 w-11 bg-transparent" /><button className="btn-borda text-sm" disabled={busy}>Salvar</button>
            {c.crest_url && <button type="button" className="btn-perigo text-sm" disabled={busy} onClick={() => run((db) => db.from('clubs').update({ crest_url: null }).eq('id', c.id), 'Voltou ao brasão padrão')}>Remover escudo</button>}</div>
          <ImageUpload bucket="escudos" folder={c.abbr} label="Enviar escudo" onDone={async (url) => { const { error } = await createClient().from('clubs').update({ crest_url: url }).eq('id', c.id); router.refresh(); return error ? errorText(error) : null; }} /></form></li>)}</ul></div>
  );
}
