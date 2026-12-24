// api.shop.localhost holds the session. evil.localhost is another site. blog.shop.localhost is a sibling.
import https from 'node:https'; import fs from 'node:fs';
const cors = {
  'reflect+creds': (o) => ({ 'access-control-allow-origin': o, 'access-control-allow-credentials': 'true' }),
  'reflect':       (o) => ({ 'access-control-allow-origin': o }),
  'star+creds':    ()  => ({ 'access-control-allow-origin': '*', 'access-control-allow-credentials': 'true' }),
  'star':          ()  => ({ 'access-control-allow-origin': '*' }),
  'null+creds':    (o) => (o === 'null' ? { 'access-control-allow-origin': 'null', 'access-control-allow-credentials': 'true' } : {}),
};
https.createServer({ key: fs.readFileSync('k.pem'), cert: fs.readFileSync('c.pem') }, (req, res) => {
  const host = req.headers.host.split(':')[0];
  const url = new URL(req.url, 'http://x');
  if (host === 'api.shop.localhost' && url.pathname === '/login') {
    const ss = url.searchParams.get('ss');
    res.setHeader('set-cookie', `session=victim; Path=/; HttpOnly; SameSite=${ss}${ss === 'None' ? '; Secure' : ''}`);
    return res.end('logged in ' + ss);
  }
  if (host === 'api.shop.localhost' && url.pathname === '/me') {
    const known = /session=victim/.test(req.headers.cookie || '');
    res.writeHead(200, { 'content-type': 'application/json', ...cors[url.searchParams.get('mode')]?.(req.headers.origin ?? 'none') });
    return res.end(JSON.stringify(known ? { user: 'victim', apiKey: 'sk_live_9f2' } : { user: null }));
  }
  res.setHeader('content-type', 'text/html'); res.end('<!doctype html><title>' + host + '</title>');
}).listen(18300, '127.0.0.1');
