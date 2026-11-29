const fs = require('fs');
const path = require('path');
const { GoogleGenAI } = require('@google/genai');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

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

  const POSTS_PER_RUN = 1;
  let successCount = 0;

  for (let p = 0; p < POSTS_PER_RUN; p++) {
    console.log(`\nGenerating post ${p + 1} of ${POSTS_PER_RUN}...`);

    const prompt = `당신은 한국의 이커머스(네이버 스마트스토어, 쿠팡, 해외구매대행, 오픈마켓) 셀러들을 위한 실무 전문 에디터입니다.
아래 조건에 맞춰 기존 글과 겹치지 않는 완전히 새로운 실무 가이드 칼럼 1편을 작성해 주세요.

[기존 작성된 글 목록 - 이 주제들과 절대 겹치지 마세요]
${existingTitles.map((t) => `- ${t}`).join('\n')}

[조건]
1. 주제 예시: '쿠팡 아이템위너 방어 전략', '스마트스토어 리뷰 이벤트 및 Npay 포인트 활용법', '계절성 시즌 상품 재고 소진 전략', '원산지 표기법 및 KC인증 필수 품목 체크리스트', '도매꾹·오너클랜 위탁상품 상세페이지 가공법', '스토어 페널티·지식재산권 침해 예방 가이드' 등 실무에 바로 쓸 수 있는 구체적 주제 1개 선정
2. 분량: 최소 2,500자 이상의 깊이 있는 장문으로 작성
3. 구조:
   - H2(##) 소제목 5개 이상 포함
   - 각 소제목 아래 구체적인 실무 사례, 수치, 계산 예시를 포함한 3~5문단 작성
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

    let retries = 3;

    for (let i = 0; i < retries; i++) {
      try {
        const response = await ai.models.generateContent({
          model: 'gemini-2.5-flash',
          contents: prompt,
        });

        let text = response.text || '';
        if (!text.trim()) {
          throw new Error('AI 응답 본문이 비어 있습니다.');
        }

        // 마크다운 코드블록(```markdown ... ```)으로 감싸서 응답할 경우 껍데기 제거
        text = text.replace(/^```(markdown)?\r?\n/i, '').replace(/\r?\n```$/i, '').trim();

        // slug 추출 후 프론트매터에서는 깔끔한 표준 필드(title, date, excerpt)만 유지
        const slugMatch = text.match(/slug:\s*["']?([a-z0-9-]+)["']?/i);
        let slug = slugMatch && slugMatch[1] ? slugMatch[1].toLowerCase() : `seller-guide-${Date.now()}`;

        // 프론트매터(---) 내부 들여쓰기 및 공백 정제 (YAMLException 방지)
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

        console.log(`Successfully generated post: ${filename}`);
        successCount++;
        break;
      } catch (error) {
        console.error(`Attempt ${i + 1} failed:`, error.message);
        if (i < retries - 1) {
          console.log('Retrying in 5 seconds...');
          await new Promise((resolve) => setTimeout(resolve, 5000));
        }
      }
    }

    await new Promise((resolve) => setTimeout(resolve, 2000));
  }

  if (successCount === 0) {
    console.error('All posts failed to generate.');
    process.exit(1);
  } else {
    console.log(`\nSuccessfully generated ${successCount} post(s)!`);
  }
}

generatePost();
