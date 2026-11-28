import { getSortedPostsData } from '@/lib/posts';
import { getSiteUrl } from '@/lib/site';

// 정적 export(Cloudflare Pages)에서도 빌드 시점에 rss.xml 파일로 생성되도록 고정
export const dynamic = 'force-static';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function GET() {
  const baseUrl = getSiteUrl();
  const posts = getSortedPostsData();

  const items = posts
    .map((post) => {
      const link = `${baseUrl}/tips/${encodeURIComponent(post.slug)}`;
      const pubDate = new Date(post.date).toUTCString();
      return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <pubDate>${pubDate === 'Invalid Date' ? new Date().toUTCString() : pubDate}</pubDate>
      <description>${escapeXml(post.excerpt)}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
  <channel>
    <title>셀러마진 - 셀러 실무 칼럼</title>
    <link>${baseUrl}</link>
    <description>스마트스토어·쿠팡 셀러를 위한 수수료, 세금, 물류, 소싱 실무 가이드</description>
    <language>ko-KR</language>
    <lastBuildDate>${new Date().toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
    },
  });
}
