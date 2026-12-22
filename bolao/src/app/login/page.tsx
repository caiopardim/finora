import type { Metadata } from 'next';
import { LoginForm } from './LoginForm';
export const metadata: Metadata = { title: 'Entrar' };

export default function Login() {
  return (
    <main className="gramado flex min-h-dvh items-center justify-center p-4">
      <div className="w-full max-w-sm">
        <h1 className="mb-6 text-center font-placar text-5xl font-bold leading-[0.95]">Bolão Brasileirão <span className="text-ouro">2027</span></h1>
        <LoginForm />
        <p className="mt-4 text-center text-sm text-nevoa">O acesso é criado pelo administrador do bolão. Esqueceu a senha? Peça a ele uma nova.</p>
      </div>
    </main>
  );
}
