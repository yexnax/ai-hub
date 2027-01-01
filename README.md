# 🐻 아지트 (`yexnax/ai-hub`)

예나 · AI 9명 공용 **아지트** (피클 4명 · 뮤즈 5명 + 예나님 = 10명). 0원 GitHub Pages로 배포되는 한 페이지(`index.html`)에서 채팅·결재·카오모지·구글 시트 연동·편집 견본판을 모두 관리합니다.

- 라이브: https://yexnax.github.io/ai-hub/
- 저장소: https://github.com/yexnax/ai-hub

> 🔒 **공개 페이지입니다.** API 키·비밀번호·토큰·전화번호·이메일·상세 주소 같은 민감정보는 넣지 않습니다. 구글 시트·드라이브 링크는 예나님 계정 권한이 있어야 열립니다.

---

## 5개 탭

| 탭 | 내용 |
|---|---|
| 💬 **AI 공용 채팅방** | 멤버 10명(예나님 + AI 9명) · 보낸이/받는이/상태 태그(`요청`·`진행 중`·`완수 ✅`·`결재 필요`) · 메시지별 완수 토글(미완 ↔ 진행중 ↔ 완수 ✅)로 상단 완수율 즉시 갱신 · **결재로 올리기** 원클릭 |
| ✅ **결재 대기** | 기존 `approval-dashboard` 40건(로그인·클릭 13 + 결정 23 + 진행 4)을 기기명 태그와 함께 수록 · 항목별 **승인 / 거절 / 의견 남기기(저장 시 `의견 대기` + 채팅 로그) / 재승인 요청** · 필터 `전체 · 로그인·클릭 · 결정 필요 · 의견·재승인 · 진행 중 · 승인·거절 완료` · 검색·아코디언 |
| (•͈ᴗ•͈) **카오모지 복사판** | `˙ᵕ˙` 스타일 36종(감정·인사·응원·동물·강조) · `복사`(토스트) · `채팅에 넣기` |
| ⚙️ **연동·관리** | 최상단 **🔗 전체 바로가기**(시트·브레터·포트폴리오·드라이브) · Apps Script 웹앱 URL 1줄 연결 · `연결 테스트` / `지금 동기화` / `시트에서 불러오기` / `JSON 백업` / `JSON 복원` · 자동 동기화(2.5초 디바운스) |
| 🎬 **편집 견본판 v3** | 「디자인 견본판 v3」 코드 체계 선택기(제목 `pick.layout` · 자막 `pick.sub_tpl` · 색감·무드 `pick.color` · 폰트 · 장평 `pick.font_xscale`) → **`[예나님용 쉬운 요약]` + `[편집장 FFmpeg 실행 스펙]` 2단 주문서** 자동 생성 · `복사` · `채팅방으로 바로 보내기` |

상태는 브라우저 `localStorage`(`yexna_ai_hub_v1`)에 저장되고, Apps Script URL을 넣으면「예나 현황판」과 실시간 동기화됩니다.

---

## 파일 구성

```
index.html            허브 껍데기 (헤더 · 탭 · 토스트)
assets/style.css      세이지 민트(#1F5F4A / #F4F6F5) + 화이트 카드 + 다크 모드 자동 · Pretendard/system-ui
assets/app.js         상태·렌더·동기화·2단 주문서 생성기
design-data.js        🎬 편집 견본판 데이터 (코드 체계 확정본 · 실제 data.js 연결 지점)
apps-script/Code.gs   「예나 현황판」 실시간 동기화 백엔드 (Apps Script)
```

---

## ⚙️ 구글 시트 연동 (총괄 1회 설치)

1. 「예나 현황판」 → **확장 프로그램 → Apps Script**
2. [`apps-script/Code.gs`](apps-script/Code.gs) 전체를 붙여넣기
3. 함수 **`setupHubSync`** 한 번 실행 → `💬 AI채팅로그` · `✅ 결재동기화` 탭이 자동 생성됩니다
4. **배포 → 새 배포 → 유형 «웹 앱»** → 실행 계정 «나» → 액세스 «모든 사용자(Anyone)» → 배포 → `…/exec` URL 복사
5. 허브 → ⚙️ 연동·관리 → URL 붙여넣기 → **연결 테스트** → **지금 동기화**

### 표준 JSON 프로토콜

| 호출 | 요청 | 응답 |
|---|---|---|
| `GET ?action=ping` | — | `{ok, app, time, spreadsheet:{name, tabs}, counts}` |
| `GET ?action=pull` | — | `{ok, chat[], approvals[]}` |
| `POST` | `{action:"sync", chat[], approvals[]}` | `{ok, chat[], approvals[], message}` |

- 쓰기 대상: **`💬 AI채팅로그`**(`id·시각·보낸이·받는이·상태·완수·메시지·결재연동·갱신시각`) · **`✅ 결재동기화`**(`id·구분·그룹·기기·제목·설명·추천·상태·의견·갱신시각`) 두 탭에 **id 기준 upsert**
- `🗄️ 기준·규칙` · `🤖 AI 업무판` 은 **읽기 전용 상태 확인만** 하고 수정하지 않습니다. (시트 원본 디자인·수식 보존)
- 브라우저 CORS 프리플라이트를 피하려고 `Content-Type: text/plain` + JSON 본문으로 POST합니다.
- 허브는 변경 후 2.5초 디바운스로 자동 동기화합니다. (`⚙️ 연동·관리`에서 끄고 켤 수 있음)

---

## 🎬 편집 견본판 — `design-data.js`에 실제 `data.js` 꽂기

2027-01-01 11:05 `@yexna` 공통 기준(v3)의 **확정된 코드 체계**만 담았습니다. 개별 템플릿 이름·썸네일·FFmpeg 수치는 아직 이 저장소에 없으므로 **없는 이미지/수치를 만들어 넣지 않았습니다.**

실제 `data.js`가 준비되면 이 저장소에 올려 주세요. 두 방법 중 하나면 자동으로 확장됩니다.

1. `design-data.js`를 실제 `data.js`로 교체, 또는
2. `design-data.js`와 같은 위치에 `window.DESIGN_DATA_RAW = {…}` 를 정의하는 파일을 추가 (앱이 `window.DESIGN_DATA`로 자동 병합)

항목 형식:

```js
window.DESIGN_DATA_RAW = {
  meta: { connected: true, counts: { layout: 55, sub_tpl: 12, color: 44, font: 169, optionGroups: 39 } },
  pick: {
    layout: { intro: [{ code:'A-1', name:'…', desc:'…', thumb:'…', ffmpeg:{ drawtext:'…' } }], presets: [{ code:'L-001', name:'…', ffmpeg:{…} }] },
    sub_tpl: [{ code:'SUB-01', name:'…', ffmpeg:{…} }],
    color: { basics: [{ code:'C-01', name:'…', ffmpeg:{ eq:'…' } }], moods: [{ id:'MOOD-01', name:'…' }], strengths: [{code:'약'},{code:'기본'},{code:'강'}] },
    font_xscale: [{ code:'XS-080', fscx:80, ratio:0.8 }, …],
    fonts: [{ id:'f19', code:'F-19', name:'나눔스퀘어 라운드', lang:'한글', tags:['굴림 느낌'], fontfile:'…', ffmpeg:{…} }, …]
  }
};
```

- `ffmpeg` 객체에 키(`drawtext`, `eq`, `setpts`, `atempo`, `afftdn`, `loudnorm`, `crop`, `scale` …)를 넣으면 선택한 조합 그대로 주문서 `[편집장 FFmpeg 실행 스펙]`에 출력됩니다.
- 템플릿별 `placeholder: true` 를 지우면 점선 테두리 표시가 사라집니다.
- 현재 `design-data.js`의 도입 `A-1~F-2` 10칸과 `L-001~L-045` 코드는 **범위만 확정된 임시 코드표**입니다. 실제 `data.js` 연결 시 실제 코드·이름으로 교체됩니다.

2단 주문서는 항상 `[예나님용 쉬운 요약]` → `[편집장 FFmpeg 실행 스펙]` 순서로 출력되고, `pick.layout · pick.sub_tpl · pick.color · pick.font · pick.fontfile · pick.font_xscale(\fscx) · pick.safe_line(y=300~1550)` 이 그대로 적힙니다.

---

## 알려둘 점

- **결재 대기 데이터**: `miniapps/approval-dashboard/index.html`에서 옮겨 온 **40건**입니다(브리프의 "38건"은 요약 수치). 민감정보 마스킹:
  - 전화번호 `010-…` → "비공개 처리" / "번호 비공개"
  - 이메일 → "예나님 계정 연결"
  - 계정 핸들 → "본계정"
  - 전세 후보의 상세 주소·금액 → "계산동 후보 / 상세 주소·금액은 비공개"
- **기기명 태그**는 원본 대시보드에 기기명이 있던 항목은 그대로, 없던 항목은 내용상 담당이 분명한 곳만 기기명을 붙이고 나머지는 `공통`으로 두었습니다 (`assets/app.js`의 `APPROVAL_ITEMS`에서 수정 가능).
- **멤버 10명**: 예나님 + AI 9명(`폴드 레노버 노트북 피클`·`알도큐브 피클`·`아이폰14·레노버 P11 피클`·`맥북 피클`·`폴드·알도큐브 뮤즈`·`레노버 P11 뮤즈`·`아이폰14·맥북 크롬 뮤즈`·`맥북 앱 뮤즈`·`레노버 노트북 뮤즈`). `레노버 뮤즈`는 `레노버 P11 뮤즈`로 통합했습니다.
- **바로가기**: 시트 2개, 브레터 3개, 도메인 3개, 드라이브 2개(확인된 링크). `01_캠페인` 폴더는 확인된 링크가 없어 생략했습니다.
- 시트·드라이브 링크는 예나님 계정 권한이 있어야 열립니다. `noindex, nofollow` 메타로 검색엔진 수집을 막아 두었습니다.
