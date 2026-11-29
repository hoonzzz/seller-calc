/**
 * Threads(스레드) 자동 포스팅 스크립트
 * - 신규 Cloudflare Pages 도메인(seller-calc-dkh.pages.dev) 및 3대 수익화 퍼널(마진계산 / 직구관세 / 단위가격) 자동 순환
 * - 스레드 도달률 극대화를 위한 '본문 훅 발행 + 첫 답글(reply_to_id) 링크 자동 달기' 2단 발행 적용
 */

const BASE_SITE_URL = (process.env.SITE_URL || "https://seller-calc-dkh.pages.dev").replace(/\/$/, "");

interface MarginCase {
  name: string;
  wholesalePrice: number;
  retailPrice: number;
  shippingReal: number;
  packing: number;
  market: "smartstore" | "coupang";
  feeRate: number;
}

const MARGIN_CASES: MarginCase[] = [
  { name: "규조토 발매트", wholesalePrice: 3200, retailPrice: 12900, shippingReal: 2500, packing: 200, market: "coupang", feeRate: 10.8 },
  { name: "접이식 캠핑 폴딩박스", wholesalePrice: 8900, retailPrice: 24900, shippingReal: 3000, packing: 400, market: "smartstore", feeRate: 4.8 },
  { name: "차량용 맥세이프 무선충전 거치대", wholesalePrice: 6800, retailPrice: 21900, shippingReal: 2500, packing: 200, market: "coupang", feeRate: 10.8 },
  { name: "스텐 싱크대 배수구망", wholesalePrice: 1800, retailPrice: 8900, shippingReal: 2500, packing: 78, market: "smartstore", feeRate: 4.8 },
  { name: "실리콘 조리도구 5종 세트", wholesalePrice: 7500, retailPrice: 22900, shippingReal: 2800, packing: 300, market: "coupang", feeRate: 10.8 },
  { name: "휴대용 알루미늄 노트북 거치대", wholesalePrice: 4100, retailPrice: 14900, shippingReal: 2500, packing: 200, market: "smartstore", feeRate: 4.8 },
  { name: "무선 미니 핸디 청소기", wholesalePrice: 11500, retailPrice: 31900, shippingReal: 2800, packing: 350, market: "coupang", feeRate: 10.8 },
];

interface PostDraft {
  mainText: string;
  replyText: string;
}

function calcRealSellerMargin(item: MarginCase) {
  const fee = Math.round(item.retailPrice * (item.feeRate / 100));
  const totalCost = item.wholesalePrice + item.shippingReal + item.packing;
  // 일반과세 공급대가 기준 실제 납부 부가세(/11) 반영
  const vat = Math.max(0, Math.round((item.retailPrice - totalCost - fee) / 11));
  const netProfit = item.retailPrice - totalCost - fee - vat;
  const marginRate = ((netProfit / item.retailPrice) * 100).toFixed(1);
  return { fee, vat, netProfit, marginRate };
}

function buildRandomPost(): PostDraft {
  const roll = Math.random();

  // [트랙 1: 40% 비중] 해외직구족 관부가세 vs 쿠팡 국내가 비교 (실소비자 구매전환 유도)
  if (roll < 0.4) {
    const customsTopics = [
      {
        mainText:
          "해외직구할 때 제일 아까운 순간 💸\n\n영양제(오쏘몰·유산균) 미국 직구니까 200달러까지 면세겠지? 하고 165달러어치 시켰다가 '일반통관($150 기준)' 걸려서 관세 8% + 부가세 10% 폭탄 맞는 분들 진짜 많습니다.\n\n결제 전에 관부가세 합산 총액이랑 국내 로켓배송 실판매가 비교해보면 오히려 국내가 더 싼 경우가 수두룩해요.",
        replyText: `1초 관부가세 계산 & 국내 로켓배송가 동시 비교기 👇\n${BASE_SITE_URL}/customs`,
      },
      {
        mainText:
          "알리·아마존에서 포터블 모니터나 헤드폰 직구하기 전에 꼭 계산기 두드려보세요.\n\n150달러(미국 200달러) 단 1달러만 넘어도 초과분이 아니라 '상품가+국제배송비 전체 금액'에 부가세 10%+관세가 붙습니다.\n\n2주 기다리고 AS 포기하기 전에 관부가세 포함 총액 vs 국내 당일발송 가격부터 비교해보세요!",
        replyText: `직구 총액 vs 쿠팡 실시간 최저가 비교하기 👇\n${BASE_SITE_URL}/customs`,
      },
    ];
    return customsTopics[Math.floor(Math.random() * customsTopics.length)];
  }

  // [트랙 2: 30% 비중] 자취생·주부 생필품 100ml·개당 진짜 최저가 비교 (실소비자 장바구니 전환 유도)
  if (roll < 0.7) {
    const unitTopics = [
      {
        mainText:
          "생수 살 때 500ml×40병(11,900원) vs 2L×12병(6,900원), 눈대중으로 사면 매달 호구 잡힙니다 💧\n\n100ml당 가격으로 환산해보면:\n• 500ml 40병 = 100ml당 59.5원\n• 2L 12병 = 100ml당 28.8원 (무려 51% 더 저렴!)\n\n물티슈, 즉석밥, 단백질 보충제, 세탁세제 살 때 묶음 옵션 속지 말고 10초 만에 판독해보세요.",
        replyText: `100g·100ml·개당 진짜 최저가 가성비 판독기 👇\n${BASE_SITE_URL}/unit-price`,
      },
      {
        mainText:
          "대용량 리필이 무조건 더 쌀 거라는 착각 🚨\n\n세탁세제나 캡슐커피, 프로틴은 쿠폰 붙은 중소용량 2묶음이 대용량 단품보다 100g당 가격이 훨씬 싼 역전 현상이 자주 나옵니다.\n\n결제 버튼 누르기 전에 A옵션 vs B옵션 숫자로 딱 찍어보고 더 싼 걸로 담으세요!",
        replyText: `묶음 상품 단위가격 1초 비교 계산기 👇\n${BASE_SITE_URL}/unit-price`,
      },
    ];
    return unitTopics[Math.floor(Math.random() * unitTopics.length)];
  }

  // [트랙 3: 30% 비중] 스마트스토어·쿠팡 셀러 마진율 분석 (딥링크로 즉시 시세·계산 세팅)
  const item = MARGIN_CASES[Math.floor(Math.random() * MARGIN_CASES.length)];
  const { fee, vat, netProfit, marginRate } = calcRealSellerMargin(item);
  const marketLabel = item.market === "coupang" ? "쿠팡(수수료 10.8%)" : "스마트스토어(수수료 4.8%)";
  const deepUrl = `${BASE_SITE_URL}/?q=${encodeURIComponent(item.name)}&market=${item.market}&price=${item.retailPrice}&cost=${item.wholesalePrice}&sc=0&sr=${item.shippingReal}&pack=${item.packing}`;

  return {
    mainText: `'${item.name}' 도매가 ${item.wholesalePrice.toLocaleString()}원에 떼와서 ${item.retailPrice.toLocaleString()}원에 무료배송으로 팔면 진짜 얼마 남을까? 🧮\n\n• 판매가: ${item.retailPrice.toLocaleString()}원\n• 원가+택배·포장비: -${(item.wholesalePrice + item.shippingReal + item.packing).toLocaleString()}원\n• ${marketLabel}: -${fee.toLocaleString()}원\n• 실제 납부 부가세: -${vat.toLocaleString()}원\n\n👉 건당 순수익: ${netProfit.toLocaleString()}원 (순마진율 ${marginRate}%)\n\n감으로 가격 정하다 역마진 나지 말고 판매 전에 먼저 돌려보세요.`,
    replyText: `위 '${item.name}' 마진 분석표 & 쿠팡 경쟁사 시세 바로 보기 👇\n${deepUrl}`,
  };
}

async function createAndPublishThread(params: {
  userId: string;
  accessToken: string;
  text: string;
  replyToId?: string;
}): Promise<string> {
  const { userId, accessToken, text, replyToId } = params;

  const query = new URLSearchParams({
    media_type: "TEXT",
    text,
    access_token: accessToken,
  });
  if (replyToId) {
    query.set("reply_to_id", replyToId);
  }

  // 1단계: 미디어 컨테이너 생성
  const createRes = await fetch(
    `https://graph.threads.net/v1.0/${userId}/threads?${query.toString()}`,
    { method: "POST" }
  );
  const createData = await createRes.json();

  if (createData.error) {
    if (createData.error.code === 190) {
      throw new Error(
        `[토큰 만료 - 코드 190] Meta Threads 액세스 토큰(60일 유효)이 만료되었습니다. Meta 개발자 콘솔에서 새 장기 토큰을 발급받아 GitHub Secrets(THREADS_ACCESS_TOKEN)를 교체해 주세요. 원본: ${JSON.stringify(
          createData.error
        )}`
      );
    }
    throw new Error(`컨테이너 생성 실패: ${JSON.stringify(createData.error)}`);
  }

  const containerId = createData.id as string;

  // 컨테이너 처리 안정화를 위한 짧은 대기
  await new Promise((resolve) => setTimeout(resolve, 2500));

  // 2단계: 게시물 발행
  const publishQuery = new URLSearchParams({
    creation_id: containerId,
    access_token: accessToken,
  });
  const publishRes = await fetch(
    `https://graph.threads.net/v1.0/${userId}/threads_publish?${publishQuery.toString()}`,
    { method: "POST" }
  );
  const publishData = await publishRes.json();

  if (publishData.error) {
    throw new Error(`게시물 발행 실패: ${JSON.stringify(publishData.error)}`);
  }

  return publishData.id as string;
}

async function main() {
  const draft = buildRandomPost();
  const userId = process.env.THREADS_USER_ID;
  const accessToken = process.env.THREADS_ACCESS_TOKEN;

  if (!userId || !accessToken) {
    console.log("⚠️ THREADS_USER_ID 또는 THREADS_ACCESS_TOKEN 환경변수가 설정되지 않았습니다.");
    console.log("======== [본문 미리보기] ========\n" + draft.mainText);
    console.log("\n======== [첫 답글 링크 미리보기] ========\n" + draft.replyText);
    return;
  }

  try {
    console.log("1️⃣ 스레드 본문(외부링크 없는 고노출 훅) 발행 중...");
    const mainPostId = await createAndPublishThread({
      userId,
      accessToken,
      text: draft.mainText,
    });
    console.log(`✅ 본문 발행 완료! (Post ID: ${mainPostId})`);

    // 본문 발행 직후 첫 답글로 사이트 유입 링크 자동 연결 (스레드 외부링크 노출 제한 우회)
    try {
      console.log("2️⃣ 본문 하단 첫 답글로 유입 링크 자동 등록 중...");
      await new Promise((resolve) => setTimeout(resolve, 3000));
      const replyId = await createAndPublishThread({
        userId,
        accessToken,
        text: draft.replyText,
        replyToId: mainPostId,
      });
      console.log(`🎉 첫 답글 링크 연결까지 완벽 성공! (Reply ID: ${replyId})`);
    } catch (replyErr) {
      console.warn("⚠️ 본문은 발행되었으나 답글 등록 중 경고가 발생했습니다:", replyErr);
    }
  } catch (error) {
    console.error("❌ 스레드 자동 포스팅 실패:", error);
    // GitHub Actions에서 실패 여부를 즉시 감지할 수 있도록 종료 코드 1 반환
    process.exit(1);
  }
}

main();
