const MODEL = "gpt-image-2";
const MAX_PROMPT_LENGTH = 12_000;
const MAX_BODY_BYTES = 32_000;

function json(status, payload, extraHeaders = {}) {
  return new Response(JSON.stringify(payload), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extraHeaders,
    },
  });
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") {
    return json(405, { error: "不支持此请求方式。" }, { allow: "POST" });
  }

  const declaredSize = Number(request.headers.get("content-length") || 0);
  if (declaredSize > MAX_BODY_BYTES) {
    return json(413, { error: "请求内容过大，请缩短品牌描述后重试。" });
  }

  let body;
  try {
    const raw = await request.text();
    if (new TextEncoder().encode(raw).byteLength > MAX_BODY_BYTES) {
      return json(413, { error: "请求内容过大，请缩短品牌描述后重试。" });
    }
    body = JSON.parse(raw || "{}");
  } catch {
    return json(400, { error: "无法读取请求内容。" });
  }

  const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
  if (!prompt || prompt.length > MAX_PROMPT_LENGTH) {
    return json(400, { error: "图片描述不能为空，且不能超过 12,000 个字符。" });
  }

  const apiKey = request.headers.get("x-openai-api-key");
  if (!apiKey?.trim()) {
    return json(401, { error: "请先在工作室设置中填写自己的 OpenAI API Key。" });
  }

  const model = env.OPENAI_IMAGE_MODEL || MODEL;
  let upstream;
  try {
    upstream = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${apiKey.trim()}`,
      },
      body: JSON.stringify({ model, prompt, size: "1024x1024", n: 1 }),
      signal: AbortSignal.timeout(55_000),
    });
  } catch (error) {
    const message = error.name === "TimeoutError"
      ? "图片生成超时，请稍后重新发起。"
      : "无法连接图片服务，请检查网络后重试。";
    return json(502, { error: message });
  }

  const result = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    const message = typeof result?.error?.message === "string" && result.error.message.length < 500
      ? result.error.message
      : "图片服务暂时无法完成请求。";
    return json(upstream.status === 401 ? 401 : 502, { error: message });
  }

  const image = result?.data?.[0]?.b64_json;
  if (typeof image !== "string") {
    return json(502, { error: "图片服务没有返回图像，请检查模型是否支持图片生成。" });
  }
  return json(200, { image: `data:image/png;base64,${image}`, model });
}
