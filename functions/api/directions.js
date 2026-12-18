import { createDirections } from '../../src/ai-service.js';

export async function onRequest(context) {
  if (context.request.method !== 'POST') {
    return new Response(JSON.stringify({ error: '不支持此请求方式。' }), {
      status: 405,
      headers: { 'content-type': 'application/json; charset=utf-8', allow: 'POST', 'cache-control': 'no-store' }
    });
  }
  if (Number(context.request.headers.get('content-length') || 0) > 32_000) {
    return new Response(JSON.stringify({ error: '请求内容过大，请缩短产品介绍后重试。' }), { status: 413, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  let body;
  try {
    const raw = await context.request.text();
    if (new TextEncoder().encode(raw).byteLength > 32_000) throw new Error('too-large');
    body = JSON.parse(raw || '{}');
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message === 'too-large' ? '请求内容过大，请缩短产品介绍后重试。' : '无法读取请求内容。' }), { status: error.message === 'too-large' ? 413 : 400, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
  }
  const result = await createDirections(body, context.env, context.request);
  return new Response(JSON.stringify(result.body), {
    status: result.status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}
