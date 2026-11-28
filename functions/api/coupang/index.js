import {
  COUPANG_FALLBACK_LINK,
  getCoupangDeepLinkEdge,
} from '../../../cf-lib/coupang-edge.js';

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const keyword = (url.searchParams.get('keyword') || '').trim().slice(0, 60);

  if (!keyword) {
    return Response.json({
      url: COUPANG_FALLBACK_LINK,
      isDeepLink: false,
    });
  }

  // Cloudflare 글로벌 엣지 캐시 조회 (6시간 유지)
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(url.toString(), { method: 'GET' });
  if (cache) {
    const cachedRes = await cache.match(cacheKey);
    if (cachedRes) return cachedRes;
  }

  const deepLink = await getCoupangDeepLinkEdge(keyword, context.env);
  const payload = deepLink
    ? { url: deepLink, isDeepLink: true }
    : { url: COUPANG_FALLBACK_LINK, isDeepLink: false };

  const response = Response.json(payload, {
    headers: deepLink
      ? { 'Cache-Control': 'public, max-age=3600, s-maxage=21600' }
      : { 'Cache-Control': 'no-store' },
  });

  if (cache && deepLink && context.waitUntil) {
    context.waitUntil(cache.put(cacheKey, response.clone()));
  }

  return response;
}
