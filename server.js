import { createServer } from 'node:http';
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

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
const model = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2';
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

async function generateImage(req, res) {
  let body;
  try {
    body = await readJson(req);
  } catch (error) {
    return sendJson(res, 400, { error: error.message || '无法读取请求内容。' });
  }

  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt || prompt.length > 12_000) {
    return sendJson(res, 400, { error: '图片描述不能为空，且不能超过 12,000 个字符。' });
  }

  const keyFromEnvironment = process.env.OPENAI_API_KEY;
  const keyFromSession = req.headers['x-openai-api-key'];
  const apiKey = typeof keyFromSession === 'string' && keyFromSession.trim() ? keyFromSession.trim() : keyFromEnvironment;
  if (!apiKey) return sendJson(res, 503, { error: '还没有配置图片引擎。请在设置中添加 API Key，或为服务设置 OPENAI_API_KEY。' });

  let upstream;
  try {
    upstream = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${apiKey}` },
      body: JSON.stringify({
        model,
        prompt,
        size: '1024x1024',
        ...(model.startsWith('gpt-image-') ? { quality: 'high' } : {}),
        n: 1,
        ...(model.startsWith('gpt-image-') ? {} : { response_format: 'b64_json' })
      }),
      signal: AbortSignal.timeout(180_000)
    });
  } catch (error) {
    const message = error.name === 'TimeoutError' ? '图片生成超时，请稍后再发起一次新生成。' : '无法连接图片服务，请检查网络后再试。';
    return sendJson(res, 502, { error: message });
  }

  const result = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const apiMessage = result?.error?.message;
    const safeMessage = typeof apiMessage === 'string' && apiMessage.length < 500 ? apiMessage : '图片服务暂时无法完成请求。';
    return sendJson(res, upstream.status === 401 ? 401 : 502, { error: safeMessage });
  }

  const remoteImage = result?.data?.[0]?.url;
  if (typeof remoteImage === 'string' && remoteImage.startsWith('http')) return sendJson(res, 200, { image: remoteImage, model });
  const image = result?.data?.[0]?.b64_json;
  if (typeof image !== 'string' || (!image.startsWith('iVBOR') && !image.startsWith('/9j/') && !image.startsWith('UklGR'))) {
    return sendJson(res, 502, { error: '图片服务没有返回可读取的图像，请检查模型是否支持方图输出。' });
  }
  const mime = image.startsWith('iVBOR') ? 'image/png' : image.startsWith('UklGR') ? 'image/webp' : 'image/jpeg';
  return sendJson(res, 200, { image: `data:${mime};base64,${image}`, model });
}

const server = createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  if (req.method === 'GET' && url.pathname === '/api/status') {
    return sendJson(res, 200, { configured: Boolean(process.env.OPENAI_API_KEY), model });
  }
  if (req.method === 'POST' && url.pathname === '/api/generate') {
    return generateImage(req, res);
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
  console.log(`IP as Logo Studio is ready at http://localhost:${port}`);
});
