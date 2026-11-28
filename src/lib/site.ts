/**
 * 배포 환경(Cloudflare Pages / 커스텀 도메인 / Vercel)에 맞는 대표 사이트 URL 반환 유틸리티
 */
export function getSiteUrl(): string {
  if (process.env.NEXT_PUBLIC_SITE_URL) {
    return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, '');
  }

  // Cloudflare Pages 빌드 시 자동 주입되는 CF_PAGES_URL에서 커밋 해시 서브도메인 제거 후 대표 도메인 추출
  // 예: https://8f3a1b2c.seller-calc.pages.dev -> https://seller-calc.pages.dev
  if (process.env.CF_PAGES_URL) {
    const cfUrl = process.env.CF_PAGES_URL.replace(/\/$/, '');
    const prodMatch = cfUrl.match(/^https:\/\/[a-z0-9-]+\.([a-z0-9-]+\.pages\.dev)$/i);
    if (prodMatch && prodMatch[1]) {
      return `https://${prodMatch[1]}`;
    }
    return cfUrl;
  }

  return 'https://seller-calc-dkh.pages.dev';
}
