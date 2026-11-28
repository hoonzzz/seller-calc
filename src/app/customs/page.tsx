import type { Metadata } from "next";
import CustomsCompareCalculator from "@/components/CustomsCompareCalculator";

export const metadata: Metadata = {
  title: "해외직구 관부가세 계산기 & 쿠팡 로켓직구 최저가 비교 | 셀러마진",
  description:
    "미국 $200, 중국·일본·유럽 $150 면세 한도 자동 판독! 알리익스프레스·아마존·아이허브 해외직구 예상 관부가세 총액과 쿠팡 국내 로켓배송 최저가를 1초 만에 비교하세요.",
  keywords:
    "관부가세 계산기, 해외직구 관세 계산기, 150달러 관부가세, 미국 직구 200달러, 영양제 직구 관세, 로켓직구 가격비교",
};

export default function CustomsPage() {
  return (
    <div className="space-y-8 py-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-3">
        <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
          직구족 &amp; 구매대행 필수 계산기
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          해외직구 관부가세 계산기 vs 쿠팡 최저가 비교
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          해외 사이트 결제가만 보고 주문했다가 통관 단계에서 20%가 넘는 관부가세 폭탄을 맞는 경우가 많습니다. 결제 전 예상 관부가세 포함 총액과 국내 로켓배송·로켓직구 실판매가를 먼저 비교해 보세요.
        </p>
      </div>

      <CustomsCompareCalculator />

      {/* SEO 및 정보 가치를 위한 국가·품목별 통관 기준표 */}
      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-4">
        <h2 className="text-xl font-extrabold text-slate-900">
          국가별·품목별 해외직구 면세 한도 및 관부가세율 총정리
        </h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          관세청 목록통관 제도에 따라 개인 자가사용 목적의 물품은 국가별 면세 한도 이하일 경우 관세와 부가가치세가 모두 면제됩니다. 단, 면세 한도를 단 1달러라도 초과하면 초과분이 아닌 <strong>물품 전체 과세가격(상품가 + 국제운임)</strong>에 대해 세금이 부과되므로 주의해야 합니다.
        </p>

        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-800">
                <th className="p-3 font-bold">품목 분류</th>
                <th className="p-3 font-bold">미국 발송 면세한도</th>
                <th className="p-3 font-bold">그 외 국가 면세한도</th>
                <th className="p-3 font-bold">기본 관세율 + 부가세</th>
                <th className="p-3 font-bold">통관 시 주의사항</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              <tr>
                <td className="p-3 font-bold text-slate-900">노트북·PC부품·스마트폰</td>
                <td className="p-3 text-emerald-700 font-semibold">미화 $200 이하</td>
                <td className="p-3">미화 $150 이하</td>
                <td className="p-3">관세 0% + 부가세 10%</td>
                <td className="p-3">개인 자가사용 1대까지 전파인증 면제</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">영양제·건강기능식품</td>
                <td className="p-3 text-rose-600 font-semibold">미화 $150 이하 (일반통관)</td>
                <td className="p-3">미화 $150 이하</td>
                <td className="p-3">관세 8% + 부가세 10%</td>
                <td className="p-3">1회 통관 시 최대 6병까지만 자가사용 인정</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">의류·신발·가방</td>
                <td className="p-3 text-emerald-700 font-semibold">미화 $200 이하</td>
                <td className="p-3">미화 $150 이하</td>
                <td className="p-3">관세 13% + 부가세 10%</td>
                <td className="p-3">실효 세율 약 24.3%로 면세 한도 준수 필수</td>
              </tr>
              <tr>
                <td className="p-3 font-bold text-slate-900">소형가전·음향기기·완구</td>
                <td className="p-3 text-emerald-700 font-semibold">미화 $200 이하</td>
                <td className="p-3">미화 $150 이하</td>
                <td className="p-3">관세 8% + 부가세 10%</td>
                <td className="p-3">같은 날짜 입항 시 다른 직구 건과 합산과세 주의</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
