import {
  COUPANG_FALLBACK_LINK,
  getCoupangDeepLinkEdge,
  searchCoupangProductsEdge,
  sanitizeSubId,
} from '../../../cf-lib/coupang-edge.js';

export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const rawKeyword = url.searchParams.get('keyword') || '';
  const rawLimit = Number(url.searchParams.get('limit') || '4');
  const subId = sanitizeSubId(url.searchParams.get('subId') || 'seller_calc');

  const keyword = rawKeyword.trim().slice(0, 60);
  const limit = Number.isFinite(rawLimit) ? Math.min(8, Math.max(1, Math.floor(rawLimit))) : 4;

  if (!keyword) {
    return Response.json(
      { error: '검색어(keyword)가 필요합니다.', products: [], searchUrl: COUPANG_FALLBACK_LINK },
      { status: 400 }
    );
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const normalizedCacheUrl = `${url.origin}/api/coupang/search?keyword=${encodeURIComponent(
    keyword.toLowerCase()
  )}&limit=${limit}&subId=${subId}`;
  const cacheKey = new Request(normalizedCacheUrl, { method: 'GET' });

  if (cache) {
    const cachedRes = await cache.match(cacheKey);
    if (cachedRes) return cachedRes;
  }

  try {
    const [products, deepSearchUrl] = await Promise.all([
      searchCoupangProductsEdge(keyword, limit, context.env, subId),
      getCoupangDeepLinkEdge(keyword, context.env, subId),
    ]);

    const searchUrl = deepSearchUrl || COUPANG_FALLBACK_LINK;

    let summary = null;
    if (products.length > 0) {
      const prices = products.map((p) => p.productPrice);
      const minPrice = Math.min(...prices);
      const maxPrice = Math.max(...prices);
      const avgPrice = Math.round(prices.reduce((sum, p) => sum + p, 0) / prices.length);
      const rocketCount = products.filter((p) => p.isRocket).length;
      const rocketRatio = Math.round((rocketCount / products.length) * 100);

      summary = {
        count: products.length,
        minPrice,
        avgPrice,
        maxPrice,
        rocketCount,
        rocketRatio,
      };
    }

    const headers =
      products.length > 0
        ? { 'Cache-Control': 'public, max-age=1800, s-maxage=21600' }
        : { 'Cache-Control': 'no-store' };

    const response = Response.json(
      {
        keyword,
        subId,
        products,
        summary,
        searchUrl,
      },
      { headers }
    );

    if (cache && products.length > 0 && context.waitUntil) {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }

    return response;
  } catch (err) {
    console.error('[엣지 /api/coupang/search 오류]:', err);
    return Response.json({
      keyword,
      subId,
      products: [],
      summary: null,
      searchUrl: COUPANG_FALLBACK_LINK,
    });
  }
}
