import { createDirections } from '../src/ai-service.js';

export default async function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return response.status(405).json({ error: '不支持此请求方式。' });
  }
  const result = await createDirections(request.body || {}, process.env, { headers: new Headers({ 'x-forwarded-for': request.headers['x-forwarded-for'] || '' }) });
  return response.status(result.status).json(result.body);
}
