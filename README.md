# 🕹️ 톡톡 오락실 (TokTok Arcade)

> **QR 코드 하나로 최대 60팀 · 수백 명이 함께 즐기는 60종 오리지널 실시간 미니게임 오락실**  
> 별도 앱 설치·회원가입·빌드 과정 없이 GitHub Pages + Firebase Realtime Database로 즉시 배포할 수 있는 독립 서비스입니다.

---

## ✨ 주요 기능

- **6개 카테고리 × 10종 = 총 60종 오리지널 미니게임**
- **팀전(2~60팀) & 개인전** 자유 전환, 팀 이름 커스텀, 팀당 대표 선수 인원 제한(선착순 + 응원단 모드), 라운드 MVP 발표
- **실시간 동기화**: Firebase Realtime Database 기반 서버 시간 오프셋 동기화(전원 동시 3-2-1 카운트다운) + 실시간 순위 중계
- **진행자 편의 기능**:
  - 60종 카테고리 필터·검색·랜덤 룰렛 뽑기(`R`)
  - 참가자 화면 미리보기 iframe
  - 제한시간 조절, 중간 종료(`E`), 라운드 무효(`ESC`), 보너스/감점 지급(`P`), 누적 순위(`S`), 최종 시상대+축포(`A`)
  - 진행자 스마트폰 리모컨 (`remote.html`)
  - Web Audio API 내장 효과음 & 배경음악(`B`)
- **로컬 데모 모드 & 단독 체험 모드**:
  - Firebase 설정이 없어도 `index.html`의 **[👤 참가자 테스트]** 버튼으로 같은 브라우저 탭 간 실시간 테스트 가능
  - `play.html?test=게임ID` 주소로 60종 중 원하는 게임 단독 체험 가능

---

## 🚀 새 GitHub 저장소로 분리해서 올리는 방법

기존 `MeoriTokTok` 저장소는 그대로 유지하고, 새 저장소(예: `curious-commons/minigame`)를 만들어 배포합니다.

### 1단계: GitHub에서 새 저장소 만들기
1. GitHub 로그인 → 우측 상단 **+** → **New repository** 클릭
2. Repository name 입력 (예: `minigame` 또는 `TokTokArcade`) → **Public** 선택 → **Create repository**
3. 로컬 폴더(`d:\workspace\minigame`)의 모든 파일을 새 저장소의 `main` 브랜치에 업로드(Git push 또는 GitHub 웹 Upload files)합니다.
   ```bash
   git init
   git add .
   git commit -m "feat: 톡톡 오락실 60종 미니게임 서비스 구축"
   git branch -M main
   git remote add origin https://github.com/curious-commons/<새저장소이름>.git
   git push -u origin main
   ```

### 2단계: GitHub Pages 활성화
1. 새 저장소 → **Settings** → **Pages**
2. **Build and deployment → Source**를 **GitHub Actions**로 선택
3. `main` 브랜치에 push되면 `.github/workflows/deploy.yml`이 자동 실행되어 배포됩니다.
   - 진행 화면: `https://curious-commons.github.io/<새저장소이름>/`
   - 참가자 화면: 진행 화면의 QR 코드 스캔 (`.../play.html?r=방코드`)

### 3단계: Firebase Realtime Database 연동 (`MeoriTokTok` 프로젝트 재사용 가능!)
이 서비스는 DB 최상위 경로를 `arcade_rooms/`로 분리해 두었으므로, **기존 `MeoriTokTok`의 Firebase 프로젝트를 그대로 재사용해도 데이터가 절대 충돌하지 않습니다.**

1. 새 GitHub 저장소 → **Settings → Secrets and variables → Actions → Variables** 탭에서 `MeoriTokTok`과 동일한 변수를 등록합니다:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_DATABASE_URL`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
2. Firebase 콘솔 → **Realtime Database → 규칙(Rules)**에 `arcade_rooms` 경로를 허용합니다:
   ```json
   {
     "rules": {
       "rooms": { ".read": true, ".write": true },
       "arcade_rooms": { ".read": true, ".write": true }
     }
   }
   ```
3. (선택) GitHub Variables 없이 빠르게 테스트하려면, 배포된 진행 화면 상단의 **[⚙ 서버]** 버튼을 눌러 Firebase 정보를 브라우저에 바로 입력할 수도 있습니다.

---

## 🎮 60종 미니게임 목록

### 1. 액티브·터치 (10종)
`turbo_tap` 터보 연타 · `dual_sprint` 교차 전력질주 · `wipe_clean` 유리창 닦기 · `balloon_pump` 펌프 터뜨리기 · `tug_pull` 줄다리기 당기기 · `multi_hold` 멀티 핑거 홀드 · `red_green_dash` 멈춰라 질주 · `wood_chop` 장작 패기 · `dig_treasure` 보물 굴착기 · `bubble_pop_wrap` 뽁뽁이 터뜨리기

### 2. 순발력·타이밍 (10종)
`flash_react` 빛의 반응속도 · `blind_10sec` 감각 10초 멈추기 · `mole_bonk` 두더지 팡팡 · `color_balloon` 지정색 풍선잡기 · `piano_dash` 리듬 건반 질주 · `arrow_reverse` 반전 화살표 · `needle_stop` 골든 존 스톱 · `quick_draw` 서부 결투 · `rhythm_drop` 노트 히트 · `bomb_defuse` 시한폭탄 해체

### 3. 아케이드·조작 (10종)
`meteor_dodge` 운석 회피 비행 · `target_track` 원 안을 지켜라 · `tower_stack` 스카이 타워 · `snake_feast` 뱀 사과 먹기 · `flap_bird` 파닥파닥 비행 · `brick_smash` 네온 벽돌깨기 · `fruit_slice` 과일 슬라이스 · `hoop_shoot` 무빙 농구 슛 · `catcher_rain` 보석 바구니 · `soccer_pk` 승부차기 슛

### 4. 두뇌·수리 (10종)
`speed_math` 스피드 암산 · `number_hunter` 1~20 숫자 사냥 · `make_ten` 합쳐서 10 만들기 · `vault_crack` 1~50 금고 해독 · `color_trap` 스트룹 색깔 함정 · `order_rps` 청개구리 가위바위보 · `fast_sort` 좌우 분류왕 · `bigger_side` 어느 쪽이 클까? · `odd_even_blitz` 홀짝 판독기 · `change_master` 거스름돈 계산

### 5. 기억·눈썰미 (10종)
`pattern_echo` 불빛 순서 기억 · `digit_flash` 순간 숫자 암기 · `card_match` 그림 짝 맞추기 · `tint_finder` 미세 색감 찾기 · `hidden_glyph` 숨은 한글 찾기 · `perfect_circle` 완벽한 원 그리기 · `emoji_count` 몇 개일까? · `grid_memory` 타일 위치 기억 · `mirror_match` 똑같은 그림 찾기 · `line_measure` 눈대중 길이 맞추기

### 6. 퀴즈·소리·센서 (10종)
`chosung_quiz` 초성 퀴즈 · `ox_trivia` OX 상식 퀴즈 · `emoji_decode` 이모지 해석 퀴즈 · `pun_quiz` 아재 넌센스 퀴즈 · `proverb_fill` 속담 빈칸 퀴즈 · `shout_meter` 데시벨 함성왕(🎤) · `long_breath` 롱톤 버티기(🎤) · `candle_blow` 생일 촛불 끄기(🎤) · `silence_master` 절대 침묵왕(🎤) · `shake_freeze` 흔들어! 얼음 땡(📳)

---

## 📁 프로젝트 구조

```text
minigame/
├── index.html                  # 진행자 화면 (PC/프로젝터용)
├── play.html                   # 참가자 화면 (모바일용, ?r=방코드 / ?test=게임ID)
├── remote.html                 # 진행자 스마트폰 리모컨
├── config.js                   # Firebase 설정 (Actions 자동 주입)
├── css/
│   ├── theme.css               # 공통 디자인 시스템
│   ├── host.css                # 진행자 UI 스타일
│   └── play.css                # 참가자 & 미니게임 공용 스타일
├── js/
│   ├── core.js                 # Firebase/데모 DB, 순위 계산, 오디오, 마이크/센서 헬퍼
│   ├── data.js                 # 한국어 퀴즈·속담·초성·이모지·넌센스·분류 데이터셋
│   ├── catalog.js              # 60종 게임 카탈로그 & 6개 카테고리 정의
│   ├── host.js                 # 진행자 컨트롤러
│   ├── play.js                 # 참가자 컨트롤러
│   ├── remote.js               # 리모컨 컨트롤러
│   └── games/
│       ├── cat1-action.js      # 액티브·터치 10종
│       ├── cat2-reflex.js      # 순발력·타이밍 10종
│       ├── cat3-arcade.js      # 아케이드·조작 10종
│       ├── cat4-brain.js       # 두뇌·수리 10종
│       ├── cat5-memory.js      # 기억·눈썰미 10종
│       └── cat6-quiz-sense.js  # 퀴즈·소리·센서 10종
└── .github/workflows/
    └── deploy.yml              # GitHub Pages 자동 배포 워크플로우
```
