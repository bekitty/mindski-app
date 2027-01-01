// 统计数据的中转，跑在 EdgeOne 边缘函数上，地址 /api/m/*。
// 国内直接连 PostHog 不稳，所以浏览器只连 mindski.pro，由这里转给 PostHog。只转固定的几个地址，不能拿来访问别的网站
const DATA = 'https://us.i.posthog.com', FILES = 'https://us-assets.i.posthog.com', BASE = '/api/m';
const fileOk = /^\/(static|array)\/[\w./-]+$/, dataOk = /^\/(e|batch|flags|i\/v\d\/[\w/]+)\/?$/;

export async function onRequest({ request }) {
  const url = new URL(request.url), path = url.pathname.slice(BASE.length), file = fileOk.test(path) && !path.includes('..');
  if (!file && !dataOk.test(path) || !(request.method === 'GET' || request.method === 'POST' && !file)) return new Response(null, { status: 404 });
  if (request.headers.get('sec-fetch-site') === 'cross-site') return new Response(null, { status: 403 });
  const headers = new Headers(); for (const h of ['content-type', 'content-encoding', 'user-agent', 'accept-language']) { const v = request.headers.get(h); if (v) headers.set(h, v); }
  if (request.eo?.clientIp) headers.set('x-forwarded-for', request.eo.clientIp); // 只用来算出国家和城市
  try {
    const r = await fetch((file ? FILES : DATA) + path + url.search, { method: request.method, headers, body: request.method === 'POST' ? await request.arrayBuffer() : undefined });
    const out = new Headers(); for (const h of ['content-type', 'retry-after']) { const v = r.headers.get(h); if (v) out.set(h, v); }
    out.set('cache-control', file && r.ok ? r.headers.get('cache-control') || 'public, max-age=300' : 'no-store');
    return new Response(r.body, { status: r.status, headers: out });
  } catch (e) { console.error('stats', e?.message); return new Response(null, { status: 502 }); }
}
