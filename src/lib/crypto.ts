import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';

const derive = (password: string, salt: Buffer, N: number, r: number, p: number, length: number) =>
  new Promise<Buffer>((resolve, reject) =>
    scrypt(password.normalize('NFKC'), salt, length, { N, r, p, maxmem: 256 * N * r }, (error, key) =>
      error ? reject(error) : resolve(key),
    ),
  );

const N = 2 ** 16, R = 8, P = 1;

/** `scrypt:N:r:p:salt:key`. Colons, because `$` gets expanded inside .env files. */
export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const key = await derive(password, salt, N, R, P, 32);
  return ['scrypt', N, R, P, salt.toString('base64url'), key.toString('base64url')].join(':');
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [kind, n, r, p, salt, key] = stored.split(':');
  const valid = kind === 'scrypt' && n && r && p && salt && key;
  // Always do the slow work, so a missing or broken hash is not visible in the timing.
  const want = valid ? Buffer.from(key, 'base64url') : randomBytes(32);
  const got = await derive(
    password,
    valid ? Buffer.from(salt, 'base64url') : randomBytes(16),
    valid ? Number(n) : N, valid ? Number(r) : R, valid ? Number(p) : P,
    want.length,
  );
  return timingSafeEqual(got, want) && Boolean(valid);
}

export const newToken = () => randomBytes(32).toString('base64url');
export const sha256 = (value: string | Buffer) => createHash('sha256').update(value).digest('hex');

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32Decode(text: string): Buffer {
  let bits = 0, value = 0;
  const out: number[] = [];
  for (const char of text.toUpperCase().replace(/[^A-Z2-7]/g, '')) {
    value = ((value << 5) | ALPHABET.indexOf(char)) & 0xffff;
    bits += 5;
    if (bits >= 8) { bits -= 8; out.push((value >>> bits) & 255); }
  }
  return Buffer.from(out);
}

/** RFC 6238, SHA-1, 6 digits, 30-second steps: what every authenticator app speaks. */
export function totp(secret: string, step: number): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', base32Decode(secret)).update(counter).digest();
  const offset = mac[mac.length - 1]! & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, '0');
}

/** Returns the matching time step (so it can be burned after use), or null. */
export function matchTotp(secret: string, code: string, now = Date.now()): number | null {
  const given = Buffer.from(code.replace(/\s/g, ''));
  const current = Math.floor(now / 30_000);
  let match: number | null = null;
  for (const step of [current - 1, current, current + 1]) {
    const want = Buffer.from(totp(secret, step));
    if (given.length === want.length && timingSafeEqual(given, want)) match = step;
  }
  return match;
}
