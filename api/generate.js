const MAX_PROMPT_LENGTH = 12_000;
const MAX_BODY_BYTES = 32_000;

function reply(response, status, payload) {
  response.setHeader('Cache-Control', 'no-store');
  response.status(status).json(payload);
}

export default async function handler(request, response) {
  if (request.method !== 'POST') {
    response.setHeader('Allow', 'POST');
    return reply(response, 405, { error: '不支持此请求方式。' });
  }
  const body = request.body;
  const prompt = typeof body?.prompt === 'string' ? body.prompt.trim() : '';
  if (Buffer.byteLength(JSON.stringify(body || {}), 'utf8') > MAX_BODY_BYTES) {
    return reply(response, 413, { error: '请求内容过大，请缩短品牌描述后重试。' });
  }
  if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
    return reply(response, 400, { error: '图片描述不能为空，且不能超过 12,000 个字符。' });
  }
  const apiKey = request.headers['x-openai-api-key'];
  if (typeof apiKey !== 'string' || !apiKey.trim()) {
    return reply(response, 401, { error: '请先在工作室设置中填写自己的 OpenAI API Key。' });
  }
  const model = process.env.OPENAI_IMAGE_MODEL || 'gpt-image-2';
  let upstream;
  try {
    upstream = await fetch('https://api.openai.com/v1/images/generations', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + apiKey.trim() },
      body: JSON.stringify({ model, prompt, size: '1024x1024', n: 1 }),
      signal: AbortSignal.timeout(55_000)
    });
  } catch (error) {
    const message = error.name === 'TimeoutError' ? '图片生成超时，请稍后重新发起。' : '无法连接图片服务，请检查网络后重试。';
    return reply(response, 502, { error: message });
  }
  const result = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const message = typeof result?.error?.message === 'string' && result.error.message.length < 500 ? result.error.message : '图片服务暂时无法完成请求。';
    return reply(response, upstream.status === 401 ? 401 : 502, { error: message });
  }
  const image = result?.data?.[0]?.b64_json;
  if (typeof image !== 'string') return reply(response, 502, { error: '图片服务没有返回图像，请检查模型是否支持图片生成。' });
  return reply(response, 200, { image: 'data:image/png;base64,' + image, model });
}
