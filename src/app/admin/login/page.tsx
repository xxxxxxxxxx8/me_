import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { codeIsRequired, isAdmin, passwordIsSet } from '@/lib/auth';
import { dbMode } from '@/lib/db';
import { LoginForm } from './form';

export const metadata: Metadata = { title: 'Sign in' };

export default async function Login({ searchParams }: { searchParams: Promise<{ bye?: string | string[] }> }) {
  if (await isAdmin()) redirect('/admin');
  const { bye } = await searchParams;
  return (
    <main className="login">
      <picture className="login-art">
        <source type="image/avif" srcSet="/art/eyes.avif" />
        <img src="/art/eyes.webp" width={1240} height={300} alt="" />
      </picture>
      <h1>Sign in</h1>
      {bye ? <p className="note is-ok" role="status">You&rsquo;re signed out.</p> : null}
      {dbMode === 'readonly' ? (
        <div className="note is-warn">
          <b>No database is connected yet</b>
          <p>The site is showing its starter content. In Vercel, open Storage, add Neon Postgres to this project, then redeploy.</p>
        </div>
      ) : !passwordIsSet() ? (
        <div className="note is-warn">
          <b>No password is set yet</b>
          <p>Run <code>npm run admin:password</code> on your computer and restart the site. On Vercel, add the lines it prints to the environment variables, then redeploy.</p>
        </div>
      ) : <LoginForm code={codeIsRequired()} />}
    </main>
  );
}
