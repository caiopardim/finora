import type { Metadata } from 'next';
import { Avatar } from '@/components/Avatar';
import { SignOut } from '@/components/SignOut';
import { getContext } from '@/lib/data';
import { PasswordForm, PhotoForm } from './forms';
export const metadata: Metadata = { title: 'Meu perfil' };
export default async function Perfil() {
  const { me, account, userId } = await getContext();
  return (
    <div className="max-w-xl space-y-5"><h1 className="titulo">Meu perfil</h1>
      <section className="card flex items-center gap-4"><Avatar name={me?.name ?? account!.login} url={me?.avatar_url ?? null} size={80} />
        <div><p className="subtitulo">{me?.name ?? 'Administração'}</p><p className="mb-3 text-sm text-nevoa">Login: {account!.login}</p>{me && <PhotoForm userId={userId} />}</div></section>
      <section className="card"><h2 className="subtitulo mb-3">Trocar senha</h2><PasswordForm login={account!.login} /></section>
      <SignOut />
    </div>
  );
}
