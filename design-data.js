/*!
 * design-data.js — 「🎬 편집 견본판 v3」 데이터 (yexnax/ai-hub)
 * ---------------------------------------------------------------------------
 * 출처: 2027-01-01 11:05 `@yexna`(아이폰14·레노버 P11 피클)가 공유한
 *       「디자인 견본판 v3」(캡컷형 UI + FFmpeg 직결 주문판) 공통 기준.
 *
 * 확정된 코드 체계(중복 정리 후 v3 정예 구성 · 기존 코드 번호 유지)
 *   · 제목 템플릿 pick.layout : 55종 = 도입 A-1~F-2(10) + 15결×3 정예 L-xxx(45)
 *   · 자막 템플릿 pick.sub_tpl: 12종 = SUB-01~SUB-12 (본문 말자막 전용, 안전선 y=300~1550)
 *   · 색감·무드   pick.color   : 44종 = 기본 C-01~C-08(8) + 12무드×약/기본/강(36)
 *   · 폰트                      : 169종 = 한글 정품 123 + 대표 영문 46
 *                                 (F-19 나눔스퀘어 라운드 등 18종에 '굴림 느낌' 태그)
 *   · 장평        pick.font_xscale: XS-080 / XS-090 / XS-100 / XS-110
 *   · 총 39개 옵션 그룹
 *
 * ⚠ 실제 `@yexna` 기기 안 `data.js`(개별 템플릿 이름·썸네일·FFmpeg 수치)는
 *   아직 이 저장소에 없습니다. 그래서 이 파일은 **확정된 코드 체계만** 담은
 *   대표 세트이며, 없는 이미지/수치를 만들어 채우지 않았습니다.
 *
 * ▶ 나중에 실제 data.js가 이 저장소에 올라오면(old_push/PR):
 *   1) 아래 `window.DESIGN_DATA` 구조 그대로 이 파일을 교체하거나, 실제 data.js가
 *      `window.DESIGN_DATA_RAW = {...}` 를 정의하게 두면 app.js가 자동으로 병합합니다.
 *   2) 각 항목에 `name`, `thumb`, `desc`, `ffmpeg`(예: drawtext/eq/setpts/atempo/
 *      afftdn/loudnorm/crop/scale 문자열)을 넣으면 선택기·주문서에 그대로 출력됩니다.
 *   3) `meta.connected = true` 로 바꾸면 화면의 "data.js 연결 대기" 안내가 사라집니다.
 * ---------------------------------------------------------------------------
 */
(function (global) {
  'use strict';

  var XSCALE = [
    { code: 'XS-080', label: 'XS-080', ratio: 0.80, fscx: 80 },
    { code: 'XS-090', label: 'XS-090', ratio: 0.90, fscx: 90 },
    { code: 'XS-100', label: 'XS-100', ratio: 1.00, fscx: 100 },
    { code: 'XS-110', label: 'XS-110', ratio: 1.10, fscx: 110 }
  ];

  // 도입 10종 — 기준 공지에 "A-1~F-2(10종)" 범위만 확정돼 있어, 임시 10칸 코드표로 둡니다.
  // (실제 data.js 연결 시 이 배열이 실제 코드·이름으로 교체됩니다.)
  var INTRO_CODES = ['A-1', 'A-2', 'B-1', 'B-2', 'C-1', 'C-2', 'D-1', 'D-2', 'E-1', 'F-2'];

  var intro = INTRO_CODES.map(function (code) {
    return {
      code: code,
      name: '도입 템플릿 ' + code,
      desc: '첫 0~3초 · 고정 타이틀 전용',
      placeholder: true,
      ffmpeg: null
    };
  });

  // 정예 L-xxx 45종 (15결 × 3) — 코드만 확정, 이름은 data.js 연결 시 채워짐
  var presets = [];
  for (var i = 1; i <= 45; i++) {
    var n = String(i).padStart(3, '0');
    presets.push({
      code: 'L-' + n,
      name: 'L-' + n,
      desc: '15결×3 정예 타이틀 프리셋',
      placeholder: true,
      ffmpeg: null
    });
  }

  var subTpl = [];
  for (var s = 1; s <= 12; s++) {
    var sn = String(s).padStart(2, '0');
    subTpl.push({
      code: 'SUB-' + sn,
      name: '본문 말자막 SUB-' + sn,
      desc: '본문 말자막 전용 · 안전선 y=300~1550 (하단 금지)',
      placeholder: true,
      ffmpeg: null
    });
  }

  var basics = [];
  for (var c = 1; c <= 8; c++) {
    var cn = String(c).padStart(2, '0');
    basics.push({
      code: 'C-' + cn,
      name: '기본 색감 C-' + cn,
      placeholder: true,
      ffmpeg: null
    });
  }

  var moods = [];
  for (var m = 1; m <= 12; m++) {
    var mn = String(m).padStart(2, '0');
    moods.push({
      id: 'MOOD-' + mn,
      name: '무드 ' + mn,
      placeholder: true,
      ffmpeg: null
    });
  }

  // 대표 폰트 세트 — F-19 나눔스퀘어 라운드만 코드가 확정돼 있어요. 나머지는 이름만 담은 대표 세트.
  // 실제 data.js 연결 시 169종 전체(한글 정품 123 + 대표 영문 46)로 확장됩니다.
  var fonts = [
    { id: 'f19', code: 'F-19', name: '나눔스퀘어 라운드', lang: '한글', confirmed: true, tags: ['굴림 느낌', '라운드', '귀여움', '나눔'], fontfile: '' },
    { id: 'nanum_square', code: '', name: '나눔스퀘어', lang: '한글', confirmed: false, tags: ['나눔', '고딕', '깔끔'] },
    { id: 'nanum_gothic', code: '', name: '나눔고딕', lang: '한글', confirmed: false, tags: ['나눔', '고딕', '기본'] },
    { id: 'nanum_myeongjo', code: '', name: '나눔명조', lang: '한글', confirmed: false, tags: ['나눔', '명조', '감성'] },
    { id: 'nanum_brush', code: '', name: '나눔손글씨 붓', lang: '한글', confirmed: false, tags: ['손글씨', '붓', '감성'] },
    { id: 'nanum_pen', code: '', name: '나눔손글씨 펜', lang: '한글', confirmed: false, tags: ['손글씨', '펜', '귀여움'] },
    { id: 'pretendard', code: '', name: 'Pretendard', lang: '한글', confirmed: false, tags: ['고딕', '본문', '깔끔'] },
    { id: 'noto_sans_kr', code: '', name: 'Noto Sans KR', lang: '한글', confirmed: false, tags: ['고딕', '본문'] },
    { id: 'noto_serif_kr', code: '', name: 'Noto Serif KR', lang: '한글', confirmed: false, tags: ['명조', '본문'] },
    { id: 'gmarket_sans', code: '', name: 'G마켓 산스', lang: '한글', confirmed: false, tags: ['고딕', '제목', '굵음'] },
    { id: 'score_dream', code: '', name: '에스코어 드림', lang: '한글', confirmed: false, tags: ['고딕', '동글', '귀여움'] },
    { id: 'seoul_hangang', code: '', name: '서울한강체', lang: '한글', confirmed: false, tags: ['손글씨', '감성'] },
    { id: 'seoul_namsan', code: '', name: '서울남산체', lang: '한글', confirmed: false, tags: ['고딕', '제목'] },
    { id: 'bm_hanna', code: '', name: '배달의민족 한나는 열한살', lang: '한글', confirmed: false, tags: ['손글씨', '귀여움'] },
    { id: 'bm_euljiro', code: '', name: '배달의민족 을지로10년후', lang: '한글', confirmed: false, tags: ['손글씨', '감성'] },
    { id: 'bm_jua', code: '', name: '배달의민족 주아', lang: '한글', confirmed: false, tags: ['귀여움', '동글'] },
    { id: 'yg_jalnan', code: '', name: '여기어때 잘난체', lang: '한글', confirmed: false, tags: ['제목', '굵음', '키치'] },
    { id: 'black_gothic', code: '', name: '검은고딕', lang: '한글', confirmed: false, tags: ['제목', '굵음'] },
    { id: 'dohyun', code: '', name: '도현', lang: '한글', confirmed: false, tags: ['손글씨', '감성'] },
    { id: 'galmuri', code: '', name: '갈무리', lang: '한글', confirmed: false, tags: ['픽셀', '레트로', '키치'] },
    { id: 'tmoney_round', code: '', name: '티머니 둥근바람', lang: '한글', confirmed: false, tags: ['동글', '귀여움'] },
    { id: 'chosun_myeongjo', code: '', name: '조선일보 명조', lang: '한글', confirmed: false, tags: ['명조', '신문'] },
    { id: 'cafe24_surround', code: '', name: '카페24 써라운드', lang: '한글', confirmed: false, tags: ['라운드', '귀여움'] },
    { id: 'cookierun', code: '', name: '쿠키런', lang: '한글', confirmed: false, tags: ['귀여움', '동글', '키치'] },
    { id: 'montserrat', code: '', name: 'Montserrat', lang: '영문', confirmed: false, tags: ['고딕', '제목'] },
    { id: 'poppins', code: '', name: 'Poppins', lang: '영문', confirmed: false, tags: ['고딕', '동글'] },
    { id: 'inter', code: '', name: 'Inter', lang: '영문', confirmed: false, tags: ['고딕', '본문'] },
    { id: 'bebas', code: '', name: 'Bebas Neue', lang: '영문', confirmed: false, tags: ['제목', '굵음', '대문자'] },
    { id: 'anton', code: '', name: 'Anton', lang: '영문', confirmed: false, tags: ['제목', '굵음'] },
    { id: 'oswald', code: '', name: 'Oswald', lang: '영문', confirmed: false, tags: ['제목', '좁음'] },
    { id: 'playfair', code: '', name: 'Playfair Display', lang: '영문', confirmed: false, tags: ['명조', '우아'] },
    { id: 'dm_serif', code: '', name: 'DM Serif Display', lang: '영문', confirmed: false, tags: ['명조', '제목'] },
    { id: 'raleway', code: '', name: 'Raleway', lang: '영문', confirmed: false, tags: ['고딕', '본문'] },
    { id: 'roboto_cond', code: '', name: 'Roboto Condensed', lang: '영문', confirmed: false, tags: ['고딕', '좁음'] },
    { id: 'caveat', code: '', name: 'Caveat', lang: '영문', confirmed: false, tags: ['손글씨', '감성'] }
  ];

  global.DESIGN_DATA = {
    meta: {
      version: 'v3',
      title: '「디자인 견본판 v3」 캡컷형 UI + FFmpeg 직결 주문판',
      source: '2027-01-01 11:05 @yexna 공통 기준 공유',
      connected: false,
      note: '확정된 코드 체계 선택기입니다. 개별 이름·썸네일·FFmpeg 수치는 예나님 기기 data.js가 이 저장소에 연결되면 자동으로 채워집니다.',
      counts: { layout: 55, sub_tpl: 12, color: 44, font: 169, optionGroups: 39 },
      safeLine: { yMin: 300, yMax: 1550, note: '자막 안전선 y=300~1550 (하단 금지)' }
    },
    pick: {
      layout: {
        intro: intro,
        presets: presets
      },
      sub_tpl: subTpl,
      color: {
        basics: basics,
        moods: moods,
        strengths: [
          { code: '약', label: '약' },
          { code: '기본', label: '기본' },
          { code: '강', label: '강' }
        ]
      },
      font_xscale: XSCALE,
      fonts: fonts
    }
  };
})(window);
