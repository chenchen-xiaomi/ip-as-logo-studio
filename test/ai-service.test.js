import test from 'node:test';
import assert from 'node:assert/strict';
import { createDirections, createImage, getApiStatus } from '../src/ai-service.js';

test('reports only models backed by configured provider keys', () => {
  const status = getApiStatus({ SENSENOVA_API_KEY: 'sense-test' });
  assert.equal(status.textModels.find((model) => model.id === 'sensenova-6.8-flash-lite').ready, true);
  assert.equal(status.textModels.find((model) => model.id === 'agnes-2.5-flash').ready, false);
  assert.equal(status.imageModels.find((model) => model.id === 'sensenova-u1.6-lite').ready, true);
  assert.equal(status.imageModels.find((model) => model.id === 'agnes-image-2.0-flash').ready, false);
});

test('routes a selected Agnes image model through its server-side secret', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ output_format: 'png', data: [{ b64_json: 'aGVsbG8=' }] }), { status: 200 });
  };
  try {
    const result = await createImage({ model: 'agnes-image-2.0-flash', prompt: 'A simple mascot' }, { AGNES_API_KEY: 'agnes-test' });
    assert.equal(result.status, 200);
    assert.equal(result.body.model, 'agnes-image-2.0-flash');
    assert.equal(result.body.image, 'data:image/png;base64,aGVsbG8=');
    assert.equal(captured.url, 'https://apihub.agnes-ai.com/v1/images/generations');
    assert.equal(captured.options.headers.authorization, 'Bearer agnes-test');
    assert.equal(JSON.parse(captured.options.body).return_base64, true);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('uses the selected text model and normalizes its three directions', async () => {
  const originalFetch = globalThis.fetch;
  let captured;
  globalThis.fetch = async (url, options) => {
    captured = { url, options };
    return new Response(JSON.stringify({ choices: [{ message: { content: JSON.stringify({ directions: [
      { subject: '小熊', title: '软团子', promise: '温柔陪伴', colors: ['#112233', '#445566'] },
      { subject: '海獭', title: '招牌脸颊', colors: ['#223344', '#556677'] },
      { subject: '兔子', title: '侧探伙伴', colors: ['#334455', '#667788'] }
    ] }) } }] }), { status: 200 });
  };
  try {
    const result = await createDirections({
      model: 'sensenova-6.8-flash-lite',
      brief: { productName: '静心', productDesc: '帮助自由职业者专注', audience: '远程工作者', personality: '平静可靠', backgroundId: 'mist' }
    }, { SENSENOVA_API_KEY: 'sense-test' });
    assert.equal(result.status, 200);
    assert.equal(result.body.directions.length, 3);
    assert.equal(result.body.directions[0].background.name, '雾蓝');
    assert.equal(captured.url, 'https://token.sensenova.cn/v1/chat/completions');
    assert.equal(JSON.parse(captured.options.body).model, 'sensenova-6.8-flash-lite');
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test('rejects unlisted image models before making an upstream request', async () => {
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async () => { throw new Error('must not call upstream'); };
  try {
    const result = await createImage({ model: 'https://attacker.example/model', prompt: 'test' }, { AGNES_API_KEY: 'agnes-test' });
    assert.equal(result.status, 400);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
