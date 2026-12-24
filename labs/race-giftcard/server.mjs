// A wallet and one gift card. /v1 looks first and writes later, /v2 does both in one step.
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';

const db = new DatabaseSync(':memory:');
db.exec(`create table cards (code text primary key, amount int, used int default 0); create table wallet (balance int);`);
const reset = () => db.exec(`delete from cards; insert into cards (code, amount) values ('WINTER-50', 50); delete from wallet; insert into wallet values (0);`);
reset();

const writeAuditLog = () => new Promise((done) => setTimeout(done, 40)); // stands in for a call to another service
const balance = () => db.prepare('select balance from wallet').get().balance;
const pay = (amount) => db.prepare('update wallet set balance = balance + ?').run(amount);
const gone = [409, { error: 'this card was already used' }];

const redeem = {
  '/v1/redeem': async (code) => {
    const card = db.prepare('select * from cards where code = ?').get(code);
    if (!card || card.used) return gone;
    await writeAuditLog();                                  // everyone who got this far is waiting here
    pay(card.amount);
    db.prepare('update cards set used = 1 where code = ?').run(code);
    return [200, { added: card.amount, balance: balance() }];
  },
  '/v2/redeem': async (code) => {
    const card = db.prepare('update cards set used = 1 where code = ? and used = 0 returning amount').get(code); // one winner
    if (!card) return gone;
    await writeAuditLog();
    pay(card.amount);
    return [200, { added: card.amount, balance: balance() }];
  },
};

http.createServer(async (req, res) => {
  const reply = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  let text = '';
  for await (const chunk of req) text += chunk;
  if (req.url === '/wallet') return reply(200, { balance: balance() });
  if (req.url === '/reset') { reset(); return reply(200, { balance: 0 }); }
  if (req.method !== 'POST' || !redeem[req.url]) return reply(404, { error: 'not found' });
  try { reply(...(await redeem[req.url](JSON.parse(text).code))); } catch { reply(400, { error: 'send JSON' }); }
}).listen(4406, '0.0.0.0');
