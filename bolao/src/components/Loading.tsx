/** Aparece no instante do clique, enquanto o servidor busca os dados da página. */
export function Loading() {
  return (
    <div role="status" className="animate-pulse space-y-5 motion-reduce:animate-none">
      <span className="sr-only">Carregando…</span>
      <div className="h-9 w-48 rounded-lg bg-linha" />
      <div className="card h-40" />
      <div className="card h-64" />
    </div>
  );
}
