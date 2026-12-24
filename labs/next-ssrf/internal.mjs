// Stands in for a service that only the server itself can reach.
import http from 'node:http';
http.createServer((req, res) => {
  console.log(`[internal] ${req.method} ${req.url} host=${req.headers.host}`);
  res.writeHead(200, { 'content-type': 'text/plain', 'x-service': 'internal' });
  res.end('internal config: db_password=lab-only\n');
}).listen(9911, '127.0.0.1');
