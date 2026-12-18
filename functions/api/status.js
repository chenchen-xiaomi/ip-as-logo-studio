const MODEL = "gpt-image-2";

export function onRequest(context) {
  if (context.request.method !== "GET") {
    return new Response(JSON.stringify({ error: "不支持此请求方式。" }), {
      status: 405,
      headers: { "content-type": "application/json; charset=utf-8", allow: "GET", "cache-control": "no-store" },
    });
  }
  const model = context.env.OPENAI_IMAGE_MODEL || MODEL;
  return new Response(JSON.stringify({ configured: false, model }), {
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}
