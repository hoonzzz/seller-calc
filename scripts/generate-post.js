const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * 기본 모델(gemini-3.8-flash)이 503 혼잡 상태일 때 사용할 대체 모델 목록을 동적으로 조회
 */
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

async function generatePost() {
  if (!process.env.GEMINI_API_KEY) {
    console.error('GEMINI_API_KEY 환경변수가 설정되지 않았습니다.');
    process.exit(1);
  }

  const tipsDir = path.join(__dirname, '../src/content/tips');
  const existingFiles = fs.existsSync(tipsDir)
    ? fs.readdirSync(tipsDir).filter((f) => f.endsWith('.md'))
    : [];

  // 기존 글 제목을 읽어와 중복 주제 생성 방지
  const existingTitles = existingFiles
    .map((file) => {
      const content = fs.readFileSync(path.join(tipsDir, file), 'utf8');
      const match = content.match(/title:\s*["']?([^"'\n]+)["']?/i);
      return match ? match[1].trim() : file;
    })
    .slice(0, 30);

  const today = new Date().toISOString().split('T')[0];

  const prompt = `당신은 한국의 이커머스(네이버 스마트스토어, 쿠팡, 해외구매대행, 오픈마켓) 셀러들을 위한 실무 전문 에디터입니다.
아래 조건에 맞춰 기존 글과 겹치지 않는 완전히 새로운 실무 가이드 칼럼 1편을 작성해 주세요.

[기존 작성된 글 목록 - 이 주제들과 절대 겹치지 마세요]
${existingTitles.map((t) => `- ${t}`).join('\n')}

[조건]
1. 주제 예시: '쿠팡 아이템위너 방어 전략', '스마트스토어 리뷰 이벤트 및 Npay 포인트 활용법', '계절성 시즌 상품 재고 소진 전략', '원산지 표기법 및 KC인증 필수 품목 체크리스트', '도매꾹·오너클랜 위탁상품 상세페이지 가공법', '스토어 페널티·지식재산권 침해 예방 가이드' 등 실무에 바로 쓸 수 있는 구체적 주제 1개 선정
2. 분량: 약 2,500자 내외의 알찬 실무 칼럼으로 작성
3. 구조:
   - H2(##) 소제목 5개 포함
   - 각 소제목 아래 구체적인 실무 사례, 수치, 계산 예시를 포함한 3~4문단 작성
   - 마지막에 '핵심 요약 체크리스트' 섹션 포함
4. 포맷: 반드시 아래 Markdown Frontmatter 형식으로 시작 (코드블록 \`\`\`markdown 으로 감싸지 말 것)
5. slug는 주제를 나타내는 짧은 영문 소문자-하이픈 형태로 작성 (예: coupang-item-winner-defense)
6. date는 반드시 "${today}" 그대로 사용
7. excerpt는 마크다운 기호(** 등) 없이 순수 텍스트 2줄 이내로 작성

---
title: "구체적이고 실용적인 칼럼 제목"
slug: "english-seo-slug"
date: "${today}"
excerpt: "독자가 글의 핵심 가치를 바로 알 수 있는 순수 텍스트 요약 설명"
---

본문 내용...
`;

  const candidateModels = await resolveCandidateModels();
  console.log('사용 가능 모델 순서:', candidateModels.slice(0, 4).join(' -> '));

  let successCount = 0;
  const maxAttempts = Math.min(4, Math.max(3, candidateModels.length));

  for (let i = 0; i < maxAttempts; i++) {
    // 1차 시도는 gemini-3.8-flash, 503 혼잡 발생 시 다음 경량/대체 Flash 모델로 즉시 우회
    const targetModel = candidateModels[i % candidateModels.length];
    const startTs = Date.now();
    console.log(`\n[시도 ${i + 1}/${maxAttempts}] 모델 '${targetModel}' 호출 중 (제한시간 75초)...`);

    try {
      const config = {
        abortSignal: AbortSignal.timeout(75000),
      };

      // Gemini 3 계열 모델은 불필요한 장시간 추론(4~5분 소요)을 막기 위해 LOW 레벨 지정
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

      // 마크다운 코드블록(```markdown ... ```) 껍데기 제거
      text = text.replace(/^```(markdown)?\r?\n/i, '').replace(/\r?\n```$/i, '').trim();

      // slug 추출 후 프론트매터 정제
      const slugMatch = text.match(/slug:\s*["']?([a-z0-9-]+)["']?/i);
      const slug =
        slugMatch && slugMatch[1] ? slugMatch[1].toLowerCase() : `seller-guide-${Date.now()}`;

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
      console.log(`✅ 칼럼 생성 완료 (${elapsedSec}초 소요): ${filename}`);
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
