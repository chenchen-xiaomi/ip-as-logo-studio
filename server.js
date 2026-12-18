import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createDirections, createImage, getApiStatus } from './src/ai-service.js';

const root = fileURLToPath(new URL('.', import.meta.url));
const envFile = resolve(root, '.env');
if (existsSync(envFile)) {
  for (const line of readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (match && !process.env[match[1]]) process.env[match[1]] = match[2].replace(/^['"]|['"]$/g, '');
  }
}
const publicRoot = resolve(root, 'public');
const port = Number(process.env.PORT || 4321);
const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon'
};

function sendJson(res, status, payload) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(payload));
}

async function readJson(req) {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 32_000) throw new Error('请求内容过大，请缩短品牌描述后重试。');
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/status') {
    return sendJson(res, 200, getApiStatus(process.env));
  }
  if (req.method === 'POST' && ['/api/directions', '/api/generate'].includes(url.pathname)) {
    let body;
    try { body = await readJson(req); } catch (error) { return sendJson(res, 400, { error: error.message || '无法读取请求内容。' }); }
    const requestContext = { headers: new Headers({ 'x-forwarded-for': req.socket.remoteAddress || '' }) };
    const result = url.pathname === '/api/directions'
      ? await createDirections(body, process.env, requestContext)
      : await createImage(body, process.env, requestContext);
    return sendJson(res, result.status, result.body);
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    return sendJson(res, 405, { error: '不支持此请求方式。' });
  }

  const requested = decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname);
  const file = resolve(publicRoot, `.${requested}`);
  if (file !== publicRoot && !file.startsWith(publicRoot + sep)) {
    res.writeHead(403).end('Forbidden');
    return;
  }
  if (!existsSync(file) || !statSync(file).isFile()) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Not found');
    return;
  }
  res.writeHead(200, { 'content-type': mimeTypes[extname(file)] || 'application/octet-stream', 'cache-control': 'no-cache' });
  if (req.method === 'HEAD') return res.end();
  createReadStream(file).pipe(res);
});

server.listen(port, '::', () => {
  console.log(`Logo Design Studio is ready at http://localhost:${port}`);
});
