const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function resolveCandidateModels() {
  const candidates = ['gemini-3.8-flash'];
  try {
    const pager = await ai.models.list();
    for await (const m of pager) {
      const name = String(m.name || '').replace(/^models\//, '');
      const actions = m.supportedActions || [];
      if (
        name &&
        !candidates.includes(name) &&
        actions.includes('generateContent') &&
        name.includes('flash') &&
        !name.includes('tts') &&
        !name.includes('image') &&
        !name.includes('audio') &&
        !name.includes('2.0') &&
        !name.includes('1.5')
      ) {
        candidates.push(name);
      }
    }
  } catch (err) {
    console.warn('모델 목록 자동 조회 생략 (기본 후보군 사용):', err.message);
    candidates.push('gemini-3.8-flash-lite', 'gemini-3.5-flash-lite');
  }
  return candidates;
}

/**
 * 수익성 중심 3대 롱테일 SEO 트랙 (네이버 지식스니펫·웹문서 상위노출 + 쿠팡 고전환 품목 직결)
 */
const PROFIT_TRACKS = [
  {
    name: '트랙 A: 고단가 해외직구 관부가세 vs 국내 로켓배송 손익 비교 (건당 수수료 극대화)',
    targetTool: '/customs',
    guidance: `일반 소비자가 알리익스프레스·아마존·아이허브·큐텐에서 해외직구하기 직전에 검색하는 구체적 단일 품목의 '관부가세 계산 + 직구 단점(전파인증/돼지코/AS불가/합산과세/파손위험) + 국내 로켓배송 구매가 오히려 이득인 기준선'을 숫자로 비교 분석하세요.
예시 품목군(기존 글과 겹치지 않는 구체적 1개 품목 선택): 로봇청소기, 휴대용 포터블 모니터, 미니PC, 무선 노이즈캔슬링 헤드폰, 게이밍 무선 마우스/키보드, 에스프레소 커피머신, 오쏘몰·쏜리서치·나우푸드 영양제(6병/150달러 제한), 캠핑 인산철 파워뱅크, 골프 거리측정기, 빔프로젝터 등.`,
  },
  {
    name: '트랙 B: 반복 재구매 생필품·식단 용량별(100g·100ml·1개당) 진짜 가성비 판독 (전환율·장바구니 쿠키 극대화)',
    targetTool: '/unit-price',
    guidance: `자취생·주부·직장인이 매달 반복 구매하는 생필품/식품에서 '대용량 vs 소용량 묶음 vs 리필팩'의 100g/100ml/1매/1캡슐당 실제 단가 계산법과 호구 당하지 않는 고르는 기준(평량 gsm, 단백질 함량비, 세척력 농도 등)을 구체적 원화 시뮬레이션으로 분석하세요.
예시 품목군(기존 글과 겹치지 않는 구체적 1개 품목 선택): 아기·생활 물티슈(평량·매수별 단가), WPI·WPC 단백질 보충제(단백질 1g당 가격), 네스프레소·돌체구스토 호환 캡슐커피(캡슐당 단가), 액체 세탁세제 vs 캡슐세제(1회 세탁 비용), 엑스트라버진 올리브오일·아보카도오일(100ml 단가·산도), 고양이 모래·사료(kg당 단가), 탄산수·생수(500ml vs 2L), 즉석밥·닭가슴살 묶음 등.`,
  },
  {
    name: '트랙 C: 스마트스토어·쿠팡 셀러 실무 규정·인증·정산·장비 절세 (고단가 B2B 장비·부자재 전환)',
    targetTool: '/',
    guidance: `온라인 셀러가 실제로 겪는 구체적인 세무·인증·물류·마진 문제를 법령/플랫폼 수치 기반으로 해결해 주고, 관련 사업자 필수 장비나 대량 부자재 세팅법을 함께 안내하세요.
예시 주제군(기존 글과 겹치지 않는 구체적 1개 주제 선택): 품목별 KC인증·어린이제품·전파인증 면제/필수 구분법, 쿠팡 아이템위너 뺏겼을 때 복구 절차, 중국 1688 사입 원산지 표기 규정과 과태료 예방, 오픈마켓 선정산·빠른정산 수수료 비교, 사업자 신용카드 홈택스 등록 및 부가세 매입세액 불공제/공제 구분법, 택배 부피무게 할증 피하는 박스 규격 최적화 등.`,
  },
];

async function generatePost() {
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY 환경변수가 설정되지 않았습니다.');
    process.exit(1);
  }

  const tipsDir = path.join(__dirname, '../src/content/tips');
  const existingFiles = fs.existsSync(tipsDir)
    ? fs.readdirSync(tipsDir).filter((f) => f.endsWith('.md'))
    : [];

  const existingTitles = existingFiles
    .map((file) => {
      const content = fs.readFileSync(path.join(tipsDir, file), 'utf8');
      const match = content.match(/title:\s*["']?([^"'\n]+)["']?/i);
      return match ? match[1].trim() : file;
    })
    .slice(0, 50);

  const today = new Date().toISOString().split('T')[0];

  // 날짜 해시 기반으로 3대 수익 트랙을 골고루 순환 (실소비자 트랙 A·B 비중 우대)
  const selectedTrack = PROFIT_TRACKS[existingFiles.length % PROFIT_TRACKS.length];
  console.log(`🎯 선택된 수익화 트랙: ${selectedTrack.name}`);

  const prompt = `당신은 한국의 커머스·직구·현명한 소비 데이터 분석 전문 에디터입니다.
네이버 통합검색(웹문서·지식스니펫)과 구글 검색 1페이지 상단에 노출되어 실제 검색 유입과 구매 전환을 일으키는 고밀도 실용 칼럼 1편을 작성하세요.

[이번 글의 집중 트랙]
${selectedTrack.name}
${selectedTrack.guidance}

[기존 작성된 글 목록 - 아래 제목/품목과 절대 겹치지 않는 새로운 세부 품목·주제를 고르세요]
${existingTitles.map((t) => `- ${t}`).join('\n')}

[네이버·구글 상위노출 필수 작성 규칙]
1. 제목(title): 사람들이 실제 네이버 검색창에 입력하는 '구체적인 품목명 + 핵심 숫자/기준 + 해결책' 형태의 롱테일 제목으로 작성하고, 핵심 검색 키워드를 제목 앞 15자 이내에 배치하세요.
2. AI 상투어 절대 금지: "안녕하세요", "오늘은 ~에 대해 알아보겠습니다", "도움이 되셨길 바랍니다" 같은 인사말·군더더기를 절대 쓰지 마세요.
3. 두괄식 스니펫 요약: 본문 첫 문단 3~4줄 안에 독자가 가장 궁금해하는 결론 수치(예: 면세 한도 달러, 실제 관부가세율, 100g당 적정 단가 기준 등)를 즉시 제시하세요.
4. 마크다운 비교표 필수 포함: 본문 중간에 반드시 표준 파이프(|) 문법의 마크다운 표(Table)를 최소 1개 이상 포함하여 옵션을 한눈에 비교하세요.
5. 구체적 원화(원) 계산 시뮬레이션: 실제 가격 예시를 들어 몇 원 차이가 나는지 정확히 계산해 보여주세요.
6. 분량 및 구성: 약 2,500~3,200자 분량, H2(##) 소제목 5개(마지막 5번째 H2는 반드시 "## 자주 묻는 질문 (FAQ)"으로 작성하고 실제 검색어 형태의 Q&A 3문답 수록).
7. 쿠팡 수익 직결 프론트매터 필수 작성:
   - coupangKeyword: 이 글을 읽은 독자가 쿠팡에서 바로 사고 싶어질 구체적인 실제 상품 검색어 (2~4단어, 예: "포터블 모니터 16인치", "오쏘몰 이뮨 멀티비타민", "엑스트라버진 올리브오일 1L", "감열 바코드 프린터")
   - productTitle: 독자가 클릭하고 싶어지는 자연스러운 상품 비교 박스 제목 (큰따옴표 안에 특수문자 없이 작성)
   - productReason: 왜 지금 로켓배송 실판매가와 리뷰를 확인해보면 좋은지 1~2문장 설득 요약
   - targetTool: "${selectedTrack.targetTool}" 그대로 기입

[출력 형식 - 코드블록 \`\`\`markdown 으로 감싸지 말고 반드시 --- 로 바로 시작할 것]
---
title: "검색 유입용 구체적 롱테일 제목"
slug: "english-seo-slug"
date: "${today}"
excerpt: "검색 결과에 노출될 핵심 숫자 포함 2줄 요약 (마크다운 기호 없이 순수 텍스트)"
coupangKeyword: "구체적 쿠팡 상품 검색어"
productTitle: "이 글 독자를 위한 맞춤 상품 추천 제목"
productReason: "쿠팡 실판매가 확인이 유리한 구체적 이유 1문장"
targetTool: "${selectedTrack.targetTool}"
---

본문 내용...
`;

  const candidateModels = await resolveCandidateModels();
  console.log('사용 가능 모델 순서:', candidateModels.slice(0, 4).join(' -> '));

  let successCount = 0;
  const maxAttempts = Math.min(4, Math.max(3, candidateModels.length));

  for (let i = 0; i < maxAttempts; i++) {
    const targetModel = candidateModels[i % candidateModels.length];
    const startTs = Date.now();
    console.log(`\n[시도 ${i + 1}/${maxAttempts}] 모델 '${targetModel}' 호출 중 (제한시간 75초)...`);

    try {
      const config = {
        abortSignal: AbortSignal.timeout(75000),
      };

      if (targetModel.startsWith('gemini-3')) {
        config.thinkingConfig = {
          thinkingLevel: 'LOW',
        };
      }

      const response = await ai.models.generateContent({
        model: targetModel,
        contents: prompt,
        config,
      });

      let text = response.text || '';
      if (!text.trim()) {
        throw new Error('AI 응답 본문이 비어 있습니다.');
      }

      text = text.replace(/^```(markdown)?\r?\n/i, '').replace(/\r?\n```$/i, '').trim();

      const slugMatch = text.match(/slug:\s*["']?([a-z0-9-]+)["']?/i);
      const slug =
        slugMatch && slugMatch[1] ? slugMatch[1].toLowerCase() : `guide-${Date.now()}`;

      // YAML 파싱 안전성을 위해 프론트매터 줄별 공백 정제 (slug만 제거하고 수익화 메타데이터는 모두 보존!)
      text = text.replace(/^---\r?\n([\s\S]*?)\r?\n---/, (match, frontmatter) => {
        const cleanedLines = frontmatter
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => Boolean(line) && !/^slug:/i.test(line));
        return `---\n${cleanedLines.join('\n')}\n---`;
      });

      let filename = `${slug}.md`;
      if (fs.existsSync(path.join(tipsDir, filename))) {
        filename = `${slug}-${Date.now().toString().slice(-4)}.md`;
      }

      const filepath = path.join(tipsDir, filename);
      fs.writeFileSync(filepath, text + '\n', 'utf8');

      const elapsedSec = ((Date.now() - startTs) / 1000).toFixed(1);
      console.log(`✅ 고수익형 SEO 칼럼 생성 완료 (${elapsedSec}초 소요): ${filename}`);
      successCount++;
      break;
    } catch (error) {
      const elapsedSec = ((Date.now() - startTs) / 1000).toFixed(1);
      console.error(`❌ 시도 ${i + 1} 실패 (${targetModel}, ${elapsedSec}초 경과):`, error.message);
      if (i < maxAttempts - 1) {
        const waitSec = 8 * (i + 1);
        console.log(`${waitSec}초 대기 후 대체 모델로 재시도합니다...`);
        await new Promise((resolve) => setTimeout(resolve, waitSec * 1000));
      }
    }
  }

  if (successCount === 0) {
    console.error('모든 모델 시도가 실패했습니다.');
    process.exit(1);
  }
}

generatePost();
