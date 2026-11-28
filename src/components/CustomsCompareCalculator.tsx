"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Plane,
  Calculator,
  ExternalLink,
  Loader2,
  CheckCircle2,
  AlertTriangle,
  Sparkles,
} from "lucide-react";

type OriginCountry = "us" | "cn_jp_eu";
type DutyCategory = "it_zero" | "elec_general" | "supplement" | "fashion";

interface CategoryOption {
  id: DutyCategory;
  label: string;
  dutyRate: number;
  isGeneralClearance: boolean; // 미국 발송이어도 $150 기준 적용 여부
  desc: string;
}

const DUTY_CATEGORIES: CategoryOption[] = [
  {
    id: "it_zero",
    label: "💻 노트북·PC부품·태블릿 (관세 0%)",
    dutyRate: 0,
    isGeneralClearance: false,
    desc: "관세 0%, 부가세 10%만 부과 (WTO 정보기술협정 품목)",
  },
  {
    id: "elec_general",
    label: "🎧 소형가전·음향·캠핑·완구 (관세 8%)",
    dutyRate: 8,
    isGeneralClearance: false,
    desc: "관세 8% + 부가세 10% (1인 1대 전파인증 면제 주의)",
  },
  {
    id: "supplement",
    label: "💊 영양제·건강기능식품 (관세 8%)",
    dutyRate: 8,
    isGeneralClearance: true,
    desc: "일반통관 대상 — 미국 발송도 $150 초과 시 과세 (최대 6병 제한)",
  },
  {
    id: "fashion",
    label: "👟 의류·신발·가방·잡화 (관세 13%)",
    dutyRate: 13,
    isGeneralClearance: false,
    desc: "관세 13% + 부가세 10% (합산 약 24.3% 세금 부과)",
  },
];

interface QuickDealPreset {
  label: string;
  keyword: string;
  usd: number;
  origin: OriginCountry;
  category: DutyCategory;
}

const POPULAR_DIRECT_BUYS: QuickDealPreset[] = [
  { label: "오쏘몰 이뮨 멀티비타민", keyword: "오쏘몰 이뮨", usd: 165, origin: "cn_jp_eu", category: "supplement" },
  { label: "로지텍 무선 게이밍 마우스", keyword: "로지텍 지슈퍼 마우스", usd: 159, origin: "us", category: "it_zero" },
  { label: "휴대용 포터블 모니터", keyword: "포터블 모니터 16인치", usd: 175, origin: "cn_jp_eu", category: "it_zero" },
  { label: "무선 노이즈캔슬링 헤드폰", keyword: "소니 노이즈캔슬링 헤드폰", usd: 240, origin: "us", category: "elec_general" },
];

interface CoupangItem {
  productId: number;
  productName: string;
  productPrice: number;
  productImage: string;
  productUrl: string;
  isRocket: boolean;
}

export default function CustomsCompareCalculator() {
  const [itemKeyword, setItemKeyword] = useState<string>("오쏘몰 이뮨");
  const [origin, setOrigin] = useState<OriginCountry>("cn_jp_eu");
  const [category, setCategory] = useState<DutyCategory>("supplement");
  const [priceUsd, setPriceUsd] = useState<number>(165);
  const [exchangeRate, setExchangeRate] = useState<number>(1390);
  const [shippingKrw, setShippingKrw] = useState<number>(15000);

  const [coupangItems, setCoupangItems] = useState<CoupangItem[]>([]);
  const [coupangSearchUrl, setCoupangSearchUrl] = useState<string>("https://link.coupang.com/a/gBfL9ZBm7o");
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchCoupangComparison = useCallback(async (kw: string) => {
    const trimmed = kw.trim();
    if (!trimmed) return;
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/coupang/search?keyword=${encodeURIComponent(trimmed)}&limit=4&subId=customs_buy`
      );
      if (res.ok) {
        const data = await res.json();
        setCoupangItems(Array.isArray(data.products) ? data.products : []);
        if (data.searchUrl) setCoupangSearchUrl(data.searchUrl);
      }
    } catch (err) {
      console.error("직구 비교용 쿠팡 시세 조회 오류:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 첫 진입 시 인기 직구 품목 자동 비교 노출
  useEffect(() => {
    fetchCoupangComparison("오쏘몰 이뮨");
  }, [fetchCoupangComparison]);

  const selectedCat = DUTY_CATEGORIES.find((c) => c.id === category) || DUTY_CATEGORIES[0];

  // 관세청 면세 한도 판정: 미국 발송이더라도 일반통관(영양제 등)은 $150 기준 적용
  const dutyFreeLimitUsd = origin === "us" && !selectedCat.isGeneralClearance ? 200 : 150;
  const isTaxable = priceUsd > dutyFreeLimitUsd;

  const itemKrw = Math.round(priceUsd * exchangeRate);
  const taxableBaseKrw = itemKrw + shippingKrw;
  const customsDuty = isTaxable ? Math.round(taxableBaseKrw * (selectedCat.dutyRate / 100)) : 0;
  const importVat = isTaxable ? Math.round((taxableBaseKrw + customsDuty) * 0.1) : 0;
  const totalTax = customsDuty + importVat;
  const totalDirectBuyKrw = itemKrw + shippingKrw + totalTax;

  const handleApplyPreset = (preset: QuickDealPreset) => {
    setItemKeyword(preset.keyword);
    setPriceUsd(preset.usd);
    setOrigin(preset.origin);
    setCategory(preset.category);
    fetchCoupangComparison(preset.keyword);
  };

  return (
    <div className="space-y-6">
      {/* 인기 직구 품목 원클릭 비교 칩 */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs space-y-3">
        <div className="flex items-center gap-1.5 text-xs font-extrabold text-indigo-700">
          <Sparkles className="w-3.5 h-3.5" /> 직구 vs 쿠팡 국내가 원클릭 실전 비교:
        </div>
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
          {POPULAR_DIRECT_BUYS.map((p) => (
            <button
              key={p.keyword}
              type="button"
              onClick={() => handleApplyPreset(p)}
              className={`shrink-0 px-3 py-1.5 rounded-full text-xs font-bold border transition-all ${
                itemKeyword === p.keyword
                  ? "bg-indigo-600 border-indigo-600 text-white shadow-xs"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:border-indigo-300"
              }`}
            >
              {p.label} (${p.usd})
            </button>
          ))}
        </div>

        {/* 직접 검색창 */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            fetchCoupangComparison(itemKeyword);
          }}
          className="flex gap-2 pt-1"
        >
          <input
            type="text"
            value={itemKeyword}
            onChange={(e) => setItemKeyword(e.target.value)}
            placeholder="비교할 직구 상품명 입력 (예: 쏜리서치, 미니PC, 캠핑랜턴)"
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-300 text-base sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600"
          />
          <button
            type="submit"
            className="shrink-0 px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs sm:text-sm font-extrabold transition-colors"
          >
            쿠팡가 동시 비교
          </button>
        </form>
      </div>

      {/* 좌측: 관부가세 입력 / 우측: 직구 총액 vs 쿠팡 로켓 비교 */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* 입력 영역 */}
        <section className="bg-white rounded-2xl border border-slate-200/90 border-t-4 border-t-indigo-600 p-5 shadow-2xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Calculator className="w-4 h-4 text-indigo-600" />
            해외직구 결제 조건 입력
          </h2>

          {/* 발송 국가 선택 */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">발송 국가 (면세 기준)</label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setOrigin("cn_jp_eu")}
                className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold transition-all ${
                  origin === "cn_jp_eu"
                    ? "bg-indigo-600 border-indigo-600 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                중국·일본·유럽 등 ($150 면세)
              </button>
              <button
                type="button"
                onClick={() => setOrigin("us")}
                className={`py-2.5 px-3 rounded-xl border text-xs font-extrabold transition-all ${
                  origin === "us"
                    ? "bg-indigo-600 border-indigo-600 text-white"
                    : "bg-slate-50 border-slate-200 text-slate-700"
                }`}
              >
                미국 발송 ($200 목록통관)
              </button>
            </div>
          </div>

          {/* 품목 카테고리 */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 block">품목별 관세율 선택</label>
            <div className="space-y-1.5">
              {DUTY_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setCategory(cat.id)}
                  className={`w-full p-2.5 rounded-xl border text-left transition-all ${
                    category === cat.id
                      ? "bg-indigo-50/80 border-indigo-500 text-indigo-950"
                      : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  <div className="text-xs font-extrabold">{cat.label}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{cat.desc}</div>
                </button>
              ))}
            </div>
          </div>

          {/* 상품 달러 금액 / 환율 / 배대지 배송비 */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                상품 가격 (USD $)
              </label>
              <input
                type="number"
                value={priceUsd}
                onChange={(e) => setPriceUsd(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-base font-extrabold text-slate-900"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                적용 환율 (원/$)
              </label>
              <input
                type="number"
                value={exchangeRate}
                onChange={(e) => setExchangeRate(Math.max(100, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-base font-bold text-slate-800"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold text-slate-600 block mb-1">
                국제배송비 (원)
              </label>
              <input
                type="number"
                value={shippingKrw}
                onChange={(e) => setShippingKrw(Math.max(0, Number(e.target.value)))}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-base font-bold text-slate-800"
              />
            </div>
          </div>
        </section>

        {/* 결과 영수증 영역 */}
        <section className="bg-white rounded-2xl border-2 border-slate-200/90 shadow-md overflow-hidden flex flex-col justify-between">
          <div>
            <div className="h-2 w-full bg-gradient-to-r from-indigo-600 via-purple-600 to-rose-500" />
            <div className="p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-1.5">
                  <Plane className="w-4 h-4 text-indigo-600" />
                  해외직구 실제 총 지출액
                </h2>
                {isTaxable ? (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-rose-100 text-rose-700">
                    <AlertTriangle className="w-3 h-3" /> 면세 한도(${dutyFreeLimitUsd}) 초과 과세
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[11px] font-extrabold px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-700">
                    <CheckCircle2 className="w-3 h-3" /> 관부가세 전액 면세 구간
                  </span>
                )}
              </div>

              <div className="p-4 rounded-xl bg-slate-900 text-white text-center">
                <div className="text-xs text-slate-300 font-medium mb-1">
                  관부가세 + 배송비 포함 최종 직구 체감가
                </div>
                <div className="text-3xl font-black tracking-tight">
                  {totalDirectBuyKrw.toLocaleString()}
                  <span className="text-lg font-bold text-slate-300 ml-1">원</span>
                </div>
              </div>

              <div className="space-y-2 text-sm border-t border-b border-slate-100 py-3.5">
                <div className="flex justify-between text-slate-600">
                  <span>상품 원화 환산액 (${priceUsd})</span>
                  <span className="font-bold text-slate-900">{itemKrw.toLocaleString()}원</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>국제배송비·배대지 비용</span>
                  <span className="font-semibold">+{shippingKrw.toLocaleString()}원</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>예상 관세 ({isTaxable ? `${selectedCat.dutyRate}%` : "면제"})</span>
                  <span className="font-semibold text-rose-600">+{customsDuty.toLocaleString()}원</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>수입 부가가치세 ({isTaxable ? "10%" : "면제"})</span>
                  <span className="font-semibold text-rose-600">+{importVat.toLocaleString()}원</span>
                </div>
              </div>
            </div>
          </div>

          <div className="px-5 pb-5">
            <a
              href={coupangSearchUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              className="min-h-[46px] w-full px-4 rounded-xl bg-gradient-to-r from-rose-600 to-red-500 hover:from-rose-700 hover:to-red-600 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              🛒 &lsquo;{itemKeyword}&rsquo; 쿠팡 로켓배송·로켓직구 할인가 바로 비교 <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </section>
      </div>

      {/* 실시간 쿠팡 국내배송 & 로켓직구 비교 상품 리스트 (기본 자동 노출) */}
      <section className="bg-white rounded-2xl border-2 border-rose-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <span className="inline-block text-[11px] font-extrabold px-2.5 py-0.5 rounded-full bg-rose-100 text-rose-700 mb-1">
              결제 전 필수 비교! 관세·통관 대기 없는 국내/로켓직구 시세
            </span>
            <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
              직구 총액({totalDirectBuyKrw.toLocaleString()}원) vs 현재 쿠팡 &lsquo;{itemKeyword}&rsquo; 실판매가
            </h3>
          </div>
          <a
            href={coupangSearchUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="text-xs font-extrabold text-rose-600 hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            쿠팡 전체 상품 더보기 <ExternalLink className="w-3.5 h-3.5" />
          </a>
        </div>

        {isLoading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-xs text-slate-500">
            <Loader2 className="w-4 h-4 animate-spin text-rose-600" /> 실시간 쿠팡 할인가를 불러오는 중입니다...
          </div>
        ) : coupangItems.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {coupangItems.map((item, idx) => {
              const diff = totalDirectBuyKrw - item.productPrice;
              return (
                <a
                  key={item.productId || idx}
                  href={item.productUrl || coupangSearchUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-200 hover:border-rose-400 bg-white transition-all group shadow-2xs"
                >
                  <div className="flex items-center gap-3 min-w-0">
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
                      <div className="flex items-center gap-1.5 mb-1 flex-wrap">
                        {item.isRocket && (
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700">
                            🚀 로켓배송
                          </span>
                        )}
                        {diff > 0 && (
                          <span className="text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-emerald-50 text-emerald-700">
                            직구보다 {diff.toLocaleString()}원 저렴!
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-semibold text-slate-800 line-clamp-2 group-hover:text-rose-600">
                        {item.productName}
                      </p>
                      <div className="mt-1 text-base font-black text-rose-600">
                        {item.productPrice.toLocaleString()}원
                      </div>
                    </div>
                  </div>
                  <span className="shrink-0 px-2.5 py-1.5 rounded-lg bg-rose-50 group-hover:bg-rose-600 text-rose-700 group-hover:text-white text-[11px] font-extrabold transition-colors">
                    할인가 보기
                  </span>
                </a>
              );
            })}
          </div>
        ) : (
          <a
            href={coupangSearchUrl}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="min-h-[44px] w-full px-4 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-700 text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors"
          >
            쿠팡에서 &lsquo;{itemKeyword}&rsquo; 관세 포함 로켓직구 최저가 확인하기 <ExternalLink className="w-4 h-4" />
          </a>
        )}

        <p className="text-[10px] text-slate-400 text-right">
          이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
        </p>
      </section>
    </div>
  );
}
