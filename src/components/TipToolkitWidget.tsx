"use client";

import { useState, useEffect } from "react";
import { ShoppingBag, ExternalLink, Loader2 } from "lucide-react";

interface ToolkitConfig {
  title: string;
  reason: string;
  keyword: string;
}

const SLUG_TOOLKIT_MAP: Record<string, ToolkitConfig> = {
  "coupang-rocket-growth-guide": {
    title: "로켓그로스 입고 필수 감열 바코드 라벨 프린터 & 라벨지",
    reason: "로켓그로스 물류센터 입고 시 상품별 바코드 부착이 필수입니다. 잉크 유지비가 0원인 감열식 라벨 프린터로 외주 작업비를 아끼세요.",
    keyword: "감열 바코드 라벨 프린터",
  },
  "packaging-logistics-3pl-guide": {
    title: "자가 출고 원가 절감용 대량 택배박스 & 안전봉투 묶음",
    reason: "월 1,000건 미만 구간에서는 규격 택배박스와 에어캡 안전봉투를 대량 묶음으로 매입해 건당 포장비를 80원 이하로 낮추는 것이 핵심입니다.",
    keyword: "택배박스 대량 묶음",
  },
  "detail-page-conversion-guide": {
    title: "상세페이지 전환율 2배 높이는 미니 포토박스 & 촬영 조명",
    reason: "도매 원본 사진 대신 소형 LED 촬영 부스로 직접 찍은 실사 3장만 추가해도 아이템위너 묶임을 피하고 구매전환율을 높일 수 있습니다.",
    keyword: "제품 촬영 미니 스튜디오 조명",
  },
  "return-exchange-cs-management": {
    title: "악성 반품·파손 분쟁 승소율 100% 출고 촬영용 웹캠 거치대",
    reason: "포장대 상단에서 송장과 상품 상태를 함께 녹화해 두면 오배송 클레임이나 마켓 손실보상 심사에서 결정적 증빙이 됩니다.",
    keyword: "웹캠 수직 촬영 거치대",
  },
  "overseas-purchasing-customs-guide": {
    title: "배대지 부피·실측 무게 검수용 디지털 택배 전자저울",
    reason: "해외 소싱 샘플의 정확한 무게와 부피를 측정해 운임 구간 할증 오류를 사전에 차단하세요.",
    keyword: "택배 디지털 전자저울",
  },
  "consignment-vs-wholesale-sourcing": {
    title: "소량 사입 전환 셀러 필수 무볼트 경량랙 재고 선반",
    reason: "가정이나 소형 사무실 공간을 수직으로 활용하는 무볼트 경량랙을 설치하면 재고 파손 방지와 선입선출이 훨씬 빨라집니다.",
    keyword: "무볼트 경량랙 진열대",
  },
  "income-tax-saving-tips": {
    title: "종소세 필요경비 & 부가세 환급 1순위 업무용 노트북",
    reason: "사업자 카드로 구매한 업무용 노트북과 모니터는 부가세 10% 환급과 종합소득세 경비 공제를 동시에 받는 대표 절세 자산입니다.",
    keyword: "비즈니스 사무용 노트북",
  },
  "tax-differences": {
    title: "일반과세 매입세액 10% 전액 환급용 업무용 4K 모니터",
    reason: "일반과세 과세기간에 업무용 모니터와 PC 장비를 구비하면 결제액 중 부가세 지분을 전액 환급받아 실질 구매가를 낮출 수 있습니다.",
    keyword: "27인치 사무용 4K 모니터",
  },
  "ad-roas-bep-calculation": {
    title: "광고 데이터·키워드 분석 효율 높이는 듀얼 모니터 암",
    reason: "광고 관리자와 스토어 통계를 동시에 띄워두고 입찰가를 관리할 수 있는 데스크 셋업 필수 장비입니다.",
    keyword: "듀얼 모니터암 거치대",
  },
  "excel-margin-sheet-guide": {
    title: "정산·원가 숫자 입력 속도 2배 높이는 무선 텐키 키패드",
    reason: "노트북으로 수백 개 상품의 원가와 정산 내역을 정리할 때 오타를 줄여주는 재무·셀러 필수 아이템입니다.",
    keyword: "무선 숫자 키패드",
  },
  "marketplace-settlement-guide": {
    title: "장시간 정산·CS 업무 피로 줄이는 인체공학 사무용 의자",
    reason: "매일 반복되는 발주·정산 대사 작업 효율을 높이고 사업자 비용처리까지 가능한 베스트셀러 사무용 의자입니다.",
    keyword: "시디즈 사무용 의자",
  },
  "ecommerce-margin-formula": {
    title: "초경량 포장비 세팅용 택배 에어캡 안전봉투 대량 묶음",
    reason: "소형 잡화 출고 시 박스 대신 일체형 안전봉투를 쓰면 부자재 원가와 포장 시간을 동시에 절반 이하로 줄일 수 있습니다.",
    keyword: "택배 안전봉투 대량",
  },
  "keyword-sourcing-strategy": {
    title: "트렌드 분석·상세페이지 기획용 와이드 모니터",
    reason: "데이터랩 차트와 경쟁사 상세페이지를 한 화면에 비교하며 소싱 속도를 높여주는 와이드 작업 환경입니다.",
    keyword: "34인치 울트라와이드 모니터",
  },
  "smartstore-vs-coupang": {
    title: "스마트스토어·쿠팡 동시 출고용 무잉크 감열 송장 프린터",
    reason: "복수 마켓 주문을 묶음 처리할 때 잉크값 없이 1초에 1장씩 송장을 출력하는 현업 셀러 필수 장비입니다.",
    keyword: "감열식 택배 송장 프린터",
  },
};

const DEFAULT_TOOLKIT: ToolkitConfig = {
  title: "출고 효율 2배 높이는 무잉크 감열 송장 프린터",
  reason: "잉크·토너 유지비 없이 택배 송장을 고속 출력하는 온라인 판매 필수 장비입니다.",
  keyword: "감열식 택배 송장 프린터",
};

interface ProductItem {
  productId: number;
  productName: string;
  productPrice: number;
  productImage: string;
  productUrl: string;
  isRocket: boolean;
}

interface TipToolkitWidgetProps {
  slug: string;
  customKeyword?: string;
  customTitle?: string;
  customReason?: string;
}

export default function TipToolkitWidget({
  slug,
  customKeyword,
  customTitle,
  customReason,
}: TipToolkitWidgetProps) {
  const mapped = SLUG_TOOLKIT_MAP[slug] || DEFAULT_TOOLKIT;
  const activeKeyword = customKeyword?.trim() || mapped.keyword;
  const activeTitle =
    customTitle?.trim() ||
    (customKeyword ? `'${customKeyword.trim()}' 로켓배송 인기 상품 가격 비교` : mapped.title);
  const activeReason =
    customReason?.trim() ||
    (customKeyword
      ? "본문에서 다룬 품목의 현재 쿠팡 로켓배송 실판매가와 구매자 리뷰를 바로 비교해 보세요."
      : mapped.reason);

  const [isOpen, setIsOpen] = useState(true);
  const [isLoading, setIsLoading] = useState(false);
  const [products, setProducts] = useState<ProductItem[]>([]);
  const [searchUrl, setSearchUrl] = useState("https://link.coupang.com/a/gBfL9ZBm7o");

  const fetchProducts = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/coupang/search?keyword=${encodeURIComponent(activeKeyword)}&limit=4&subId=blog_tips`
      );
      if (res.ok) {
        const data = await res.json();
        setProducts(Array.isArray(data.products) ? data.products : []);
        if (data.searchUrl) setSearchUrl(data.searchUrl);
      }
    } catch (error) {
      console.error("칼럼 맞춤 상품 조회 실패:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, activeKeyword]);

  const handleToggle = async () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }
    setIsOpen(true);
    if (products.length === 0) {
      await fetchProducts();
    }
  };

  return (
    <div id="recommended-products" className="mt-8 bg-white border-2 border-rose-200/80 rounded-2xl p-5 sm:p-6 shadow-xs space-y-4 scroll-mt-20">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-rose-700 bg-rose-50 px-2.5 py-0.5 rounded-full">
            <ShoppingBag className="w-3.5 h-3.5" /> 이 글과 함께 가장 많이 비교하는 상품
          </div>
          <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
            {activeTitle}
          </h3>
          <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
            {activeReason}
          </p>
        </div>
        <button
          type="button"
          onClick={handleToggle}
          className="shrink-0 min-h-[38px] px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors self-start sm:self-auto"
        >
          {isOpen ? "접기" : "가격 펼치기"}
        </button>
      </div>

      {isOpen && (
        <div className="pt-3 border-t border-slate-100 space-y-3 animate-in fade-in duration-200">
          {isLoading ? (
            <div className="py-6 flex items-center justify-center gap-2 text-xs text-slate-500">
              <Loader2 className="w-4 h-4 animate-spin text-rose-600" /> 실시간 쿠팡 로켓배송 가격 조회 중...
            </div>
          ) : products.length > 0 ? (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {products.map((item, idx) => (
                  <a
                    key={item.productId || idx}
                    href={item.productUrl || searchUrl}
                    target="_blank"
                    rel="noopener noreferrer sponsored"
                    className="p-3 rounded-xl bg-white border border-slate-200 hover:border-rose-400 flex items-center justify-between gap-3 transition-all group shadow-2xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {item.productImage && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={item.productImage}
                          alt={item.productName}
                          loading="lazy"
                          className="w-16 h-16 rounded-lg object-cover border border-slate-100 shrink-0 bg-slate-50"
                        />
                      )}
                      <div className="min-w-0">
                        {item.isRocket && (
                          <span className="inline-block text-[10px] font-extrabold px-1.5 py-0.5 rounded bg-blue-50 text-blue-700 mb-1">
                            🚀 로켓배송
                          </span>
                        )}
                        <p className="text-xs font-semibold text-slate-800 line-clamp-2 group-hover:text-rose-600">
                          {item.productName}
                        </p>
                        <div className="mt-1 text-base font-black text-rose-600">
                          {item.productPrice.toLocaleString()}원
                        </div>
                      </div>
                    </div>
                    <span className="shrink-0 px-2.5 py-1.5 rounded-lg bg-rose-50 group-hover:bg-rose-600 text-rose-700 group-hover:text-white text-[11px] font-extrabold transition-colors flex items-center gap-1">
                      보기 <ExternalLink className="w-3 h-3" />
                    </span>
                  </a>
                ))}
              </div>
              <div className="flex items-center justify-between flex-wrap gap-2 pt-1">
                <a
                  href={searchUrl}
                  target="_blank"
                  rel="noopener noreferrer sponsored"
                  className="text-xs font-extrabold text-rose-600 hover:underline inline-flex items-center gap-1"
                >
                  &lsquo;{activeKeyword}&rsquo; 쿠팡 전체 상품·리뷰 더보기 <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <p className="text-[10px] text-slate-400">
                  이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
                </p>
              </div>
            </>
          ) : (
            <div className="space-y-1.5">
              <a
                href={searchUrl}
                target="_blank"
                rel="noopener noreferrer sponsored"
                className="min-h-[44px] w-full px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs sm:text-sm font-extrabold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
              >
                &lsquo;{activeKeyword}&rsquo; 쿠팡 로켓배송 최저가 확인하기 <ExternalLink className="w-4 h-4" />
              </a>
              <p className="text-[10px] text-slate-400 text-right">
                이 포스팅은 쿠팡 파트너스 활동의 일환으로, 이에 따른 일정액의 수수료를 제공받습니다.
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
