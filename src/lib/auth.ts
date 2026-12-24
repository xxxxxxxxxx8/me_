import 'server-only';
import { cookies, headers } from 'next/headers';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import { matchTotp, newToken, sha256, verifyPassword } from './crypto.ts';
import { dbMode, getDb } from './db.ts';
import { allow, clearThrottle, clientIp } from './throttle.ts';

const PROD = process.env.NODE_ENV === 'production';
const COOKIE = PROD ? '__Host-session' : 'session';
const FLAGS = { httpOnly: true, secure: PROD, sameSite: 'strict', path: '/' } as const;
const DAYS = 30;

export const passwordIsSet = () => Boolean(process.env.ADMIN_PASSWORD_HASH);
export const codeIsRequired = () => Boolean(process.env.ADMIN_TOTP_SECRET);

/**
 * The random token lives in the cookie; the database only sees this hash of it.
 * The password hash is part of it, so a new password ends every older session.
 */
const fingerprint = (token: string) => sha256(`${token}.${process.env.ADMIN_PASSWORD_HASH ?? ''}`);

export const isAdmin = cache(async (): Promise<boolean> => {
  const token = (await cookies()).get(COOKIE)?.value;
  if (!token || !passwordIsSet() || dbMode === 'readonly') return false;
  const db = await getDb();
  const rows = await db.q('select 1 from sessions where token_hash = $1 and expires_at > now()', [fingerprint(token)]);
  return rows.length === 1;
});

/** Call at the top of every admin page and every admin action. Layouts and the proxy are not a gate. */
export async function requireAdmin() {
  if (!(await isAdmin())) redirect('/admin/login');
}

export type SignInResult = { error: string } | undefined;

export async function signIn(password: string, code: string): Promise<SignInResult> {
  const ip = await clientIp();
  const gate = await allow('sign-in', ip, 5, 15 * 60);
  if (!gate.ok) return { error: `Too many tries. Wait ${Math.ceil(gate.wait / 60)} minutes and try again.` };

  const db = await getDb();
  const passwordOk = await verifyPassword(password, process.env.ADMIN_PASSWORD_HASH ?? '');
  let codeOk = true;
  if (codeIsRequired()) {
    const step = matchTotp(process.env.ADMIN_TOTP_SECRET!, code);
    // Burn the time step only when the password was right, and refuse a code that was used before.
    codeOk = step !== null && passwordOk && (
      await db.q(
        `insert into settings as s (key, value) values ('totp-step', to_jsonb($1::bigint))
         on conflict (key) do update set value = excluded.value
         where (s.value #>> '{}')::bigint < (excluded.value #>> '{}')::bigint returning 1`,
        [step],
      )
    ).length === 1;
  }
  const ok = passwordOk && codeOk;
  const agent = (await headers()).get('user-agent')?.slice(0, 200) ?? '';
  await db.q('insert into sign_ins (ok, ip, agent) values ($1, $2, $3)', [ok, ip, agent]);
  await db.q(`delete from sign_ins where at < now() - interval '30 days'`);
  if (!ok) return { error: 'That did not match. Check the password and the code, then try again.' };

  await clearThrottle('sign-in', ip);
  const token = newToken();
  await db.q('delete from sessions where expires_at < now()');
  await db.q(`insert into sessions (token_hash, expires_at) values ($1, now() + make_interval(days => $2))`, [fingerprint(token), DAYS]);
  (await cookies()).set(COOKIE, token, { ...FLAGS, maxAge: DAYS * 86_400 });
}

/** Ends the session in the database as well, so a copy of the cookie is worth nothing afterwards. */
export async function signOut() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token && dbMode !== 'readonly') await (await getDb()).q('delete from sessions where token_hash = $1', [fingerprint(token)]);
  jar.set(COOKIE, '', { ...FLAGS, maxAge: 0 });
}
