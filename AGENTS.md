# 셀러마진 (SellerMargin / `seller-calc`) 영구 인수인계서 & AI 에이전트 지침서

이 문서는 새 PC 이전 및 향후 모든 AI 에이전트/개발자 세션에서 프로젝트 맥락을 100% 동일하게 이어가기 위한 공식 기준 문서입니다. 작업 시작 전 반드시 숙지하세요.

---

## 1. 프로젝트 핵심 요약 및 운영 환경

- **서비스명**: 셀러마진 (SellerMargin) — 이커머스 셀러 마진율 계산기 & 해외직구 관부가세·단위가격 비교 수익화 플랫폼
- **GitHub 원격 저장소**: `https://github.com/hoonzzz/seller-calc.git` (기본 브랜치: `main`)
- **운영 호스팅 (Production)**: **Cloudflare Pages** (무제한 대역폭 무료 플랜 + Pages Edge Functions)
  - **공식 대표 도메인**: `https://seller-calc-dkh.pages.dev`
  - **Cloudflare 빌드 명령**: `npm run build:cf` (또는 `npm run build` — `CF_PAGES=1` 자동 감지)
  - **Cloudflare 출력 디렉터리**: `out`
  - *(참고: 과거 사용하던 Vercel 무료 플랜은 전송량 한도 초과 및 상업 이용 제한으로 완전히 폐기하고 Cloudflare Pages로 이전 완료됨)*

---

## 2. 필수 준수 규칙 (한국어 & 보안 최우선)

1. **[언어 설정] 한국어 전용**
   - 사용자에게 제공하는 모든 답변과 설명, 코드 내 주석(Comments), 콘솔/에러 로그 메시지는 **한국어**로 작성합니다.
   - 전문 용어는 쉬운 한국어로 풀어서 설명하고 필요시 영문을 괄호 안에 병기합니다.
2. **[보안 철저] 비밀 키 격리 및 보안 검증**
   - `.env`, `.env.local`, `.dev.vars` 등 비밀 키 파일과 API 키·토큰 값은 **절대 코드에 하드코딩하거나 Git에 커밋하지 않습니다.** (템플릿인 `.env.example`만 커밋 허용)
   - 모든 외부 제휴 링크(`target="_blank"`)에는 탭내빙 방지 및 검색엔진 정책 준수를 위해 `rel="noopener noreferrer sponsored"` 속성과 공정거래위원회 대가성 문구를 반드시 포함합니다.
3. **[에러 대응]**
   - 에러 발생 시 기술적인 원인뿐만 아니라 사용자가 바로 조치할 수 있는 구체적인 해결 방법을 한국어로 안내합니다.
4. **[작업 전 `git pull --rebase` 필수]**
   - GitHub Actions 자동 블로그 봇(`auto-blog.yml`)이 매일 오전 새 마크다운 칼럼(`src/content/tips/*.md`)을 자동 커밋하므로, 로컬에서 작업하거나 푸시하기 전 반드시 `git pull --rebase`로 원격 변경사항을 먼저 동기화하세요.

---

## 3. 핵심 아키텍처 및 폴더 구조

### 3.1 주요 페이지 (`src/app/`)
- `/` (`src/app/page.tsx`): 4단계 쇼핑몰 마진 계산기(국세청 부가세 공급대가 `÷ 11` 수식 반영) + 실시간 시세·도매원가 역산기(`SearchBar.tsx`) + 포장 원가 & 사업자 장비 절세 시뮬레이터(`ProfitBoostWidgets.tsx`) + 모바일 하단 고정 실시간 마진 바
- `/customs` (`src/app/customs/page.tsx`): 해외직구 관부가세 계산기 vs 쿠팡 로켓배송·로켓직구 실시간 최저가 비교기(`CustomsCompareCalculator.tsx`)
- `/unit-price` (`src/app/unit-price/page.tsx`): 생필품·식품 100g·100ml·1개당 단위가격 최저가 비교기(`UnitPriceCompare.tsx`)
- `/supplies` (`src/app/supplies/page.tsx`): 택배박스 표준 호수 치수표 & 대량 부자재 시세 조회기(`SuppliesLiveExplorer.tsx`)
- `/tips` & `/tips/[slug]`: `remark-gfm` 반응형 비교표(`<table>`) 지원 마크다운 칼럼 + 글별 맞춤 쿠팡 상품 4종 자동 매칭(`TipToolkitWidget.tsx`) + 연관 글 추천
- `/sitemap.xml`, `/robots.txt`, `/rss.xml`: 빌드 시점에 정적 파일로 자동 생성됨 (`src/lib/site.ts`의 대표 도메인 기준)

### 3.2 하이브리드 정적 빌드 + 엣지 서버리스 API 구조 (⚠️ 수정 시 필독!)
- **운영 배포 (`Cloudflare Pages`)**:
  - `scripts/smart-build.mjs`가 실행되어 정적 빌드 중 `src/app/api` 폴더를 임시 분리한 뒤 Next.js `output: 'export'`로 모든 페이지를 `out/` 폴더에 생성하고 `src/app/api`를 자동 복원합니다.
  - 실제 운영 서버의 `/api/*` 요청은 루트의 **`functions/api/*`** (`cf-lib/coupang-edge.js` 포함)가 Cloudflare Pages Edge Functions로 처리하며 Cloudflare 글로벌 엣지 캐시(`caches.default`, 6시간)가 적용되어 있습니다.
  - `cf-lib/coupang-edge.js`는 별도의 Node 호환성 플래그 없이 동작하도록 웹 표준 **Web Crypto API (`crypto.subtle`)**만 사용합니다(여기에 Node 전용 `fs`, `crypto` 모듈을 import하면 빌드/런타임 오류가 발생하니 주의!).
- **로컬 개발 (`npm run dev`)**:
  - `src/app/api/*` 및 `src/lib/coupang.ts`가 로컬 개발 서버에서 동일 스펙으로 API 요청을 처리합니다.
- **API 수정 원칙**: `/api/coupang`, `/api/coupang/search`, `/api/search` 로직을 변경할 때는 **`functions/api/*`와 `src/app/api/*` 양쪽을 반드시 동일하게 유지**하세요.

### 3.3 무인 자동화 파이프라인 (`.github/workflows/`)
1. **`auto-blog.yml` (`scripts/generate-post.js`)**:
   - 매일 한국시간 오전 08:23 (`23 23 * * *` UTC) 실행.
   - `gemini-flash-lite-latest` (무료 티어, 약 10초 소요)를 사용해 3대 수익 트랙(직구 관세 / 생필품 단위가격 / 셀러 실무) 장문 SEO 칼럼 1편을 생성하고 프론트매터에 `coupangKeyword`, `targetTool`을 자동 매칭해 푸시합니다.
2. **`sns-cron.yml` (`scripts/sns_auto_poster.ts`)**:
   - 매일 한국시간 5회 골든타임(08:30, 12:00, 15:30, 18:30, 21:30) 실행.
   - 스레드(Threads) 노출 제한을 우회하기 위해 **1단계 본문(노링크 정보 훅) 발행 후 3초 뒤 첫 답글(`reply_to_id`)로 사이트 링크를 자동 등록**합니다.
   - ⚠️ Meta Threads 장기 토큰(`THREADS_ACCESS_TOKEN`)은 **60일마다 만료**되므로 만료 전 Meta 개발자 콘솔에서 재발급해 GitHub Secrets를 갱신해야 합니다.

---

## 4. 절대 임의로 삭제·훼손하면 안 되는 항목

1. **`src/app/layout.tsx` 및 `public/ads.txt`의 인증·광고 코드**:
   - 구글 애드센스 게시자 ID (`ca-pub-1497636547853445`) 및 스크립트
   - 구글 서치 콘솔 소유권 확인 메타태그 (`google-site-verification`)
   - 네이버 서치어드바이저 소유권 확인 메타태그 (`naver-site-verification`)
2. **쿠팡 API HMAC-SHA256 서명 규격**:
   - 쿠팡 오픈 API 서명 메시지(`datetime + method + path + query`) 생성 시 쿼리스트링 앞의 **물음표(`?`) 기호가 포함되면 `401 Unauthorized` 에러**가 발생합니다. 반드시 `split('?')` 구조를 유지하세요.
3. **쿠팡 `subId` 채널 트래킹 값**:
   - 쿠팡 파트너스 채널별 리포트 분석을 위해 위치별 고유 `subId`(`calc_result`, `search_bench`, `packing_sim`, `tax_equip`, `customs_buy`, `unit_price`, `supplies_hub`, `blog_tips`)를 유지하세요.
4. **애드센스 친화적 초기 정적 HTML 유지**:
   - 정적 빌드된 초기 HTML(`out/*.html`) 안에 외부 제휴 단축링크(`link.coupang.com`)가 직접 박히지 않고 클라이언트 마운트(`useEffect`) 이후 API를 통해 렌더링되는 현재 구조를 유지하세요.

---

## 5. 환경변수 목록 (값은 비밀 보관, 키 이름만 참조)

| 변수명 | 필수 여부 | 등록 위치 | 용도 |
| :--- | :--- | :--- | :--- |
| `COUPANG_ACCESS_KEY` | 필수 | Cloudflare Pages 환경변수 / 로컬 `.env.local` | 쿠팡 파트너스 오픈 API Access Key |
| `COUPANG_SECRET_KEY` | 필수 | Cloudflare Pages 환경변수 / 로컬 `.env.local` | 쿠팡 파트너스 오픈 API Secret Key |
| `NAVER_CLIENT_ID` | 선택 | Cloudflare Pages 환경변수 / 로컬 `.env.local` | 네이버 데이터랩 트렌드 API Client ID |
| `NAVER_CLIENT_SECRET` | 선택 | Cloudflare Pages 환경변수 / 로컬 `.env.local` | 네이버 데이터랩 트렌드 API Client Secret |
| `NEXT_PUBLIC_SITE_URL` | 선택 | Cloudflare Pages 환경변수 | 기본값 `https://seller-calc-dkh.pages.dev` (커스텀 도메인 연결 시 변경) |
| `GEMINI_API_KEY` | 자동화 필수 | GitHub Actions Secrets | 매일 자동 칼럼 생성용 Google AI Studio 무료 API 키 |
| `THREADS_USER_ID` | 자동화 필수 | GitHub Actions Secrets | 스레드 자동 포스팅 대상 계정 User ID |
| `THREADS_ACCESS_TOKEN` | 자동화 필수 | GitHub Actions Secrets | 스레드 API 장기 액세스 토큰 (`THAA...`, 60일 주기 갱신) |

---

## 6. 새 PC(Windows) 환경 1분 복원 방법

새 PC에서 아래 명령을 순서대로 실행하거나, 클론 후 `scripts\setup_new_pc.cmd` 파일을 더블클릭(또는 터미널 실행)하면 모든 세팅이 자동으로 완료됩니다.

```powershell
# 1. Git이 아직 없다면 winget으로 Git 먼저 설치 (설치 후 새 터미널 열기)
winget install --id Git.Git -e --source winget

# 2. 저장소 복제 및 폴더 이동
git clone https://github.com/hoonzzz/seller-calc.git
cd seller-calc

# 3. 원클릭 자동 복원 스크립트 실행 (Node.js LTS 점검·설치, npm ci, .env.local 생성, 빌드 검증 자동 수행)
.\scripts\setup_new_pc.cmd
```

복원 완료 후:
1. 생성된 `.env.local` 파일을 열어 로컬 테스트에 필요한 `COUPANG_ACCESS_KEY`, `COUPANG_SECRET_KEY` 등을 입력합니다.
2. `npm run dev` 실행 후 `http://localhost:3000`에서 로컬 개발을 바로 이어갈 수 있습니다.
3. 코드 수정 후 `git push origin main`을 실행하면 Cloudflare Pages(`https://seller-calc-dkh.pages.dev`)에 1분 내 자동 배포됩니다.
