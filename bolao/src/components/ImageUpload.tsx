'use client';
import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';

/** Reduz para até 512px (webp) e envia ao Storage. Recodificar também descarta metadados da foto, como GPS. */
export function ImageUpload({ bucket, folder, square = false, label, onDone }: { bucket: 'fotos' | 'escudos'; folder: string; square?: boolean; label: string; onDone: (url: string) => Promise<string | null> }) {
  const [state, setState] = useState(''); const [busy, setBusy] = useState(false);
  async function pick(file?: File) {
    if (!file) return;
    setBusy(true); setState('');
    try {
      const img = await createImageBitmap(file);
      const side = Math.min(img.width, img.height); const w = square ? side : img.width; const h = square ? side : img.height;
      const k = Math.min(1, 512 / Math.max(w, h)); const c = document.createElement('canvas');
      c.width = Math.round(w * k); c.height = Math.round(h * k);
      c.getContext('2d')!.drawImage(img, (img.width - w) / 2, (img.height - h) / 2, w, h, 0, 0, c.width, c.height);
      const blob = await new Promise<Blob | null>((r) => c.toBlob(r, 'image/webp', 0.88));
      if (!blob) throw new Error();
      const db = createClient(); const path = `${folder}/${Date.now()}.${blob.type.split('/')[1]}`;
      const { error } = await db.storage.from(bucket).upload(path, blob, { contentType: blob.type });
      if (error) throw error;
      const err = await onDone(db.storage.from(bucket).getPublicUrl(path).data.publicUrl);
      setState(err ?? 'Imagem atualizada');
    } catch { setState('Não foi possível usar esta imagem. Tente um arquivo PNG ou JPG.'); }
    setBusy(false);
  }
  return (
    <div><label className={`btn-borda cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-ouro ${busy ? 'opacity-50' : ''}`}>{busy ? 'Enviando…' : label}
      <input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" disabled={busy} onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} /></label>
      <p role="status" className="mt-1 text-sm text-nevoa">{state}</p></div>
  );
}
