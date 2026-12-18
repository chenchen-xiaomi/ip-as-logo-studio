import { getApiStatus } from '../../src/ai-service.js';

export function onRequest(context) {
  if (context.request.method !== 'GET') {
    return new Response(JSON.stringify({ error: '不支持此请求方式。' }), {
      status: 405,
      headers: { 'content-type': 'application/json; charset=utf-8', allow: 'GET', 'cache-control': 'no-store' }
    });
  }
  return new Response(JSON.stringify(getApiStatus(context.env)), {
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}
