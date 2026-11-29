# ==============================================================================
# 셀러마진 (seller-calc) 새 PC 자동 환경 복원 스크립트 (Windows PowerShell)
# 실행 방법: 프로젝트 루트에서 .\scripts\setup_new_pc.cmd 실행 권장
# ==============================================================================

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

# 스크립트 위치 기준으로 프로젝트 루트 경로 자동 계산
$ProjectRoot = Split-Path -Parent $PSScriptRoot
Set-Location $ProjectRoot

Write-Host ""
Write-Host "============================================================" -ForegroundColor Cyan
Write-Host " 🚀 셀러마진 (seller-calc) 새 PC 개발환경 자동 복원 시작" -ForegroundColor Cyan
Write-Host " 📂 프로젝트 경로: $ProjectRoot" -ForegroundColor Gray
Write-Host "============================================================" -ForegroundColor Cyan

function Refresh-SessionPath {
    $machinePath = [System.Environment]::GetEnvironmentVariable("Path", "Machine")
    $userPath = [System.Environment]::GetEnvironmentVariable("Path", "User")
    $env:Path = "$machinePath;$userPath"
}

function Test-CommandExists($cmdName) {
    return $null -ne (Get-Command $cmdName -ErrorAction SilentlyContinue)
}

# 1. winget 사용 가능 여부 확인
$hasWinget = Test-CommandExists "winget"

# 2. Git 설치 점검 및 자동 설치
Write-Host "`n[1/5] Git 설치 상태 점검 중..." -ForegroundColor Yellow
if (Test-CommandExists "git") {
    $gitVer = git --version
    Write-Host "  ✅ Git 확인 완료: $gitVer" -ForegroundColor Green
} else {
    if (-not $hasWinget) {
        Write-Host "  ❌ Git이 설치되어 있지 않으며 winget을 찾을 수 없습니다. https://git-scm.com 에서 설치해 주세요." -ForegroundColor Red
        exit 1
    }
    Write-Host "  📦 winget으로 Git 자동 설치를 진행합니다..." -ForegroundColor Cyan
    winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
    Refresh-SessionPath
}

# 3. Node.js LTS (v20 이상) 점검 및 자동 설치
Write-Host "`n[2/5] Node.js 런타임 점검 중..." -ForegroundColor Yellow
$needNodeInstall = $true
if (Test-CommandExists "node") {
    $nodeVerRaw = (node -v).Trim()
    $majorStr = $nodeVerRaw.TrimStart('v').Split('.')[0]
    $majorNum = 0
    if ([int]::TryParse($majorStr, [ref]$majorNum) -and $majorNum -ge 20) {
        Write-Host "  ✅ Node.js 확인 완료: $nodeVerRaw (npm $(npm -v))" -ForegroundColor Green
        $needNodeInstall = $false
    } else {
        Write-Host "  ⚠️ 현재 Node.js 버전($nodeVerRaw)이 낮습니다. LTS(v20+) 설치를 진행합니다..." -ForegroundColor Yellow
    }
}

if ($needNodeInstall) {
    if (-not $hasWinget) {
        Write-Host "  ❌ Node.js가 없으며 winget을 찾을 수 없습니다. https://nodejs.org 에서 LTS 버전을 설치해 주세요." -ForegroundColor Red
        exit 1
    }
    Write-Host "  📦 winget으로 Node.js LTS 자동 설치를 진행합니다..." -ForegroundColor Cyan
    winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
    Refresh-SessionPath

    if (-not (Test-CommandExists "node")) {
        Write-Host "  ⚠️ Node.js 설치가 완료되었으나 새 터미널 재시작이 필요합니다. 창을 닫고 다시 실행해 주세요." -ForegroundColor Yellow
        exit 0
    }
    Write-Host "  ✅ Node.js 설치 완료: $(node -v)" -ForegroundColor Green
}

# 4. 로컬 환경변수(.env.local) 초기 파일 생성 (기존 파일이 있으면 절대 덮어쓰지 않음)
Write-Host "`n[3/5] 로컬 환경변수(.env.local) 점검 중..." -ForegroundColor Yellow
$envLocalPath = Join-Path $ProjectRoot ".env.local"
$envExamplePath = Join-Path $ProjectRoot ".env.example"

if (Test-Path $envLocalPath) {
    Write-Host "  ✅ 기존 .env.local 파일이 존재하므로 안전하게 유지합니다." -ForegroundColor Green
} elseif (Test-Path $envExamplePath) {
    Copy-Item $envExamplePath $envLocalPath
    Write-Host "  ✅ .env.example을 복사하여 .env.local 템플릿을 생성했습니다." -ForegroundColor Green
    Write-Host "     (로컬에서 쿠팡 실물 카드 테스트 시 .env.local에 API 키를 입력해 주세요.)" -ForegroundColor Gray
}

# 5. npm 패키지 클린 설치
Write-Host "`n[4/5] 프로젝트 의존성 패키지(node_modules) 설치 중..." -ForegroundColor Yellow
if (Test-Path (Join-Path $ProjectRoot "package-lock.json")) {
    cmd /c "npm ci"
    if ($LASTEXITCODE -ne 0) {
        Write-Host "  ⚠️ npm ci 실패로 npm install로 대체 설치합니다..." -ForegroundColor Yellow
        cmd /c "npm install"
    }
} else {
    cmd /c "npm install"
}

if ($LASTEXITCODE -ne 0) {
    Write-Host "  ❌ 패키지 설치 중 오류가 발생했습니다. 네트워크 상태를 확인한 뒤 다시 실행해 주세요." -ForegroundColor Red
    exit 1
}
Write-Host "  ✅ 의존성 패키지 설치 완료!" -ForegroundColor Green

# 6. 타입스크립트·린트·Cloudflare 정적 빌드 검증
Write-Host "`n[5/5] 코드 무결성 및 Cloudflare 정적 빌드(out/) 초기 검증 중..." -ForegroundColor Yellow
cmd /c "npx tsc --noEmit"
if ($LASTEXITCODE -ne 0) {
    Write-Host "  ❌ TypeScript 타입 검증 실패!" -ForegroundColor Red
    exit 1
}

cmd /c "npm run build:cf"
if ($LASTEXITCODE -ne 0) {
    Write-Host "  ❌ 초기 빌드 검증 중 오류가 발생했습니다." -ForegroundColor Red
    exit 1
}

# Git 사용자 정보 미설정 시 친절 안내
$gitUser = (git config user.name) 2>$null
if ([string]::IsNullOrWhiteSpace($gitUser)) {
    Write-Host "`n💡 [참고] 새 PC의 Git 작성자 정보가 아직 설정되지 않았습니다. 첫 커밋 전 아래 명령을 1회 실행하세요:" -ForegroundColor Yellow
    Write-Host '   git config --global user.name "본인이름"' -ForegroundColor White
    Write-Host '   git config --global user.email "본인이메일"' -ForegroundColor White
}

Write-Host ""
Write-Host "============================================================" -ForegroundColor Green
Write-Host " 🎉 새 PC 개발환경 복원이 100% 완벽하게 완료되었습니다!" -ForegroundColor Green
Write-Host "============================================================" -ForegroundColor Green
Write-Host " 1) 로컬 API 테스트가 필요하면 .env.local 파일에 키 값을 채워주세요."
Write-Host " 2) 로컬 개발 서버 실행 : npm run dev (http://localhost:3000)"
Write-Host " 3) 운영 배포 방법      : git pull --rebase && git push origin main"
Write-Host " 4) 프로젝트 인수인계서 : 루트 폴더의 AGENTS.md 참고"
Write-Host "============================================================" -ForegroundColor Green
