#!/usr/bin/env node
// Looks for identity words in everything that could leave this computer: the files git would take
// and their names, the last build, the commits, and the identity the next commit would carry.
// The words are in .opsec-terms, one per line, and git ignores that file.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { findLeaks } from '../src/lib/opsec.ts';

const LIST = '.opsec-terms';
if (!existsSync(LIST)) {
  console.error(`There is no ${LIST} file, so there is nothing to look for.\nMake one with your name, your email, account names and program names, one per line.`);
  process.exit(1);
}
const words = readFileSync(LIST, 'utf8').split('\n').map((w) => w.trim()).filter((w) => w && !w.startsWith('#'));
if (!words.length) { console.error(`${LIST} is empty.`); process.exit(1); }

const git = (...args) => { try { return execFileSync('git', args, { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] }); } catch { return ''; } };
const found = [], notes = [];
const look = (where, text) => { for (const l of findLeaks({ [where]: text }, words)) found.push(`${where}:${l.line}  "${l.word}" in: ${l.excerpt.replace(/[^\x20-\x7e]+/g, ' ').slice(0, 90)}`); };

/** Pictures are searched as raw data, so names in their metadata are found too. */
const read = (file) => { const data = readFileSync(file); return data.includes(0) ? data.toString('latin1') : data.toString('utf8'); };

const files = git('ls-files', '-co', '--exclude-standard', '-z').split('\0').filter((f) => f && existsSync(f));
for (const file of files) { look('file name', file); look(file, read(file)); }

let built = 0;
for (const dir of ['.next/static', '.next/server']) {
  if (!existsSync(dir)) continue;
  for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
    if (!entry.isFile() || entry.name.endsWith('.map')) continue;
    const file = path.join(entry.parentPath, entry.name);
    look(file, read(file));
    built++;
  }
}

const NOREPLY = /@users\.noreply\.github\.com$/;
const people = new Set();
for (const record of git('log', '--all', '--format=%h%x00%an%x00%ae%x00%cn%x00%ce%x00%B%x01').split('\x01')) {
  const [hash, author, authorMail, committer, committerMail, message] = record.trim().split('\0');
  if (!hash) continue;
  look(`commit ${hash}`, message ?? '');
  for (const [name, mail] of [[author, authorMail], [committer, committerMail]]) people.add(`${name}\0${mail}`);
}
const next = /^(.*) <(.*)> /.exec(git('var', 'GIT_AUTHOR_IDENT'));
if (next) people.add(`${next[1]}\0${next[2]}`);
for (const person of people) {
  const [name, mail] = person.split('\0');
  look('commit author', name);
  if (!NOREPLY.test(mail)) look('commit email', mail);
  else if (findLeaks({ mail }, words).length) notes.push('Commit emails hold your GitHub account name. That is fine while the repository is private.');
}

console.log(`Looked for ${words.length} words in ${files.length} files, ${built} build files and the commits.`);
for (const note of new Set(notes)) console.log(`Note: ${note}`);
if (found.length) {
  console.error(`\nFound ${found.length}:\n${[...new Set(found)].slice(0, 40).map((f) => `  ${f}`).join('\n')}`);
  process.exit(1);
}
console.log('Nothing found.');
