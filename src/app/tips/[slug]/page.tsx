import { getPostData, getSortedPostsData } from '@/lib/posts';
import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, ArrowDown, Calculator } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import TipToolkitWidget from '@/components/TipToolkitWidget';
import { getSiteUrl } from '@/lib/site';

export async function generateStaticParams() {
  const posts = getSortedPostsData();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

export async function generateMetadata({ params }: { params: { slug: string } }) {
  const postData = getPostData(params.slug);
  if (!postData) return { title: 'Post Not Found' };

  return {
    title: `${postData.title} | 셀러마진 가이드`,
    description: postData.excerpt,
  };
}

/** JSON-LD를 script 태그에 안전하게 넣기 위한 직렬화 (< 문자 이스케이프로 태그 탈출 방지) */
function toSafeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, '\\u003c');
}

function getToolCtaInfo(targetTool?: string) {
  if (targetTool === '/customs') {
    return {
      href: '/customs',
      badge: '해외직구 vs 국내 로켓배송 1초 비교',
      heading: '직구하기 전에 관부가세 포함 총액부터 비교해보셨나요?',
      desc: '상품 달러 가격만 입력하면 예상 관부가세와 쿠팡 국내 실판매가를 나란히 비교해 드립니다.',
      btnText: '직구 관부가세 vs 쿠팡 최저가 비교하기',
    };
  }
  if (targetTool === '/unit-price') {
    return {
      href: '/unit-price',
      badge: '100g·100ml·1개당 진짜 최저가 판독',
      heading: '묶음 할인 옵션 중 어느 쪽이 진짜 더 저렴할까요?',
      desc: '용량과 개수가 다른 두 상품의 단위당 실제 가격을 1초 만에 비교해 보세요.',
      btnText: '단위가격 최저가 계산기로 비교하기',
    };
  }
  if (targetTool === '/supplies') {
    return {
      href: '/supplies',
      badge: '택배박스 호수별 치수 & 대량 부자재 시세',
      heading: '내 상품에 딱 맞는 박스 규격과 대량 단가를 확인하세요',
      desc: '부피무게 할증을 피하는 표준 박스 치수표와 로켓배송 부자재 시세를 한눈에 볼 수 있습니다.',
      btnText: '택배 부자재 규격표 & 최저가 보기',
    };
  }
  return {
    href: '/',
    badge: '마켓 수수료·부가세 자동 반영',
    heading: '내 판매 가격에서 진짜 남는 순수익은 얼마일까요?',
    desc: '스마트스토어·쿠팡 수수료와 세금까지 공제한 정확한 건당 순마진율을 지금 확인해 보세요.',
    btnText: '무료로 마진율 & 적정 원가 계산하기',
  };
}

export default function Post({ params }: { params: { slug: string } }) {
  const postData = getPostData(params.slug);

  if (!postData) {
    notFound();
  }

  const baseUrl = getSiteUrl();
  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: postData.title,
    description: postData.excerpt,
    datePublished: postData.date,
    dateModified: postData.date,
    inLanguage: 'ko-KR',
    mainEntityOfPage: `${baseUrl}/tips/${encodeURIComponent(params.slug)}`,
    author: { '@type': 'Organization', name: '셀러마진 데이터 연구소' },
    publisher: { '@type': 'Organization', name: '셀러마진' },
  };

  const relatedPosts = getSortedPostsData()
    .filter((p) => p.slug !== params.slug)
    .slice(0, 3);

  const toolCta = getToolCtaInfo(postData.targetTool);

  return (
    <div className="max-w-3xl mx-auto py-6 sm:py-10 px-1 sm:px-4">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: toSafeJsonLd(articleJsonLd) }}
      />

      <Link
        href="/tips"
        className="inline-flex items-center text-xs sm:text-sm font-semibold text-slate-500 hover:text-primary transition-colors mb-5"
      >
        <ArrowLeft className="w-4 h-4 mr-1" />
        전체 가이드 목록
      </Link>

      <article className="bg-white rounded-2xl shadow-xs border border-slate-200/90 p-5 sm:p-9">
        <header className="mb-7 border-b border-slate-100 pb-6">
          <div className="flex items-center gap-2 mb-3 flex-wrap">
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-blue-50 text-primary">
              {postData.date}
            </span>
            <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-600">
              실전 분석 리포트
            </span>
          </div>
          <h1 className="text-xl sm:text-3xl font-extrabold text-slate-900 tracking-tight leading-snug">
            {postData.title}
          </h1>

          {/* 상단 빠른 이동 액션 바 (모바일 초반 이탈자를 하단 상품 비교 및 계산기로 즉시 연결) */}
          <div className="mt-5 flex flex-wrap items-center gap-2 pt-4 border-t border-slate-100">
            <a
              href="#recommended-products"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs font-extrabold transition-colors"
            >
              🛒 관련 로켓배송 실판매가 바로 보기 <ArrowDown className="w-3.5 h-3.5" />
            </a>
            <Link
              href={toolCta.href}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-bold transition-colors"
            >
              <Calculator className="w-3.5 h-3.5 text-primary" /> {toolCta.badge}
            </Link>
          </div>
        </header>

        {/* GFM 표(Table) 반응형 렌더링이 완비된 본문 영역 */}
        <div className="prose prose-slate max-w-none prose-headings:font-extrabold prose-h2:text-lg sm:prose-h2:text-xl prose-h2:mt-8 prose-h2:mb-3 prose-p:text-sm sm:prose-p:text-base prose-p:leading-relaxed prose-li:text-sm sm:prose-li:text-base prose-a:text-primary prose-a:no-underline hover:prose-a:underline">
          <ReactMarkdown
            remarkPlugins={[remarkGfm]}
            components={{
              table: ({ children }) => (
                <div className="overflow-x-auto my-6 border border-slate-200 rounded-xl not-prose">
                  <table className="w-full text-xs sm:text-sm text-left border-collapse">
                    {children}
                  </table>
                </div>
              ),
              thead: ({ children }) => (
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-800 font-bold">
                  {children}
                </thead>
              ),
              th: ({ children }) => <th className="p-3 font-extrabold whitespace-nowrap">{children}</th>,
              td: ({ children }) => (
                <td className="p-3 border-t border-slate-100 text-slate-700 align-top">
                  {children}
                </td>
              ),
            }}
          >
            {postData.content || ''}
          </ReactMarkdown>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-100">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-600 leading-relaxed">
            <strong className="font-bold text-slate-800">안내:</strong> 본 분석 가이드는 합리적인 구매 및 판매 의사결정을 돕기 위해 작성되었습니다. 환율, 관세율, 플랫폼 수수료 및 상품 가격은 시점에 따라 변동될 수 있으므로 결제 및 정산 시 최신 기준을 함께 확인하시기 바랍니다.
          </div>
        </div>
      </article>

      {/* 글 주제와 1:1 자동 매칭되는 쿠팡 로켓배송 실판매가 비교 위젯 */}
      <TipToolkitWidget
        slug={params.slug}
        customKeyword={postData.coupangKeyword}
        customTitle={postData.productTitle}
        customReason={postData.productReason}
      />

      {/* 글 트랙에 맞춘 맞춤형 계산기 이동 카드 */}
      <div className="mt-8 bg-gradient-to-br from-slate-900 to-indigo-950 rounded-2xl p-6 text-center text-white shadow-sm">
        <span className="inline-block text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-white/10 text-blue-300 mb-2">
          {toolCta.badge}
        </span>
        <h3 className="text-base sm:text-lg font-extrabold mb-1.5">{toolCta.heading}</h3>
        <p className="text-slate-300 mb-4 text-xs sm:text-sm">{toolCta.desc}</p>
        <Link
          href={toolCta.href}
          className="inline-flex items-center justify-center px-6 py-3 text-xs sm:text-sm font-extrabold rounded-xl text-white bg-primary hover:bg-primary/90 transition-colors shadow-xs"
        >
          {toolCta.btnText}
        </Link>
      </div>

      {/* 연관 가이드 추천 */}
      {relatedPosts.length > 0 && (
        <section className="mt-10">
          <h2 className="text-base font-extrabold text-slate-900 mb-3">함께 읽으면 돈 아끼는 추천 가이드</h2>
          <div className="grid gap-2.5">
            {relatedPosts.map((p) => (
              <Link
                key={p.slug}
                href={`/tips/${p.slug}`}
                className="block p-4 rounded-xl bg-white border border-slate-200 hover:border-primary transition-colors"
              >
                <div className="text-sm font-bold text-slate-900 mb-1">{p.title}</div>
                <div className="text-xs text-slate-500 line-clamp-2">{p.excerpt}</div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
