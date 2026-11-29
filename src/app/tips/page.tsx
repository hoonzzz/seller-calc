import Link from 'next/link';
import { getSortedPostsData } from '@/lib/posts';
import { ChevronRight } from 'lucide-react';

export const metadata = {
  title: '커머스·직구·가성비 실전 가이드 | 셀러마진',
  description:
    '스마트스토어·쿠팡 마진 및 절세 전략부터 해외직구 품목별 관부가세 비교, 생필품 100g·개당 진짜 최저가 고르는 법까지 데이터로 분석합니다.',
};

function getBadgeLabel(targetTool?: string) {
  if (targetTool === '/customs') return { label: '직구·관세 비교', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  if (targetTool === '/unit-price') return { label: '가성비 단가 분석', cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  return { label: '셀러 실무 가이드', cls: 'bg-blue-50 text-primary border-blue-200' };
}

export default function TipsPage() {
  const allPostsData = getSortedPostsData();

  return (
    <div className="max-w-4xl mx-auto py-6 sm:py-10">
      <div className="text-center mb-8 sm:mb-10 space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          실전 마진 · 직구 · 가성비 분석 가이드
        </h1>
        <p className="text-sm sm:text-base text-slate-500">
          복잡한 수수료·관부가세·단위가격을 실제 숫자와 비교표로 명쾌하게 정리합니다.
        </p>
      </div>

      <div className="grid gap-4">
        {allPostsData.map(({ slug, date, title, excerpt, targetTool }) => {
          const badge = getBadgeLabel(targetTool);
          return (
            <Link href={`/tips/${slug}`} key={slug}>
              <div className="bg-white p-5 rounded-2xl shadow-2xs border border-slate-200/90 hover:shadow-sm hover:border-primary/50 transition-all group">
                <div className="flex justify-between items-start gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <span className="text-xs text-slate-400 font-medium">{date}</span>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full border ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <h2 className="text-base sm:text-lg font-extrabold text-slate-900 mb-1.5 group-hover:text-primary transition-colors leading-snug">
                      {title}
                    </h2>
                    <p className="text-slate-600 line-clamp-2 leading-relaxed text-xs sm:text-sm">
                      {excerpt}
                    </p>
                  </div>
                  <div className="pt-1 shrink-0">
                    <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-primary transition-colors" />
                  </div>
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
