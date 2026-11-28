"use client";

import { useState, useEffect, useCallback } from "react";
import { Scale, ExternalLink, Loader2, Trophy } from "lucide-react";

type UnitType = "g" | "ml" | "개";

interface OptionState {
  price: number; // 판매가 (원)
  count: number; // 묶음 개수
  amount: number; // 1개당 용량 (g/ml) 또는 1 (개)
}

interface CategoryPreset {
  id: string;
  label: string;
  keyword: string;
  unit: UnitType;
  a: OptionState;
  b: OptionState;
}

const CATEGORY_PRESETS: CategoryPreset[] = [
  {
    id: "water",
    label: "생수",
    keyword: "생수 2L 12병",
    unit: "ml",
    a: { price: 6900, count: 12, amount: 2000 },
    b: { price: 11900, count: 40, amount: 500 },
  },
  {
    id: "wipes",
    label: "물티슈",
    keyword: "물티슈 캡형 100매",
    unit: "개",
    a: { price: 9900, count: 10, amount: 1 },
    b: { price: 15900, count: 20, amount: 1 },
  },
  {
    id: "rice",
    label: "즉석밥",
    keyword: "즉석밥 210g 24개",
    unit: "g",
    a: { price: 19800, count: 24, amount: 210 },
    b: { price: 12900, count: 12, amount: 210 },
  },
  {
    id: "protein",
    label: "단백질 보충제",
    keyword: "프로틴 보충제 2kg",
    unit: "g",
    a: { price: 39900, count: 1, amount: 2000 },
    b: { price: 69900, count: 1, amount: 4000 },
  },
  {
    id: "detergent",
    label: "세탁세제",
    keyword: "세탁세제 대용량 리필",
    unit: "ml",
    a: { price: 8900, count: 2, amount: 2100 },
    b: { price: 15900, count: 1, amount: 5000 },
  },
  {
    id: "coffee",
    label: "캡슐커피",
    keyword: "캡슐커피 100개입",
    unit: "개",
    a: { price: 24900, count: 100, amount: 1 },
    b: { price: 13900, count: 50, amount: 1 },
  },
];

interface CoupangItem {
  productId: number;
  productName: string;
  productPrice: number;
  productImage: string;
  productUrl: string;
  isRocket: boolean;
}

function formatNum(n: number, digits = 1): string {
  if (!Number.isFinite(n)) return "-";
  return n.toLocaleString("ko-KR", { maximumFractionDigits: digits });
}

function NumberField({
  label,
  value,
  onChange,
  suffix,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  suffix?: string;
}) {
  return (
    <div>
      <label className="text-[11px] font-bold text-slate-600 block mb-1">{label}</label>
      <div className="relative">
        <input
          type="text"
          inputMode="numeric"
          value={value > 0 ? value.toLocaleString("ko-KR") : ""}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => {
            const digits = e.target.value.replace(/[^0-9]/g, "");
            onChange(digits ? Math.min(99999999, parseInt(digits, 10)) : 0);
          }}
          className={`w-full py-2 pl-3 ${
            suffix ? "pr-9" : "pr-3"
          } rounded-xl border border-slate-300 bg-white text-base font-bold text-slate-900 text-right focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600`}
        />
        {suffix && (
          <span className="absolute right-3 top-2.5 text-xs font-semibold text-slate-400 pointer-events-none">
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

export default function UnitPriceCompare() {
  const [category, setCategory] = useState<CategoryPreset>(CATEGORY_PRESETS[0]);
  const [unit, setUnit] = useState<UnitType>(CATEGORY_PRESETS[0].unit);
  const [a, setA] = useState<OptionState>(CATEGORY_PRESETS[0].a);
  const [b, setB] = useState<OptionState>(CATEGORY_PRESETS[0].b);

  const [items, setItems] = useState<CoupangItem[]>([]);
  const [searchUrl, setSearchUrl] = useState("https://link.coupang.com/a/gBfL9ZBm7o");
  const [isLoading, setIsLoading] = useState(false);

  const fetchItems = useCallback(async (keyword: string) => {
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/coupang/search?keyword=${encodeURIComponent(keyword)}&limit=4&subId=unit_price`
      );
      if (res.ok) {
        const data = await res.json();
        setItems(Array.isArray(data.products) ? data.products : []);
        if (data.searchUrl) setSearchUrl(data.searchUrl);
      }
    } catch (err) {
      console.error("단위가격 비교용 쿠팡 시세 조회 오류:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 진입 즉시 첫 카테고리 상품을 자동 노출
  useEffect(() => {
    fetchItems(CATEGORY_PRESETS[0].keyword);
  }, [fetchItems]);

  const handleSelectCategory = (preset: CategoryPreset) => {
    setCategory(preset);
    setUnit(preset.unit);
    setA(preset.a);
    setB(preset.b);
    fetchItems(preset.keyword);
  };

  const handleChangeUnit = (next: UnitType) => {
    setUnit(next);
    // '개' 단위는 개당 용량 개념이 없으므로 1로 고정
    if (next === "개") {
      setA((prev) => ({ ...prev, amount: 1 }));
      setB((prev) => ({ ...prev, amount: 1 }));
    }
  };

  const baseQty = unit === "개" ? 1 : 100;
  const baseLabel = unit === "개" ? "1개당" : `100${unit}당`;

  const totalA = a.count * a.amount;
  const totalB = b.count * b.amount;
  const unitPriceA = totalA > 0 ? (a.price / totalA) * baseQty : NaN;
  const unitPriceB = totalB > 0 ? (b.price / totalB) * baseQty : NaN;

  const valid = Number.isFinite(unitPriceA) && Number.isFinite(unitPriceB) && unitPriceA > 0 && unitPriceB > 0;
  const winner: "A" | "B" | "same" | null = !valid
    ? null
    : Math.abs(unitPriceA - unitPriceB) < 0.005
    ? "same"
    : unitPriceA < unitPriceB
    ? "A"
    : "B";

  const cheaper = winner === "A" ? unitPriceA : unitPriceB;
  const pricier = winner === "A" ? unitPriceB : unitPriceA;
  const savePercent = valid && winner !== "same" ? ((pricier - cheaper) / pricier) * 100 : 0;

  const renderOptionCard = (
    key: "A" | "B",
    state: OptionState,
    setState: (s: OptionState) => void,
    unitPrice: number
  ) => {
    const isWinner = winner === key;
    return (
      <section
        className={`rounded-2xl border-2 p-4 sm:p-5 space-y-3 transition-colors ${
          isWinner ? "border-emerald-500 bg-emerald-50/40" : "border-slate-200 bg-white"
        }`}
      >
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-extrabold text-slate-900">옵션 {key}</h2>
          {isWinner && (
            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2 py-0.5 rounded-full bg-emerald-600 text-white">
              <Trophy className="w-3 h-3" /> 더 저렴
            </span>
          )}
        </div>

        <NumberField
          label="판매가"
          value={state.price}
          onChange={(v) => setState({ ...state, price: v })}
          suffix="원"
        />
        <div className="grid grid-cols-2 gap-2.5">
          <NumberField
            label="묶음 수량"
            value={state.count}
            onChange={(v) => setState({ ...state, count: v })}
            suffix="개"
          />
          {unit !== "개" && (
            <NumberField
              label={`1개당 용량`}
              value={state.amount}
              onChange={(v) => setState({ ...state, amount: v })}
              suffix={unit}
            />
          )}
        </div>

        <div className="pt-2 border-t border-slate-200/80 flex items-baseline justify-between">
          <span className="text-xs font-semibold text-slate-500">{baseLabel} 가격</span>
          <span className={`text-xl font-black ${isWinner ? "text-emerald-700" : "text-slate-900"}`}>
            {Number.isFinite(unitPrice) ? `${formatNum(unitPrice, 1)}원` : "-"}
          </span>
        </div>
      </section>
    );
  };

  return (
    <div className="space-y-6">
      {/* 품목 선택 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700">
          <Scale className="w-3.5 h-3.5" /> 품목을 고르면 예시 값이 자동으로 채워집니다
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {CATEGORY_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectCategory(p)}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-all ${
                category.id === p.id
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300"
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* 단위 선택 */}
        <div className="flex items-center gap-2 pt-1">
          <span className="text-xs font-bold text-slate-600">비교 단위</span>
          <div className="inline-flex bg-slate-100 p-1 rounded-xl">
            {(["g", "ml", "개"] as UnitType[]).map((u) => (
              <button
                key={u}
                type="button"
                onClick={() => handleChangeUnit(u)}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                  unit === u ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500"
                }`}
              >
                {u === "개" ? "개수" : u}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* A/B 입력 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {renderOptionCard("A", a, setA, unitPriceA)}
        {renderOptionCard("B", b, setB, unitPriceB)}
      </div>

      {/* 판정 결과 */}
      <div
        className={`rounded-2xl p-5 text-center border-2 ${
          winner === null
            ? "bg-slate-50 border-slate-200 text-slate-600"
            : winner === "same"
            ? "bg-slate-50 border-slate-300 text-slate-800"
            : "bg-gradient-to-br from-emerald-600 to-teal-600 border-emerald-500 text-white"
        }`}
      >
        {winner === null && (
          <p className="text-sm font-semibold">판매가와 수량을 입력하면 어느 쪽이 더 저렴한지 알려드려요.</p>
        )}
        {winner === "same" && (
          <p className="text-sm font-bold">두 옵션의 {baseLabel} 가격이 같습니다.</p>
        )}
        {(winner === "A" || winner === "B") && (
          <>
            <div className="text-xs font-bold text-emerald-100 mb-1">비교 결과</div>
            <div className="text-xl sm:text-2xl font-black">
              옵션 {winner}가 {baseLabel} {formatNum(pricier - cheaper, 1)}원 더 저렴해요
            </div>
            <div className="text-sm font-semibold text-emerald-100 mt-1">
              약 {formatNum(savePercent, 1)}% 절약 ({baseLabel} {formatNum(cheaper, 1)}원 vs {formatNum(pricier, 1)}원)
            </div>
          </>
        )}
      </div>

      {/* 쿠팡 상품 (기본 자동 노출) */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            &lsquo;{category.label}&rsquo; 쿠팡 로켓배송 상품 가격 확인
          </h3>
          <a
            href={searchUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="text-xs font-extrabold text-rose-600 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            쿠팡에서 더보기 <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {isLoading ? (
          <div className="py-8 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-rose-600" /> 쿠팡 가격을 불러오는 중입니다...
          </div>
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {items.map((item, idx) => (
              <a
                key={item.productId || idx}
                href={item.productUrl || searchUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="flex items-center gap-3 p-3 rounded-xl border border-slate-200 hover:border-rose-400 bg-white transition-all group"
              >
                {item.productImage && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={item.productImage}
                    alt={item.productName}
                    loading="lazy"
                    className="w-16 h-16 rounded-lg object-cover border border-slate-100 shrink-0"
                  />
                )}
                <div className="min-w-0">
                  {item.isRocket && (
                    <span className="inline-block text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 mb-1">
                      로켓배송
                    </span>
                  )}
                  <p className="text-xs font-semibold text-slate-800 line-clamp-2 group-hover:text-rose-600">
                    {item.productName}
                  </p>
                  <div className="mt-1 text-base font-black text-rose-600">
                    {item.productPrice.toLocaleString()}원
                  </div>
                </div>
              </a>
            ))}
          </div>
        ) : (
          <a
            href={searchUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="min-h-[44px] w-full px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors"
          >
            쿠팡에서 &lsquo;{category.label}&rsquo; 최저가 확인하기 <ExternalLink className="w-4 h-4" />
          </a>
        )}

        <p className="text-[10px] text-slate-400 text-right">
          이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
        </p>
      </section>
    </div>
  );
}
