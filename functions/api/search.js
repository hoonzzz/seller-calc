/**
 * Cloudflare Pages Edge Function: 네이버 데이터랩 30일 검색어 트렌드 조회 (/api/search)
 */
export async function onRequestGet(context) {
  const url = new URL(context.request.url);
  const query = (url.searchParams.get('q') || '').trim().slice(0, 60);

  if (!query) {
    return Response.json({ error: '검색어(q)가 필요합니다.' }, { status: 400 });
  }

  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const cacheKey = new Request(
    `${url.origin}/api/search?q=${encodeURIComponent(query.toLowerCase())}`,
    { method: 'GET' }
  );

  if (cache) {
    const cachedRes = await cache.match(cacheKey);
    if (cachedRes) return cachedRes;
  }

  const clientId = context.env?.NAVER_CLIENT_ID;
  const clientSecret = context.env?.NAVER_CLIENT_SECRET;

  const endDateObj = new Date();
  const startDateObj = new Date();
  startDateObj.setDate(startDateObj.getDate() - 30);

  const endDate = endDateObj.toISOString().split('T')[0];
  const startDate = startDateObj.toISOString().split('T')[0];

  if (!clientId || !clientSecret) {
    return Response.json({
      keyword: query,
      startDate,
      endDate,
      data: [],
    });
  }

  try {
    const apiUrl = 'https://naverapihub.apigw.ntruss.com/search-trend/v1/search';
    const requestBody = {
      startDate,
      endDate,
      timeUnit: 'date',
      keywordGroups: [
        {
          groupName: query,
          keywords: [query],
        },
      ],
    };

    const res = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'X-NCP-APIGW-API-KEY-ID': clientId,
        'X-NCP-APIGW-API-KEY': clientSecret,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(requestBody),
    });

    if (!res.ok) {
      return Response.json({ keyword: query, startDate, endDate, data: [] });
    }

    const result = await res.json();
    const trendData =
      result.results && result.results.length > 0
        ? result.results[0].data.map((item) => ({
            period: item.period,
            ratio: item.ratio,
          }))
        : [];

    const response = Response.json(
      {
        keyword: query,
        startDate,
        endDate,
        data: trendData,
      },
      {
        headers: {
          'Cache-Control': 'public, max-age=3600, s-maxage=86400',
        },
      }
    );

    if (cache && trendData.length > 0 && context.waitUntil) {
      context.waitUntil(cache.put(cacheKey, response.clone()));
    }

    return response;
  } catch (err) {
    console.error('[엣지 /api/search 오류]:', err);
    return Response.json({ keyword: query, startDate, endDate, data: [] });
  }
}
