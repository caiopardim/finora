'use client';
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="card mx-auto mt-10 max-w-md space-y-4 text-center"><h1 className="subtitulo">Não foi possível carregar esta tela</h1>
    <p className="text-nevoa">Verifique a conexão. Seus palpites salvos continuam guardados.</p><button className="btn-verde" onClick={reset}>Tentar de novo</button></div>;
}
