// A shop that packs a month of orders into an archive. /v1 is broken, /v2 is the same feature done right.
import http from 'node:http';
import { exec, execFile } from 'node:child_process';
import { mkdtempSync, mkdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const dir = mkdtempSync(path.join(tmpdir(), 'reports-'));
for (const month of ['2026-10', '2026-11']) { mkdirSync(path.join(dir, month)); writeFileSync(path.join(dir, month, 'orders.csv'), 'id,total\n1,40\n'); }

const wrong = [422, { error: 'month must look like 2026-11' }];
const done = (month, reply) => (_, stdout, stderr) => reply(200, { month, log: (stdout + stderr).trim().split('\n') });

const routes = {
  'POST /v1/export': ({ month }, reply) => {
    if (!/^\d{4}-\d{2}/.test(month)) return reply(...wrong); // checks how it starts, not how it ends
    exec(`tar -czvf export.tgz ${month}`, { cwd: dir }, done(month, reply));
  },
  'POST /v2/export': ({ month }, reply) => {
    if (!/^\d{4}-\d{2}$/.test(month)) return reply(...wrong);
    execFile('tar', ['-czvf', 'export.tgz', '--', month], { cwd: dir }, done(month, reply)); // no shell at all
  },
};

http.createServer(async (req, res) => {
  const reply = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  const route = routes[`${req.method} ${req.url}`];
  if (!route) return reply(404, { error: 'not found' });
  let text = '';
  for await (const chunk of req) text += chunk;
  try { route(JSON.parse(text), reply); } catch { reply(400, { error: 'send JSON' }); }
}).listen(4401, '0.0.0.0');
