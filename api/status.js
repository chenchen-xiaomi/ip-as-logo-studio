import { getApiStatus } from '../src/ai-service.js';

export default function handler(request, response) {
  response.setHeader('Cache-Control', 'no-store');
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET');
    return response.status(405).json({ error: '不支持此请求方式。' });
  }
  return response.status(200).json(getApiStatus(process.env));
}
