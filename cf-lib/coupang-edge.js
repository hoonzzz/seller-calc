/**
 * Cloudflare Pages Edge Functions 전용 쿠팡 파트너스 오픈 API 유틸리티
 * Node.js 전용 모듈(crypto) 없이 웹 표준 Web Crypto API(crypto.subtle)만 사용하여
 * 별도의 호환성 플래그 없이도 Cloudflare 엣지에서 즉시 동작합니다.
 */

export const COUPANG_FALLBACK_LINK = 'https://link.coupang.com/a/gBfL9ZBm7o';

/**
 * Web Crypto API 기반 HMAC-SHA256 서명 생성 (물음표 제외 규격 준수)
 */
export async function generateCoupangSignatureEdge(method, urlWithQuery, secretKey, accessKey) {
  const now = new Date();
  const year = String(now.getUTCFullYear()).slice(-2);
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  const hours = String(now.getUTCHours()).padStart(2, '0');
  const minutes = String(now.getUTCMinutes()).padStart(2, '0');
  const seconds = String(now.getUTCSeconds()).padStart(2, '0');
  const datetime = `${year}${month}${day}T${hours}${minutes}${seconds}Z`;

  const [path, query = ''] = urlWithQuery.split('?');
  const message = `${datetime}${method}${path}${query}`;

  const encoder = new TextEncoder();
  const cryptoKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secretKey),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  );

  const sigBuffer = await crypto.subtle.sign('HMAC', cryptoKey, encoder.encode(message));
  const signature = Array.from(new Uint8Array(sigBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const authorization = `CEA algorithm=HmacSHA256, access-key=${accessKey}, signed-date=${datetime}, signature=${signature}`;

  return { authorization, datetime };
}

/**
 * 일반 쿠팡 URL 배열을 파트너스 단축 URL로 일괄 변환
 */
export async function convertToCoupangDeepLinksEdge(targetUrls, env) {
  const accessKey = env?.COUPANG_ACCESS_KEY;
  const secretKey = env?.COUPANG_SECRET_KEY;

  if (!accessKey || !secretKey || !Array.isArray(targetUrls) || targetUrls.length === 0) {
    return {};
  }

  try {
    const method = 'POST';
    const path = '/v2/providers/affiliate_open_api/apis/openapi/v1/deeplink';
    const { authorization } = await generateCoupangSignatureEdge(method, path, secretKey, accessKey);

    const response = await fetch(`https://api-gateway.coupang.com${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        Authorization: authorization,
      },
      body: JSON.stringify({ coupangUrls: targetUrls }),
    });

    if (!response.ok) {
      return {};
    }

    const data = await response.json();
    const resultMap = {};
    if (data.rCode === '0' && Array.isArray(data.data)) {
      for (const item of data.data) {
        if (item.originalUrl && item.shortenUrl) {
          resultMap[item.originalUrl] = item.shortenUrl;
        }
      }
    }
    return resultMap;
  } catch (err) {
    console.error('[쿠팡 엣지 딥링크 오류]:', err);
    return {};
  }
}

/**
 * 검색어 기반 쿠팡 검색 결과 파트너스 딥링크 생성
 */
export async function getCoupangDeepLinkEdge(keyword, env) {
  const trimmed = (keyword || '').trim();
  if (!trimmed) return null;

  const targetUrl = `https://www.coupang.com/np/search?component=&q=${encodeURIComponent(trimmed)}`;
  const converted = await convertToCoupangDeepLinksEdge([targetUrl], env);
  return converted[targetUrl] || null;
}

/**
 * 쿠팡 상품 검색 오픈 API 호출 (엣지 환경용)
 */
export async function searchCoupangProductsEdge(keyword, limit, env) {
  const accessKey = env?.COUPANG_ACCESS_KEY;
  const secretKey = env?.COUPANG_SECRET_KEY;

  const normalizedKeyword = (keyword || '').trim();
  const safeLimit = Math.min(10, Math.max(1, Math.floor(limit || 4)));

  if (!normalizedKeyword || !accessKey || !secretKey) {
    return [];
  }

  try {
    const method = 'GET';
    const basePath = '/v2/providers/affiliate_open_api/apis/openapi/v1/products/search';
    const queryString = `keyword=${encodeURIComponent(normalizedKeyword)}&limit=${safeLimit}`;
    const requestUri = `${basePath}?${queryString}`;

    const { authorization } = await generateCoupangSignatureEdge(
      method,
      requestUri,
      secretKey,
      accessKey
    );

    const response = await fetch(`https://api-gateway.coupang.com${requestUri}`, {
      method,
      headers: {
        'Content-Type': 'application/json;charset=UTF-8',
        Authorization: authorization,
      },
    });

    if (!response.ok) {
      return [];
    }

    const json = await response.json();
    const rawList = json?.data?.productData;
    if (json?.rCode !== '0' || !Array.isArray(rawList)) {
      return [];
    }

    const products = rawList
      .filter((item) => item && Number(item.productPrice) > 0)
      .map((item, idx) => ({
        productId: Number(item.productId || idx),
        productName: String(item.productName || ''),
        productPrice: Number(item.productPrice || 0),
        productImage: String(item.productImage || ''),
        productUrl: String(item.productUrl || ''),
        isRocket: Boolean(item.isRocket),
        isFreeShipping: Boolean(item.isFreeShipping),
        categoryName: item.categoryName ? String(item.categoryName) : undefined,
        rank: Number(item.rank || idx + 1),
      }));

    const rawUrlsToConvert = products
      .map((p) => p.productUrl)
      .filter((u) => u.startsWith('https://www.coupang.com'));

    if (rawUrlsToConvert.length > 0) {
      const convertedMap = await convertToCoupangDeepLinksEdge(rawUrlsToConvert, env);
      for (const product of products) {
        if (convertedMap[product.productUrl]) {
          product.productUrl = convertedMap[product.productUrl];
        }
      }
    }

    return products;
  } catch (err) {
    console.error('[쿠팡 엣지 상품검색 오류]:', err);
    return [];
  }
}
