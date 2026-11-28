import {
  COUPANG_FALLBACK_LINK,
  getCoupangDeepLinkEdge,
  sanitizeSubId,
} from '../../../cf-lib/coupang-edge.js';

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const keyword = (url.searchParams.get('keyword') || '').trim().slice(0, 60);
  const subId = sanitizeSubId(url.searchParams.get('subId') || 'calc_result');

  if (!keyword) {
    return Response.json({
      url: COUPANG_FALLBACK_LINK,
      isDeepLink: false,
    });
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(
    `${url.origin}/api/coupang?keyword=${encodeURIComponent(keyword.toLowerCase())}&subId=${subId}`,
    { method: 'GET' }
  );
  if (cache) {
    const cachedRes = await cache.match(cacheKey);
    if (cachedRes) return cachedRes;
  }

  const deepLink = await getCoupangDeepLinkEdge(keyword, context.env, subId);
  const payload = deepLink
    ? { url: deepLink, isDeepLink: true, subId }
    : { url: COUPANG_FALLBACK_LINK, isDeepLink: false, subId };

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
