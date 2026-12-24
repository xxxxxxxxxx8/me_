// An order list you can sort. /v1 pastes the column name into the query, /v2 picks it from a list.
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { randomBytes } from 'node:crypto';

const db = new DatabaseSync(':memory:');
db.exec(`create table orders (id integer primary key, customer text, item text, total int);
  insert into orders (customer, item, total) values ('visitor', 'Lamp', 40), ('visitor', 'Desk', 120), ('visitor', 'Chair', 75), ('someone else', 'Safe', 900);
  create table resets (email text, token text);`);
db.prepare('insert into resets values (?, ?)').run('admin@shop.test', randomBytes(8).toString('hex'));

const list = (order) => db.prepare(`select id, item, total from orders where customer = ? order by ${order}`).all('visitor');
const COLUMNS = { newest: 'id desc', total: 'total', item: 'item' };

const routes = {
  '/v1/orders': (reply, sort) => reply(200, list(sort)),
  '/v2/orders': (reply, sort) => {
    if (!Object.hasOwn(COLUMNS, sort)) return reply(422, { error: 'unknown sort' });
    return reply(200, list(COLUMNS[sort]));
  },
  '/check': (reply, _, token) => reply(200, { right: db.prepare('select 1 from resets where token = ?').get(token) !== undefined }),
};

http.createServer((req, res) => {
  const reply = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  const { pathname, searchParams } = new URL(req.url, 'http://lab');
  if (!Object.hasOwn(routes, pathname)) return reply(404, { error: 'not found' });
  try { routes[pathname](reply, searchParams.get('sort') ?? 'total', searchParams.get('token') ?? ''); } catch { reply(500, { error: 'internal error' }); }
}).listen(4403, '0.0.0.0');
