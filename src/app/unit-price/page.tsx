import type { Metadata } from "next";
import UnitPriceCompare from "@/components/UnitPriceCompare";

export const metadata: Metadata = {
  title: "단위가격 비교 계산기 - 100g·100ml·1개당 최저가 판독 | 셀러마진",
  description:
    "생수, 물티슈, 즉석밥, 단백질 보충제, 세탁세제 등 묶음 상품의 100g·100ml·1개당 가격을 비교해 어느 쪽이 더 저렴한지 바로 확인하세요.",
  keywords: "단위가격 계산기, 개당 가격 비교, 100g당 가격, 대용량 가성비 계산기, 묶음 상품 가격 비교",
};

export default function UnitPricePage() {
  return (
    <div className="space-y-8 py-4">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-3">
        <span className="inline-block text-xs font-extrabold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
          장보기 전 1분 계산
        </span>
        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
          단위가격 비교 계산기
        </h1>
        <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
          용량과 수량이 제각각인 묶음 상품은 겉으로 보이는 가격만으로 비교하기 어렵습니다. 두 옵션의 판매가·수량·용량을 입력하면 100g·100ml·1개당 가격으로 환산해 어느 쪽이 실제로 더 저렴한지 알려드립니다.
        </p>
      </div>

      <UnitPriceCompare />

      <section className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-2xs space-y-3">
        <h2 className="text-xl font-extrabold text-slate-900">단위가격 비교, 이렇게 계산합니다</h2>
        <p className="text-sm text-slate-600 leading-relaxed">
          단위가격은 <strong>판매가 ÷ 전체 용량(또는 개수) × 기준 단위</strong>로 계산합니다. 예를 들어 2L 생수 12병을 6,900원에 판매한다면 전체 용량은 24,000ml이므로 100ml당 가격은 6,900 ÷ 24,000 × 100 ≈ 28.8원입니다.
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-600 leading-relaxed">
          <li>용량이 큰 제품이 항상 저렴한 것은 아니므로 반드시 단위가격으로 환산해 비교하세요.</li>
          <li>배송비가 별도로 붙는 경우 판매가에 배송비를 더해 입력하면 실제 부담액 기준으로 비교할 수 있습니다.</li>
          <li>유통기한이 짧은 식품은 단위가격이 낮아도 다 먹기 전에 버리게 되면 오히려 손해일 수 있습니다.</li>
        </ul>
      </section>
    </div>
  );
}
