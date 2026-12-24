import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import test from 'node:test';
import { base32Decode, hashPassword, matchTotp, totp, verifyPassword } from '../src/lib/crypto.ts';

test('passwords: the right one passes, everything else fails', async () => {
  const hash = await hashPassword('correct horse battery');
  assert.equal(await verifyPassword('correct horse battery', hash), true);
  assert.equal(await verifyPassword('correct horse batterY', hash), false);
  assert.equal(await verifyPassword('', hash), false);
});

test('passwords: a missing or broken hash never lets anyone in', async () => {
  for (const broken of ['', 'scrypt', 'scrypt:65536:8:1::', 'scrypt:65536:8:1:AAAA:', 'plain:x']) {
    assert.equal(await verifyPassword('anything', broken), false, broken);
    assert.equal(await verifyPassword('', broken), false, broken);
  }
});

test('the password script prints a hash the site accepts', async () => {
  const out = execFileSync(process.execPath, ['scripts/admin-password.mjs'], { input: 'twelve chars or more\n' }).toString();
  const hash = /^ADMIN_PASSWORD_HASH=(.+)$/m.exec(out)![1]!;
  assert.equal(await verifyPassword('twelve chars or more', hash), true);
  assert.equal(base32Decode(/^ADMIN_TOTP_SECRET=(.+)$/m.exec(out)![1]!).length, 20);
  assert.ok(!out.includes('twelve chars or more'), 'the password must not be printed');
});

test('codes match the RFC 6238 test vectors', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // "12345678901234567890"
  // The RFC lists 8 digits; authenticator apps show the last 6.
  for (const [seconds, code] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [2000000000, '279037']] as const) {
    assert.equal(totp(secret, Math.floor(seconds / 30)), code);
  }
});

test('codes: one step of clock drift is fine, two are not', () => {
  const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ', now = 1_800_000_000_000, step = now / 30_000;
  assert.equal(matchTotp(secret, totp(secret, step), now), step);
  assert.equal(matchTotp(secret, totp(secret, step - 1), now), step - 1);
  assert.equal(matchTotp(secret, totp(secret, step + 1), now), step + 1);
  assert.equal(matchTotp(secret, totp(secret, step - 2), now), null);
  assert.equal(matchTotp(secret, '', now), null);
});
