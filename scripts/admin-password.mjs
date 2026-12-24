#!/usr/bin/env node
// Sets the dashboard password. Typed in a terminal, it is saved in .env.local for this computer.
// The password itself is never printed, stored or sent anywhere, only its hash.
import { randomBytes, scryptSync } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createInterface } from 'node:readline';
import { fileURLToPath } from 'node:url';

const ENV = fileURLToPath(new URL('../.env.local', import.meta.url));
const terminal = process.stdin.isTTY;

const piped = async () => {
  let text = '';
  for await (const part of process.stdin) text += part;
  return text.split('\n')[0];
};
const ask = (question, hidden = false) => new Promise((resolve) => {
  process.stdout.write(question);
  const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
  if (hidden) rl._writeToOutput = () => {}; // keep the typing off the screen
  rl.on('SIGINT', () => { console.log('\nNothing was changed.'); process.exit(130); });
  rl.question('', (answer) => { rl.close(); if (hidden) process.stdout.write('\n'); resolve(answer); });
});
const stop = (why) => { console.error(why); process.exit(1); };

const password = terminal ? await ask('Choose a dashboard password (typing stays hidden): ', true) : await piped();
if (password.length < 12) stop('Use at least 12 characters. A few random words work well.');
if (terminal && (await ask('Type it once more: ', true)) !== password) stop('The two did not match. Nothing was changed.');
const code = !terminal || /^y/i.test(await ask('Also ask for a code from an authenticator app? Good for the real site. (y/N) '));

const [N, r, p] = [2 ** 16, 8, 1];
const salt = randomBytes(16);
const key = scryptSync(password.normalize('NFKC'), salt, 32, { N, r, p, maxmem: 256 * N * r });
const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const values = {
  ADMIN_PASSWORD_HASH: ['scrypt', N, r, p, salt.toString('base64url'), key.toString('base64url')].join(':'),
  ...(code ? { ADMIN_TOTP_SECRET: [...randomBytes(32)].map((b) => alphabet[b & 31]).join('') } : {}),
};
const lines = Object.entries(values).map(([name, value]) => `${name}=${value}`);

if (terminal) {
  const old = existsSync(ENV) ? readFileSync(ENV, 'utf8').split('\n') : [];
  const kept = old.filter((line) => !/^\s*(?:export\s+)?ADMIN_(?:PASSWORD_HASH|TOTP_SECRET)\s*=/.test(line)).join('\n').trimEnd();
  writeFileSync(ENV, `${kept ? `${kept}\n` : ''}${lines.join('\n')}\n`, { mode: 0o600 });
  console.log('\nSaved in .env.local. Restart the site, then sign in at /admin.');
}
console.log(`
For Vercel, add ${code ? 'these' : 'this'} under Settings > Environment Variables and redeploy:

${lines.join('\n')}
`);
if (code) console.log('In your authenticator app, choose "enter a setup key", type the value of\nADMIN_TOTP_SECRET, and pick "time based".\n');
