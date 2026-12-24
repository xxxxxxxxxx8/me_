// A profile page. /v1 copies every field you send onto the account, /v2 copies the two it knows.
import http from 'node:http';

const user = { id: 41, name: 'visitor', city: 'Rabat', role: 'member', org: 7 };
const invoices = [{ id: 'INV-7001', customer: 'Atlas Travel', total: 18400 }, { id: 'INV-7002', customer: 'Bab Studio', total: 960 }];

http.createServer(async (req, res) => {
  const reply = (status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(JSON.stringify(body)); };
  let text = '';
  for await (const chunk of req) text += chunk;
  let body = {};
  try { body = JSON.parse(text || '{}'); } catch { return reply(400, { error: 'send JSON' }); }

  switch (`${req.method} ${req.url}`) {
    case 'GET /v1/me': case 'GET /v2/me': return reply(200, user);
    case 'PATCH /v1/me': return reply(200, Object.assign(user, body)); // whatever the visitor sends
    case 'PATCH /v2/me':
      for (const field of ['name', 'city']) if (typeof body[field] === 'string') user[field] = body[field];
      return reply(200, user);
    case 'GET /org/7/invoices': return user.role === 'admin' ? reply(200, invoices) : reply(403, { error: 'admins only' });
    case 'POST /reset': Object.assign(user, { name: 'visitor', city: 'Rabat', role: 'member', org: 7 }); return reply(200, user);
    default: return reply(404, { error: 'not found' });
  }
}).listen(4404, '0.0.0.0');
