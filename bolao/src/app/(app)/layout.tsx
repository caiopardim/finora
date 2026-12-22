import { ClockProvider } from '@/components/Clock';
import { Live } from '@/components/Live';
import { Nav } from '@/components/Nav';
import { SignOut } from '@/components/SignOut';
import { getContext } from '@/lib/data';

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { allowed, isAdmin, now } = await getContext();
  if (!allowed) {
    return (
      <main className="flex min-h-dvh flex-col items-center justify-center gap-4 p-6 text-center">
        <h1 className="titulo">Acesso indisponível</h1>
        <p className="text-nevoa">Sua conta não está ativa neste bolão. Fale com o administrador.</p><SignOut />
      </main>
    );
  }
  return (
    <ClockProvider serverNow={now}>
      <Live /><Nav isAdmin={isAdmin} />
      <div className="lg:pl-60"><main className="mx-auto max-w-5xl px-4 pb-28 pt-6 lg:px-8 lg:pb-12">{children}</main></div>
    </ClockProvider>
  );
}
