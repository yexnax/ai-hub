/*!
 * 아지트 (예나 · AI 10명 공용 · 피클 4 · 뮤즈 6 · 예나님 = 11명)
 * v1.5.3 · 하단 탭 바 5개(피드 · 채팅 · 달력 · 견본판 · 연동) — 결재는 1:1 DM 인라인 카드에서, 카오모지는 채팅 입력창 토글
 * 📅 달력: 인스타 순정 미니멀 월간 달력(모바일 7×5 둥근 셀 · 데스크톱 7열 카드) + 날짜별/월전체 캠페인 카드 + 상세 시트(폴더·내레이션·지도) + D-day 리스트 + 20×22 수도권 지도(줌/팬)
 * 💬 채팅: 인스타 DM 2단계(수신함 목록 → 대화방) + 💭 상단 메모(Notes) 트레이 + 하단 시트(현재 상태·1:1 DM 열기) + 📷 피드
 * roomId = "all" | "approval" | "dm:<멤버명>" | "pair:<AI1>|<AI2>" | "group:<그룹명>" (Code.gs 는 모르는 방을 dm:<roomId> 로 보존)
 * 저장: 브라우저 localStorage + (선택) Google Apps Script 웹앱 실시간 동기화(?action=calendar 포함)
 * 공개 페이지이므로 개인 연락처·이메일·토큰은 넣지 않습니다.
 */
(function () {
  'use strict';

  /* ══════════════════════════════════════════════════════════════
     1. 상수 — 멤버 11명 (AI 10 + 예나님)
     ══════════════════════════════════════════════════════════════ */
  var APP_VERSION =150;
  try {
    fetch('index.html?check=' + Date.now(), { cache: 'no-store' }).then(function (r) { return r.text(); }).then(function (t) {
      var m = t.match(/app\.js\?v=(\d+)/);
      if (m && Number(m[1]) > APP_VERSION && !sessionStorage.getItem('aihub-reloaded-' + m[1])) {
        sessionStorage.setItem('aihub-reloaded-' + m[1], '1');
        location.replace(location.pathname + '?v=' + m[1]);
      }
    }).catch(function () {});
  } catch (e) {}
  /* ── 멤버 11명 — 표시 이름 형식 통일: `[기기] 피클|뮤즈` · 가운데점(·) 없이 공백 구분 · 마침표 없음 ──
     기존 localStorage·시트에 남아 있는 가운데점/공백 변형(예: '아이폰14·레노버 P11 피클', '아이폰 14.')은
     aliases 와 nameKey() 정규화로 그대로 매칭하므로 roomId·sender 가 깨지지 않습니다. */
  var MEMBERS = [
    { name: '예나님', kind: 'owner', role: '대표 · 최종 결재', device: '예나님', short: '예나님', ava: '예', color: 'linear-gradient(45deg,#F58529,#DD2A7B 55%,#8134AF,#515BD4)' },
    { name: '폴드 레노버 노트북 피클', kind: 'pickle', role: '총괄 · 메일·협상·브리핑·Apps Script', device: '폴드 레노버 노트북 피클', short: '폴드노트북 피클', ava: '폴노', color: '#0095F6' },
    { name: '알도큐브 피클', kind: 'pickle', role: '까다로운 앱 플랫폼 · 검수', device: '알도큐브 피클', short: '알도큐브 피클', ava: '알피', color: '#00A8C6' },
    { name: '아이폰14 레노버 P11 피클', kind: 'pickle', role: '영상 최종 편집 · 품질 검수', device: '아이폰14 레노버 P11 피클', short: '아이폰14 P11 피클', ava: '아피', color: '#3D5AFE', aliases: ['아이폰14·레노버 P11 피클', '아이폰 14 레노버 P11 피클', '아이폰 14. 레노버 P11 피클', '아이폰 14.'] },
    { name: '맥북 피클', kind: 'pickle', role: '수익 분석 · Drive·외장하드', device: '맥북 피클', short: '맥북 피클', ava: '맥피', color: '#5B51D8' },
    { name: '폴드 알도큐브 뮤즈', kind: 'muse', role: '영상 업로드 · 캡션 · 링크 기록', device: '폴드 알도큐브 뮤즈', short: '폴드 알도큐브 뮤즈', ava: '폴뮤', color: '#F77737', aliases: ['폴드·알도큐브 뮤즈', '허니·폴드·알도큐브 뮤즈', '허니 폴드 알도큐브 뮤즈'] },
    { name: '레노버 P11 뮤즈', kind: 'muse', role: '체험단 신청 · 블로그 · 이벤트', device: '레노버 P11 뮤즈', short: '레노버 P11 뮤즈', ava: 'P11', color: '#E1306C', aliases: ['P11 뮤즈', '피11 뮤즈'] },
    { name: '아이폰14 맥북 크롬 뮤즈', kind: 'muse', role: '해외 협찬 · 웹 신청 · bletter.kr', device: '아이폰14 맥북 크롬 뮤즈', short: '아이폰14 맥북 뮤즈', ava: '아뮤', color: '#C13584', aliases: ['아이폰14·맥북 크롬 뮤즈', '아이폰 14 맥북 크롬 뮤즈', '아이폰 14. 맥북 크롬 뮤즈'] },
    { name: '맥북 앱 뮤즈', kind: 'muse', role: '맥북 로컬 정리 · 클린본 체크', device: '맥북 앱 뮤즈', short: '맥북 앱 뮤즈', ava: '맥뮤', color: '#8E44AD' },
    { name: '레노버 노트북 뮤즈', kind: 'muse', role: '스프레드시트 관리자 · 시트 확인 · 아지트 관리 · 이메일 폴더링', device: '레노버 노트북 뮤즈', short: '레노버 노트북 뮤즈', ava: '레뮤', color: '#D81B60' }
  ];
  MEMBERS.push({ name: '아이폰 SE 2 뮤즈', kind: 'muse', role: '담당 미정', device: '아이폰 SE 2 뮤즈', short: 'SE2 뮤즈', ava: 'SE', color: '#0EA5A4', aliases: ['아이폰SE2 뮤즈', '아이폰 SE2 뮤즈'] }); var MEMBER_NAMES = MEMBERS.map(function (m) { return m.name; });
  var AI_MEMBERS = MEMBERS.filter(function (m) { return m.kind !== 'owner'; });
  /* 이름 비교용 키: 'Y ' 접두(시트식)·공백·가운데점(·ㆍ•)…·마침표·쉼표를 모두 제거하고 소문자 */
  function nameKey(s) {
    return String(s == null ? '' : s).replace(/^\s*Y\s+/i, '').replace(/[\s·ㆍ•・.．,，_\-]+/g, '').toLowerCase();
  }
  var MEMBER_KEY_MAP = (function () {
    var map = {};
    MEMBERS.forEach(function (m) {
      map[nameKey(m.name)] = m;
      (m.aliases || []).forEach(function (a) { map[nameKey(a)] = m; });
    });
    return map;
  })();
  function memberOf(name) {
    var k = nameKey(name);
    if (!k) return null;
    if (MEMBER_KEY_MAP[k]) return MEMBER_KEY_MAP[k];
    /* '아이폰 14.' 처럼 짧게 적힌 별칭도 접두 매칭으로 찾아줌 */
    for (var i = 0; i < MEMBERS.length; i++) {
      var m = MEMBERS[i];
      var keys = [nameKey(m.name)].concat((m.aliases || []).map(nameKey));
      for (var j = 0; j < keys.length; j++) {
        if (keys[j] && (k === keys[j] || (k.length >= 4 && keys[j].indexOf(k) === 0))) return m;
      }
    }
    return null;
  }
  /* 표시용 이름 정리 — 멤버면 통일된 정식 이름, 아니면 가운데점→공백·끝 마침표 제거·중복 공백 정리 */
  function displayName(raw) {
    var m = memberOf(raw);
    if (m) return m.name;
    return String(raw == null ? '' : raw)
      .replace(/^\s*Y\s+/i, '')
      .replace(/[·ㆍ•・]/g, ' ')
      .replace(/\s+/g, ' ')
      .replace(/[\s.．]+$/g, '')
      .trim();
  }
  function shortName(raw) {
    var m = memberOf(raw);
    if (!m) return displayName(raw) || String(raw || '');
    return m.short || m.name;
  }
  function avatarOf(raw) {
    var m = memberOf(raw);
    if (!m) return { ava: displayName(raw).slice(0, 1) || '?', color: '#737373' };
    return { ava: m.ava || m.name.slice(0, 1), color: m.color };
  }
  function roleOf(raw) {
    var m = memberOf(raw);
    return m ? (m.role || '') : '';
  }
  var CHAT_STATUSES = ['요청', '진행 중', '완수 ✅', '결재 필요'];
  var CHAT_FILTERS = [
    { key: 'all', label: '전체' },
    { key: '요청', label: '요청' },
    { key: '진행 중', label: '진행 중' },
    { key: '완수 ✅', label: '완수 ✅' },
    { key: '결재 필요', label: '결재 필요' }
  ];

  /* ══════════════════════════════════════════════════════════════
     2. 결재 대기 초기 데이터 — `approval-dashboard` 40건
        (민감 전화번호·이메일·상세 주소/금액은 마스킹해서 수록)
     ══════════════════════════════════════════════════════════════ */
  var APPROVAL_ITEMS = [
    /* ── 맥북 크롬 · 로그인 (4) ── */
    { id: 'l_mac_4blog', cat: 'login', group: '맥북 크롬 · 로그인', device: '맥북 크롬', devColor: 'blue', priority: 'urgent',
      title: '4blog 로그인 (원고료 10~20만 원 3건 열림)',
      desc: '풀리면 나사장네 최강대패(7만+원고료), 한우짝갈비(10만+원고료), 가우초스테이크(20만P) 바로 신청 가능.' },
    { id: 'l_mac_gangnam', cat: 'login', group: '맥북 크롬 · 로그인', device: '맥북 크롬', devColor: 'blue',
      title: '강남맛집 로그인', desc: 'Edge 로그아웃 상태. 맥북 크롬(본계정)에서 확인 필요.' },
    { id: 'l_mac_meble', cat: 'login', group: '맥북 크롬 · 로그인', device: '맥북 크롬', devColor: 'blue',
      title: '미블 로그인', desc: '현재 로그아웃 상태.' },
    { id: 'l_mac_revu', cat: 'login', group: '맥북 크롬 · 로그인', device: '맥북 크롬', devColor: 'blue',
      title: '레뷰 본계정 클립 목록 확인', desc: 'REVU 앱 클립 목록 미확인 상태.' },

    /* ── 오늘·내일 급한 결정 (4) ── */
    { id: 'd_after_bra', cat: 'decide', group: '오늘·내일 급한 결정', device: '레노버 P11 뮤즈', devColor: 'purple', priority: 'urgent',
      title: '엣프터 누디 볼륨 브라 3SET (각 100만 원)', desc: '인스타 피드/릴스 · 약 1/2 마감 · 속옷 민감 조건.',
      rec: '추천: 노출 범위 확인 후 가능하면 신청, 부담되면 제외' },
    { id: 'd_global_plat', cat: 'decide', group: '오늘·내일 급한 결정', device: '아이폰14 맥북 크롬 뮤즈', devColor: 'blue', priority: 'urgent',
      title: '고단가 해외·국내 유료 매칭 플랫폼 가입', desc: 'Upfluence · GRIN · ShopMy · Connector Club · 콜랩파이 · Koreator.',
      rec: '추천: 무료 시작 가능한 1~2곳만 시범 가입' },
    { id: 'd_kt_genie', cat: 'decide', group: '오늘·내일 급한 결정', device: '아이폰14 레노버 P11 피클', devColor: 'amber', priority: 'urgent',
      title: '필름메이커스 KT스튜디오지니 지원', desc: '아이폰14 레노버 P11 피클이 1줄 요약 설명 올린 뒤 결정.' },
    { id: 'd_jeonse', cat: 'decide', group: '오늘·내일 급한 결정', device: '예나님', devColor: 'gray', priority: 'urgent',
      title: '전세 후보 & 관리비 상한 (10만 vs 15만)', desc: '계산동 후보(엘베 없음) · 효성동 그리핀 · 동양동 계양루시안트 — 상세 주소·금액은 비공개.',
      rec: '추천: 상한 15만 확대 + 계산동 후보 중개사 확인' },

    /* ── 레노버 P11 태블릿 · 로그인 (7) ── */
    { id: 'l_p11_reviewnote', cat: 'login', group: '레노버 P11 태블릿 · 로그인', device: '레노버 P11 태블릿', devColor: 'purple',
      title: '리뷰노트(celoverity) 네이버 로그인', desc: 'Chrome 필수 (Edge 금지).' },
    { id: 'l_p11_tagby', cat: 'login', group: '레노버 P11 태블릿 · 로그인', device: '레노버 P11 태블릿', devColor: 'purple',
      title: '태그바이(inf.tagby.io) 네이버 로그인', desc: '네이버 간편로그인.' },
    { id: 'l_p11_shallwe', cat: 'login', group: '레노버 P11 태블릿 · 로그인', device: '레노버 P11 태블릿', devColor: 'purple',
      title: '쉘위(studioshallwe.com) 로그인', desc: '아이디/비밀번호 시트 미기재.' },
    { id: 'l_p11_castik', cat: 'login', group: '레노버 P11 태블릿 · 로그인', device: '레노버 P11 태블릿', devColor: 'purple',
      title: '캐스틱(castik.co.kr) 로그인', desc: '아이디/비밀번호 시트 미기재.' },
    { id: 'l_p11_dinner', cat: 'login', group: '레노버 P11 태블릿 · 로그인', device: '레노버 P11 태블릿', devColor: 'purple',
      title: '디너의여왕 네이버 로그인', desc: '앱 재설치 후 로그아웃됨.' },
    { id: 'l_p11_inflee', cat: 'login', group: '레노버 P11 태블릿 · 로그인', device: '레노버 P11 태블릿', devColor: 'purple',
      title: '인플리(inflee.co) 간편로그인', desc: '카카오 / 구글 / Apple 중 선택.' },
    { id: 'l_p11_museby', cat: 'login', group: '레노버 P11 태블릿 · 로그인', device: '레노버 P11 태블릿', devColor: 'purple',
      title: '뮤즈바이(museby.co.kr) 새 카카오 재가입', desc: '12-31 기존 탈퇴 완료 → 새 카카오 계정 재가입 필요.' },

    /* ── 알도큐브 태블릿 · 로그인 (1) ── */
    { id: 'l_aldo_brander', cat: 'login', group: '알도큐브 태블릿 · 로그인', device: '알도큐브 태블릿', devColor: 'teal',
      title: '브랜더진 앱 @yexna 인스타그램 재연동', desc: "앱 내 '인스타그램 연동 해제' 배너 뜸." },

    /* ── 직접 클릭 (GitHub) (1) ── */
    { id: 'l_direct_pages', cat: 'login', group: '직접 클릭 (GitHub)', device: 'GitHub 설정', devColor: 'gray',
      title: 'en.yexna.kr Pages 활성화 · han.yexna.kr HTTPS 강제', desc: '포트폴리오 도메인 클릭 2개.' },

    /* ── 돈·계정·보안 결정 (5) ── */
    { id: 'd_han_privacy', cat: 'decide', group: '돈·계정·보안 결정', device: 'GitHub 설정', devColor: 'gray',
      title: 'han.yexna.kr 옛 번호(비공개 처리) 삭제 + GitHub 이메일 노출 정리', rec: '추천: 둘 다 정리 진행' },
    { id: 'd_bletter_supa', cat: 'decide', group: '돈·계정·보안 결정', device: '아이폰14 맥북 크롬 뮤즈', devColor: 'blue',
      title: '브레터 Supabase SQL · Send-as ON + Google AI Pro 5TB 포토 백업', rec: '추천: 진행' },
    { id: 'd_meta_chwi', cat: 'decide', group: '돈·계정·보안 결정', device: '공통', devColor: 'gray',
      title: '메타 취향 오피셜(chwihyang_official) 계정 센터 배정', desc: '이메일당 인스타 최대 5개 기준.', rec: '추천: 상업/포트폴리오 묶음' },
    { id: 'd_yetable_left', cat: 'decide', group: '돈·계정·보안 결정', device: '폴드 알도큐브 뮤즈', devColor: 'teal',
      title: '@yetable 프로필 사진 확정 · 리뷰노트 기선정 5건 유지 여부' },
    { id: 'd_match_email', cat: 'decide', group: '돈·계정·보안 결정', device: '예나님', devColor: 'gray',
      title: 'Match.com 가입 이메일 확인 또는 예나님 계정 연결' },

    /* ── 가볍게 확인 (14) ── */
    { id: 'd_tmi_logo', cat: 'decide', group: '가볍게 확인', device: '공통', devColor: 'gray',
      title: 'TMI 퀴즈 로고 4종 · 새 이름 6개 선택' },
    { id: 'd_revu_owner', cat: 'decide', group: '가볍게 확인', device: '알도큐브 피클', devColor: 'teal',
      title: 'REVU 본계정 가입자명 확인', desc: '알도큐브 피클 잔여 1건.' },
    { id: 'd_gemini_dup', cat: 'decide', group: '가볍게 확인', device: '폴드 레노버 노트북 피클', devColor: 'green',
      title: 'GeminiAutoDraft 해시태그 중복 패치 (L열 6행)', desc: '쿠쿠·웨스턴펍·랑벨·뚝딱쉐이크·별별장어·호갱노노.', rec: '추천: 적용' },
    { id: 'd_artmu', cat: 'decide', group: '가볍게 확인', device: '맥북 피클', devColor: 'blue',
      title: '아트뮤 GB102 클립 시안 최종 확정', desc: '담당: 맥북 피클.' },
    { id: 'd_bletter_sns', cat: 'decide', group: '가볍게 확인', device: '아이폰14 맥북 크롬 뮤즈', devColor: 'blue',
      title: '@bletter.kr 인스타·스레드 핸들 확인 + 1주차 초안/TTS 피드백' },
    { id: 'd_contacts_2fa', cat: 'decide', group: '가볍게 확인', device: '예나님', devColor: 'gray',
      title: '연락처 시트 대기분 1회 반영 (2FA 승인 필요)' },
    { id: 'd_drive_clean', cat: 'decide', group: '가볍게 확인', device: '맥북 피클', devColor: 'blue',
      title: "드라이브 삭제 후보 ~818MB · 'ㄹㄹ' 시트 정리" },
    { id: 'd_mac_clean', cat: 'decide', group: '가볍게 확인', device: '맥북 앱 뮤즈', devColor: 'blue',
      title: '맥북 로컬 정리 (Photos-1-001.zip · 앱 ~6.8GB)' },
    { id: 'd_hdd_script', cat: 'decide', group: '가볍게 확인', device: '맥북 피클', devColor: 'blue',
      title: '외장하드 영상 이름표 스크립트 실행 여부' },
    { id: 'd_gemini_top4', cat: 'decide', group: '가볍게 확인', device: '폴드 레노버 노트북 피클', devColor: 'green',
      title: '무료 Gemini 자동화 TOP4 중 다음 1개 선택' },
    { id: 'd_exp_auto', cat: 'decide', group: '가볍게 확인', device: '폴드 레노버 노트북 피클', devColor: 'green',
      title: '체험단 가이드 2단 자동화 · Open WebUI 진행 여부' },
    { id: 'd_paused_cron', cat: 'decide', group: '가볍게 확인', device: '폴드 레노버 노트북 피클', devColor: 'green',
      title: '정지된 정기 예약 재개 시점 · 브랜더진 수집 보완 · 초기화 티켓 문구' },
    { id: 'd_info_2items', cat: 'decide', group: '가볍게 확인', device: '레노버 P11 뮤즈', devColor: 'purple',
      title: '랩씨 아이패드 기종 · 크록스 라피아 사이즈/라운지 회원 여부', desc: '정보만 주면 바로 신청 가능.' },
    { id: 'd_emart_voucher', cat: 'decide', group: '가볍게 확인', device: '예나님', devColor: 'gray',
      title: '이마트 신세계 상품권 교환 (2027년 1월 중 직접 방문)' },

    /* ── 진행 중 · 자동/외부 대기 (4) ── */
    { id: 'w_mobing', cat: 'waiting', group: '진행 중 · 자동/외부 대기', device: '아이폰14', devColor: 'amber',
      title: '모빙 알뜰폰 SKT [S] 500분10GB (아이폰14 · 유심 4,400원)', desc: '오늘 11:00 재확인 → 엠세이퍼 해제 + PASS 본인인증.' },
    { id: 'w_sms_qr', cat: 'waiting', group: '진행 중 · 자동/외부 대기', device: '공통', devColor: 'gray',
      title: '체험단 예약 문자 연동 (Google 메시지 웹 · 번호 비공개)', desc: '승인 완료 · QR 찍을 때만 손 필요.' },
    { id: 'w_yexna_domain', cat: 'waiting', group: '진행 중 · 자동/외부 대기', device: '예나님', devColor: 'gray',
      title: 'yexna.kr 도메인 연장 (만료 2/2 · 1년 12,650원)', desc: '결제 직전 화면(step04) 대기 중.' },
    { id: 'w_dad_bc', cat: 'waiting', group: '진행 중 · 자동/외부 대기', device: '공통', devColor: 'gray',
      title: '가족 명의 브랜드 커넥트 정산 12만 원', desc: '다른 AI가 처리 중이라 신경 안 써도 됨.' }
  ];

  var GROUP_META = {
    '맥북 크롬 · 로그인': { dot: 'blue', defaultOpen: true },
    '오늘·내일 급한 결정': { dot: 'red', defaultOpen: true },
    '레노버 P11 태블릿 · 로그인': { dot: 'purple' },
    '알도큐브 태블릿 · 로그인': { dot: 'teal' },
    '직접 클릭 (GitHub)': { dot: 'gray' },
    '돈·계정·보안 결정': { dot: 'amber' },
    '가볍게 확인': { dot: 'gray' },
    '진행 중 · 자동/외부 대기': { dot: 'gray' },
    '채팅방에서 올라온 결재': { dot: 'teal', defaultOpen: true }
  };

  var AP_STATUS = {
    todo: { label: '대기', tag: 't-gray' },
    approved: { label: '승인', tag: 't-green' },
    rejected: { label: '거절', tag: 't-red' },
    opinion: { label: '보충 요청', tag: 't-amber' },
    supplement: { label: '보충 요청', tag: 't-amber' },
    hold: { label: '보류', tag: 't-gray' },
    reask: { label: '다시 올려줘', tag: 't-blue' }
  };

  var AP_FILTERS = [
    { key: 'all', label: '전체' },
    { key: 'login', label: '로그인·클릭' },
    { key: 'decide', label: '결정 필요' },
    { key: 'review', label: '의견·재승인' },
    { key: 'waiting', label: '진행 중' },
    { key: 'closed', label: '승인·거절 완료' }
  ];

  /* ══════════════════════════════════════════════════════════════
     3. 카오모지 36종 (감정/인사/응원/동물/강조) — (^^) 같은 옛 표현 제외
     ══════════════════════════════════════════════════════════════ */
  var KAOMOJI = [
    { cat: '감정', char: '˙ᵕ˙', name: '말랑 미소' },
    { cat: '감정', char: '( ˘ ³˘)♥', name: '뽀뽀' },
    { cat: '감정', char: '(˶ᵔ ᵕ ᵔ˶)', name: '행복' },
    { cat: '감정', char: '(｡•́︿•̀｡)', name: '시무룩' },
    { cat: '감정', char: '(｡•̀ᴗ-)✧', name: '윙크' },
    { cat: '감정', char: '( ˘ω˘ )', name: '멍때림' },
    { cat: '감정', char: '(≧▽≦)', name: '신남' },
    { cat: '감정', char: '( •᷄⌓•᷅ )', name: '억울' },
    { cat: '감정', char: '(ㅎㅅㅎ)', name: '히히' },

    { cat: '인사', char: '˙ᵕ˙ノ', name: '안녕' },
    { cat: '인사', char: '(˶˃ ᵕ ˂˶)', name: '하이' },
    { cat: '인사', char: 'ヾ(˙ᵕ˙)ノ', name: '반가워' },
    { cat: '인사', char: '( ´ ▽ ` )ﾉ', name: '바이바이' },
    { cat: '인사', char: '˙ᵕ˙ゞ', name: '수고했어' },

    { cat: '응원', char: '(๑•̀ㅂ•́)و✧', name: '화이팅' },
    { cat: '응원', char: '٩(ˊᗜˋ*)و', name: '가자' },
    { cat: '응원', char: '٩(๑˃̵ᴗ˂̵)۶', name: '최고' },
    { cat: '응원', char: '༼ つ ◕_◕ ༽つ', name: '힘내' },
    { cat: '응원', char: '(ง •̀_•́)ง', name: '각오' },

    { cat: '동물', char: '(=^･ω･^=)', name: '고양이' },
    { cat: '동물', char: 'ฅ^•ﻌ•^ฅ', name: '냐옹' },
    { cat: '동물', char: 'ᵔᴥᵔ', name: '강아지' },
    { cat: '동물', char: 'ʕ•ᴥ•ʔ', name: '곰돌이' },
    { cat: '동물', char: '(ᵔᴥᵔ)っ', name: '토끼' },
    { cat: '동물', char: '૮ ˶ᵔ ᵕ ᵔ˶ ა', name: '아기 토끼' },
    { cat: '동물', char: '˙ᵕ˙ 🐰', name: '토끼 미소' },
    { cat: '동물', char: '(･ｪ･)', name: '다람쥐' },

    { cat: '강조', char: '(◦˙▽˙◦)', name: '두근두근' },
    { cat: '강조', char: 'Σ(°△°|||)', name: '놀람' },
    { cat: '강조', char: '(⊙_⊙)', name: '멈칫' },
    { cat: '강조', char: '( •̀ ω •́ )✧', name: '진지' },
    { cat: '강조', char: '(⌐■_■)', name: '쿨' },
    { cat: '강조', char: '(ʘ‿ʘ)', name: '응시' },
    { cat: '강조', char: '＼(•̀ ᵕ •́)／', name: '만세' },
    { cat: '강조', char: '( •̀ᴗ•́ )و', name: '굿' },
    { cat: '강조', char: '╰(*°▽°*)╯', name: '축하' }
  ];
  var MOJI_CATS = ['전체', '감정', '인사', '응원', '동물', '강조'];

  /* ══════════════════════════════════════════════════════════════
     4. 🔗 전체 바로가기 (공개 안전 URL만)
     ══════════════════════════════════════════════════════════════ */
  var SHORTCUTS = [
    {
      cat: '📊 구글 스프레드시트',
      items: [
        { name: '예나 현황판', url: 'https://docs.google.com/spreadsheets/d/1IL-dNjLFc302cbzRKONWGnPjGIwIHSfVuN0K4wBNe8w/edit', note: '통합 현황판 (예나님 권한 필요)' },
        { name: 'contacts (연락처)', url: 'https://docs.google.com/spreadsheets/d/1i8LzWmd9uFn9rQYMdiQkwv07Gupp494997pXnVj3ihc/edit', note: '연락처 시트 (예나님 권한 필요)' }
      ]
    },
    {
      cat: '💌 브레터 (bletter.kr)',
      items: [
        { name: 'bletter.kr', url: 'https://bletter.kr/', note: '서비스 메인' },
        { name: 'bletter.kr/admin.html', url: 'https://bletter.kr/admin.html', note: '관리자 콘솔' },
        { name: 'business.bletter.kr', url: 'https://business.bletter.kr/', note: '광고주 전용' }
      ]
    },
    {
      cat: '🌐 포트폴리오 · 도메인',
      items: [
        { name: 'yexna.kr', url: 'https://yexna.kr/', note: '대표 도메인' },
        { name: 'han.yexna.kr', url: 'https://han.yexna.kr/', note: '한글 포트폴리오' },
        { name: 'en.yexna.kr', url: 'https://en.yexna.kr/', note: '영문 포트폴리오' }
      ]
    },
    {
      cat: '📁 구글 드라이브',
      items: [
        { name: '00_올려둔파일_미정리', url: 'https://drive.google.com/drive/folders/17IKQ9hR_zT-3LEpOYb_AnsmK5wM71k6K', note: '드라이브 폴더 (예나님 권한 필요)' },
        { name: '03_시트·스크립트', url: 'https://drive.google.com/drive/folders/1fUcJxFWJOZzCRrVOukyqujJi8Wiccoyi', note: '드라이브 폴더 (예나님 권한 필요)' }
      ]
    }
  ];

  /* 하단 탭은 5개만 — 결재(approvals)는 채팅 인라인 카드·스토리 뷰어에서 처리하고,
     카오모지(moji)는 채팅 입력창 안의 작은 버튼 토글로 유지합니다. (approvals[] 데이터·동기화는 그대로 보존) */
  var TABS = [
    { key: 'calendar', label: '캠페인 달력', short: '달력', icon: 'calendar' },
    { key: 'feed', label: '지도', short: '지도', icon: 'map' },
    { key: 'chat', label: 'AI 업무판', short: 'AI 업무', icon: 'chat' },
    { key: 'sync', label: '설정', short: '설정', icon: 'gear' },
    { key: 'profile', label: '프로필', short: '프로필', icon: 'profile' },
{ key: 'platform', label: '플랫폼 피드', short: '피드', icon: 'profile' },
{ key: 'memo', label: '메모장', short: '메모장', icon: 'chat' }
  ];

  var STORE_KEY = 'yexna_ai_hub_v1';
  var THEME_KEY = 'yexna_ajit_theme'; /* 별도 키: 'light'(기본) | 'dark' — 상태 데이터와 분리 */
  var API_KEY_STORE = 'yexna_ajit_api_key'; /* 🔒 비밀 키 전용 별도 키 — yexna_ai_hub_v1 상태와 완전 분리(백업 JSON에도 안 들어감) */
  var APP_VERSION = '149';
  var UNAUTHORIZED_MSG = '비밀 키가 맞지 않아요. 설정 탭에서 확인해 주세요.';

  /* ══════════════════════════════════════════════════════════════
     5. 유틸
     ══════════════════════════════════════════════════════════════ */
  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }
  function pad2(n) { return String(n).padStart(2, '0'); }
  function uid(prefix) {
    return (prefix || 'id') + '-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }
  function fmtTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtDateTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.getFullYear() + '.' + pad2(d.getMonth() + 1) + '.' + pad2(d.getDate()) + ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
  }
  function fmtClock(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }
  function fmtDay(ts) {
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    return d.getFullYear() + '년 ' + (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function fmtListTime(ts) {
    if (!ts) return '';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '';
    var diff = Date.now() - d.getTime();
    if (diff < 60000) return '방금';
    if (diff < 3600000) return Math.floor(diff / 60000) + '분';
    if (diff < 86400000) return Math.floor(diff / 3600000) + '시간';
    if (diff < 604800000) return Math.floor(diff / 86400000) + '일';
    return (d.getMonth() + 1) + '월 ' + d.getDate() + '일';
  }
  function fmtYmd(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function $(id) { return document.getElementById(id); }

  /* ── ☀️/🌙 선택형 테마 — 기본값은 항상 'light' (시스템 다크 설정 무시) ── */
  function readTheme() {
    try { return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'; } catch (e) { return 'light'; }
  }
  function applyTheme(theme, persist) {
    var t = theme === 'dark' ? 'dark' : 'light';
    var root = document.documentElement;
    if (t === 'dark') root.setAttribute('data-theme', 'dark');
    else root.removeAttribute('data-theme');
    var mc = document.querySelector('meta[name="theme-color"]');
    if (mc) mc.setAttribute('content', t === 'dark' ? '#000000' : '#FFFFFF');
    var btn = $('hdrTheme');
    if (btn) {
      var label = t === 'dark' ? '라이트 모드로 전환' : '다크 모드로 전환';
      btn.innerHTML = '<span class="theme-emoji" aria-hidden="true">' + (t === 'dark' ? '☀️' : '🌙') + '</span>';
      btn.setAttribute('aria-label', label);
      btn.setAttribute('title', label);
      btn.setAttribute('aria-pressed', t === 'dark' ? 'true' : 'false');
    }
    if (persist) { try { localStorage.setItem(THEME_KEY, t); } catch (e) { /* blocked */ } }
    return t;
  }
  function toggleTheme() {
    var next = readTheme() === 'dark' ? 'light' : 'dark';
    applyTheme(next, true);
    toast(next === 'dark' ? '🌙 다크 모드로 바꿨어' : '☀️ 라이트 모드로 바꿨어');
  }

  var ICON_SEARCH = '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/></svg>';
  var ICON_GRID = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/></svg>';
  var ICON_CHECK = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  var ICON_EYE = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.8 12S5.5 5.2 12 5.2 22.2 12 22.2 12 18.5 18.8 12 18.8 1.8 12 1.8 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var ICON_EYE_OFF = '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M17.9 17.9A10.4 10.4 0 0 1 12 19.3C5.5 19.3 1.8 12 1.8 12a19 19 0 0 1 5.2-6.4"/><path d="M9.9 4.9A10 10 0 0 1 12 4.7c6.5 0 10.2 7.3 10.2 7.3a19 19 0 0 1-2.6 3.6"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/><path d="M2 2l20 20"/></svg>';

  function tabIcon(name) {
    /* 하단 탭 픽토그램 — 달력·지도·AI채팅·설정·프로필을 한눈에 알아보게 같은 굵기로 */
    var s = '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
    if (name === 'calendar') return s + '<rect x="3" y="5" width="18" height="16" rx="2.5"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M7.5 14h.01M12 14h.01M16.5 14h.01M7.5 17.5h.01M12 17.5h.01" stroke-width="2.6"/></svg>';
    if (name === 'map') return s + '<path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4z"/><path d="M9 4v14M15 6v14"/><path d="M12 15.2s-2.3-2-2.3-3.7a2.3 2.3 0 1 1 4.6 0c0 1.7-2.3 3.7-2.3 3.7z" fill="currentColor" stroke="none"/></svg>';
    if (name === 'chat') return s + '<path d="M21 11.5a8.4 8.4 0 0 1-8.5 8.3 9 9 0 0 1-3.2-.6L4 21l1.3-4.1A8 8 0 0 1 4 11.5 8.4 8.4 0 0 1 12.5 3 8.4 8.4 0 0 1 21 11.5z"/><path d="M12 7.2l.9 2.3 2.3.9-2.3.9-.9 2.3-.9-2.3-2.3-.9 2.3-.9z" fill="currentColor" stroke="none"/></svg>';
    if (name === 'profile') return s + '<circle cx="12" cy="8" r="3.8"/><path d="M4.5 20.5c1.2-3.6 4-5.3 7.5-5.3s6.3 1.7 7.5 5.3"/></svg>';
    if (name === 'gear') return s + '<path d="M10.2 3.5h3.6l.7 2.7 2.6-1.1 2.5 2.5-1.1 2.6 2.7.7v3.6l-2.7.7 1.1 2.6-2.5 2.5-2.6-1.1-.7 2.7h-3.6l-.7-2.7-2.6 1.1-2.5-2.5 1.1-2.6-2.7-.7V10.9l2.7-.7-1.1-2.6 2.5-2.5 2.6 1.1z"/><circle cx="12" cy="12" r="3"/></svg>';
    return s + '<circle cx="12" cy="12" r="9"/></svg>';
  }

  var toastTimer = null;
  function toast(msg) {
    var el = document.getElementById('toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('show'); }, 2100);
  }

  function copyText(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(function () { return true; }).catch(function () { return legacyCopy(text); });
    }
    return Promise.resolve(legacyCopy(text));
  }
  function legacyCopy(text) {
    try {
      var ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.position = 'fixed'; ta.style.left = '-9999px'; ta.style.top = '0';
      document.body.appendChild(ta); ta.focus(); ta.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (e) { return false; }
  }

  /* ══════════════════════════════════════════════════════════════
     6. 상태 (localStorage)
     ══════════════════════════════════════════════════════════════ */
  function defaultState() {
    return {
      version: 1,
      chat: [{
        id: 'seed-welcome',
        ts: Date.now(),
        from: '폴드 레노버 노트북 피클',
        to: '전체',
        status: '진행 중',
        text: '예나님 지시로 피클·뮤즈·예나님 10명 공용 「아지트」를 열었어요. 여기서 요청·진행·완수·결재를 한눈에 보고, 🎬 편집 견본판에서 2단 주문서도 바로 뽑아요. ˙ᵕ˙'
      }],
      approvals: {},
      customApprovals: [],
      draft: { chatFrom: '예나님', chatTo: '전체', chatStatus: '요청', chatText: '' },
      sync: { url: '', auto: true, lastSync: null, lastMsg: '', dirty: 0 },
      cal: { items: [], updatedAt: null, lastMsg: '', year: 0, month: 0, selected: '', view: 'sheet', auto: true },
      feed: {
        posts: [], likes: {}, open: false, view: 'grid',
        draft: { author: '예나님', tag: '결과물', title: '', body: '', img: '' }
      },
      edit: {
        layout: 'A-1', sub_tpl: 'SUB-01', colorMode: 'basic', color: 'C-01',
        mood: 'C-009', strength: '기본', font: 'F-19', xscale: 'XS-100',
        sticker: '', stage: 'c', titleText: '', subText: ''
      },
      ui: {
        tab: 'calendar', chatFilter: 'all', chatQuery: '', chatView: 'list', roomId: 'all',
        roomSeen: {}, roomSeenInit: false, apFilter: 'all', apQuery: '',
        apOpen: {}, opEditing: null, mojiCat: '전체', mojiQuery: '', chatMojiOpen: false,
        fontQuery: '', fontLang: '전체', layoutTab: 'intro', colorTab: 'basic', apLogOpen: false,
        feedOpenId: null, feedNarrOpen: false, regionFilter: '', notes: {}
      }
    };
  }

  var state = loadState();

  function loadState() {
    var base = defaultState();
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return base;
      var s = JSON.parse(raw);
      if (!s || typeof s !== 'object') return base;
      // 얕은 병합으로 새 필드 누락 방지
      var merged = Object.assign(base, s);
      merged.draft = Object.assign(base.draft, s.draft || {});
      merged.sync = Object.assign(base.sync, s.sync || {});
      merged.edit = Object.assign(base.edit, s.edit || {});
      merged.ui = Object.assign(base.ui, s.ui || {});
      merged.ui.chatView = 'list'; merged.cal = Object.assign(base.cal, s.cal || {});
      if (!Array.isArray(merged.cal.items)) merged.cal.items = [];
      /* v1.5.2 — 기본 보기 시트형 달력. 예전 저장값(month·timeline)은 새 기본(sheet)으로 옮기고, 명시적 list만 유지 */
      if (merged.cal.view !== 'list') merged.cal.view = 'sheet';
      /* v1.5.3 — 기본 표시 월 자동 맞춤(현재 월 0건이면 가장 최근 캠페인 달로). 명시적으로 달을 옮긴 뒤(auto=false)만 유지 */
      if (merged.cal.auto === undefined) merged.cal.auto = true;
      if (!merged.ui.notes || typeof merged.ui.notes !== 'object') merged.ui.notes = {};
      if (typeof merged.ui.notes.owner !== 'string') merged.ui.notes.owner = '';
      merged.feed = Object.assign(base.feed, s.feed || {});
      merged.feed.draft = Object.assign(base.feed.draft, (s.feed && s.feed.draft) || {});
      if (!Array.isArray(merged.feed.posts)) merged.feed.posts = [];
      if (!merged.feed.likes || typeof merged.feed.likes !== 'object') merged.feed.likes = {};
      if (merged.feed.view !== 'list' && merged.feed.view !== 'grid') merged.feed.view = 'grid';
      merged.approvals = s.approvals && typeof s.approvals === 'object' ? s.approvals : {};
      merged.customApprovals = Array.isArray(s.customApprovals) ? s.customApprovals : [];
      merged.chat = Array.isArray(s.chat) ? s.chat : base.chat;
      return merged;
    } catch (e) { return base; }
  }

  var saveTimer = null;
  function saveState() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) { /* storage full/blocked */ }
  }
  function saveSoon() {
    if (saveTimer) return;
    saveTimer = setTimeout(function () { saveTimer = null; saveState(); }, 250);
  }

  function markDirty() {
    state.sync.dirty = (state.sync.dirty || 0) + 1;
    saveSoon();
    if (state.sync.url && state.sync.auto) scheduleAutoSync();
    renderSyncPill();
  }

  /* ══════════════════════════════════════════════════════════════
     7. 동기화 (Google Apps Script 웹앱 · JSON 프로토콜)
     ══════════════════════════════════════════════════════════════ */
  var syncRuntime = { busy: false, lastPing: null, autoTimer: null };

  function scheduleAutoSync() {
    if (syncRuntime.autoTimer) clearTimeout(syncRuntime.autoTimer);
    syncRuntime.autoTimer = setTimeout(function () {
      syncRuntime.autoTimer = null;
      if (!syncRuntime.busy && state.sync.url) doSync(false);
    }, 2500);
  }

  function syncUrl() { return (state.sync.url || '').trim(); }
  function isSyncUrl(u) { return /^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(String(u || '').trim()); }

  /* ── 🔒 비밀 키(토큰) — localStorage 별도 키 yexna_ajit_api_key 에만 저장 ── */
  var authRuntime = { keyVisible: false };
  function readApiKey() {
    try { return String(localStorage.getItem(API_KEY_STORE) || '').trim(); } catch (e) { return ''; }
  }
  function saveApiKey(v) {
    var k = String(v == null ? '' : v).trim();
    try { if (k) localStorage.setItem(API_KEY_STORE, k); else localStorage.removeItem(API_KEY_STORE); } catch (e) { /* blocked */ }
    return k;
  }
  function keyQuery() { return 'key=' + encodeURIComponent(readApiKey()); }
  function apiError(data) {
    if (data && data.error === 'unauthorized') {
      var e = new Error(UNAUTHORIZED_MSG);
      e.code = 'unauthorized';
      e.hint = data.message || data.hint || '';
      return e;
    }
    var msg = String((data && data.error) || '응답 오류');
    if (/api key required/i.test(msg)) msg = '연동 비밀 키가 필요해요. 설정 탭에서 비밀 키를 넣어 주세요.';
    return new Error(msg);
  }
  function isUnauthorized(err) { return !!(err && (err.code === 'unauthorized' || err.message === UNAUTHORIZED_MSG)); }
  function apiErrText(err, fallback) {
    if (isUnauthorized(err)) return UNAUTHORIZED_MSG + (err && err.hint ? ' (' + err.hint + ')' : '');
    return (err && err.message ? err.message : (fallback || err));
  }
  function focusSyncKey() {
    if (state.ui.tab !== 'sync') return;
    var inp = $('syncKey');
    if (!inp) return;
    try { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* noop */ }
    try { inp.focus(); } catch (e) { /* noop */ }
    inp.classList.remove('input-flash'); void inp.offsetWidth; inp.classList.add('input-flash');
  }

  // 20초 타임아웃 + 캐시 무효화(no-store) — 응답이 없으면 busy가 영구히 걸리지 않게
  function fetchJsonWithTimeout(url, init, ms) {
    var ctl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = null;
    if (ctl) timer = setTimeout(function () { try { ctl.abort(); } catch (e) { /* noop */ } }, ms || 20000);
    if (ctl) init.signal = ctl.signal;
    return fetch(url, init).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (data) {
      if (timer) clearTimeout(timer);
      return data;
    }, function (err) {
      if (timer) clearTimeout(timer);
      throw (err && err.name === 'AbortError') ? new Error('시간 초과 — 잠시 뒤 다시 시도해 주세요') : err;
    });
  }
  function getJson(url) {
    return fetchJsonWithTimeout(url, { method: 'GET', redirect: 'follow', cache: 'no-store' }, 20000);
  }
  function postJson(url, payload) {
    return fetchJsonWithTimeout(url, {
      method: 'POST', redirect: 'follow', cache: 'no-store',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }, 20000);
  }
  function withQuery(url, q) {
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + q;
  }

  function doPing() {
    var url = syncUrl();
    if (!url) { toast('Apps Script 웹앱 URL을 먼저 넣어 주세요.'); return Promise.resolve(false); }
    if (!isSyncUrl(url)) {
      toast('URL 형식이 아니에요. https://script.google.com/macros/s/…/exec 를 넣어 주세요.');
      return Promise.resolve(false);
    }
    toast('연결 테스트 중…');
    return getJson(withQuery(url, 'action=ping&' + keyQuery() + '&t=' + Date.now()))
      .then(function (data) {
        if (!data || data.ok !== true) throw apiError(data);
        syncRuntime.lastPing = data;
        state.sync.lastMsg = '연결 확인 ✅ ' + (data.spreadsheet && data.spreadsheet.name ? data.spreadsheet.name : 'Apps Script') + ' · 채팅 ' + ((data.counts && data.counts.chat) || 0) + '행 · 결재 ' + ((data.counts && data.counts.approvals) || 0) + '행';
        saveState(); render();
        toast('연결 확인 ✅');
        return true;
      })
      .catch(function (err) {
        syncRuntime.lastPing = null;
        var unauth = isUnauthorized(err);
        state.sync.lastMsg = '연결 실패 ❌ ' + apiErrText(err, '응답 오류');
        saveState(); render();
        toast(unauth ? UNAUTHORIZED_MSG : '연결 실패 — URL·배포 권한(Anyone)을 확인해 주세요.');
        if (unauth) focusSyncKey();
        return false;
      });
  }

  function approvalSyncArray() {
    return allApprovals().map(function (it) {
      var st = getApState(it.id);
      return {
        id: it.id, cat: it.cat, group: it.group, device: it.device || '',
        title: it.title, desc: it.desc || '', rec: it.rec || '',
        status: st.status, statusLabel: (AP_STATUS[st.status] || AP_STATUS.todo).label,
        opinion: st.opinion || '', updatedAt: st.updatedAt || it.createdAt || ''
      };
    });
  }

  function doSync(manual) {
    var url = syncUrl();
    if (!url) { if (manual) toast('시트 연결 전이에요 — 설정 탭에서 웹앱 URL을 먼저 넣어 주세요.'); return Promise.resolve(false); }
    if (!isSyncUrl(url)) {
      if (manual) toast('URL 형식이 아니에요. https://script.google.com/macros/s/…/exec');
      return Promise.resolve(false);
    }
    if (syncRuntime.busy) { if (manual) toast('이미 동기화 중이에요… 잠깐만 ˙ᵕ˙'); return Promise.resolve(false); }
    syncRuntime.busy = true;
    if (manual) { state.sync.lastMsg = '동기화 중…'; renderSyncOnly(); setRefreshSpin(true); }
    return postJson(withQuery(url, 't=' + Date.now()), {
      action: 'sync', key: readApiKey(), client: 'ai-hub-web', appVersion: APP_VERSION,
      syncedAt: new Date().toISOString(),
      chat: state.chat,
      approvals: approvalSyncArray(),
      profile: profileForSync(),
      visitReservations: reservationsForSync()
    }).then(function (data) {
      if (!data || data.ok !== true) throw apiError(data);
      if (Array.isArray(data.chat)) state.chat = normalizeChat(data.chat);
      if (Array.isArray(data.approvals)) mergeServerApprovals(data.approvals);
      applySyncedExtras(data);
      state.sync.lastSync = new Date().toISOString();
      state.sync.dirty = 0;
      state.sync.lastMsg = '동기화 완료 ✅ ' + (data.message || ('채팅 ' + state.chat.length + ' · 결재 ' + allApprovals().length + '건'));
      saveState();
      if (manual) { render(); toast('동기화 완료 ✅'); }
      else renderSyncPill();
      return true;
    }).catch(function (err) {
      var unauth = isUnauthorized(err);
      state.sync.lastMsg = '동기화 실패 ❌ ' + apiErrText(err, '응답 오류');
      saveState();
      if (manual) {
        render();
        toast(unauth ? UNAUTHORIZED_MSG : '동기화 실패 — 잠시 뒤 다시 시도해 주세요.');
        if (unauth) focusSyncKey();
      }
      return false;
    }).then(function (v) {
      syncRuntime.busy = false;
      renderSyncPill();
      if (manual) setRefreshSpin(false);
      return v;
    });
  }

  function normalizeChat(arr) {
    // Apps Script(Code.gs)는 roomId를 저장하지 않으므로, 같은 id의 로컬 roomId를 보존한다.
    var localRoom = {};
    (state.chat || []).forEach(function (m) { if (m && m.id && m.roomId) localRoom[m.id] = m.roomId; });
    return arr.map(function (m) {
      if (m && m.id && !m.roomId && localRoom[m.id]) m.roomId = localRoom[m.id];
      return m;
    }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }

  function mergeServerApprovals(rows) {
    var known = {};
    allApprovals().forEach(function (it) { known[it.id] = it; });
    rows.forEach(function (r) {
      if (!r || !r.id) return;
      if (known[r.id]) {
        var cur = getApState(r.id);
        var curTs = cur.updatedAt ? Date.parse(cur.updatedAt) : 0;
        var srvTs = r.updatedAt ? Date.parse(r.updatedAt) : 0;
        if (srvTs >= curTs && r.status && AP_STATUS[r.status]) {
          state.approvals[r.id] = {
            status: r.status,
            opinion: r.opinion || cur.opinion || '',
            updatedAt: r.updatedAt || cur.updatedAt || null
          };
        }
      } else if (r.title && !String(r.id).indexOf('c_')) {
        // 시트에서 새로 올라온 커스텀 결재
        state.customApprovals.push({
          id: r.id, cat: r.cat || 'decide', group: r.group || '채팅방에서 올라온 결재',
          device: r.device || '공통', devColor: 'gray', title: r.title, desc: r.desc || '', rec: r.rec || ''
        });
        state.approvals[r.id] = { status: r.status || 'todo', opinion: r.opinion || '', updatedAt: r.updatedAt || null };
      }
    });
  }

  function backupState() {
    var data = clone(state);
    data._exportedAt = new Date().toISOString();
    data._app = 'yexna-ai-hub';
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    var d = new Date();
    var name = 'ai-hub-backup-' + d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate()) + '-' + pad2(d.getHours()) + pad2(d.getMinutes()) + '.json';
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 800);
    toast('JSON 백업 파일을 내려받았어요.');
  }

  function restoreStateFromText(text) {
    try {
      var s = JSON.parse(text);
      if (!s || typeof s !== 'object' || (!Array.isArray(s.chat) && !s.approvals)) throw new Error('형식이 달라요');
      var keepUrl = state.sync.url;
      var keepAuto = state.sync.auto;
      state = Object.assign(defaultState(), s);
      state.sync.url = s.sync && s.sync.url ? s.sync.url : keepUrl;
      state.sync.auto = keepAuto;
      state.ui = Object.assign(defaultState().ui, s.ui || {});
      state.edit = Object.assign(defaultState().edit, s.edit || {});
      state.cal = Object.assign(defaultState().cal, s.cal || {});
      if (!Array.isArray(state.cal.items)) state.cal.items = [];
      if (state.cal.view !== 'list') state.cal.view = 'sheet';
      state.feed = Object.assign(defaultState().feed, s.feed || {});
      state.feed.draft = Object.assign(defaultState().feed.draft, (s.feed && s.feed.draft) || {});
      if (!Array.isArray(state.feed.posts)) state.feed.posts = [];
      if (!state.feed.likes || typeof state.feed.likes !== 'object') state.feed.likes = {};
      state.ui.tab = 'sync';
      saveState(); render();
      toast('JSON을 복원했어요.');
    } catch (e) {
      toast('복원 실패 — 아지트 백업 JSON 파일인지 확인해 주세요.');
    }
  }

  /* ══════════════════════════════════════════════════════════════
     8. 도메인 로직
     ══════════════════════════════════════════════════════════════ */
  function allApprovals() {
    return APPROVAL_ITEMS.concat(state.customApprovals || []);
  }
  function baseItem(id) {
    for (var i = 0; i < APPROVAL_ITEMS.length; i++) if (APPROVAL_ITEMS[i].id === id) return APPROVAL_ITEMS[i];
    for (var j = 0; j < state.customApprovals.length; j++) if (state.customApprovals[j].id === id) return state.customApprovals[j];
    return null;
  }
  function getApState(id) {
    var s = state.approvals[id];
    if (!s) return { status: 'todo', opinion: '', updatedAt: null };
    return { status: AP_STATUS[s.status] ? s.status : 'todo', opinion: s.opinion || '', updatedAt: s.updatedAt || null };
  }
  function setApState(id, patch) {
    var cur = getApState(id);
    state.approvals[id] = {
      status: patch.status != null ? patch.status : cur.status,
      opinion: patch.opinion != null ? patch.opinion : cur.opinion,
      updatedAt: new Date().toISOString()
    };
    saveSoon(); markDirty();
  }

  function matchApFilter(item, key) {
    var st = getApState(item.id).status;
    if (key === 'all') return true;
    if (key === 'login') return item.cat === 'login';
    if (key === 'decide') return item.cat === 'decide' && st === 'todo';
    if (key === 'review') return st === 'opinion' || st === 'reask';
    if (key === 'waiting') return item.cat === 'waiting';
    if (key === 'closed') return st === 'approved' || st === 'rejected';
    return true;
  }

  /* ── 방(roomId) 정규화 ─────────────────────────────────────────
     기본 방: all · approval · dm:<AI 이름>
     AI↔AI 대화방: pair:<AI1>|<AI2> · group:<그룹명>[|멤버…] (또는 ai:/team:/room: 등)
       → 내부적으로는 Code.gs 가 그대로 보존하는 `dm:<원래 roomId>` 꼴로 둡니다.
         (Code.gs normalizeRoomId_ 는 모르는 값을 `dm:` + 값 으로 저장하므로 왕복해도 안전)
     기존 점/공백 변형 이름의 방·sender 는 정규화해서 같은 방으로 묶습니다. */
  function canonRoomId(roomId) {
    var raw = String(roomId == null ? '' : roomId).trim();
    if (!raw) return 'all';
    var low = raw.toLowerCase();
    if (low === 'all' || raw === '전체' || raw === '전체 채팅방' || raw === '공용') return 'all';
    if (low === 'approval' || low === 'approvals' || raw === '결재' || raw === '결재 요청 방' || raw === '결재요청') return 'approval';
    if (low.indexOf('dm:') === 0) {
      var inner = raw.slice(3).trim();
      var mm = memberOf(inner);
      if (mm && mm.kind !== 'owner') return 'dm:' + mm.name;
      return 'dm:' + inner;
    }
    var am = memberOf(raw);
    if (am && am.kind !== 'owner') return 'dm:' + am.name;
    /* pair: / group: / ai: / team: / room: 등 — Code.gs 도 dm: 접두를 붙여 저장하므로 동일하게 */
    return 'dm:' + raw;
  }
  function isMemberDmId(r) {
    if (!r || r.indexOf('dm:') !== 0) return false;
    var mm = memberOf(r.slice(3));
    return !!(mm && mm.kind !== 'owner');
  }
  function isAiRoomId(r) {
    if (!r || r.indexOf('dm:') !== 0) return false;
    if (isMemberDmId(r)) return false;
    /* 'dm:예나님' 처럼 소유자 이름만 있는 비정상 방은 AI 방으로 보지 않음 */
    var mm = memberOf(r.slice(3));
    return !(mm && mm.kind === 'owner');
  }
  function aiRoomParse(r) {
    var inner = String(r || '').replace(/^dm:/, '').trim();
    var mm = /^(pair|group|ai|team|room):(.*)$/i.exec(inner);
    var kind = mm ? mm[1].toLowerCase() : 'ai';
    var rest = mm ? mm[2].trim() : inner;
    var parts = rest.split(/\s*(?:\||↔|<->|,|;)\s*/).map(function (x) { return String(x || '').trim(); }).filter(Boolean);
    var members = [];
    var label = '';
    if (kind === 'pair') {
      var names = parts.map(function (x) { var m2 = memberOf(x); return m2 ? m2.name : displayName(x); });
      label = names.filter(Boolean).slice(0, 2).join(' ↔ ') || displayName(rest);
      parts.forEach(function (x) { var m2 = memberOf(x); if (m2 && m2.kind !== 'owner') members.push(m2.name); });
    } else if (kind === 'group') {
      var allMembers = parts.length >= 2 && parts.every(function (x) { var m2 = memberOf(x); return !!(m2 && m2.kind !== 'owner'); });
      if (allMembers) {
        members = parts.map(function (x) { return memberOf(x).name; });
        label = members.map(function (n) { return shortName(n); }).join(' · ');
      } else {
        label = displayName(parts[0] || 'AI 그룹');
        parts.slice(1).forEach(function (x) { var m2 = memberOf(x); if (m2 && m2.kind !== 'owner') members.push(m2.name); });
      }
    } else {
      label = displayName(rest) || 'AI 대화방';
      parts.forEach(function (x) { var m2 = memberOf(x); if (m2 && m2.kind !== 'owner') members.push(m2.name); });
    }
    return { kind: kind === 'pair' ? 'pair' : (kind === 'group' ? 'group' : 'room'), label: label || 'AI 대화방', members: members };
  }
  function aiRoomIds() {
    var out = [];
    (state.chat || []).forEach(function (m) {
      var r = roomOf(m);
      if (isAiRoomId(r) && out.indexOf(r) < 0) out.push(r);
    });
    return out;
  }

  function addChat(from, to, text, status, roomId) {
    var fm = memberOf(from);
    var fromName = fm ? fm.name : (String(from == null ? '' : from).trim() ? displayName(from) : '예나님');
    var toName = '전체';
    if (to && String(to).trim()) {
      var tm = memberOf(to);
      toName = tm ? tm.name : (String(to).trim() === '전체' ? '전체' : displayName(to));
    }
    var m = {
      id: uid('m'), ts: Date.now(),
      from: fromName,
      to: toName, status: CHAT_STATUSES.indexOf(status) >= 0 ? status : '요청',
      text: String(text || '').trim()
    };
    if (!m.text) return null;
    m.roomId = canonRoomId(roomId || 'all');
    state.chat.unshift(m);
    saveSoon(); markDirty();
    return m;
  }

  /* ── DM 방 구조 (roomId: "all" | "approval" | "dm:<멤버명>" | AI 대화방 dm:pair:…/dm:group:…) ──
     roomId가 없는 기존 메시지(localStorage·Code.gs 시트)는 전부 "all"로 취급합니다. */
  function roomOf(m) {
    return canonRoomId((m && m.roomId) ? m.roomId : 'all');
  }
  function isApprovalMsg(m) {
    if (!m) return false;
    if (roomOf(m) === 'approval' || m.approvalId) return true;
    if (m.status === '결재 필요') return true;
    return /^\[(결재 의견|재승인 요청)\]/.test(String(m.text || ''));
  }
  function roomMessages(roomId) {
    var r = canonRoomId(roomId);
    if (r === 'approval') return state.chat.filter(isApprovalMsg);
    return state.chat.filter(function (m) { return roomOf(m) === r; });
  }
  function allRoomIds() {
    return ['all', 'approval'].concat(AI_MEMBERS.map(function (m) { return 'dm:' + m.name; })).concat(aiRoomIds());
  }
  function aiRoomMeta(r) {
    var p = aiRoomParse(r);
    var icon = p.kind === 'pair' ? '↔' : 'AI';
    var sub = (p.kind === 'pair' ? 'AI끼리 1:1' : (p.kind === 'group' ? 'AI 그룹 대화방' : 'AI 대화방')) + ' · 예나님 열람 · 끼어들기 가능';
    return {
      id: r, name: p.label, short: p.label, avatar: icon, color: 'linear-gradient(135deg,#4B5563,#111827)',
      sub: sub, ai: true, aiKind: p.kind, members: p.members
    };
  }
  function roomMeta(roomId) {
    var r = canonRoomId(roomId);
    if (r === 'approval') return { id: 'approval', name: '결재 요청 방', short: '결재 요청 방', avatar: ICON_CHECK, color: '#0095F6', sub: '결재 요청 · 의견 · 재승인 로그', approval: true };
    if (isMemberDmId(r)) {
      var m = memberOf(r.slice(3));
      return { id: r, name: m.name, short: m.short || m.name, avatar: esc(m.ava || m.name.slice(0, 1)), color: m.color, sub: m.role };
    }
    if (isAiRoomId(r)) return aiRoomMeta(r);
    return { id: 'all', name: '전체 채팅방', short: '전체 채팅방', avatar: ICON_GRID, color: 'linear-gradient(135deg,#3797F0,#6A4CF5 55%,#C13584)', sub: '바로 물어보고 바로 답 받아요' };
  }
  function unreadCount(roomId) {
    var r = canonRoomId(roomId);
    var msgs = roomMessages(r);
    var seen = (state.ui.roomSeen && state.ui.roomSeen[r]) || 0;
    return msgs.filter(function (m) { return m.from !== '예나님' && !m.approvalId && m.status !== '결재 필요' && (m.ts || 0) > seen; }).length;
  }
  function totalUnread() {
    /* 'approval'(결재 요청 방)은 수신함 목록에서 분리했고 ✅ 결재 탭 로그로만 보존하므로
       채팅 탭 안 읽음 점에 포함하지 않습니다. */
    return allRoomIds().reduce(function (n, id) { return n + (id === 'approval' ? 0 : unreadCount(id)); }, 0);
  }
  function markRoomSeen(roomId) {
    var r = canonRoomId(roomId);
    state.ui.roomSeen = state.ui.roomSeen || {};
    state.ui.roomSeen[r] = Date.now();
  }

  function memberDevice(name) {
    var m = memberOf(name);
    return m ? m.device : '공통';
  }

  function chatDoneCount() {
    return state.chat.filter(function (m) { return m.status === '완수 ✅'; }).length;
  }
  function apPendingCount() {
    return 0;
    return allApprovals().filter(function (it) {
      var st = getApState(it.id).status;
      return it.cat !== 'waiting' && (st === 'todo' || st === 'opinion' || st === 'reask');
    }).length;
  }

  /* ══════════════════════════════════════════════════════════════
     9. 디자인 데이터 — design-v3/data.js (실제 자산 52개 · 썸네일·시트·효과음) 우선
        · 없으면 design-data.js 대표 세트로 자동 폴백
     ══════════════════════════════════════════════════════════════ */
  var V3_BASE = 'design-v3/';
  var v3cache = { src: null, dd: null };

  function v3url(p) {
    p = String(p || '');
    if (!p) return '';
    if (/^(https?:|data:|design-v3\/)/.test(p)) return p;
    return V3_BASE + p.replace(/^\/+/, '');
  }

  function v3build(menu) {
    var intro = [], elite = [];
    (menu.layouts || []).forEach(function (x) {
      var o = {
        code: x.code, name: x.name || x.code, desc: x.feel || '', cat: x.cat || '',
        ffmpeg: x.ffmpeg || '', ref: x.ref || '', alias: x.alias || '',
        stage: x.stage || null, kind: x.kind || 'elite', placeholder: false
      };
      if (x.img) o.img = v3url(x.img);
      if (x.sheet) { o.sheet = v3url(x.sheet); o.sx = x.sx; o.sy = x.sy; o.cols = x.cols || 4; o.rows = x.rows || 8; }
      if (x.sub) o.sub = x.sub;
      if (o.kind === 'intro') intro.push(o); else elite.push(o);
    });

    var subs = (menu.sub_templates || []).map(function (x) {
      return { code: x.code, name: x.name || x.code, desc: x.feel || '', sample: x.sample || '', ffmpeg: x.ffmpeg || '', safe: x.safe || '' };
    });

    var basics = [], moods = [];
    (menu.colors || []).forEach(function (x) {
      if (x.group === '기본 8' || x.img) {
        basics.push({ code: x.code, name: x.name || x.code, desc: x.feel || '', img: x.img ? v3url(x.img) : '', css: x.css || '', ffmpeg: x.ffmpeg || '', group: x.group || '' });
      } else {
        moods.push({
          id: x.code, code: x.code, name: x.name || x.code, en: x.en || '', group: x.group || '', level: x.level || '',
          desc: x.feel || '', css: x.css || '', ffmpeg: x.ffmpeg || '', chips: x.chips || [],
          sheet: x.sheet ? v3url(x.sheet) : '', sx: x.sx, sy: x.sy, cols: x.cols || 5, rows: x.rows || 5
        });
      }
    });

    var xs = [];
    (menu.option_groups || []).forEach(function (g) {
      if (g.key !== 'font_xscale') return;
      (g.items || []).forEach(function (it) {
        var val = Number(it.val) || 100;
        xs.push({ code: it.code, label: it.name || it.code, ratio: val / 100, fscx: val, ffmpeg: it.ffmpeg || '' });
      });
    });

    var fonts = (menu.fonts || []).map(function (f) {
      var ff = f.ffmpeg || '';
      var mm = /'([^']+)'/.exec(ff);
      return {
        id: f.code, code: f.code, name: f.name || f.code, en: f.en || '',
        lang: (f.lang === 'en') ? '영문' : '한글', cat: f.cat || '', feel: f.feel || '', kind: f.kind || '', group: f.group || '',
        sheet: f.sheet ? v3url(f.sheet) : '', sy: f.sy, rows: f.rows || 30, sample: f.sample || '',
        tags: f.tags || [], ffmpeg: ff, fontfile: mm ? mm[1] : ''
      };
    });

    var stickers = (menu.stickers || []).map(function (s) {
      return { code: s.code, cat: s.cat || '', name: s.name || s.code, bg: s.bg || 'light',
        img: s.img ? (s.img.indexOf('data:') === 0 ? s.img : v3url(s.img)) : '' };
    });
    var stickerCats = (menu.sticker_cats || []).map(function (c) { return { code: c.code, name: c.name || c.code, en: c.en || '' }; });

    var stages = [
      { id: 'c', name: '무대 C · re:nature', img: v3url('assets/stage/c.jpg') },
      { id: 'k', name: '무대 K · 홈케어', img: v3url('assets/stage/k.jpg') }
    ];

    var sfx = (menu.sfx || []).map(function (s) {
      return { code: s.code, name: s.name || s.code, desc: s.desc || '', src: s.file ? v3url(s.file) : '', dur: Number(s.dur) || 0, ffmpeg: s.ffmpeg || '' };
    });
    var tts = (menu.tts || []).map(function (t) {
      return { code: t.code, name: t.name || t.code, voice: t.voice || '', speed: t.speed || '', style: t.style || '', desc: t.desc || '', line: t.line || '',
        src: t.audio ? v3url(t.audio) : '', ffmpeg: t.ffmpeg || '' };
    });

    var oc = (menu.option_groups || []);
    return {
      meta: {
        version: 'v3', title: '「디자인 견본판 v3」 실제 자산 연결', connected: true,
        updated: menu.updated || '', source: 'design-v3/data.js · 실제 썸네일·시트·효과음', assetCount: 52,
        counts: {
          layout: intro.length + elite.length, intro: intro.length, elite: elite.length,
          sub_tpl: subs.length, color: basics.length + moods.length, font: fonts.length,
          optionGroups: oc.length, stickers: stickers.length, sfx: sfx.length, tts: tts.length, stage: stages.length
        }
      },
      pick: {
        layout: { intro: intro, presets: elite },
        sub_tpl: subs,
        color: { basics: basics, moods: moods, strengths: [{ code: '약', label: '약' }, { code: '기본', label: '기본' }, { code: '강', label: '강' }] },
        font_xscale: xs,
        fonts: fonts,
        stickers: stickers,
        stickerCats: stickerCats,
        stages: stages,
        sfx: sfx,
        tts: tts
      }
    };
  }

  function designData() {
    var menu = window.DESIGN_MENU || null;
    if (menu) {
      if (v3cache.src !== menu || !v3cache.dd) {
        try { v3cache.dd = v3build(menu); v3cache.src = menu; } catch (e) { v3cache.dd = null; }
      }
      if (v3cache.dd) return v3cache.dd;
    }
    var dd = window.DESIGN_DATA || {};
    if (window.DESIGN_DATA_RAW && dd && dd.pick) {
      try {
        var raw = window.DESIGN_DATA_RAW;
        if (raw.pick) Object.keys(raw.pick).forEach(function (k) { if (raw.pick[k]) dd.pick[k] = raw.pick[k]; });
        if (raw.meta) Object.assign(dd.meta, raw.meta, { connected: true }); else dd.meta.connected = true;
      } catch (e) { /* noop */ }
    }
    if (!dd.pick) dd.pick = { layout: { intro: [], presets: [] }, sub_tpl: [], color: { basics: [], moods: [], strengths: [] }, font_xscale: [], fonts: [] };
    if (!dd.meta) dd.meta = {};
    return dd;
  }
  function pickLayout(code) {
    var L = designData().pick.layout || { intro: [], presets: [] };
    var all = (L.intro || []).concat(L.presets || []);
    for (var i = 0; i < all.length; i++) if (all[i].code === code) return all[i];
    return (L.intro && L.intro[0]) || (L.presets && L.presets[0]) || { code: code, name: code };
  }
  function pickSub(code) {
    var arr = designData().pick.sub_tpl || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].code === code) return arr[i];
    return arr[0] || { code: code, name: code };
  }
  function pickColorBasic(code) {
    var arr = (designData().pick.color || {}).basics || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].code === code) return arr[i];
    return arr[0] || { code: code, name: code };
  }
  function pickMood(id) {
    var arr = (designData().pick.color || {}).moods || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id || arr[i].code === id) return arr[i];
    return arr[0] || { id: id, code: id, name: id, group: '', level: '' };
  }
  function pickFont(id) {
    var arr = designData().pick.fonts || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id || (arr[i].code && arr[i].code === id)) return arr[i];
    return arr[0] || { id: id, name: 'F-19 나눔스퀘어 라운드', code: 'F-19', tags: [] };
  }
  function pickXscale(code) {
    var arr = designData().pick.font_xscale || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].code === code) return arr[i];
    return (arr[0] || { code: code, fscx: 100, ratio: 1 });
  }
  function pickStage(id) {
    var arr = designData().pick.stages || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return arr[0] || null;
  }
  function pickSticker(code) {
    var arr = designData().pick.stickers || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].code === code) return arr[i];
    return null;
  }

  // 저장돼 있던 선택값이 새 자산에 없으면 유효한 값으로 맞춘다 (localStorage 키는 그대로)
  function syncEditDefaults() {
    var pk = designData().pick || {};
    var ed = state.edit;
    var allL = ((pk.layout || {}).intro || []).concat((pk.layout || {}).presets || []);
    if (allL.length && !allL.some(function (x) { return x.code === ed.layout; })) ed.layout = allL[0].code;
    var subs = pk.sub_tpl || [];
    if (subs.length && !subs.some(function (x) { return x.code === ed.sub_tpl; })) ed.sub_tpl = subs[0].code;
    var col = pk.color || {};
    if ((col.basics || []).length && !(col.basics || []).some(function (x) { return x.code === ed.color; })) ed.color = col.basics[0].code;
    if ((col.moods || []).length && !(col.moods || []).some(function (x) { return x.id === ed.mood || x.code === ed.mood; })) {
      ed.mood = col.moods[0].id; ed.strength = col.moods[0].level || ed.strength;
    }
    var fonts = pk.fonts || [];
    if (fonts.length && !fonts.some(function (x) { return x.id === ed.font || x.code === ed.font; })) {
      var f19 = null;
      for (var i = 0; i < fonts.length; i++) if (fonts[i].code === 'F-19') f19 = fonts[i];
      ed.font = f19 ? f19.id : fonts[0].id;
    }
    var xs = pk.font_xscale || [];
    if (xs.length && !xs.some(function (x) { return x.code === ed.xscale; })) ed.xscale = 'XS-100';
    if (!ed.stage) ed.stage = 'c';
    if (typeof ed.sticker !== 'string') ed.sticker = '';
  }

  function ffLines(out, label, ff) {
    if (!ff) return;
    if (typeof ff === 'string') { out.push(label + ' = ' + ff); return; }
    Object.keys(ff).forEach(function (k) {
      if (ff[k] != null && ff[k] !== '') out.push(label + '.' + k + ' = ' + ff[k]);
    });
  }

  function buildOrderSheet() {
    var ed = state.edit;
    var dd = designData();
    var counts = (dd.meta && dd.meta.counts) || {};
    var layout = pickLayout(ed.layout);
    var sub = pickSub(ed.sub_tpl);
    var xs = pickXscale(ed.xscale);
    var font = pickFont(ed.font);
    var colorObj, colorCode, colorEasy;
    if (ed.colorMode === 'mood') {
      var mood = pickMood(ed.mood);
      colorObj = mood;
      colorCode = mood.code || ed.mood;
      colorEasy = (mood.group || mood.name || '') + ' · ' + (mood.level || ed.strength || '');
    } else {
      var basic = pickColorBasic(ed.color);
      colorObj = basic;
      colorCode = basic.code;
      colorEasy = basic.code + ' (' + basic.name + ')';
    }
    var sticker = ed.sticker ? pickSticker(ed.sticker) : null;
    var fontLabel = (font.code ? font.code + ' ' : '') + font.name;
    var gulim = (font.tags || []).indexOf('굴림 느낌') >= 0 ? ' · 굴림 느낌' : '';
    var titleText = (ed.titleText || '').trim();
    var subText = (ed.subText || '').trim();

    var easyLines = [
      '[예나님용 쉬운 요약]',
      '🎬 편집 주문서 · ' + fmtTime(Date.now()),
      '',
      '· 제목 템플릿 : ' + layout.code + ' — ' + (layout.name || '') + (layout.cat ? ' · ' + layout.cat : '') + ' (첫 0~3초 고정 타이틀)',
      '· 자막 템플릿 : ' + sub.code + ' — ' + (sub.name || '') + ' · 본문 말자막 전용 · 안전선 y=300~1550 (하단 금지)',
      '· 색감·무드 : ' + colorEasy,
      '· 폰트 : ' + fontLabel + gulim,
      '· 장평(가로 폭) : ' + xs.code + ' (' + Math.round((xs.ratio || 1) * 100) + '%' + (xs.code === 'XS-100' ? ' · 기본' : '') + ')'
    ];
    if (sticker) easyLines.push('· 스티커 : ' + sticker.code + ' — ' + sticker.name);
    if (titleText) easyLines.push('· 제목 문구 : ' + titleText);
    if (subText) easyLines.push('· 자막 문구 : ' + subText);
    easyLines.push('· 총 옵션 그룹 : ' + (counts.optionGroups || 39) + '개 중 위 선택값 적용');

    var specLines = [];
    specLines.push('[편집장 FFmpeg 실행 스펙]');
    specLines.push('pick.layout = ' + layout.code + '   # ' + (layout.name || ''));
    ffLines(specLines, 'layout.ffmpeg', layout.ffmpeg);
    specLines.push('pick.sub_tpl = ' + sub.code + '   # ' + (sub.name || '') + (sub.safe ? ' · safe ' + sub.safe : ''));
    ffLines(specLines, 'sub.ffmpeg', sub.ffmpeg);
    specLines.push('pick.color = ' + colorCode + '   # ' + colorEasy);
    if (colorObj && colorObj.css && colorObj.css !== 'none') specLines.push('color.css = ' + colorObj.css);
    ffLines(specLines, 'color.ffmpeg', colorObj && colorObj.ffmpeg);
    specLines.push('pick.font = ' + (font.code || 'F-??') + '   # ' + font.name + gulim);
    specLines.push('pick.fontfile = ' + (font.fontfile || ('<' + font.name + ' 폰트 파일 경로 — design-v3/data.js fontfile 값 그대로>')));
    specLines.push('pick.font_xscale = ' + xs.code + '   # \\fscx' + xs.fscx);
    if (xs.ffmpeg) specLines.push('font_xscale.ffmpeg = ' + xs.ffmpeg);
    if (sticker) {
      specLines.push('pick.sticker = ' + sticker.code + '   # ' + sticker.name);
      specLines.push('sticker.file = ' + sticker.code + '.png (투명 누끼 PNG · Drive 원본)');
    }
    specLines.push('pick.safe_line = y=300~1550 (하단 금지)');
    if (titleText) specLines.push('pick.title_text = ' + titleText);
    if (subText) specLines.push('pick.sub_text = ' + subText);
    if (dd.meta && dd.meta.ffmpeg) ffLines(specLines, 'meta.ffmpeg', dd.meta.ffmpeg);
    specLines.push('');
    specLines.push('적용 규칙: 어느 피클·뮤즈가 받아도 위 코드와 FFmpeg 수치를 임의 해석 없이 그대로 적용해 같은 결과물로 맞춥니다.');

    var easy = easyLines.join('\n');
    var spec = specLines.join('\n');
    return { easy: easy, spec: spec, full: easy + '\n\n' + spec };
  }

  /* ══════════════════════════════════════════════════════════════
     10. 렌더 — 공통
     ══════════════════════════════════════════════════════════════ */
  function renderTabs() {
    var unread = totalUnread();
    var html = TABS.map(function (t) {
      var active = state.ui.tab === t.key ? ' active' : '';
      var badge = '';
      /* 결재 탭이 없어졌으니 미처리 결재 건수는 채팅 탭 배지로 계속 보이게 유지 */
      if (t.key === 'chat' && unread > 0) badge = '<span class="tb-badge tb-dot" aria-label="안 읽음"></span>';
      return '<button type="button" class="tab' + active + '" data-act="tab" data-key="' + t.key + '" aria-label="' + esc(t.label) + '" aria-current="' + (active ? 'page' : 'false') + '">'
        + '<span class="tb-ic">' + tabIcon(t.icon) + badge + '</span>'
        + '<span class="tb-lb">' + esc(t.short) + '</span></button>';
    }).join('');
    var el = $('tabs'); if (el) el.innerHTML = html;
  }

  function renderSyncPill() {
    var el = $('syncPill'); if (!el) return;
    var on = !!(state.sync.url && state.sync.lastSync);
    var pending = state.sync.dirty > 0;
    el.className = 'sync-pill' + (pending ? (state.sync.url ? ' pending' : '') : (on ? ' ok' : ''));
    var txt = !state.sync.url ? '시트 연동 전' : (pending ? '동기화 대기 ' + state.sync.dirty : (on ? '시트 동기화됨' : '연동 대기'));
    el.innerHTML = '<i></i><span class="sp-txt">' + esc(txt) + '</span>';
    el.title = txt;
  }

  function renderHeadBadge() {
    var el = $('headBadge'); if (!el) return;
    var total = state.chat.length, done = chatDoneCount();
    var pct = total ? Math.round((done / total) * 100) : 0;
    var txt = '완수율 ' + pct + '%';
    var warn = false;
    if (state.ui.tab === 'chat') { var n = apPendingCount(); if (n > 0) { txt = '결재 대기 ' + n; warn = true; } }
    else if (state.ui.tab === 'approvals') { var n2 = apPendingCount(); txt = '대기 ' + n2; warn = n2 > 0; }
    else if (state.ui.tab === 'moji') txt = KAOMOJI.length + '종';
    else if (state.ui.tab === 'edit') txt = 'v3';
    else if (state.ui.tab === 'sync') txt = state.sync.url && state.sync.lastSync ? '연동됨' : '연동 전';
    else if (state.ui.tab === 'calendar') txt = (state.cal.items ? state.cal.items.length : 0) + '건';
    el.textContent = txt;
    el.className = 'hdr-badge' + (warn ? ' warn' : '');
  }

  document.addEventListener('change', function (e) { if (e.target && (e.target.id === 'reserveDate' || e.target.id === 'reserveTime')) reserveSyncUI(true);
    var inp = e.target;
    if (inp && inp.hasAttribute && inp.hasAttribute('data-profile-photo') && inp.files && inp.files[0]) {
      var rd = new FileReader();
      rd.onload = function () { shrinkPhotoDataUrl(String(rd.result || ''), function (small) { state.ui.profile = Object.assign({}, state.ui.profile || {}, { photo: small }); touchProfile(); markDirty(); render(); toast('프로필 사진을 저장했어요. 다른 기기에도 동기화돼요.'); }); };
      rd.readAsDataURL(inp.files[0]);
    }
  });
  window.addEventListener('popstate', function (e) {
    var t = (e.state && e.state.tab) || (location.hash || '').replace('#', '');
    if (t && TABS.some(function (x) { return x.key === t; })) { state.ui.tab = t; render(); }
  });
  function render(opts) {
    opts = opts || {};
    /* 결재 요청 메시지(status === '결재 필요' 또는 approvalId)에 결재 항목이 없으면 즉시 생성·연결 */
    ensureApprovalLinks();
    var tab = state.ui.tab;
    var roomOpen = tab === 'chat' && state.ui.chatView === 'room';
    document.body.className = 'view-' + tab + (roomOpen ? ' room-open' : '') + (storyRuntime.open ? ' story-open' : '') + (noteRuntime.open ? ' note-open' : '');
    renderTabs();
    renderSyncPill();
    renderHeadBadge();
    var app = $('app'); if (!app) return;
    var html = '';
    if (tab === 'feed') html = feedHTML();
    else if (tab === 'chat') html = chatHTML();
    else if (tab === 'approvals') html = approvalsHTML();
    else if (tab === 'moji') html = mojiHTML();
    else if (tab === 'sync') html = syncHTML();
    else if (tab === 'edit') html = feedHTML();
    else if (tab === 'calendar') html = calendarHTML();
    else if (tab === 'posted') html = postedHTML();
    else if (tab === 'platform') html = platformFeedHTML();
else if (tab === 'memo') html = memoHTML();
else if (tab === 'profile') html = profileHTML();
    app.innerHTML = html;
    if (storyRuntime.open) renderStoryViewer();
    if (noteRuntime.open) renderNoteSheet();
    rgBind(); /* 🗺 수도권 지도 — 새 DOM에 줌/팬 이벤트 다시 연결 */
    // 새로고침 중에 화면이 다시 그려져도 회전 표시가 이어지게
    if (refreshRuntime && refreshRuntime.busy) setRefreshSpin(true);
    if (opts.focusId) {
      var f = $(opts.focusId);
      if (f) {
        f.focus();
        if (f.setSelectionRange && typeof f.value === 'string') {
          try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) { /* noop */ }
        }
      }
    }
    if (opts.scrollBottom) scrollToBottom();
  }

  function scrollToBottom() {
    requestAnimationFrame(function () {
      window.scrollTo(0, document.documentElement.scrollHeight);
    });
  }

  function renderSyncOnly() {
    if (state.ui.tab === 'sync') { var box = $('syncStatusBox'); if (box) box.innerHTML = syncStatusHTML(); }
  }

  /* ══════════════════════════════════════════════════════════════
     11. 탭 1 — 💬 채팅 (인스타 DM 2단계: 수신함 목록 → 대화방)
        roomId: "all"(전체 공용) | "approval"(결재 요청) | "dm:<멤버명>"(1:1 DM)
     ══════════════════════════════════════════════════════════════ */
  /* ── ✨ AI 실시간 채팅 (모델: 제미나이) ──
     키는 이 브라우저 localStorage에만 저장합니다. 코드·저장소·시트에 적지 않습니다.
     무료 한도 이중 차단: 하루 400회 카운터 + 429 응답 시 그날 차단. */
  var GEMINI_MODEL = 'gemini-3.5-flash-lite';
  var GEMINI_DAILY_LIMIT = 400;
  var geminiRuntime = { sending: false };
  function geminiKey() { try { return localStorage.getItem('aihub-gemini-key') || ''; } catch (e) { return ''; } }
  function geminiToday() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
  function geminiCount() {
    try {
      var c = JSON.parse(localStorage.getItem('aihub-gemini-count') || 'null');
      if (!c || c.date !== geminiToday()) return { date: geminiToday(), count: 0, blocked: false };
      return c;
    } catch (e) { return { date: geminiToday(), count: 0, blocked: false }; }
  }
  function geminiSaveCount(c) { try { localStorage.setItem('aihub-gemini-count', JSON.stringify(c)); } catch (e) {} }
  function geminiMsgs() {
    try { var m = JSON.parse(localStorage.getItem('aihub-gemini-msgs') || '[]'); return Array.isArray(m) ? m : []; }
    catch (e) { return []; }
  }
  function geminiSaveMsgs(m) { try { localStorage.setItem('aihub-gemini-msgs', JSON.stringify(m.slice(-50))); } catch (e) {} }
  /* 맥북 Open WebUI 주소: 코드에 적지 않고 이 브라우저 localStorage에만 저장 */
  function macChatUrl() { try { return localStorage.getItem('aihub-mac-chat-url') || ''; } catch (e) { return ''; } }
  var freeRuntime = { sending: false };
  var FREE_MODELS = [
    { id: 'pollinations', label: '무료 GPT · 키 없음' },
    { id: 'gpt-4o-mini', label: 'GPT-4o mini' },
    { id: 'gpt-4o', label: 'GPT-4o' },
    { id: 'gpt-4.1-mini', label: 'GPT-4.1 mini' }
  ];
  function freeModel() { try { return localStorage.getItem('aihub-free-model') || 'pollinations'; } catch (e) { return 'pollinations'; } }
  function freeMsgs() {
    try { var m = JSON.parse(localStorage.getItem('aihub-free-msgs-' + freeModel()) || '[]'); return Array.isArray(m) ? m : []; }
    catch (e) { return []; }
  }
  function freeSaveMsgs(m) { try { localStorage.setItem('aihub-free-msgs-' + freeModel(), JSON.stringify(m.slice(-50))); } catch (e) {} }
  function freeHTML() {
    var cur = freeModel();
    var msgs = freeMsgs();
    var chips = FREE_MODELS.map(function (m) {
      return '<button type="button" class="free-chip' + (m.id === cur ? ' active' : '') + '" data-act="free-model" data-val="' + m.id + '">' + m.label + '</button>';
    }).join('');
    var rows = msgs.map(function (m) {
      return '<div class="gem-row ' + (m.role === 'user' ? 'me' : 'them') + '"><div class="gem-bubble' + (m.error ? ' gem-error' : '') + '">' + esc(String(m.text).replace(/\*\*/g,'')) + '</div></div>';
    }).join('');
    if (freeRuntime.sending) rows += '<div class="gem-row them"><div class="gem-bubble gem-wait">답을 기다리는 중…</div></div>';
    return '<section class="gem-box" aria-label="무료 AI 채팅">'
      + (msgs.length ? '<div class="gem-head"><span></span><button type="button" class="gem-btn quiet gem-clear" data-act="free-clear">대화 지우기</button></div>' : '')
      + '<div class="gem-list">' + (rows || '<div class="gem-empty">아래에 바로 물어보세요.<br>예: 오늘 릴스 제목 10개 뽑아줘</div>') + '</div>'
      + '<form class="gem-form" data-submit="free-send"><textarea id="freeText" rows="1" placeholder="무료 AI에게 바로 물어보기…" autocomplete="off"></textarea>'
      + '<button type="submit" class="gem-btn"' + (freeRuntime.sending ? ' disabled' : '') + '>보내기</button></form></section>';
  }
  function loadPuter() {
    if (window.puter && window.puter.ai) return Promise.resolve(window.puter);
    return new Promise(function (resolve, reject) {
      var sc = document.createElement('script');
      sc.src = 'https://js.puter.com/v2/';
      sc.onload = function () { resolve(window.puter); };
      sc.onerror = function () { reject(new Error('puter load failed')); };
      document.head.appendChild(sc);
    });
  }
  function freeSend(text) {
    if (freeRuntime.sending) return;
    var model = freeModel();
    var msgs = freeMsgs();
    msgs.push({ role: 'user', text: text });
    freeSaveMsgs(msgs);
    freeRuntime.sending = true;
    render();
    var history = [{ role: 'system', content: '한국어로 친근하고 구체적으로 답하세요.' }]
      .concat(msgs.slice(-10).map(function (m) { return { role: m.role, content: m.text }; }));
    var work;
    if (model === 'pollinations') {
      work = fetch('https://text.pollinations.ai/openai', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ model: 'openai', messages: history })
      }).then(function (r) { if (!r.ok) throw new Error('pollinations ' + r.status); return r.json(); })
        .then(function (j) { return j.choices[0].message.content; })
        .catch(function () {
          return fetch('https://text.pollinations.ai/' + encodeURIComponent(text) + '?model=openai')
            .then(function (r) { if (!r.ok) throw new Error('pollinations ' + r.status); return r.text(); });
        });
    } else {
      work = loadPuter().then(function (puter) { return puter.ai.chat(history, { model: model }); })
        .then(function (r) {
          if (r && r.message && r.message.content) return r.message.content;
          if (r && r.text) return r.text;
          return String(r);
        });
    }
    work.then(function (answer) {
      var m2 = freeMsgs(); m2.push({ role: 'assistant', text: String(answer || '').trim() || '답이 비어 있어요. 다시 보내 주세요.' });
      freeSaveMsgs(m2);
    }).catch(function () {
      var m3 = freeMsgs(); m3.push({ role: 'assistant', error: true, text: '답을 못 받았어요. 위쪽 AI 탭에서 다른 AI를 골라 다시 보내 주세요.' });
      freeSaveMsgs(m3);
    }).then(function () { freeRuntime.sending = false; render(); });
  }
  function macChatHTML() {
    var url = macChatUrl() || 'http://localhost:8080/';
    return '<details class="old-chat" open><summary>Open WebUI (맥북 전용 · 문서·로컬 모델용)</summary>'
      + '<div class="gem-note">Open WebUI는 맥북 안에서 도는 프로그램이라 맥북에서만 열립니다. 활용법: 맥북에 내려받은 로컬 모델을 한도 없이 돌리기, 문서·파일을 넣어 그 내용으로 질문하기, 여러 모델을 한 화면에서 바꿔 쓰기입니다. 평소 채팅은 위 무료 AI 채팅을 쓰세요.</div>'
      + '<div class="gem-keyrow"><input type="url" id="macChatUrlInput" value="' + esc(url) + '" autocomplete="off">'
      + '<button type="button" class="gem-btn" data-act="mac-chat-save">저장</button>'
      + '<button type="button" class="gem-btn quiet" data-act="mac-open-frame">열기</button></div>'
      + '<iframe class="mac-frame" id="macFrame" title="Open WebUI 채팅"></iframe></details>';
  }
  function geminiHTML() {
    var key = geminiKey();
    var c = geminiCount();
    var left = Math.max(0, GEMINI_DAILY_LIMIT - c.count);
    var msgs = geminiMsgs();
    var rows = msgs.map(function (m) {
      return '<div class="gem-row ' + (m.role === 'user' ? 'me' : 'them') + '"><div class="gem-bubble' + (m.error ? ' gem-error' : '') + '">' + esc(m.text) + '</div></div>';
    }).join('');
    if (geminiRuntime.sending) rows += '<div class="gem-row them"><div class="gem-bubble gem-wait">답을 기다리는 중…</div></div>';
    var head = '<div class="gem-head"><span></span>'
      + '<span class="gem-left">오늘 남은 무료 횟수 ' + left + '회</span>'
      + (msgs.length ? '<button type="button" class="gem-btn quiet gem-clear" data-act="gemini-clear">대화 지우기</button>' : '') + '</div>';
    var keyRow;
    if (!key) {
      keyRow = '<div class="gem-note">제미나이 키를 넣어주세요. 키는 Google AI Studio(aistudio.google.com)에서 무료로 발급해요. 넣은 키는 이 브라우저에만 저장돼요.</div>'
        + '<div class="gem-keyrow"><input type="password" id="geminiKeyInput" placeholder="제미나이 API 키 붙여넣기" autocomplete="off">'
        + '<button type="button" class="gem-btn" data-act="gemini-key-save">저장</button></div>';
    } else {
      keyRow = '<div class="gem-keyrow gem-keyset"><span>키 저장됨 (이 브라우저에만)</span>'
        + '<button type="button" class="gem-btn quiet" data-act="gemini-key-clear">키 지우기</button></div>';
    }
    var blocked = c.blocked || left <= 0;
    var form = '<form class="gem-form" data-submit="gemini-send">'
      + '<textarea id="geminiText" rows="1" placeholder="' + (blocked ? '오늘 무료 한도를 다 썼어요. 내일 다시 쓸 수 있어요.' : 'AI에게 바로 물어보기…') + '" autocomplete="off"' + (blocked || !key ? ' disabled' : '') + '></textarea>'
      + '<button type="submit" class="gem-btn"' + (blocked || !key || geminiRuntime.sending ? ' disabled' : '') + '>보내기</button></form>';
    return '<section class="gem-box" aria-label="AI 실시간 채팅">' + head + keyRow
      + '<div class="gem-list" id="geminiList">' + (rows || '<div class="gem-empty">아직 대화가 없어요. 아래에 물어보세요.<br>예: 릴스 첫 3초 후킹 10개 뽑아줘</div>') + '</div>'
      + form + '</section>';
  }

  function aiTab() { var ok=['gemini','pollinations','openai/gpt-5.5','anthropic/claude-sonnet-4-6','google/gemini-3.1-pro-preview','deepseek/deepseek-v4-pro']; try { var v=localStorage.getItem('aihub-ai-tab')||'pollinations'; return ok.indexOf(v)>=0?v:'pollinations'; } catch (e) { return 'pollinations'; } }
  function aiChatHTML() {
    var cur = aiTab();
    var tabs = [{ id: 'gemini', label: '제미나이' }, { id: 'pollinations', label: '챗GPT 무료' },
      { id: 'openai/gpt-5.5', label: 'GPT-5.5' }, { id: 'anthropic/claude-sonnet-4-6', label: '클로드 소넷' },
      { id: 'google/gemini-3.1-pro-preview', label: '제미나이 프로' }, { id: 'deepseek/deepseek-v4-pro', label: '딥시크' }];
    var bar = '<div class="ai-tabs" role="tablist">' + tabs.map(function (t) {
      return '<button type="button" class="ai-tab' + (t.id === cur ? ' active' : '') + '" data-act="ai-tab" data-val="' + t.id + '">' + t.label + '</button>';
    }).join('') + '</div>';
    var body;
    if (cur === 'gemini') body = geminiHTML();
    else { try { localStorage.setItem('aihub-free-model', cur); } catch (e) {} body = freeHTML(); }
    return bar + body;
  }

  function geminiSend(text) {
    var key = geminiKey();
    if (!key) { toast('키를 먼저 넣어주세요.'); return; }
    var c = geminiCount();
    if (c.blocked || c.count >= GEMINI_DAILY_LIMIT) { toast('오늘 무료 한도를 다 썼어요. 내일 다시 쓸 수 있어요.'); render(); return; }
    if (geminiRuntime.sending) return;
    c.count += 1; geminiSaveCount(c);
    var msgs = geminiMsgs();
    msgs.push({ role: 'user', text: text, ts: Date.now() });
    geminiSaveMsgs(msgs);
    geminiRuntime.sending = true;
    render();
    var recent = msgs.slice(-10).map(function (m) {
      return { role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.text }] };
    });
    fetch('https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      body: JSON.stringify({ contents: recent })
    }).then(function (r) {
      if (r.status === 429) {
        var c2 = geminiCount(); c2.blocked = true; geminiSaveCount(c2);
        throw new Error('quota');
      }
      return r.json().then(function (data) {
        if (!r.ok) throw new Error((data && data.error && data.error.message) || ('HTTP ' + r.status));
        return data;
      });
    }).then(function (data) {
      var parts = data && data.candidates && data.candidates[0] && data.candidates[0].content && data.candidates[0].content.parts;
      var reply = parts ? parts.map(function (p) { return p.text || ''; }).join('').trim() : '';
      var m2 = geminiMsgs();
      m2.push({ role: 'model', text: reply || '답이 비어 있어요. 다시 물어봐 주세요.', ts: Date.now() });
      geminiSaveMsgs(m2);
    }).catch(function (err) {
      var m2 = geminiMsgs();
      var msg = err && err.message === 'quota'
        ? '오늘 무료 한도를 다 썼어요. 내일 다시 쓸 수 있어요.'
        : '답을 못 받았어요. 키가 맞는지, 인터넷이 되는지 확인해 주세요.';
      m2.push({ role: 'model', text: msg, ts: Date.now(), error: true });
      geminiSaveMsgs(m2);
    }).then(function () {
      geminiRuntime.sending = false;
      render({ focusId: 'geminiText' });
      var list = document.getElementById('geminiList');
      if (list) list.scrollTop = list.scrollHeight;
    });
  }

  function chatHTML() {
    if (true) return aiWorkBoardHTML();
  }

  /* ── 💭 인스타 DM 메모(Notes) 트레이 (v1.5.3) ──
     실제 인스타 DM처럼 프로필 위에 작은 흰 말풍선 메모(<=14자)를 띄웁니다.
     무지개 스토리 링은 제거 — 조용한 중립 테두리 원형 프로필만.
     · 본인(예나님) 메모 탭 → 내 메모 작성/수정 하단 시트
     · 다른 AI 메모·프로필 탭 → 전체 화면 스토리 대신 깔끔한 하단 시트(현재 상태 · 최신 활동 1줄 + 1:1 DM 열기)
     · 결재 배지·승인/거절/의견 카드는 1:1 DM 수신함 줄과 열린 1:1 DM 방에만 */
  var NOTE_MAX = 14;
  function noteClean(s, n) {
    var t = String(s == null ? '' : s).replace(/\s+/g, ' ').trim();
    n = n || NOTE_MAX;
    return t.length > n ? t.slice(0, n) : t;
  }
  function myNoteText() {
    var raw = state.ui.notes && typeof state.ui.notes.owner === 'string' ? state.ui.notes.owner : '';
    return noteClean(raw, NOTE_MAX);
  }
  function aiNoteText(name) {
    var last = storyMemberMsgs(name)[0];
    if (!last) return '';
    return noteClean(last.text, NOTE_MAX);
  }
  function noteBubbleHTML(txt, isOwner) {
    var empty = !txt;
    var label = empty ? (isOwner ? '메모 남기기' : '대기 중') : txt;
    return '<span class="note-bubble' + (empty && isOwner ? ' is-empty' : '') + '"><span class="note-btxt">' + esc(label) + '</span></span>';
  }
  function noteAvaHTML(mem, extraCls) {
    var ava = mem ? (mem.ava || String(mem.name || '').slice(0, 1)) : '?';
    var color = mem ? mem.color : '#8E8E8E';
    return '<span class="note-ring' + (extraCls ? ' ' + extraCls : '') + '"><span class="note-ava" style="background:' + esc(color) + '"><i>' + esc(ava) + '</i></span></span>';
  }
  function noteItemHTML(key, label, m) {
    var isOwner = key === 'owner';
    var txt = isOwner ? myNoteText() : aiNoteText(key);
    var aria = isOwner
      ? '예나님 메모 — 눌러서 내 메모 작성·수정'
      : (label + ' 메모 — ' + (txt ? txt : '대기 중') + ' · 상태 보기');
    return '<button type="button" class="note-item' + (isOwner ? ' is-owner' : '') + '" data-act="note-open" data-member="' + esc(key) + '" aria-label="' + esc(aria) + '">'
      + noteBubbleHTML(txt, isOwner)
      + noteAvaHTML(m, '')
      + '<span class="note-lb">' + esc(label) + '</span></button>';
  }
  function notesTrayHTML() {
    return '<div class="notes-tray" aria-label="내 메모">'
      + noteItemHTML('owner', '예나님', memberOf('예나님'))
      + '</div>';
  }

  function aiWorkBoardHTML() { var cards = AI_MEMBERS.map(function (m) { var msgs = roomMessages('dm:' + m.name); var last = msgs.length ? msgs[msgs.length - 1] : null; var pend = memberPendingApprovals(m.name); var status = pend.length ? '결정 필요' : (last && last.status ? last.status : '대기'); var now = last ? noteClean(last.text, 180) : '아직 기록된 업무 업데이트가 없어요.'; var blocked = pend.length ? pend.map(function (a) { return a.title; }).join(' · ') : '없음'; var updated = last ? fmtListTime(last.ts) : '기록 없음'; return '<article class="work-card"><div class="work-card-head"><span class="work-avatar" style="background:' + esc(m.color) + '">' + esc(m.short) + '</span><h3>' + esc(m.name) + '</h3><span class="work-status">' + esc(status) + '</span></div><dl><dt>담당 업무</dt><dd>' + esc(m.role) + '</dd><dt>지금 하는 일 · 최근 업무 업데이트</dt><dd>' + esc(now) + '</dd><dt>상태</dt><dd>' + esc(status) + '</dd><dt>마지막 업데이트</dt><dd>' + esc(updated) + '</dd><dt>막힌 점 / 결정 필요</dt><dd>' + esc(blocked) + '</dd></dl></article>'; }).join(''); return '<section class="work-board"><h2>AI 업무판</h2><p class="work-intro">채팅방이 아니라, 전체 AI ' + AI_MEMBERS.length + '명의 담당 업무와 진행 상태를 확인하는 업무 목록입니다.</p><div class="work-grid">' + cards + '</div><p class="work-note">제미나이 AI 실시간 채팅은 이 업무판과 분리된 별도 기능입니다.</p></section>'; }
function chatInboxHTML() {
    var total = state.chat.length;
    var done = chatDoneCount();
    var pct = total ? Math.round((done / total) * 100) : 0;
    /* DM 수신함 맨 위 = 진짜 인스타 DM '메모(Notes)' 트레이 (v1.5.3)
       결재 배지·승인/거절/의견 인라인 카드는 1:1 DM 수신함 줄과 열린 1:1 DM 방에만 표시합니다. */
    var notesTray = notesTrayHTML();

    /* 결재 요청 방은 수신함에서 분리 — 각 결재 건은 담당 AI의 원래 1:1 DM 방 인라인 카드·스토리 뷰어에서 처리하고,
       기존 결재 요청 방 로그 데이터는 그대로 보존합니다. */
    var commonRows = '<div class="room-list">' + roomRowHTML('all') + '</div>';
    /* 1:1 DM 수신함 — 실제 메시지 또는 approvals[] 미처리 결재가 있는 AI 방을 전체 채팅방 바로 아래 맨 위로 정렬 */
    var dmMembers = AI_MEMBERS.map(function (m, idx) {
      var rid = 'dm:' + m.name;
      var msgs = roomMessages(rid).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      var last = msgs[0];
      var pends = memberPendingApprovals(m.name);
      var lp = latestPendingApproval(pends);
      var act = Math.max(last ? (last.ts || 0) : 0, lp && lp.createdAt ? (Date.parse(lp.createdAt) || 0) : 0);
      return { m: m, idx: idx, has: !!last || pends.length > 0, act: act };
    });
    dmMembers.sort(function (a, b) {
      if (a.has !== b.has) return a.has ? -1 : 1;
      if (a.has && b.act !== a.act) return b.act - a.act;
      return a.idx - b.idx;
    });
    var dmRows = '<div class="room-list">' + dmMembers.map(function (x) { return roomRowHTML('dm:' + x.m.name); }).join('') + '</div>';

    var aiRooms = aiRoomIds().slice().sort(function (a, b) {
      var ta = (roomMessages(a)[0] || {}).ts || 0;
      var tb = (roomMessages(b)[0] || {}).ts || 0;
      return tb - ta;
    });
    var aiRoomHTML = aiRooms.length
      ? '<div class="room-list">' + aiRooms.map(roomRowHTML).join('') + '</div>'
      : '<div class="airoom-empty">AI끼리 1:1(pair:…)·그룹(group:…) 대화가 오면 여기에 자동으로 모여요. 예나님은 언제든 열어 읽고 바로 끼어들어 보낼 수 있어요.</div>';

    return ''
      + notesTray
      + '<div class="inbox-sec">AI 업무판 · 전체 채팅방</div>'
      + commonRows + '<div class="inbox-sec">AI 업무판 · AI ' + AI_MEMBERS.length + '명 DM</div>' + dmRows + '<div class="inbox-sec">AI끼리 채팅</div>' + aiRoomHTML;
  }

  function roomRowHTML(roomId) {
    var r = canonRoomId(roomId);
    var meta = roomMeta(r);
    var msgs = roomMessages(r).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    var last = msgs[0];
    /* v1.5.2 — 1:1 DM 행도 approvals[] 미처리 결재를 실제 DM처럼 미리보기·배지에 반영 */
    var pendItems = isMemberDmId(r) ? memberPendingApprovals(r.slice(3)) : [];
    var pendN = pendItems.length;
    var lastPend = pendN ? latestPendingApproval(pendItems) : null;
    var preview;
    if (last) {
      var flat = String(last.text || '').replace(/\s+/g, ' ').trim();
      if (isMemberDmId(r)) preview = (last.from === '예나님' ? '예나님: ' : '') + flat;
      else preview = (last.from === '예나님' ? '예나님' : shortName(last.from)) + ' · ' + flat;
    } else {
      preview = r === 'approval' ? '결재 의견·재승인 요청 로그가 여기 모여요' : (meta.sub || '');
    }
    if (meta.sub && preview.indexOf(meta.sub) < 0) preview = meta.sub + (preview ? ' · ' + preview : ''); var unread = unreadCount(r);
    var totalBadge = unread + pendN;
    var badges = '';
    if (meta.approval) {
      var pend = apPendingCount();
      if (pend > 0 && !totalBadge) totalBadge = pend;
    }
    if ((unread + pendN) > 0) badges += '<span class="room-unread-dot" aria-label="안 읽음"></span>';
    var avaHTML = meta.id === 'all' ? ICON_GRID : meta.id === 'approval' ? ICON_CHECK : meta.avatar;

    var isUnread = (unread + pendN) > 0;
    return '<button type="button" class="room-row' + (isUnread ? ' unread' : '') + '" data-act="room-open" data-room="' + esc(r) + '">'
      + '<span class="room-ava' + (meta.ai ? ' ai' : '') + '" style="background:' + meta.color + '">' + avaHTML + '</span>'
      + '<span class="room-body">'
      + '  <span class="room-line1"><span class="room-name">' + esc(meta.name) + '</span></span>'
      + '  <span class="room-line2"><span class="room-prev">' + esc(preview) + (last ? ' · ' + esc(fmtListTime(last.ts)) : '') + '</span>' + (badges ? '<span class="room-badges">' + badges + '</span>' : '') + '</span>'
      + '</span></button>';
  }

  function chatFiltered() {
    var q = (state.ui.chatQuery || '').trim().toLowerCase();
    var roomId = state.ui.roomId || 'all';
    return roomMessages(roomId).filter(function (m) {
      if (state.ui.chatFilter !== 'all' && m.status !== state.ui.chatFilter) return false;
      if (q) {
        var hay = (m.text + ' ' + m.from + ' ' + m.to + ' ' + m.status).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function chatRoomHTML() {
    var roomId = canonRoomId(state.ui.roomId || 'all');
    var meta = roomMeta(roomId);
    var all = roomMessages(roomId);
    var total = all.length;
    var done = all.filter(function (m) { return m.status === '완수 ✅'; }).length;
    var pct = total ? Math.round((done / total) * 100) : 0;
    var counts = { all: total };
    CHAT_STATUSES.forEach(function (s) { counts[s] = all.filter(function (m) { return m.status === s; }).length; });

    var statDefs = [
      { key: 'all', label: '전체' }, { key: '요청', label: '요청' }, { key: '진행 중', label: '진행 중' },
      { key: '결재 필요', label: '결재 필요' }, { key: '완수 ✅', label: '완수' }
    ];
    var stats = statDefs.map(function (s) {
      return '<button type="button" class="stat' + (state.ui.chatFilter === s.key ? ' active' : '') + '" data-act="chat-filter" data-val="' + esc(s.key) + '">'
        + '<b>' + (counts[s.key] || 0) + '</b><span>' + esc(s.label) + '</span></button>';
    }).join('');

    var list = chatFiltered().slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
    var prevDay = '';
    var rows = list.map(function (m) {
      var d = new Date(m.ts || Date.now());
      var key = d.getFullYear() + '-' + d.getMonth() + '-' + d.getDate();
      var sep = '';
      if (key !== prevDay) { prevDay = key; sep = '<div class="day-sep"><span>' + esc(fmtDay(m.ts)) + '</span></div>'; }
      return sep + chatMsgHTML(m);
    }).join('');
    var listHTML = rows || '';

    var side = '';
    if (meta.approval) {
      var pend = apPendingCount();
      if (pend > 0) side = '<span class="rbadge room-pend" title="미처리 결재">' + pend + '</span>';
    }
    var avaHTML = meta.id === 'all' ? ICON_GRID : meta.id === 'approval' ? ICON_CHECK : meta.avatar;

    return ''
      + (roomId === 'all'
        ? aiChatHTML()
        : roomLedgerHTML(roomId, all)
          + '<div class="dm-list" id="dmList">' + listHTML + '</div>'
          + composerDock(roomId));
  }

  function composerDock(roomId) {
    var r = canonRoomId(roomId);
    var meta = roomMeta(r);
    var isDm = isMemberDmId(r);
    var isAi = isAiRoomId(r);
    var peer = isDm ? r.slice(3) : null;
    var stOpts = CHAT_STATUSES.map(function (s) {
      return '<option' + (state.draft.chatStatus === s ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('');

    var fromList;
    if (isDm) fromList = [memberOf('예나님'), memberOf(peer)].filter(Boolean);
    else if (isAi) fromList = [memberOf('예나님')].concat((meta.members && meta.members.length ? meta.members : AI_MEMBERS.map(function (m) { return m.name; })).map(function (x) { return memberOf(x); }).filter(Boolean));
    else fromList = MEMBERS;
    var fromMember = memberOf(state.draft.chatFrom);
    var fromSel = isDm ? (fromMember && fromMember.name === peer ? peer : '예나님')
      : (fromMember ? fromMember.name : '예나님');
    if (!fromList.some(function (m) { return m && m.name === fromSel; })) fromSel = '예나님';
    var fromOpts = fromList.map(function (m) {
      return '<option value="' + esc(m.name) + '"' + (fromSel === m.name ? ' selected' : '') + '>' + esc(m.short || m.name) + '</option>';
    }).join('');

    var toHTML;
    if (isDm) {
      var toName = fromSel === peer ? '예나님' : peer;
      var tm = memberOf(toName);
      toHTML = '<span class="chip-target" title="' + esc(toName) + '">→ ' + esc(tm ? (tm.short || tm.name) : toName) + '</span>';
    } else if (isAi) {
      toHTML = '<span class="chip-target" title="' + esc(meta.name) + '">→ ' + esc(meta.name) + '</span>';
    } else {
      var toVal = state.draft.chatTo || '전체';
      var toOpts = '<option value="전체"' + (toVal === '전체' ? ' selected' : '') + '>전체</option>' + MEMBERS.map(function (m) {
        return '<option value="' + esc(m.name) + '"' + (toVal === m.name ? ' selected' : '') + '>' + esc(m.short || m.name) + '</option>';
      }).join('');
      toHTML = '<select class="chip-select" data-change="chat-to" aria-label="받는이">' + toOpts + '</select>';
    }

    /* 카오모지 탭을 하단에서 뺀 대신 — 채팅 입력창 안의 작은 (•͈ᴗ•͈) 버튼으로 작은 서랍을 열고 닫아요 */
    var mojiPanel = '';
    if (state.ui.chatMojiOpen) {
      mojiPanel = '<div class="composer-moji" aria-label="카오모지 고르기">'
        + '<div class="cm-head"><span>(•͈ᴗ•͈) 카오모지 — 누르면 입력창에 넣어요</span><button type="button" class="cm-close" data-act="chat-moji-toggle" aria-label="카오모지 닫기">✕</button></div>'
        + '<div class="cm-grid">' + KAOMOJI.map(function (k, i) {
          return '<button type="button" class="cm-item" data-act="moji-send" data-idx="' + i + '" title="' + esc(k.name) + '">' + esc(k.char) + '</button>';
        }).join('') + '</div></div>';
    }
    return '<div class="composer-dock">'
      + '<form class="composer" data-submit="send-chat">'
      + mojiPanel
      + '  <div class="composer-meta">'
      + '    <select class="chip-select" data-change="chat-from" aria-label="보낸이">' + fromOpts + '</select>'
      + '    <span class="meta-arrow">→</span>'
      + toHTML
      + '    <select class="chip-select" data-change="chat-status" aria-label="상태 태그">' + stOpts + '</select>'
      + '  </div>'
      + '  <div class="composer-pill">'
      + '    <button type="button" class="moji-toggle' + (state.ui.chatMojiOpen ? ' on' : '') + '" data-act="chat-moji-toggle" aria-label="카오모지 열기" aria-pressed="' + (state.ui.chatMojiOpen ? 'true' : 'false') + '" title="카오모지">(•͈ᴗ•͈)</button>'
      + '    <textarea id="chatText" rows="1" data-input="chat-text" placeholder="' + esc(meta.approval ? '결재 요청·의견·재승인 메시지…' : (meta.ai ? 'AI 대화방에 예나님으로 바로 끼어들기…' : '메시지 보내기…')) + '" autocomplete="off">' + esc(state.draft.chatText) + '</textarea>'
      + '    <button type="submit" class="send-btn">전송</button>'
      + '  </div>'
      + '</form>'
      + '</div>';
  }
  /* ══════════════════════════════════════════════════════════════
     11-A-2. 💳 채팅방 인라인 결재 카드 (v1.5.1)
        · 원래 채팅방(전체 채팅방 · 1:1 DM · AI 대화방) 안에서 결재 요청 메시지를
          컬러 강조 카드로 렌더하고 ✓ 승인 · ✕ 거절 · 💬 의견 남기기를 바로 처리
        · ✅ 결재 탭 · 스토리 뷰어 · 피드 탭 · 스토리 링 모두 같은 state.approvals 를 읽어 즉시 동기화
        · approvalId 없는 '결재 필요' 메시지도 즉시 결재 항목을 만들어 연결
     ══════════════════════════════════════════════════════════════ */
  var chatRuntime = { opinionId: null, opinionText: '' };

  function isApprovalCardMsg(m) {
    if (!m) return false;
    if (roomOf(m) === 'approval') return false; /* 결재 요청 방 로그는 일반 말풍선으로 보존 */
    if (m.approvalId) return true;
    return m.status === '결재 필요';
  }
  function approvalForMsg(m) {
    if (!m || !m.approvalId) return null;
    return baseItem(m.approvalId);
  }
  function msgApprovalTitle(m) {
    var first = String(m.text || '').split('\n')[0].trim();
    return first.length > 58 ? first.slice(0, 58) + '…' : (first || '(제목 없음)');
  }
  function createApprovalFromMsg(m) {
    if (!m) return null;
    var existing = m.approvalId ? baseItem(m.approvalId) : null;
    if (existing) return existing;
    var fromLbl = displayName(m.from), toLbl = displayName(m.to);
    var tm = memberOf(m.to);
    var device = fromLbl === '예나님' ? (tm && tm.kind !== 'owner' ? tm.device : '공통') : memberDevice(m.from);
    var id = m.approvalId || uid('c');
    var item = {
      id: id, cat: 'decide', group: '채팅방에서 올라온 결재', device: device, devColor: device === '공통' ? 'gray' : 'teal',
      title: msgApprovalTitle(m),
      desc: '[' + fromLbl + ' → ' + toLbl + '] ' + m.text,
      rec: '', createdAt: new Date(m.ts || Date.now()).toISOString()
    };
    state.customApprovals.push(item);
    if (!state.approvals[id]) state.approvals[id] = { status: 'todo', opinion: '', updatedAt: null };
    m.approvalId = id;
    if (m.status !== '결재 필요') m.status = '결재 필요';
    return item;
  }
  function ensureApprovalLinks() {
    var changed = false;
    (state.chat || []).forEach(function (m) {
      if (!m) return;
      if (roomOf(m) === 'approval') return; /* 결재 요청 방 로그는 건드리지 않음 */
      if (m.approvalId && !baseItem(m.approvalId)) { createApprovalFromMsg(m); changed = true; }
      else if (!m.approvalId && m.status === '결재 필요') { createApprovalFromMsg(m); changed = true; }
    });
    if (changed) { saveSoon(); markDirty(); }
  }
  function inlineApprovalCardHTML(it, opts) {
    return '';
    opts = opts || {};
    var st = getApState(it.id);
    var info = AP_STATUS[st.status] || AP_STATUS.todo;
    var open = st.status === 'todo' || st.status === 'opinion' || st.status === 'reask';
    var cls = 'ap-card'
      + (it.priority === 'urgent' && open ? ' is-urgent' : '')
      + (st.status === 'approved' ? ' is-approved' : st.status === 'rejected' ? ' is-rejected' : st.status === 'opinion' ? ' is-opinion' : st.status === 'reask' ? ' is-reask' : '');
    var owner = approvalOwner(it);
    var editing = chatRuntime.opinionId === it.id;
    var html = '<div class="' + cls + '" data-approval-card="' + esc(it.id) + '">'
      + '<div class="ap-card-top"><span class="ap-kicker">' + (it.priority === 'urgent' && open ? '🔥 급한 결재 요청' : '✅ 결재 요청') + '</span>'
      + '<span class="ap-badge st-' + esc(st.status) + '">' + esc(info.label) + '</span></div>'
      + '<div class="ap-title">' + esc(it.title) + '</div>'
      + '<div class="ap-tags">'
      + (it.device ? '<span class="ap-chip">📱 ' + esc(displayName(it.device)) + '</span>' : '')
      + (owner && owner !== '예나님' ? '<span class="ap-chip">담당 ' + esc(shortName(owner)) + '</span>' : '')
      + '</div>'
      + (it.desc ? '<div class="ap-desc">' + esc(it.desc) + '</div>' : '')
      + (it.rec ? '<div class="ap-rec">' + esc(it.rec) + '</div>' : '')
      + (st.opinion ? '<div class="ap-opinion">🗣️ 예나님 의견 · ' + esc(st.opinion) + '</div>' : '')
      + '<div class="ap-acts">'
      + '<button type="button" class="ap-btn ap-green' + (st.status === 'approved' ? ' on' : '') + '" data-act="ap-status" data-id="' + esc(it.id) + '" data-status="approved" aria-pressed="' + (st.status === 'approved') + '">✓ 승인</button>'
      + '<button type="button" class="ap-btn ap-red' + (st.status === 'rejected' ? ' on' : '') + '" data-act="ap-status" data-id="' + esc(it.id) + '" data-status="rejected" aria-pressed="' + (st.status === 'rejected') + '">✕ 거절</button>'
      + '<button type="button" class="ap-btn ap-amber' + (editing ? ' on' : '') + '" data-act="chat-opinion-open" data-id="' + esc(it.id) + '" aria-expanded="' + (editing ? 'true' : 'false') + '">💬 의견 남기기</button>'
      + '</div>';
    if (editing) {
      html += '<div class="ap-op-edit">'
        + '<textarea id="chatOpText-' + esc(it.id) + '" data-input="chat-opinion" placeholder="예나님 의견을 적어 주세요 — 저장하면 상태가 「의견 대기」가 되고 결재 요청 방 로그에도 남아요.">' + esc(chatRuntime.opinionText || st.opinion || '') + '</textarea>'
        + '<div class="ap-op-row">'
        + '<button type="button" class="ap-btn ap-ghost" data-act="chat-opinion-cancel">취소</button>'
        + '<button type="button" class="ap-btn ap-amber" data-act="chat-opinion-save" data-id="' + esc(it.id) + '">의견 저장</button>'
        + '</div></div>';
    }
    html += '</div>';
    return html;
  }
  function chatOpinionToggle(id) {
    if (chatRuntime.opinionId === id) { chatRuntime.opinionId = null; chatRuntime.opinionText = ''; }
    else { chatRuntime.opinionId = id; chatRuntime.opinionText = getApState(id).opinion || ''; }
    render({ focusId: chatRuntime.opinionId ? ('chatOpText-' + id) : null });
  }
  function chatSaveOpinion(id) {
    var it = baseItem(id); if (!it) return;
    var ta = $('chatOpText-' + id);
    var text = ta ? String(ta.value || '').trim() : String(chatRuntime.opinionText || '').trim();
    if (!text) { toast('의견 내용을 적어 주세요.'); return; }
    setApState(id, { status: 'opinion', opinion: text });
    apLog(it.device && it.device !== '공통' ? it.device : '전체', '[결재 의견] ' + it.title + '\n' + text, '요청');
    chatRuntime.opinionId = null; chatRuntime.opinionText = '';
    toast('의견을 저장했어. 상태 → 의견 대기 · 채팅 카드·스토리에도 바로 반영');
    if (state.ui.tab === 'chat' && state.ui.chatView === 'room') render({ scrollBottom: true });
    else render();
  }
  function chatApprovalMsgHTML(m, it) {
    var fromLbl = displayName(m.from);
    var toLbl = m.to === '전체' ? '전체' : displayName(m.to);
    if (m.to && /^(pair|group|ai|team|room|dm):/i.test(String(m.to))) {
      var mroom = roomOf(m);
      if (isAiRoomId(mroom)) toLbl = aiRoomMeta(mroom).name;
    }
    var isOwner = fromLbl === '예나님';
    var mem = memberOf(m.from);
    var time = '<span class="dm-time" title="' + esc(fmtDateTime(m.ts)) + '">' + esc(fmtClock(m.ts)) + '</span>';
    var ava = isOwner ? '' : '<span class="dm-ava" style="background:' + (mem ? mem.color : '#737373') + '">' + esc(mem ? mem.ava : String(fromLbl || '').slice(0, 1)) + '</span>';
    var meta = isOwner ? '' : '<div class="dm-meta"><span class="dm-name">' + esc(mem ? mem.name : fromLbl) + '</span></div>';
    var card = inlineApprovalCardHTML(it, { msg: m });
    var line = card;
    return '<article class="dm-row ' + (isOwner ? 'me' : 'them') + ' apcard-row" data-id="' + esc(m.id) + '" data-approval="' + esc(it.id) + '">'
      + ava
      + '<div class="dm-main apcard-main">'
      + meta
      + '<div class="dm-line">' + line + '</div>'
      + '</div></article>';
  }
  function roomLedgerHTML(roomId, msgs) {
    return '';
    if (!isMemberDmId(roomId)) return '';
    var peer = roomId.slice(3);
    var referenced = {};
    (msgs || []).forEach(function (m) { if (m && m.approvalId) referenced[m.approvalId] = true; });
    var items = allApprovals().filter(function (it) {
      if (it.cat === 'waiting') return false;
      if (approvalOwner(it) !== peer) return false;
      if (referenced[it.id]) return false; /* 같은 방 메시지 카드와 중복 방지 */
      var st = getApState(it.id).status;
      return st === 'todo' || st === 'opinion' || st === 'reask';
    }).sort(urgentFirst);
    if (!items.length) return '';
    return '<section class="ap-room-board" aria-label="이 방의 결재 대기">'
      + '<div class="ap-board-head">💳 이 방의 결재 대기 <b>' + items.length + '</b>건</div>'
      + items.map(function (it) { return inlineApprovalCardHTML(it, { ledger: true }); }).join('')
      + '</section>';
  }
  function chatMsgHTML(m) {
    if (m && (m.approvalId || m.status === '결재 필요')) return '';
    var ait = approvalForMsg(m);
    if (ait) return chatApprovalMsgHTML(m, ait);
    var fromLbl = displayName(m.from);
    var toLbl = m.to === '전체' ? '전체' : displayName(m.to);
    /* AI 대화방 메시지의 받는이에 roomId(pair:…/group:…)가 그대로 온 경우 방 이름으로 보여줌 */
    if (m.to && /^(pair|group|ai|team|room|dm):/i.test(String(m.to))) {
      var mroom = roomOf(m);
      if (isAiRoomId(mroom)) toLbl = aiRoomMeta(mroom).name;
    }
    var isOwner = fromLbl === '예나님';
    var isDone = m.status === '완수 ✅';
    var mem = memberOf(m.from);
    var chipCls = 'todo', chipTxt = '미완';
    if (m.status === '완수 ✅') { chipCls = 'done'; chipTxt = '완수 ✅'; }
    else if (m.status === '진행 중') { chipCls = 'doing'; chipTxt = '진행 중'; }
    else if (m.status === '결재 필요') { chipCls = 'wait'; chipTxt = '결재 필요'; }
    var time = '<span class="dm-time" title="' + esc(fmtDateTime(m.ts)) + '">' + esc(fmtClock(m.ts)) + '</span>';
    var ava = isOwner ? '' : '<span class="dm-ava" style="background:' + (mem ? mem.color : '#737373') + '">' + esc(mem ? mem.ava : String(fromLbl || '').slice(0, 1)) + '</span>';
    var meta = isOwner ? '' : '<div class="dm-meta"><span class="dm-name">' + esc(mem ? mem.name : fromLbl) + '</span></div>';
    var bubble = '<div class="dm-bubble"' + (isOwner ? ' data-own-msg="' + esc(m.id) + '"' : '') + '>' + esc(m.text) + '</div>';
    var line = bubble + time;

    return '<article class="dm-row ' + (isOwner ? 'me' : 'them') + (isDone ? ' done' : '') + '" data-id="' + esc(m.id) + '">'
      + ava
      + '<div class="dm-main">'
      + meta
      + '<div class="dm-line">' + line + '</div>'
      + '</div></article>';
  }

  function openRoom(roomId) {
    var r = canonRoomId(roomId);
    chatRuntime.opinionId = null; chatRuntime.opinionText = '';
    state.ui.tab = 'chat';
    state.ui.chatView = 'room';
    chatRuntime.roomOpened = true; state.ui.roomId = r;
    state.ui.chatFilter = 'all';
    state.ui.chatQuery = '';
    markRoomSeen(r);
    if (isMemberDmId(r)) {
      var peer = r.slice(3);
      if (state.draft.chatFrom !== peer) state.draft.chatFrom = '예나님';
      state.draft.chatTo = peer;
    } else if (isAiRoomId(r)) {
      state.draft.chatFrom = '예나님';
      state.draft.chatTo = aiRoomMeta(r).name;
    } else if (r === 'approval') {
      state.draft.chatTo = '예나님';
    } else {
      state.draft.chatTo = '전체';
    }
    saveSoon();
    render({ scrollBottom: true });
  }

  function backToInbox() {
    chatRuntime.opinionId = null; chatRuntime.opinionText = '';
    state.ui.chatView = 'list';
    saveSoon(); render(); window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function toggleChatStatus(id) {
    var m = state.chat.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    var cycle = ['요청', '진행 중', '완수 ✅'];
    if (m.status === '결재 필요') m.status = '진행 중';
    else m.status = cycle[(cycle.indexOf(m.status) + 1) % cycle.length];
    saveSoon(); markDirty(); render();
    toast(m.status === '완수 ✅' ? '완수 ✅ 처리! 완수율이 올라갔어 ˙ᵕ˙' : ('상태 → ' + m.status));
  }

  function chatToApproval(id) {
    var m = state.chat.filter(function (x) { return x.id === id; })[0];
    if (!m) return;
    var fromLbl = displayName(m.from), toLbl = displayName(m.to);
    var first = m.text.split('\n')[0].trim();
    var title = first.length > 58 ? first.slice(0, 58) + '…' : first;
    var tm = memberOf(m.to);
    var device = fromLbl === '예나님' ? (tm ? tm.device : '공통') : memberDevice(m.from);
    var item = {
      id: uid('c'), cat: 'decide', group: '채팅방에서 올라온 결재', device: device, devColor: device === '공통' ? 'gray' : 'teal',
      title: title || '(제목 없음)',
      desc: '[' + fromLbl + ' → ' + toLbl + '] ' + m.text,
      rec: '', createdAt: new Date().toISOString()
    };
    state.customApprovals.push(item);
    state.approvals[item.id] = { status: 'todo', opinion: '', updatedAt: new Date().toISOString() };
    m.status = '결재 필요';
    m.approvalId = item.id;
    saveSoon(); markDirty(); render();
    toast('✅ 결재 대기에 올렸어! 이 채팅방 인라인 카드 · 스토리 뷰어에 바로 표시');
  }

  /* ══════════════════════════════════════════════════════════════
     11-B. 🎞 인스타 스토리 풀스크린 뷰어
        · 상단 스토리 링 클릭 → 세그먼트 진행바 + 멤버 아바타/이름 + 닫기
        · 미처리 결재 요청 카드(승인·거절·의견) + 최근 핵심 메시지 카드
        · 좌/우 영역 탭·버튼으로 이전/다음 슬라이드,끝나면 다음 AI 멤버
     ══════════════════════════════════════════════════════════════ */
  /* ── 💭 메모(Notes) 하단 시트 (v1.5.3) — 무거운 전체 화면 스토리 대신 깔끔한 하단 시트 ── */
  var noteRuntime = { open: false, key: 'owner' };
  function openNote(key) {
    noteRuntime.open = true;
    noteRuntime.key = key || 'owner';
    renderNoteSheet();
  }
  function closeNote() {
    noteRuntime.open = false;
    var box = $('noteModal');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    document.body.classList.remove('note-open');
  }
  function renderNoteSheet() {
    var box = $('noteModal'); if (!box) return;
    if (!noteRuntime.open) { box.hidden = true; box.innerHTML = ''; document.body.classList.remove('note-open'); return; }
    var key = noteRuntime.key || 'owner';
    var isOwner = key === 'owner';
    var mem = isOwner ? memberOf('예나님') : memberOf(key);
    if (!mem) { closeNote(); return; }
    var inner;
    if (isOwner) {
      var cur = myNoteText();
      inner = '<div class="note-sheet-head"><span class="note-sheet-kicker">📝 내 메모</span><button type="button" class="note-close" data-act="note-close" aria-label="메모 닫기">✕</button></div>'
        + '<div class="note-sheet-body">'
        + '  <div class="note-view-top">' + noteAvaHTML(mem, 'lg') + '<div><div class="note-view-name">예나님</div><div class="note-view-role">프로필 위 말풍선에 뜨는 한 줄 메모 (최대 14자)</div></div></div>'
        + '  <div class="note-edit-row"><input id="noteInput" type="text" data-input="note-text" maxlength="14" value="' + esc(cur) + '" placeholder="지금 상태를 한 줄로 (14자)" autocomplete="off" aria-label="내 메모 (최대 14자)"><span class="note-count" id="noteCount">' + cur.length + '/14</span></div>'
        + '  <div class="note-sheet-acts"><button type="button" class="note-btn primary" data-act="note-save">저장</button>' + (cur ? '<button type="button" class="note-btn" data-act="note-clear">지우기</button>' : '') + '<button type="button" class="note-btn quiet" data-act="note-close">닫기</button></div>'
        + '  <p class="note-sheet-hint">내 메모는 이 브라우저(yexna_ai_hub_v1)에만 저장돼요. 시트·다른 기기로는 전송되지 않아요.</p>'
        + '</div>';
    } else {
      var last = storyMemberMsgs(mem.name)[0] || null;
      var statusTxt = last ? storyFriendlyStatus(last.status) : '대기 중';
      var actTxt = last ? storyShort(last.text, 90) : '아직 기록된 활동이 없어요.';
      var when = last ? fmtListTime(last.ts) : '';
      inner = '<div class="note-sheet-head"><span class="note-sheet-kicker">💭 메모 · 현재 상태</span><button type="button" class="note-close" data-act="note-close" aria-label="메모 닫기">✕</button></div>'
        + '<div class="note-sheet-body">'
        + '  <div class="note-view-top">' + noteAvaHTML(mem, 'lg') + '<div><div class="note-view-name">' + esc(mem.name) + '</div><div class="note-view-role">' + esc(mem.role || '') + '</div></div></div>'
        + '  <div class="note-status-box"><span class="note-status-lb">현재 상태</span><span class="note-status-val">' + esc(statusTxt) + '</span></div>'
        + '  <div class="note-status-box"><span class="note-status-lb">최신 활동</span><span class="note-act">' + esc(actTxt) + (when ? '<span>' + esc(when) + '</span>' : '') + '</span></div>'
        + '  <div class="note-sheet-acts"><button type="button" class="note-btn primary" data-act="note-dm" data-room="' + esc('dm:' + mem.name) + '">💬 1:1 DM 열기</button><button type="button" class="note-btn quiet" data-act="note-close">닫기</button></div>'
        + '</div>';
    }
    box.hidden = false;
    box.innerHTML = '<div class="note-ov" data-act="note-close" aria-hidden="true"></div><div class="note-sheet" role="dialog" aria-modal="true" aria-label="' + esc(isOwner ? '내 메모 작성·수정' : mem.name + ' 메모') + '">' + inner + '</div>';
    document.body.classList.add('note-open');
  }
  var storyRuntime = { open: false, memberIdx: 0, slideIdx: 0, opinionId: null, opinionText: '' };
  /* 결재 항목의 기기명 → 담당 멤버 매핑(스토리·피드에서 해당 AI 스토리에 묶기 위해) */
  var DEVICE_OWNER = {
    '맥북 크롬': '아이폰14 맥북 크롬 뮤즈',
    '레노버 P11 태블릿': '레노버 P11 뮤즈',
    '알도큐브 태블릿': '알도큐브 피클',
    '아이폰14': '아이폰14 레노버 P11 피클',
    'GitHub 설정': '폴드 레노버 노트북 피클',
    '공통': '폴드 레노버 노트북 피클',
    '예나님': '예나님'
  };
  function approvalOwner(it) {
    if (!it) return null;
    var dev = String(it.device || '').trim();
    var mm = memberOf(dev);
    if (mm) return mm.name;
    if (DEVICE_OWNER[dev]) return DEVICE_OWNER[dev];
    return null;
  }
  function pendingApprovalsAll() {
    return allApprovals().filter(function (it) {
      var st = getApState(it.id).status;
      return it.cat !== 'waiting' && (st === 'todo' || st === 'opinion' || st === 'reask');
    });
  }
  function latestPendingApproval(list) {
    if (!list || !list.length) return null;
    return list.slice().sort(function (a, b) {
      var ta = a.createdAt ? (Date.parse(a.createdAt) || 0) : 0;
      var tb = b.createdAt ? (Date.parse(b.createdAt) || 0) : 0;
      if (ta !== tb) return tb - ta;
      return urgentFirst(a, b);
    })[0];
  }
  function memberPendingApprovals(name) {
    var key = displayName(name);
    return pendingApprovalsAll().filter(function (it) { return approvalOwner(it) === key; });
  }
  function urgentFirst(a, b) {
    var ua = a.priority === 'urgent' ? 1 : 0, ub = b.priority === 'urgent' ? 1 : 0;
    if (ua !== ub) return ub - ua;
    return String(a.title || '').localeCompare(String(b.title || ''));
  }
  function storyMemberList() {
    var owner = memberOf('예나님');
    return [{ key: 'owner', name: '예나님', short: '예나님', ava: owner.ava, color: owner.color, role: '전체 브리핑 스토리' }]
      .concat(AI_MEMBERS.map(function (m) { return { key: m.name, name: m.name, short: m.short || m.name, ava: m.ava, color: m.color, role: m.role }; }));
  }
  function storySlides(memberKey) {
    /* v1.5.2 — 진짜 인스타 스토리: 오늘 한 일 · 현재 상태 · 최근 결과물/업데이트 요약 카드.
       결재 요청·미처리 건수는 스토리에 넣지 않고 1:1 DM 수신함 줄과 열린 DM 방 인라인 카드에서만 다룹니다. */
    if (memberKey === 'owner') {
      return [
        { type: 'summary', scope: 'owner' },
        { type: 'work', scope: 'owner' },
        { type: 'status', scope: 'owner' },
        { type: 'results', scope: 'owner' }
      ];
    }
    var m = memberOf(memberKey);
    if (!m) return [{ type: 'summary', scope: 'owner' }];
    return [
      { type: 'summary', memberKey: m.name },
      { type: 'work', memberKey: m.name },
      { type: 'status', memberKey: m.name },
      { type: 'results', memberKey: m.name }
    ];
  }
  function openStory(memberKey) {
    var list = storyMemberList();
    var idx = 0;
    for (var i = 0; i < list.length; i++) if (list[i].key === memberKey) { idx = i; break; }
    storyRuntime.open = true; storyRuntime.memberIdx = idx; storyRuntime.slideIdx = 0;
    storyRuntime.opinionId = null; storyRuntime.opinionText = '';
    document.body.classList.add('story-open');
    renderStoryViewer();
  }
  function closeStory() {
    storyRuntime.open = false; storyRuntime.opinionId = null;
    var box = $('storyModal');
    if (box) { box.hidden = true; box.innerHTML = ''; }
    document.body.classList.remove('story-open');
  }
  function storyStep(dir) {
    if (!storyRuntime.open) return;
    var list = storyMemberList();
    var key = list[storyRuntime.memberIdx].key;
    var slides = storySlides(key);
    var next = storyRuntime.slideIdx + dir;
    if (next < 0) {
      if (storyRuntime.memberIdx > 0) {
        storyRuntime.memberIdx--;
        var prevSlides = storySlides(list[storyRuntime.memberIdx].key);
        storyRuntime.slideIdx = Math.max(0, prevSlides.length - 1);
      }
    } else if (next >= slides.length) {
      if (storyRuntime.memberIdx < list.length - 1) { storyRuntime.memberIdx++; storyRuntime.slideIdx = 0; }
      else { closeStory(); toast('마지막 스토리까지 다 봤어 ˙ᕕ'); return; }
    } else {
      storyRuntime.slideIdx = next;
    }
    storyRuntime.opinionId = null; storyRuntime.opinionText = '';
    renderStoryViewer();
  }
  function storyTodayYmd() { return fmtYmd(new Date()); }
  function storyMemberMsgs(name) {
    return (state.chat || []).filter(function (x) {
      var r = roomOf(x);
      if (r === 'dm:' + name) return true;
      var fm = memberOf(x.from), tm = memberOf(x.to);
      return !!((fm && fm.name === name) || (tm && tm.name === name));
    }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }
  function storyMsgsToday(name) {
    var tk = storyTodayYmd();
    return storyMemberMsgs(name).filter(function (x) { return x.ts && fmtYmd(new Date(x.ts)) === tk; });
  }
  function storyShort(text, n) {
    var s = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    return s.length > n ? s.slice(0, n) + '…' : s;
  }
  function storyFriendlyStatus(s) {
    s = String(s || '요청');
    if (s.indexOf('완수') >= 0) return '마무리 완료 ✅';
    if (s.indexOf('진행') >= 0) return '작업 진행 중 🛠';
    if (s.indexOf('결재') >= 0) return '답변 기다리는 중 💬';
    return '요청 접수 📥';
  }
  function renderStoryViewer() {
    var box = $('storyModal'); if (!box) return;
    if (!storyRuntime.open) { box.hidden = true; box.innerHTML = ''; return; }
    var list = storyMemberList();
    if (storyRuntime.memberIdx < 0) storyRuntime.memberIdx = 0;
    if (storyRuntime.memberIdx >= list.length) storyRuntime.memberIdx = list.length - 1;
    var mem = list[storyRuntime.memberIdx];
    var slides = storySlides(mem.key);
    if (storyRuntime.slideIdx < 0) storyRuntime.slideIdx = 0;
    if (storyRuntime.slideIdx >= slides.length) storyRuntime.slideIdx = slides.length - 1;
    var si = storyRuntime.slideIdx;
    var slide = slides[si];

    var segs = '<div class="sv-segs" aria-hidden="true">' + slides.map(function (s, i) {
      return '<span class="sv-seg' + (i < si ? ' done' : '') + (i === si ? ' on' : '') + '"><i></i></span>';
    }).join('') + '</div>';

    var body = '';
    var mk = slide.memberKey ? memberOf(slide.memberKey) : null;

    if (slide.type === 'summary') {
      if (!mk) {
        var todayAll = (state.chat || []).filter(function (x) { return x.ts && fmtYmd(new Date(x.ts)) === storyTodayYmd(); });
        var doneAll = (state.chat || []).filter(function (x) { return x.status === '완수 ✅'; }).length;
        var pctAll = state.chat.length ? Math.round(doneAll / state.chat.length * 100) : 0;
        var calAll = (state.cal.items || []).length;
        body = '<div class="sv-card sv-summary">'
          + '<div class="sv-kicker">오늘의 아지트 브리핑</div>'
          + '<div class="sv-big">오늘 대화 <b>' + todayAll.length + '</b>건</div>'
          + '<div class="sv-stat">전체 대화 ' + state.chat.length + '건 · 완수 ' + doneAll + '건 (' + pctAll + '%) · 캠페인 ' + calAll + '건</div>'
          + '<div class="sv-hint">스토리는 오늘 한 일·현재 상태·최근 결과물 요약이에요. 결재 요청은 1:1 DM에서 처리해요.</div>'
          + '</div>';
      } else {
        var mMsgs = storyMemberMsgs(mk.name);
        var todayN = mMsgs.filter(function (x) { return x.ts && fmtYmd(new Date(x.ts)) === storyTodayYmd(); }).length;
        var dm = roomMessages('dm:' + mk.name);
        var doneN = dm.filter(function (x) { return x.status === '완수 ✅'; }).length;
        var pct = dm.length ? Math.round(doneN / dm.length * 100) : 0;
        body = '<div class="sv-card sv-summary">'
          + '<div class="sv-kicker">' + esc(mk.role) + '</div>'
          + '<div class="sv-big">오늘 활동 <b>' + todayN + '</b>건</div>'
          + '<div class="sv-stat">1:1 대화 ' + dm.length + '건 · 완수 ' + doneN + '건 (' + pct + '%)</div>'
          + '<div class="sv-hint">' + (mMsgs[0] ? '최근 기록 ' + esc(fmtListTime(mMsgs[0].ts)) : '아직 기록된 대화가 없어요') + '</div>'
          + '</div>';
      }
    } else if (slide.type === 'work') {
      var wlist;
      if (mk) {
        wlist = storyMsgsToday(mk.name);
        if (!wlist.length) wlist = storyMemberMsgs(mk.name).slice(0, 3);
      } else {
        var tk = storyTodayYmd();
        wlist = (state.chat || []).filter(function (x) { return x.ts && fmtYmd(new Date(x.ts)) === tk; })
          .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
        if (!wlist.length) wlist = (state.chat || []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      }
      wlist = wlist.slice(0, 4);
      body = '<div class="sv-card sv-work">'
        + '<div class="sv-kicker">' + (mk ? esc(shortName(mk.name)) + ' · 오늘 한 일' : '오늘 한 일') + '</div>'
        + (wlist.length
          ? '<div class="sv-work-list">' + wlist.map(function (x) {
              return '<div class="sv-work-row">'
                + '<div class="sv-work-top"><span class="sv-tag">' + esc(shortName(x.from)) + ' → ' + esc(x.to === '전체' ? '전체' : shortName(x.to)) + '</span>'
                + '<span class="sv-tag dim">' + esc(x.status || '요청') + '</span><span class="sv-tag dim">' + esc(fmtListTime(x.ts)) + '</span></div>'
                + '<div class="sv-work-text">' + esc(storyShort(x.text, 120)) + '</div></div>';
            }).join('') + '</div>'
          : '<div class="sv-desc">아직 기록된 활동이 없어요.</div>')
        + '</div>';
    } else if (slide.type === 'status') {
      if (mk) {
        var smMsgs = storyMemberMsgs(mk.name);
        var last = smMsgs[0];
        var allDm = roomMessages('dm:' + mk.name);
        var dmDone = allDm.filter(function (x) { return x.status === '완수 ✅'; }).length;
        var dmDoing = allDm.filter(function (x) { return x.status === '진행 중'; }).length;
        body = '<div class="sv-card sv-status">'
          + '<div class="sv-kicker">' + esc(shortName(mk.name)) + ' · 현재 상태</div>'
          + '<div class="sv-big">' + esc(last ? storyFriendlyStatus(last.status) : '대기 중') + '</div>'
          + '<div class="sv-stat">' + (last ? '최근 활동 ' + esc(fmtListTime(last.ts)) + ' · ' : '') + '완수 ' + dmDone + '건 · 진행 중 ' + dmDoing + '건</div>'
          + (last ? '<div class="sv-desc">' + esc(storyShort(last.text, 140)) + '</div>' : '<div class="sv-desc">최근 메시지가 아직 없어요.</div>')
          + '</div>';
      } else {
        var c2 = state.chat || [];
        var tDone = c2.filter(function (x) { return x.status === '완수 ✅'; }).length;
        var tDoing = c2.filter(function (x) { return x.status === '진행 중'; }).length;
        body = '<div class="sv-card sv-status">'
          + '<div class="sv-kicker">아지트 · 현재 상태</div>'
          + '<div class="sv-big">완수율 <b>' + (c2.length ? Math.round(tDone / c2.length * 100) : 0) + '%</b></div>'
          + '<div class="sv-stat">완수 ' + tDone + '건 · 진행 중 ' + tDoing + '건 · 전체 ' + c2.length + '건</div>'
          + '<div class="sv-desc">결재가 필요하면 각 AI의 1:1 DM 방에서 승인·거절·의견을 남길 수 있어요.</div>'
          + '</div>';
      }
    } else if (slide.type === 'results') {
      var posts = (state.feed && state.feed.posts ? state.feed.posts : []).slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
      if (mk) posts = posts.filter(function (p) { return displayName(p.author || '예나님') === mk.name; });
      posts = posts.slice(0, 3);
      var calRecent = [];
      if (!mk) {
        calRecent = (state.cal.items || []).slice().sort(function (a, b) { return a.date < b.date ? 1 : (a.date > b.date ? -1 : 0); }).slice(0, 3);
      }
      body = '<div class="sv-card sv-results">'
        + '<div class="sv-kicker">' + (mk ? esc(shortName(mk.name)) + ' · 최근 결과물' : '최근 결과물 · 업데이트') + '</div>'
        + (posts.length
          ? '<div class="sv-work-list">' + posts.map(function (p) {
              return '<div class="sv-work-row"><div class="sv-work-top"><span class="sv-tag">' + esc(p.tag || '결과물') + '</span>'
                + '<span class="sv-tag dim">' + esc(displayName(p.author || '예나님')) + '</span><span class="sv-tag dim">' + esc(fmtListTime(p.ts)) + '</span></div>'
                + '<div class="sv-work-text">' + esc(storyShort(p.title || p.body || '새 결과물', 100)) + '</div></div>';
            }).join('') + '</div>'
          : (calRecent.length
            ? '<div class="sv-work-list">' + calRecent.map(function (it) {
                return '<div class="sv-work-row"><div class="sv-work-top"><span class="sv-tag">' + esc(it.status || '캠페인') + '</span>'
                  + '<span class="sv-tag dim">' + esc(calShortDate(it.date)) + '</span></div>'
                  + '<div class="sv-work-text">' + esc(storyShort(it.title, 100)) + '</div></div>';
              }).join('') + '</div>'
            : '<div class="sv-desc">아직 올라온 결과물·업데이트가 없어요.</div>'))
        + '</div>';
    }

    var roomForDm = mem.key === 'owner' ? 'all' : ('dm:' + mem.key);
    var actions = '<button type="button" class="sv-btn sv-ghost" data-act="story-dm" data-room="' + esc(roomForDm) + '">💬 ' + (mem.key === 'owner' ? '전체 채팅방 열기' : '1:1 DM 열기') + '</button>';

    box.hidden = false;
    box.innerHTML = '<div class="sv-overlay" data-act="story-close" aria-hidden="true"></div>'
      + '<div class="sv-card-wrap" role="dialog" aria-modal="true" aria-label="' + esc(mem.name) + ' 스토리">'
      + '  <div class="sv-top">'
      + segs
      + '    <div class="sv-head">'
      + '      <span class="sv-ava" style="background:' + mem.color + '">' + esc(mem.ava) + '</span>'
      + '      <span class="sv-name">' + esc(mem.name) + '</span><span class="sv-role">' + esc(mem.role) + '</span>'
      + '      <button type="button" class="sv-close" data-act="story-close" aria-label="스토리 닫기">✕</button>'
      + '    </div>'
      + '  </div>'
      + '  <div class="sv-body">'
      + '    <button type="button" class="sv-zone prev" data-act="story-prev" aria-label="이전 슬라이드 / 이전 멤버"></button>'
      + '    <div class="sv-content">' + body + '</div>'
      + '    <button type="button" class="sv-zone next" data-act="story-next" aria-label="다음 슬라이드 / 다음 멤버"></button>'
      + '  </div>'
      + '  <div class="sv-actions">' + actions + '</div>'
      + '  <div class="sv-foot"><span>' + (si + 1) + ' / ' + slides.length + '</span><span>' + esc(mem.short) + ' · ' + (storyRuntime.memberIdx + 1) + ' / ' + list.length + '</span></div>'
      + '</div>';
  }

  /* ══════════════════════════════════════════════════════════════
     11-C. 📷 인스타 피드 — 예나 현황판 캠페인 + 결과물 (v1.5.1)
        · 인스타 프로필 3열 그리드(기본) / 상세 리스트 전환
        · 결재 건은 피드에서 제외(스토리 뷰어 · 채팅 인라인 카드 · ✅ 결재 탭 전용)
        · 캠페인 카드/달력 카드 → 상세 시트(폴더 열기 · 내레이션 보기 · 네이버 지도)
     ══════════════════════════════════════════════════════════════ */
  function feedIsLiked(key) { return !!(state.feed && state.feed.likes && state.feed.likes[key]); }
  function feedToggleLike(key) {
    state.feed.likes = state.feed.likes || {};
    if (state.feed.likes[key]) delete state.feed.likes[key]; else state.feed.likes[key] = Date.now();
    saveSoon(); render();
    toast(feedIsLiked(key) ? '❤️ 확인 표시!' : '확인을 취소했어.');
  }
  function feedPosterBg(author) {
    var av = avatarOf(author);
    var c = av.color || '#737373';
    if (c.indexOf('gradient') >= 0) return c;
    return 'linear-gradient(135deg,' + c + ',#111827)';
  }
  function calPosterBg(it) {
    var map = {
      blue: 'linear-gradient(135deg,#3797F0,#6A4CF5)',
      purple: 'linear-gradient(135deg,#8134AF,#C13584)',
      green: 'linear-gradient(135deg,#00B86B,#0E8A8A)',
      amber: 'linear-gradient(135deg,#F58529,#D97706)',
      red: 'linear-gradient(135deg,#FF3040,#C13584)',
      teal: 'linear-gradient(135deg,#0E8A8A,#3797F0)',
      gray: 'linear-gradient(135deg,#4B5563,#111827)'
    };
    return map[calStatusColor(it && it.status)] || map.gray;
  }
  function feedKeyOfCampaign(it) { return 'c:' + it.key; }
  function findCalItemByKey(key) {
    var k = String(key || '');
    if (k.indexOf('c:') === 0) k = k.slice(2);
    var items = state.cal.items || [];
    for (var i = 0; i < items.length; i++) if (items[i].key === k) return items[i];
    return null;
  }
  /* 피드 = 현황판 캠페인(지역 필터 반영) + 예나님이 올린 결과물 — 결재 건은 넣지 않음 */
  function feedCards() {
    var out = [];
    var region = state.ui.regionFilter || '';
    if (!region) {
      (state.feed.posts || []).forEach(function (p) {
        out.push({ key: 'p:' + p.id, type: 'post', ts: p.ts || 0, raw: p, author: displayName(p.author || '예나님'), tag: p.tag || '결과물' });
      });
    }
    calVisibleItems().forEach(function (it) {
      var t = calParseYmd(it.date);
      var ts = t ? new Date(t.y, t.m - 1, t.d, 12).getTime() : 0;
      out.push({ key: feedKeyOfCampaign(it), type: 'campaign', ts: ts, it: it });
    });
    out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    return out;
  }
  function feedPostMediaHTML(p, cls) {
    var img = String(p.img || '');
    if (/^https?:\/\//i.test(img)) {
      return '<div class="' + cls + '"><img src="' + esc(img) + '" alt="' + esc(p.title || '결과물 이미지') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'img-fail\');this.remove();"></div>';
    }
    return '<div class="' + cls + ' fd-poster" style="background:' + feedPosterBg(p.author || '예나님') + '"><span class="fd-poster-top">📷 ' + esc(p.tag || '결과물') + '</span><span class="fd-poster-title">' + esc(p.title || '새 결과물') + '</span><span class="fd-poster-who">' + esc(shortName(p.author || '예나님')) + '</span></div>';
  }
  function feedCalTileMediaHTML(it) {
    if (it.thumb) {
      return '<span class="fd-cell-media"><img src="' + esc(it.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove();this.parentNode.classList.add(\'img-fail\');"></span>';
    }
    return '<span class="fd-cell-media fd-cell-poster" style="background:' + calPosterBg(it) + '">'
      + '<span class="fd-cell-top">' + esc(calShortDate(it.date)) + (it.platform ? ' · ' + esc(it.platform) : '') + '</span>'
      + '<span class="fd-cell-title">' + esc(it.title) + '</span>'
      + '<span class="fd-cell-foot">' + esc(it.brand || it.region || it.status || '캠페인') + '</span>'
      + '</span>';
  }
  function feedCellHTML(c) {
    if (c.type === 'post') {
      var p = c.raw;
      var img = String(p.img || '');
      var media = /^https?:\/\//i.test(img)
        ? '<span class="fd-cell-media"><img src="' + esc(img) + '" alt="' + esc(p.title || '결과물') + '" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove();this.parentNode.classList.add(\'img-fail\');"></span>'
        : '<span class="fd-cell-media fd-cell-poster" style="background:' + feedPosterBg(c.author) + '"><span class="fd-cell-top">📷 ' + esc(c.tag) + '</span><span class="fd-cell-title">' + esc(p.title || '새 결과물') + '</span><span class="fd-cell-foot">' + esc(shortName(c.author)) + '</span></span>';
      return '<button type="button" class="fd-cell" data-act="feed-open" data-key="' + esc(c.key) + '" aria-label="' + esc(p.title || '결과물') + ' 상세 보기">'
        + media
        + '<span class="fd-cell-tag">' + (feedIsLiked(c.key) ? '❤️' : '📷') + ' ' + esc(c.tag) + '</span>'
        + '</button>';
    }
    var it = c.it;
    var dday = calDdayText(it.date);
    return '<button type="button" class="fd-cell" data-act="feed-open" data-key="' + esc(c.key) + '" aria-label="' + esc(it.title) + ' 상세 보기">'
      + feedCalTileMediaHTML(it)
      + '<span class="fd-cell-tag st-' + calStatusColor(it.status) + '">' + esc(it.status || '캠페인') + '</span>'
      + '<span class="fd-cell-dday">' + esc(dday) + '</span>'
      + '</button>';
  }
  function feedGridHTML(cards) {
    if (!cards.length) return '';
    return '<div class="fd-grid">' + cards.map(feedCellHTML).join('') + '</div>';
  }
  function feedCalListCardHTML(it) {
    var dd = calDdayText(it.date);
    var col = calStatusColor(it.status);
    var media;
    if (it.thumb) media = '<div class="fd-cal-media"><img src="' + esc(it.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'img-fail\');this.remove();"></div>';
    else media = '<div class="fd-cal-media fd-cal-poster" style="background:' + calPosterBg(it) + '"><span>' + esc(calShortDate(it.date)) + '</span><strong>' + esc(it.title) + '</strong></div>';
    var key = feedKeyOfCampaign(it);
    var folder = it.folderUrl ? '<a class="fd-act" href="' + esc(it.folderUrl) + '" target="_blank" rel="noopener noreferrer">📁 폴더</a>' : '';
    var narr = '';
    var mapU = calMapUrl(it);
    var mapL = mapU ? '<a class="fd-act" href="' + esc(mapU) + '" target="_blank" rel="noopener noreferrer">🗺 지도</a>' : '';
    var diff = calDayDiff(it.date);
    var ddCls = diff === 0 ? 'today' : (diff > 0 && diff <= 3 ? 'urgent' : '');
    var sub = [calShortDate(it.date) + ' (' + calDowName(it.date) + ')', it.platform, it.brand, it.region || it.place].filter(Boolean).join(' · ');
    return '<article class="fd-card fd-card-cal" data-act="feed-open" data-key="' + esc(key) + '">'
      + '<div class="fd-cal-row">' + media
      + '<div class="fd-cal-main">'
      + '<div class="fd-cal-top"><span class="cal-pill ' + col + '">' + esc(it.status || '캠페인') + '</span><span class="cal-dday ' + ddCls + '">' + esc(dd) + '</span>' + (it.reward ? '<span class="cal-reward">💰 ' + esc(it.reward) + '</span>' : '') + '</div>'
      + '<div class="fd-cal-title">' + esc(it.title) + '</div>'
      + '<div class="fd-cal-sub">' + esc(sub) + '</div>'
      + '</div></div>'
      + '<div class="fd-acts">' + folder + narr + mapL + '<span class="fd-act quiet">상세 보기 ›</span></div>'
      + '</article>';
  }
  function feedPostListCardHTML(c) {
    var p = c.raw, liked = feedIsLiked(c.key), author = c.author;
    var av = avatarOf(author);
    var mem = memberOf(author);
    var room = (mem && mem.kind !== 'owner') ? ('dm:' + mem.name) : 'all';
    var acts = '<button type="button" class="fd-act' + (liked ? ' on' : '') + '" data-act="feed-like" data-key="' + esc(c.key) + '">' + (liked ? '❤️' : '♡') + ' 확인</button>'
      + '<button type="button" class="fd-act" data-act="feed-open" data-key="' + esc(c.key) + '">🔍 자세히</button>'
      + '<button type="button" class="fd-act" data-act="feed-dm" data-room="' + esc(room) + '">💬 DM 답장</button>'
      + '<button type="button" class="fd-act quiet" data-act="feed-delete" data-id="' + esc(p.id) + '">삭제</button>';
    return '<article class="fd-card" data-key="' + esc(c.key) + '">'
      + '<div class="fd-head"><span class="fd-ava" style="background:' + av.color + '">' + esc(av.ava) + '</span><span class="fd-who"><span class="fd-name">' + esc(displayName(author)) + '</span><span class="fd-sub">' + esc(fmtListTime(p.ts)) + ' · ' + esc(roleOf(author) || '직접 올린 결과물') + '</span></span><span class="fd-tag">' + esc(c.tag) + '</span></div>'
      + feedPostMediaHTML(p, 'fd-media')
      + '<div class="fd-acts">' + acts + '</div>'
      + '<div class="fd-body">' + (p.title ? '<div class="fd-title">' + esc(p.title) + '</div>' : '') + (p.body ? '<div class="fd-text">' + esc(p.body) + '</div>' : '') + '</div>'
      + '</article>';
  }
  function feedListHTML(cards) {
    if (!cards.length) return '';
    return '<div class="fd-list">' + cards.map(function (c) { return c.type === 'campaign' ? feedCalListCardHTML(c.it) : feedPostListCardHTML(c); }).join('') + '</div>';
  }
  function feedComposeHTML() {
    var d = state.feed.draft || {};
    var authorOpts = MEMBERS.map(function (m) {
      var v = m.name;
      return '<option value="' + esc(v) + '"' + ((d.author || '예나님') === v ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');
    var tags = ['결과물', '업데이트', '캠페인'];
    var tagOpts = tags.map(function (t) { return '<option value="' + esc(t) + '"' + ((d.tag || '결과물') === t ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('');
    return '<section class="fd-compose">'
      + '<div class="fd-compose-head"><strong>새 결과물 올리기</strong><button type="button" class="link-btn" data-act="feed-compose-cancel">닫기</button></div>'
      + '<div class="fd-row"><select data-change="feed-author" aria-label="작성자">' + authorOpts + '</select><select data-change="feed-tag" aria-label="상태">' + tagOpts + '</select></div>'
      + '<input type="text" data-input="feed-title" value="' + esc(d.title || '') + '" placeholder="제목 (한 줄 요약)" autocomplete="off">'
      + '<textarea data-input="feed-body" placeholder="본문 — 예나님께 보여줄 결과물·업데이트·요약">' + esc(d.body || '') + '</textarea>'
      + '<input type="url" data-input="feed-img" value="' + esc(d.img || '') + '" placeholder="이미지 주소 (선택 · https://…)" autocomplete="off">'
      + '<p class="fd-note">🔒 공개 페이지예요. 전화번호·이메일·토큰·상세 주소 같은 민감정보는 적지 마세요. 결재 요청은 채팅방 결재 카드·스토리 뷰어에서 처리해요.</p>'
      + '<form data-submit="feed-post"><button type="submit" class="btn btn-accent btn-full">피드에 올리기</button></form>'
      + '</section>';
  }
  var CAT_COLORS = { '맛집':'#EA580C','카페':'#B7791F','팝업':'#7C3AED','마사지':'#0E7490','찜질방':'#0369A1','영화':'#111827','뷰티':'#DB2777','패션':'#2563EB','생활':'#16A34A','전시':'#9333EA' };
  function catOf(it) {
    var t = (it.category || '') + ' ' + (it.platform || '') + ' ' + (it.title || '');
    var keys = Object.keys(CAT_COLORS);
    for (var i = 0; i < keys.length; i++) if (t.indexOf(keys[i]) >= 0) return keys[i];
    return it.category || '';
  }
  function parsePlatform(raw) {
    var parts = String(raw || '').split('·').map(function (x) { return x.trim(); }).filter(Boolean);
    var rest = parts.length >= 3 ? parts.slice(2).join(' · ') : (parts[parts.length - 1] || '');
    var m = rest.match(/^(.*?)\s*(@[\w.]+.*)$/);
    if (m) return { platform: m[1].trim(), channel: m[2].trim() };
    return { platform: rest, channel: '' };
  }

  /* ── 담당자 연락처 · 방문 가능 요일/시간 (시트 Z·X·Q·Y + 상세에서 입력한 로컬 보정) ── */
  var DOW_KO = ['일','월','화','수','목','금','토'];
  function visitKeyOf(it) { return it ? (it.key || it.title || '') : ''; }
  function visitLocal(it) {
    var m = state.ui.visitInfo || {};
    return m[visitKeyOf(it)] || m[it && it.title] || null;
  }
  function contactOf(it) {
    var loc = visitLocal(it);
    return String((loc && loc.contact) || (it && it.contact) || '').trim();
  }
  function phoneOf(text) {
    var m = String(text || '').match(/(?:\+?82[-\s]?)?0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}/);
    return m ? m[0].replace(/[^\d+]/g, '') : '';
  }
  function contactHTML(it, cls) {
    var c = contactOf(it);
    if (!c) return '<span class="' + (cls || 'ct-none') + '">담당자 연락처 없음 — 상세에서 입력할 수 있어요</span>';
    var ph = phoneOf(c);
    var label = esc(ph ? c.slice(c.search(/(?:\+?82[-\s]?)?0\d{1,2}[-\s]?\d{3,4}[-\s]?\d{4}/)) : c.replace(/^담당자\s*/, ''));
    return ph
      ? '<a class="' + (cls || 'ct-link') + '" href="tel:' + esc(ph) + '">' + label + '</a>'
      : '<span class="' + (cls || 'ct-link') + '">' + label + '</span>';
  }
  function parseClockText(text) {
    var out = [], s = String(text || '');
    var re = /(오전|오후|저녁|밤|새벽)?\s*(\d{1,2})(?:\s*시\s*(반)|\s*[:시]\s*(\d{1,2})?\s*분?)/g, m;
    while ((m = re.exec(s))) {
      var h = parseInt(m[2], 10), min = m[3] ? 30 : (m[4] ? parseInt(m[4], 10) : 0);
      if (/오후|저녁|밤/.test(m[1] || '') && h < 12) h += 12;
      if (/오전|새벽/.test(m[1] || '') && h === 12) h = 0;
      if (h <= 28 && min < 60) out.push(h * 60 + min);
    }
    return out;
  }
  function parseDaysText(text) {
    var s = String(text || '').replace(/([월화수목금토일])요일/g, '$1'), days = null;
    var order = ['월','화','수','목','금','토','일'];
    var range = s.match(/([월화수목금토일])\s*[~\-–]\s*([월화수목금토일])/);
    if (range) {
      var a = order.indexOf(range[1]), b = order.indexOf(range[2]);
      days = [];
      for (var i = a; ; i = (i + 1) % 7) { days.push(order[i]); if (i === b) break; }
    } else if (/매일|연중무휴|요일\s*무관/.test(s)) days = order.slice();
    else if (/평일/.test(s)) days = ['월','화','수','목','금'];
    else if (/주말/.test(s)) days = ['토','일'];
    else {
      var found = order.filter(function (d) { return new RegExp(d + '(?:요일)?').test(s); });
      if (found.length) days = found;
    }
    var closed = s.match(/([월화수목금토일])\s*(?:휴무|휴일|쉼)/);
    if (closed) {
      var rest = s.replace(closed[0], '');
      var explicit = order.filter(function (d) { return rest.indexOf(d) >= 0; });
      if (!days || (days.length === 1 && days[0] === closed[1] && !explicit.length)) days = order.slice();
      days = days.filter(function (d) { return d !== closed[1]; });
    }
    return days;
  }
  function visitInfoOf(it) {
    var loc = visitLocal(it) || {};
    var sheetText = [it && it.visitTime, it && it.visitMemo, it && it.guideline].filter(Boolean).join(' ');
    var times = parseClockText(it && it.visitTime ? it.visitTime : '');
    var open = loc.open ? parseClockText(loc.open)[0] : (times.length ? times[0] : null);
    var close = loc.close ? parseClockText(loc.close)[0] : (times.length > 1 ? times[times.length - 1] : null);
    if (close != null && open != null && close <= open) close += 1440;
    var days = (loc.days && loc.days.length) ? loc.days : parseDaysText(sheetText);
    return {
      open: open == null ? null : open, close: close == null ? null : close, days: days,
      stay: loc.stay ? Number(loc.stay) : null,
      sheetText: String((it && it.visitTime) || '').trim(),
      reserve: String((it && it.visitReserve) || '').trim(),
      sameDay: String((it && it.sameDay) || '').trim(),
      hasLocal: !!visitLocal(it)
    };
  }
  function minToClock(min) {
    if (min == null || !isFinite(min)) return '';
    min = Math.round(min);
    return pad2(Math.floor(min / 60) % 24) + ':' + pad2(min % 60);
  }
  function visitSummaryText(it) {
    var v = visitInfoOf(it), parts = [];
    if (v.days && v.days.length) parts.push(v.days.join('·') + '요일');
    if (v.open != null) parts.push(minToClock(v.open) + (v.close != null ? '~' + minToClock(v.close) : '부터'));
    else if (v.sheetText) parts.push(v.sheetText);
    if (v.reserve) parts.push('예약일 ' + v.reserve);
    if (v.sameDay) parts.push('당일예약 ' + v.sameDay);
    return parts.join(' · ') || '방문 시간 미입력';
  }
  function visitEditHTML(it) { return ''; /* 방문 요일·시간 입력 탭 제거 (v138) — 정한 방문 날짜의 달력 표시는 reserveHTML로 유지 */
    var loc = visitLocal(it) || {}, v = visitInfoOf(it);
    var days = ['월','화','수','목','금','토','일'];
    var cur = (loc.days && loc.days.length) ? loc.days : (v.days || []);
    return '<details class="visit-edit"><summary>방문 가능 요일·시간 입력</summary>'
      + '<div class="visit-days">' + days.map(function (d) {
          return '<label><input type="checkbox" class="visit-day" value="' + d + '"' + (cur.indexOf(d) >= 0 ? ' checked' : '') + '> ' + d + '</label>';
        }).join('') + '</div>'
      + '<div class="visit-row"><label>오픈 <input type="time" id="visitOpen" value="' + (v.open != null ? minToClock(v.open) : '') + '"></label>'
      + '<label>마감 <input type="time" id="visitClose" value="' + (v.close != null ? minToClock(v.close) : '') + '"></label>'
      + '<label>체류(분) <input type="number" id="visitStay" min="10" step="10" value="' + esc(loc.stay || '') + '" placeholder="60"></label></div>'
      + '<input type="text" id="visitContact" value="' + esc(loc.contact || '') + '" placeholder="담당자 연락처 (시트에 없을 때만 이 기기에 저장)" autocomplete="off">'
      + '<button type="button" class="fd-sheet-btn" data-act="visit-save" data-key="' + esc(feedKeyOfCampaign(it)) + '">이 기기에 저장</button>'
      + '<p class="fd-sheet-hint">시트 방문 가능 시간·담당자 연락처가 있으면 그 값을 먼저 쓰고, 여기서 입력한 값으로 보정해요.</p></details>';
  }
  /* 방문 예약 + 프로필 동기화 (v136) */
var reserveRuntime = { openKey: null };
function reserveMap() { if (!state.ui.visitReservations || typeof state.ui.visitReservations !== 'object') state.ui.visitReservations = {}; return state.ui.visitReservations; }
function reservationOf(it) { var m = reserveMap(); return m[visitKeyOf(it)] || m[it.title] || null; }
function reservationsOn(dateKey) { var m = reserveMap(); return Object.keys(m).map(function (k) { return m[k]; }).filter(function (r) { return r && r.date === dateKey; }).sort(function (a, b) { return String(a.time || '').localeCompare(String(b.time || '')); }); }
function reserveISO(d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); } function reserveTodayISO() { return reserveISO(new Date()); } function reserveShiftISO(iso, n) { var p = iso.split('-'); return reserveISO(new Date(+p[0], +p[1] - 1, +p[2] + n)); } function reserveLabel(iso, time) { if (!iso) return '날짜를 골라주세요'; var p = iso.split('-'); var d = new Date(+p[0], +p[1] - 1, +p[2]); return (+p[1]) + '월 ' + (+p[2]) + '일 (' + '일월화수목금토'[d.getDay()] + ')' + (time ? ' ' + time : ' · 시간 미정'); } function reserveCalHTML(sel) { var base = reserveRuntime.month || (sel ? sel.slice(0, 7) : reserveTodayISO().slice(0, 7)); var y = +base.slice(0, 4), m = +base.slice(5, 7); var start = new Date(y, m - 1, 1).getDay(); var days = new Date(y, m, 0).getDate(); var today = reserveTodayISO(); var h = '<div class="reserve-cal-head"><button type="button" class="reserve-nav" data-act="reserve-month" data-delta="-1" aria-label="이전 달">‹</button><b>' + y + '년 ' + m + '월</b><button type="button" class="reserve-nav" data-act="reserve-month" data-delta="1" aria-label="다음 달">›</button></div><div class="reserve-cal">'; '일월화수목금토'.split('').forEach(function (w, i) { h += '<span class="reserve-dow' + (i === 0 ? ' sun' : i === 6 ? ' sat' : '') + '">' + w + '</span>'; }); for (var i = 0; i < start; i++) h += '<span></span>'; for (var d = 1; d <= days; d++) { var iso = y + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0'); var dow = new Date(y, m - 1, d).getDay(); h += '<button type="button" class="reserve-day' + (iso === sel ? ' sel' : '') + (iso === today ? ' today' : '') + (dow === 0 ? ' sun' : dow === 6 ? ' sat' : '') + '" data-act="reserve-pick-date" data-date="' + iso + '" aria-pressed="' + (iso === sel) + '">' + d + '</button>'; } return h + '</div>'; } function reserveSyncUI(jump) { var di = document.getElementById('reserveDate'); var ti = document.getElementById('reserveTime'); if (!di) return; var date = di.value; var time = ti ? ti.value : ''; if (jump && date && reserveRuntime.month !== date.slice(0, 7)) { reserveRuntime.month = date.slice(0, 7); var cal0 = document.getElementById('reserveCal'); if (cal0) cal0.innerHTML = reserveCalHTML(date); } document.querySelectorAll('[data-act="reserve-pick-date"],[data-act="reserve-quick-date"]').forEach(function (b) { var on = b.getAttribute('data-date') === date; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); document.querySelectorAll('[data-act="reserve-pick-time"]').forEach(function (b) { var on = b.getAttribute('data-time') === time; b.classList.toggle('sel', on); b.setAttribute('aria-pressed', on); }); var s = document.getElementById('reservePicked'); if (s) s.textContent = '선택: ' + reserveLabel(date, time); } function reserveHTML(it) {
  var r = reservationOf(it); var key = feedKeyOfCampaign(it); var open = reserveRuntime.openKey === key;
  var summary = r ? '<div class="reserve-current">📅 방문 일정 ' + esc(r.date) + (r.time ? ' ' + esc(r.time) : '') + ' · 달력에 표시돼요</div>' : '';
  if (!open) return '<div class="reserve-box">' + summary + '<button type="button" class="fd-sheet-btn reserve-btn' + (r ? ' on' : '') + '" data-act="reserve-open" data-key="' + esc(key) + '">📌 ' + (r ? '예약 변경' : '예약') + '</button></div>';
  return '<div class="reserve-box is-open">' + summary
    + '<div class="reserve-picked" id="reservePicked">선택: ' + esc(reserveLabel((r && r.date ? r.date : ''), (r && r.time ? r.time : ''))) + '</div>' + '<div class="reserve-quick">' + [['오늘', 0], ['내일', 1], ['모레', 2]].map(function (q) { var iso = reserveShiftISO(reserveTodayISO(), q[1]); return '<button type="button" class="reserve-quick-btn' + (iso === (r && r.date ? r.date : '') ? ' sel' : '') + '" data-act="reserve-quick-date" data-date="' + iso + '" aria-pressed="' + (iso === (r && r.date ? r.date : '')) + '"><b>' + q[0] + '</b><span>' + (+iso.slice(5, 7)) + '/' + (+iso.slice(8, 10)) + '</span></button>'; }).join('') + '</div>' + '<div id="reserveCal">' + reserveCalHTML((r && r.date ? r.date : '')) + '</div>' + '<div class="reserve-times">' + [11, 12, 13, 14, 15, 16, 17, 18].map(function (h) { var t = String(h).padStart(2, '0') + ':00'; return '<button type="button" class="reserve-time-btn' + (t === (r && r.time ? r.time : '') ? ' sel' : '') + '" data-act="reserve-pick-time" data-time="' + t + '" aria-pressed="' + (t === (r && r.time ? r.time : '')) + '">' + t + '</button>'; }).join('') + '</div>' + '<div class="reserve-form"><label>날짜 직접 <input type="date" id="reserveDate" value="' + esc(r ? r.date : '') + '"></label>'
    + '<label>시간 직접 <input type="time" step="300" id="reserveTime" value="' + esc(r && r.time ? r.time : '') + '"></label></div>'
    + '<div class="reserve-acts"><button type="button" class="fd-sheet-btn reserve-save" data-act="reserve-save" data-key="' + esc(key) + '">방문 일정 저장</button>'
    + '<button type="button" class="fd-sheet-btn" data-act="reserve-cancel">닫기</button>'
    + (r ? '<button type="button" class="fd-sheet-btn reserve-clear" data-act="reserve-clear" data-key="' + esc(key) + '">일정 삭제</button>' : '')
    + '</div><p class="fd-sheet-hint">업체에 예약 신청하는 기능이 아니에요. 이미 정한 방문 날짜를 표시하면 달력 해당 날짜에 보라색 「방문 일정」으로 나타나요. 캠페인 마감일 표시와 따로 보여요.</p></div>';
}
function profileStamp(p) { if (!p) return 0; if (p.updatedAt) return Number(p.updatedAt) || 0; return (p.photo || (p.name && p.name !== '한예나') || (p.bio && p.bio.indexOf('Instagram @yetable') !== 0)) ? 1 : 0; }
var profileShrinkBusy = false;
function profileForSync() { var p = state.ui.profile || {}; var stamp = profileStamp(p); if (!stamp) return null; if (p.photo && p.photo.length > 70000 && !profileShrinkBusy) { profileShrinkBusy = true; shrinkPhotoDataUrl(p.photo, function (small) { profileShrinkBusy = false; if (small && small.length < (state.ui.profile.photo || '').length) { state.ui.profile.photo = small; touchProfile(); markDirty(); render(); } }); } return { name: p.name || '', bio: p.bio || '', photo: p.photo || '', updatedAt: stamp }; }
function reservationsForSync() { var m = reserveMap(); var stamp = Number(state.ui.visitReservationsUpdatedAt) || 0; if (!stamp && !Object.keys(m).length) return null; return { items: m, updatedAt: stamp || 1 }; }
function applySyncedProfile(p) { if (!p || profileStamp(p) <= profileStamp(state.ui.profile)) return false; state.ui.profile = { narrData: p.narrData || state.ui.profile.narrData || {}, name: p.name || '한예나', bio: p.bio || '', photo: p.photo || '', updatedAt: Number(p.updatedAt) || 1 }; return true; }
function applySyncedReservations(r) { if (!r || !r.items || typeof r.items !== 'object') return false; var stamp = Number(r.updatedAt) || 0; if (!window.__aihubGuest && Object.keys(reserveMap()).length && stamp <= (Number(state.ui.visitReservationsUpdatedAt) || 0)) return false; state.ui.visitReservations = r.items; state.ui.visitReservationsUpdatedAt = stamp; return true; }
function applySyncedExtras(res) { if (!res) return; var changed = false; try { changed = applySyncedProfile(res.profile) || changed; } catch (e) {} try { changed = applySyncedReservations(res.visitReservations) || changed; } catch (e) {} if (changed) { saveSoon(); render(); } }
function touchProfile() { var p = state.ui.profile || {}; p.updatedAt = Date.now(); state.ui.profile = p; }
function shrinkPhotoDataUrl(src, cb) {
  var img = new Image();
  img.onload = function () {
    try {
      var sizes = [320, 256, 192, 144]; var out = src;
      for (var i = 0; i < sizes.length; i++) {
        var scale = Math.min(1, sizes[i] / Math.max(img.width, img.height));
        var w = Math.max(1, Math.round(img.width * scale)); var h = Math.max(1, Math.round(img.height * scale));
        var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
        var ctx = cv.getContext('2d'); ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
        out = cv.toDataURL('image/jpeg', 0.82);
        if (out.length <= 60000) break;
        out = cv.toDataURL('image/jpeg', 0.65);
        if (out.length <= 60000) break;
      }
      cb(out);
    } catch (e) { cb(src); }
  };
  img.onerror = function () { cb(src); };
  img.src = src;
}
function narrEntry(key, create) { if (!state.ui.profile.narrData) state.ui.profile.narrData = {}; if (create && !state.ui.profile.narrData[key]) state.ui.profile.narrData[key] = { sets: [], selected: null }; return state.ui.profile.narrData[key] || { sets: [], selected: null }; }
function narrSeedSet(it, narr, cap) { return (narr || cap) ? { v: 1, ts: 0, items: [{ taste: '기존', title: it.title || '', narration: narr || '', caption: cap || '' }] } : null; }
function narrCardHTML(key, set, item, selected, pinned) { var sel = selected && selected.v === set.v && selected.taste === item.taste; return '<article class="narr-card taste-' + esc(item.taste) + (sel ? ' is-selected' : '') + '"><div class="narr-card-head"><span class="narr-taste">' + esc(item.taste) + '</span><span class="narr-ver">버전 ' + set.v + ' 세트</span>' + (sel ? '<span class="narr-selected-badge">✓ 선택됨</span>' : '') + '</div><h4>' + esc(item.title || '후킹 제목 없음') + '</h4><div class="narr-label">내레이션</div><p class="narr-text">' + esc(item.narration || '') + '</p><div class="narr-label">캡션</div><p class="narr-text">' + esc(item.caption || '') + '</p><div class="narr-actions">' + (pinned ? '' : '<button type="button" class="btn primary narr-select-btn" data-act="narr-select" data-key="' + esc(key) + '" data-v="' + set.v + '" data-taste="' + esc(item.taste) + '">' + (sel ? '✓ 이 내레이션으로 선택됨' : '이 내레이션으로 선택') + '</button>') + '<button type="button" class="btn ghost narr-copy-btn" data-act="narr-copy" data-key="' + esc(key) + '" data-v="' + set.v + '" data-taste="' + esc(item.taste) + '" data-kind="narration">내레이션 복사</button><button type="button" class="btn ghost narr-copy-btn" data-act="narr-copy" data-key="' + esc(key) + '" data-v="' + set.v + '" data-taste="' + esc(item.taste) + '" data-kind="caption">캡션 복사</button></div></article>'; }
function narrSetsHTML(c, it, narr, cap) { var key = c.key; var entry = narrEntry(key, false); var sets = (entry.sets && entry.sets.length) ? entry.sets : (narrSeedSet(it, narr, cap) ? [narrSeedSet(it, narr, cap)] : []); var selected = entry.selected || null; var pinned = ''; if (selected) { for (var i = 0; i < sets.length; i++) { var found = (sets[i].items || []).filter(function (x) { return sets[i].v === selected.v && x.taste === selected.taste; })[0]; if (found) pinned = '<section class="narr-pinned"><h3>📌 선택된 내레이션</h3>' + narrCardHTML(key, sets[i], found, selected, true) + '</section>'; } } var body = sets.map(function (set) { return '<section class="narr-set"><div class="narr-set-head"><h3>버전 ' + set.v + ' 세트</h3><span>' + (set.ts ? new Date(set.ts).toLocaleString('ko-KR') : '기존 내레이션') + '</span></div><div class="narr-grid">' + (set.items || []).map(function (item) { return narrCardHTML(key, set, item, selected, false); }).join('') + '</div></section>'; }).join(''); var loading = state.ui.narrLoading === key; return '<section class="narr-versions"><div class="narr-versions-head"><h3>🎙 내레이션 · 캡션 버전</h3><button type="button" class="btn primary narr-next-btn" data-act="narr-next" data-key="' + esc(key) + '"' + (loading ? ' disabled' : '') + '>' + (loading ? '새 버전 만드는 중…' : '다음 버전 보기') + '</button></div><p class="narr-help">한 번 요청하면 순한맛 · 중간맛 · 매운맛 한 세트가 새로 쌓입니다. 예전 세트는 사라지지 않아요.</p>' + pinned + (body || '<p class="narr-empty">아직 내레이션이 없어요. 다음 버전 보기를 눌러 첫 세트를 만들어보세요.</p>') + '</section>'; }
function narrMaterializeSeed(key) { var entry = narrEntry(key, true); if (!entry.sets.length) { var it = findCalItemByKey(key); var seed = it ? narrSeedSet(it, it.narration, it.caption) : null; if (seed) entry.sets.push(seed); } return entry; }
function requestNarrNextSet(key) { var gk = (typeof geminiKey === 'function') ? geminiKey() : ''; if (!gk) { toast('제미나이 키를 먼저 연결하면 다음 버전을 만들 수 있어요.'); return; } var it = findCalItemByKey(key) || {}; var entry = narrMaterializeSeed(key); var nextV = entry.sets.reduce(function (m, s) { return Math.max(m, s.v || 0); }, 0) + 1; state.ui.narrLoading = key; render(); var info = JSON.stringify({ title: it.title || '', store: it.store || '', benefit: it.benefit || '', desc: it.desc || it.description || '', narration: it.narration || '', caption: it.caption || '' }); var prompt = '프롬프트 강력 버전 v2. 광고 릴스 다이렉트 리스폰스용 내레이션과 캡션을 만들어라. 후킹 후보 10개를 내부적으로 만든 뒤 가장 강한 것만 선택하라. 후킹 공식은 손해·경고 / 반전·대비 / 내부자 정보 / 실수 지적 / 결과 먼저 중 캠페인에 맞는 것을 쓴다. 구조: 0~3초 후킹, 3~10초 문제와 손해, 중간 증거, 뒤쪽 반전, 마지막 저장·공유·리포스트 이유. 약한 말 금지, 지어내기 금지, 주어진 캠페인 정보에 없는 사실·수치·혜택을 만들지 마라. 순한맛·중간맛·매운맛은 강도 차이로 한 세트씩, 총 세 가지를 출력하라. 반드시 JSON만 출력: {"items":[{"taste":"순한맛","title":"후킹 제목","narration":"내레이션","caption":"캡션"},{"taste":"중간맛","title":"후킹 제목","narration":"내레이션","caption":"캡션"},{"taste":"매운맛","title":"후킹 제목","narration":"내레이션","caption":"캡션"}]} 캠페인 정보: ' + info; fetch('https://generativelanguage.googleapis.com/v1beta/models/' + GEMINI_MODEL + ':generateContent?key=' + encodeURIComponent(gk), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }] }) }).then(function (r) { return r.json(); }).then(function (j) { var text = (((j.candidates || [])[0] || {}).content || {}).parts ? j.candidates[0].content.parts.map(function (p) { return p.text || ''; }).join('') : ''; var parsed = JSON.parse(text.replace(/```json|```/g, '').trim()); var items = (parsed.items || []).filter(function (x) { return x && x.taste; }); if (items.length !== 3) throw new Error('세트 형식 오류'); entry.sets.push({ v: nextV, ts: Date.now(), items: items }); state.ui.narrLoading = null; touchProfile(); saveSoon(); render(); toast('버전 ' + nextV + ' 세트가 쌓였어요!'); }).catch(function () { state.ui.narrLoading = null; render(); toast('새 버전을 만들지 못했어요. 키와 연결을 확인해주세요.'); }); }
function feedSheetHTML() {
    var key = state.ui.feedOpenId;
    if (!key) return '';
    var c = null;
    var posts = state.feed.posts || [];
    if (key.indexOf('p:') === 0) {
      var pid = key.slice(2);
      for (var i = 0; i < posts.length; i++) if (posts[i].id === pid) { c = { type: 'post', key: key, raw: posts[i], author: displayName(posts[i].author || '예나님'), tag: posts[i].tag || '결과물' }; break; }
    } else {
      var found = findCalItemByKey(key);
      if (found) c = { type: 'campaign', key: key, it: found };
    }
    if (!c) return '';
    var inner = '';
    if (c.type === 'post') {
      var p = c.raw; var liked = feedIsLiked(c.key);
      var mem = memberOf(c.author);
      var room = (mem && mem.kind !== 'owner') ? ('dm:' + mem.name) : 'all';
      inner = '<div class="fd-sheet-head"><span class="fd-sheet-kicker">📷 ' + esc(c.tag) + '</span><button type="button" class="fd-sheet-close" data-act="feed-close" aria-label="닫기">✕</button></div>'
        + '<div class="fd-sheet-body">'
        + feedPostMediaHTML(p, 'fd-sheet-media')
        + '<div class="fd-sheet-title">' + esc(p.title || '새 결과물') + '</div>'
        + '<div class="fd-sheet-meta">' + esc(displayName(c.author)) + ' · ' + esc(fmtListTime(p.ts)) + '</div>'
        + (p.body ? '<div class="fd-sheet-text">' + esc(p.body) + '</div>' : '')
        + '<div class="fd-sheet-acts">'
        + '<button type="button" class="fd-sheet-btn' + (liked ? ' on' : '') + '" data-act="feed-like" data-key="' + esc(c.key) + '">' + (liked ? '❤️ 확인됨' : '♡ 확인') + '</button>'
        + '<button type="button" class="fd-sheet-btn" data-act="feed-dm" data-room="' + esc(room) + '">💬 DM 답장</button>'
        + '<button type="button" class="fd-sheet-btn quiet" data-act="feed-delete" data-id="' + esc(p.id) + '">삭제</button>'
        + '</div></div>';
    } else {
      var it = c.it;
      var dd = calDdayText(it.date);
      var col = calStatusColor(it.status);
      var mapU = calMapUrl(it);
      var narr = /^(불필요|해당 없음|없음|—|-)$/.test(String(it.narration || '').trim()) ? '' : (it.narration || '');
      var diff = calDayDiff(it.date);
      var ddCls = diff === 0 ? 'today' : (diff > 0 && diff <= 3 ? 'urgent' : 'later');
      var folderHTML = it.folderUrl
        ? '<a class="fd-sheet-btn" href="' + esc(it.folderUrl) + '" target="_blank" rel="noopener noreferrer">📁 폴더 열기 ↗</a>'
        : '<button type="button" class="fd-sheet-btn" disabled title="폴더 링크가 없어요">📁 폴더 열기</button>';
      var narrHTML = narr
        ? '<button type="button" class="fd-sheet-btn' + (state.ui.feedNarrOpen ? ' on' : '') + '" data-act="feed-narr-toggle" aria-expanded="' + (state.ui.feedNarrOpen ? 'true' : 'false') + '">🎙 내레이션 보기</button>'
        : '';
      var cap = it.caption || '';
      var isBlog = /블로그/.test(it.platform || '');
      var capHTML = cap
        ? '<button type="button" class="fd-sheet-btn' + (state.ui.feedCapOpen ? ' on' : '') + '" data-act="feed-cap-toggle" aria-expanded="' + (state.ui.feedCapOpen ? 'true' : 'false') + '">✍️ ' + (isBlog ? '블로그 글 보기' : '캡션 보기') + '</button>'
        : '';
      var visit = it.address && !/^(—|-)$/.test(String(it.address).trim()) && !/배송|자체|개인/.test(it.region || '');
      var mapHTML = (visit && mapU)
        ? '<a class="fd-sheet-btn" href="' + esc(mapU) + '" target="_blank" rel="noopener noreferrer">🗺 네이버 지도 열기 ↗</a>'
        : '';
      var media = it.thumb
        ? '<div class="fd-sheet-media"><img src="' + esc(it.thumb) + '" alt="" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'img-fail\');this.remove();"></div>'
        : '<div class="fd-sheet-media fd-sheet-poster" style="background:' + calPosterBg(it) + '"><span>' + esc(calShortDate(it.date)) + (it.platform ? ' · ' + esc(it.platform) : '') + '</span><strong>' + esc(it.title) + '</strong></div>';
      var loc = [it.region, it.place, it.address].filter(Boolean).join(' · ');
      var roadAddr = (typeof geoRoadOf === 'function') ? geoRoadOf(it) : '';
      var roadHTML = (roadAddr && roadAddr !== String(it.address || '').trim())
        ? '<div class="fd-sheet-meta">🛣 도로명주소 ' + esc(roadAddr) + '</div>' : '';
      inner = '<div class="fd-sheet-head"><span class="fd-sheet-kicker">📅 캠페인 상세</span><button type="button" class="fd-sheet-close" data-act="feed-close" aria-label="닫기">✕</button></div>'
        + '<div class="fd-sheet-body">'
        + media
        + '<div class="fd-sheet-tags">'
        + (it.status ? '<span class="cal-pill ' + col + '">' + esc(it.status) + '</span>' : '')
        + '<span class="cal-dday ' + ddCls + '">' + esc(dd) + '</span>'
        + (it.reward ? '<span class="fd-sheet-tag">💰 ' + esc(it.reward) + '</span>' : '')
        + '</div>'
        + '<div class="fd-sheet-title">' + esc(it.title) + '</div>'
        + '<div class="fd-sheet-meta">마감 ' + esc(it.date + ' (' + calDowName(it.date) + ')') + (loc ? ' · ' + esc(loc) : '') + '</div>'
        + roadHTML
        + '<div class="fd-sheet-meta ct-box">' + contactHTML(it) + '</div>'
        + '<div class="fd-sheet-meta">방문 가능 ' + esc(visitSummaryText(it)) + '</div>'
        + reserveHTML(it)
      + visitEditHTML(it)
        + (it.desc ? '<div class="fd-sheet-text">' + esc(it.desc) + '</div>' : '')
        + '<div class="fd-chips">'
        + (parsePlatform(it.platform).platform ? '<span class="fd-chip">' + esc(parsePlatform(it.platform).platform) + '</span>' : '')
        + ((it.channel || parsePlatform(it.platform).channel) ? '<span class="fd-chip">' + esc(it.channel || parsePlatform(it.platform).channel) + '</span>' : '')
        + (it.provision ? '<span class="fd-chip">' + esc(it.provision) + '</span>' : '')
        + '</div>'
        + '<div class="fd-sheet-acts">' + folderHTML + mapHTML + '</div>'
        + (false && narr && state.ui.feedNarrOpen
          ? '<div class="fd-narr"><div class="fd-narr-head"><strong>내레이션</strong><button type="button" class="fd-narr-copy" data-act="feed-copy-narr" data-key="' + esc(c.key) + '">복사</button></div><pre>' + esc(narr) + '</pre></div>'
          : '')
        + (false && cap && state.ui.feedCapOpen
          ? '<div class="fd-narr"><div class="fd-narr-head"><strong>캡션·블로그 글</strong><button type="button" class="fd-narr-copy" data-act="feed-copy-cap" data-key="' + esc(c.key) + '">복사</button></div><pre>' + esc(cap) + '</pre></div>'
          : '')
        + narrSetsHTML(c, it, narr, cap) + (it.link ? '<a class="fd-sheet-link" href="' + esc(it.link) + '" target="_blank" rel="noopener noreferrer">게시물 열기 ↗</a>' : '')
        + '</div>';
    }
    return '<div class="fd-sheet-wrap"><div class="fd-sheet-ov" data-act="feed-close" aria-hidden="true"></div><div class="fd-sheet" role="dialog" aria-modal="true" aria-label="캠페인 상세">' + inner + '</div></div>';
  }
  function feedHTML() {
    var cards = feedCards();
    var view = 'photo';
    var urlOk = isSyncUrl(syncUrl());
    var region = state.ui.regionFilter || '';
    var calFailed = /실패/.test(state.cal.lastMsg || '');
    var head = '<section class="page-head">'
      + '<div class="ph-top"><h1 class="ph-title">지도</h1><span class="ph-badge">' + cards.length + '장</span></div>'
      + '</section>';
    var views = '';
    var tools = '<div class="fd-tools">'
      + '<button type="button" class="btn" data-act="cal-refresh"><span class="rf-ic" aria-hidden="true">↻</span> 캠페인 새로고침</button>'
      + (region ? '<button type="button" class="btn" data-act="cal-region" data-region="">✕ ' + esc(region) + ' 필터 해제</button>' : '')
      + '</div>';
    var notice = '';
    if (!urlOk) notice = '<section class="fd-hint"><div class="fd-hint-ic">📅</div><p>설정 탭에서 Apps Script URL을 연결하면 <b>예나 현황판 캠페인</b>이 이 그리드에 실시간으로 채워져요.</p><button type="button" class="btn btn-accent" data-act="goto-sync">설정 바로가기</button></section>';
    else if (!state.cal.items || !state.cal.items.length) notice = calFailed
      ? '<section class="fd-hint"><div class="fd-hint-ic">⚠️</div><p>캠페인을 불러오지 못했어요.<br><span class="tiny muted">' + esc(state.cal.lastMsg || '') + '</span></p><button type="button" class="btn btn-accent" data-act="cal-refresh"><span class="rf-ic" aria-hidden="true">↻</span> 다시 불러오기</button></section>'
      : '<section class="fd-hint"><div class="fd-hint-ic">📅</div><p>캠페인을 불러오는 중…</p></section>';
    else if (region && !cards.length) notice = '<div class="empty">「' + esc(region) + '」 지역 캠페인이 없어요. 다른 핀을 눌러 보세요 ˙ᵕ˙</div>';
    var body = '';
    if (!cards.length && !notice) body = '<div class="empty">지도에 보여줄 캠페인이 없어요.</div>';
    return head + views + regionMapHTML() + routePlannerHTML() + tools + (state.feed.open ? feedComposeHTML() : '') + notice + body + feedSheetHTML();
  }
  function submitFeedPost() {
    var d = state.feed.draft || {};
    var title = String(d.title || '').trim();
    var body = String(d.body || '').trim();
    var img = String(d.img || '').trim();
    if (!title && !body) { toast('제목이나 본문을 적어 주세요.'); return; }
    if (img && !/^https?:\/\//i.test(img)) { toast('이미지 주소는 https:// 로 시작하는 주소만 넣어 주세요.'); return; }
    var author = memberOf(d.author) ? memberOf(d.author).name : '예나님';
    var tag = ['결과물', '업데이트', '캠페인'].indexOf(d.tag) >= 0 ? d.tag : '결과물';
    var post = { id: uid('f'), ts: Date.now(), author: author, tag: tag, title: title || '새 결과물', body: body, img: img };
    state.feed.posts = state.feed.posts || [];
    state.feed.posts.unshift(post);
    state.feed.draft = { author: author, tag: '결과물', title: '', body: '', img: '' };
    state.feed.open = false;
    saveSoon(); render();
    toast('📷 피드에 올렸어!');
  }

  /* ══════════════════════════════════════════════════════════════
     12. 탭 2 — ✅ 결재 대기
     ══════════════════════════════════════════════════════════════ */
  function approvalCounts() {
    var items = allApprovals();
    var c = { all: items.length, login: 0, decide: 0, review: 0, waiting: 0, closed: 0 };
    items.forEach(function (it) {
      var st = getApState(it.id).status;
      if (it.cat === 'login') c.login++;
      if (it.cat === 'waiting') c.waiting++;
      if (it.cat === 'decide' && st === 'todo') c.decide++;
      if (st === 'opinion' || st === 'reask') c.review++;
      if (st === 'approved' || st === 'rejected') c.closed++;
    });
    return c;
  }

  function approvalsHTML() {
    var items = allApprovals();
    var counts = approvalCounts();
    var closed = counts.closed;
    var pct = items.length ? Math.round((closed / items.length) * 100) : 0;
    var opinionCnt = items.filter(function (it) { var s = getApState(it.id).status; return s === 'opinion' || s === 'reask'; }).length;
    var pendingCnt = items.filter(function (it) { var s = getApState(it.id).status; return s === 'todo'; }).length;

    var chips = AP_FILTERS.map(function (f) {
      return '<button type="button" class="chip' + (state.ui.apFilter === f.key ? ' active' : '') + '" data-act="ap-filter" data-val="' + f.key + '">' + esc(f.label) + '<span class="cnt">' + (counts[f.key] || 0) + '</span></button>';
    }).join('');

    var q = (state.ui.apQuery || '').trim().toLowerCase();
    var filtered = items.filter(function (it) {
      if (!matchApFilter(it, state.ui.apFilter)) return false;
      if (q) {
        var hay = (it.title + ' ' + (it.desc || '') + ' ' + (it.rec || '') + ' ' + (it.device || '') + ' ' + it.group + ' ' + getApState(it.id).opinion).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });

    // 그룹 순서 유지
    var order = [], byGroup = {};
    filtered.forEach(function (it) {
      if (!byGroup[it.group]) { byGroup[it.group] = []; order.push(it.group); }
      byGroup[it.group].push(it);
    });

    var bodyHTML = '';
    if (!filtered.length) {
      bodyHTML = '<div class="empty">조건에 맞는 결재 항목이 없어요.</div>';
    } else {
      bodyHTML = '<div class="ap-dm-list">' + filtered.map(function (it) {
        var st = getApState(it.id);
        var openItem = state.ui.apOpenItem === it.id;
        var initial = esc(String(it.device || it.title || '결').slice(0,1));
        return '<div class="ap-dm-wrap">'
          + '<button type="button" class="ap-dm-row" data-act="ap-open-item" data-id="' + esc(it.id) + '">'
          + '<span class="ap-dm-ava">' + initial + '</span>'
          + '<span class="ap-dm-main"><span class="ap-dm-name">' + esc(it.title) + '</span>'
          + '<span class="ap-dm-preview">' + esc(it.device || '') + ' · ' + esc((AP_STATUS[st.status]||{}).label || '대기') + (it.desc ? ' · ' + esc(it.desc) : '') + '</span></span>'
          + (st.status === 'todo' ? '<span class="ap-dm-dot"></span>' : '')
          + '</button>'
          + (openItem ? '<div class="ap-dm-detail">' + approvalItemHTML(it) + '</div>' : '')
          + '</div>';
      }).join('') + '</div>';
    }

    return ''
      + '<section class="page-head">'
      + '  <div class="ph-top"><h1 class="ph-title">결재함</h1><span class="ph-badge">' + items.length + '건</span></div>'
      + '  <p class="ph-sub">헤니 집처럼 편하게, 누가·무엇을·왜·얼마·언제까지 보고 눌러요</p>'
      + '  <div class="ap-dm-search-note">결재 요청을 누르면 상세와 버튼이 열려요</div>'
      + '</section>'
      + '<div class="chips scroll">' + chips + '</div>'
      + '<div class="search-wrap">' + ICON_SEARCH + '<input class="search" id="apQuery" type="search" data-input="ap-query" value="' + esc(state.ui.apQuery || '') + '" placeholder="기기 이름·캠페인·사이트 검색 (예: 맥북, 4blog, 레노버)" autocomplete="off"></div>'
      + bodyHTML
      + approvalLogHTML();
  }

  /* 결재 요청 방 로그 보존 — 수신함 목록에서 분리한 뒤에도 ✅ 결재 탭 토글에서 확인 가능 */
  function approvalRoomLog() {
    return (state.chat || []).filter(function (m) { return roomOf(m) === 'approval'; })
      .slice().sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  }
  function approvalLogItemHTML(m) {
    var toLbl = m.to === '전체' ? '전체' : shortName(m.to);
    var stLabel = m.status || '요청';
    return '<div class="ap-log-item" data-id="' + esc(m.id) + '">'
      + '<div class="ap-log-meta"><span class="ap-log-from">' + esc(shortName(m.from)) + '</span><span>→ ' + esc(toLbl) + '</span><span class="ap-log-time">' + esc(fmtListTime(m.ts)) + '</span><span class="tag t-gray">' + esc(stLabel) + '</span></div>'
      + '<div class="ap-log-text">' + esc(m.text) + '</div></div>';
  }
  function approvalLogHTML() {
    var logs = approvalRoomLog();
    var open = !!state.ui.apLogOpen;
    return '<section class="ap-log-sec' + (open ? ' open' : '') + '">'
      + '<button type="button" class="ap-log-head" data-act="ap-log-toggle" aria-expanded="' + (open ? 'true' : 'false') + '">'
      + '<span class="ap-log-title">💬 결재 요청 방 로그 <b>' + logs.length + '</b>건</span>'
      + '<span class="ap-log-sub">기존 기록 보존 · ' + (open ? '접기' : '펼치기') + ' <span class="chev">⌄</span></span>'
      + '</button>'
      + (open
        ? '<div class="ap-log-body">'
          + '<p class="ap-log-note">수신함에서 결재 요청 방을 분리한 뒤에도 기존 로그는 그대로 보존됩니다. 인라인 카드에서 남긴 의견·재승인 기록도 여기에 쌓여요.</p>'
          + (logs.length ? '<div class="ap-log-list">' + logs.map(approvalLogItemHTML).join('') + '</div>' : '<div class="empty">아직 결재 요청 방 로그가 없어요.</div>')
          + '<button type="button" class="btn btn-full" data-act="room-open" data-room="approval">💬 결재 요청 방 전체 화면으로 열기</button>'
          + '</div>'
        : '')
      + '</section>';
  }


  function apDetailRows(it) {
    var text = (it.title||'') + ' ' + (it.desc||'') + ' ' + (it.rec||'');
    var money = (text.match(/[0-9][0-9,]*\s*(원|P|포인트)/) || [])[0] || '금액 없음';
    var due = (text.match(/20[0-9]{2}[-.]\s?[0-9]{1,2}[-.]\s?[0-9]{1,2}|[0-9]{1,2}월\s?[0-9]{1,2}일|오늘|내일/) || [])[0] || '기한 미기재';
    var rows = [
      ['누가', it.device || approvalOwner(it) || '담당 AI'],
      ['무엇을', it.title || ''],
      ['왜', it.desc || '이유가 적혀 있지 않아요. 보충해줘를 눌러 이유를 받아보세요.'],
      ['얼마', money],
      ['언제까지', due],
      ['승인하면', it.rec || '담당 AI가 바로 진행해요.'],
      ['거절하면', '진행하지 않고 담당 AI가 다른 방법을 찾아요.']
    ];
    return '<dl class="ap-detail">' + rows.map(function(r){return '<div><dt>'+esc(r[0])+'</dt><dd>'+esc(r[1])+'</dd></div>';}).join('') + '</dl>';
  }
  function approvalItemHTML(it) {
    var st = getApState(it.id);
    var closed = st.status === 'approved' || st.status === 'rejected';
    var statusInfo = AP_STATUS[st.status] || AP_STATUS.todo;
    var tags = '';
    if (it.priority === 'urgent' && !closed) tags += '<span class="tag t-urgent">급함</span>';
    if (it.device) tags += '<span class="tag t-' + (it.devColor || 'gray') + '">' + esc(it.device) + '</span>';
    tags += '<span class="tag ' + statusInfo.tag + '">' + esc(statusInfo.label) + '</span>';
    if (it.cat === 'login') tags += '<span class="tag t-blue">로그인·클릭</span>';
    if (it.cat === 'waiting') tags += '<span class="tag t-gray">진행 중</span>';

    var editing = state.ui.opEditing === it.id;
    var canReask = st.status === 'opinion' || st.status === 'rejected' || st.status === 'reask';

    var opinionHTML = '';
    if (st.opinion) {
      opinionHTML = '<div class="item-opinion">🗣️ 예나님 의견 · ' + esc(st.opinion) + '</div>';
    }
    var editorHTML = '';
    if (editing) {
      editorHTML = ''
        + '<div class="op-edit">'
        + '  <textarea id="opText-' + esc(it.id) + '" data-opinion-for="' + esc(it.id) + '" placeholder="예나님 의견을 적어 주세요. 저장하면 상태가 「의견 대기」가 되고 채팅방에도 로그가 남아요.">' + esc(st.opinion || '') + '</textarea>'
        + '  <div class="row">'
        + '    <button type="button" class="btn" data-act="ap-opinion-cancel">닫기</button>'
        + '    <button type="button" class="btn btn-amber" data-act="ap-opinion-save" data-id="' + esc(it.id) + '">의견 저장</button>'
        + '  </div>'
        + '</div>';
    }

    return ''
      + '<div class="item' + (closed ? ' is-done' : '') + '" data-item="' + esc(it.id) + '">'
      + '  <div class="tags">' + tags + '</div>'
      + '  <div class="item-title">' + esc(it.title) + '</div>'
      + apDetailRows(it)
      + opinionHTML + editorHTML
      + '  <p class="ap-owner-note">예나님만 누르는 버튼이에요. AI는 대신 누르지 않아요.</p>'
      + '  <div class="item-acts ap-five">'
      + '    <button type="button" class="btn btn-green' + (st.status === 'approved' ? ' on' : '') + '" data-act="ap-status" data-id="' + esc(it.id) + '" data-status="approved">승인</button>'
      + '    <button type="button" class="btn btn-red' + (st.status === 'rejected' ? ' on' : '') + '" data-act="ap-status" data-id="' + esc(it.id) + '" data-status="rejected">거절</button>'
      + '    <button type="button" class="btn btn-amber' + (st.status === 'supplement' || editing ? ' on' : '') + '" data-act="ap-opinion-open" data-id="' + esc(it.id) + '">보충해줘</button>'
      + '    <button type="button" class="btn' + (st.status === 'hold' ? ' on' : '') + '" data-act="ap-status" data-id="' + esc(it.id) + '" data-status="hold">보류</button>'
      + '    <button type="button" class="btn btn-blue' + (st.status === 'reask' ? ' on' : '') + '" data-act="ap-reask" data-id="' + esc(it.id) + '">다시 올려줘</button>'
      + '  </div>'
      + '</div>';
  }

  function apLog(toDevice, text, status) {
    addChat('예나님', toDevice || '전체', text, status || '요청', 'approval');
  }

  function apSetStatus(id, status) {
    var it = baseItem(id); if (!it) return;
    if (!window.confirm('예나님만 누르는 결재 버튼이에요. ' + (AP_STATUS[status]||{}).label + '으로 처리할까요?')) return;
    apLog(it.device && it.device !== '공통' ? it.device : '전체', '[결재 ' + ((AP_STATUS[status]||{}).label||status) + '] ' + it.title, '요청');
    setApState(id, { status: status });
    if (status === 'approved') toast('승인 처리 ✅ · ' + it.title.slice(0, 22));
    else if (status === 'rejected') toast('거절 처리 · ' + it.title.slice(0, 22));
    else toast((AP_STATUS[status]||{}).label + ' 처리했어.');
    chatRuntime.opinionId = null; chatRuntime.opinionText = '';
    /* 채팅방 인라인 카드에서 누른 경우 대화방 흐름(맨 아래)을 유지 */
    if (state.ui.tab === 'chat' && state.ui.chatView === 'room') render({ scrollBottom: true });
    else render();
  }

  function apOpenOpinion(id) {
    state.ui.opEditing = state.ui.opEditing === id ? null : id;
    render({ focusId: state.ui.opEditing ? ('opText-' + id) : null });
  }

  function apSaveOpinion(id) {
    var it = baseItem(id); if (!it) return;
    var ta = $('opText-' + id);
    var text = ta ? ta.value.trim() : '';
    if (!text) { toast('의견 내용을 적어 주세요.'); return; }
    setApState(id, { status: 'supplement', opinion: text });
    state.ui.opEditing = null;
    apLog(it.device && it.device !== '공통' ? it.device : '전체', '[결재 의견] ' + it.title + '\n' + text, '요청');
    toast('의견을 저장했어. 상태 → 의견 대기 · 결재 요청 방에 로그 남김');
    render();
  }

  function apReask(id) {
    var it = baseItem(id); if (!it) return;
    var st = getApState(id);
    if (!window.confirm('예나님만 누르는 결재 버튼이에요. 다시 올려달라고 할까요?')) return;
    setApState(id, { status: 'reask' });
    addChat('예나님', it.device && it.device !== '공통' ? it.device : '전체',
      '[결재 다시 올려줘] ' + it.title + ' — 보충해서 다시 결재 요청을 올려주세요.' + (st.opinion ? '\n(예나님 의견: ' + st.opinion + ')' : ''),
      '요청', 'approval');
    toast('재승인 요청으로 올렸어! 결재 요청 방에 남겼어.');
    render();
  }

  /* ══════════════════════════════════════════════════════════════
     13. 탭 3 — (•͈ᴗ•͈) 카오모지 복사판
     ══════════════════════════════════════════════════════════════ */
  function mojiHTML() {
    var q = (state.ui.mojiQuery || '').trim().toLowerCase();
    var list = KAOMOJI.map(function (k, i) { k._i = i; return k; }).filter(function (k) {
      if (state.ui.mojiCat !== '전체' && k.cat !== state.ui.mojiCat) return false;
      if (q && (k.char + ' ' + k.name + ' ' + k.cat).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
    var cats = MOJI_CATS.map(function (c) {
      var n = c === '전체' ? KAOMOJI.length : KAOMOJI.filter(function (k) { return k.cat === c; }).length;
      return '<button type="button" class="chip' + (state.ui.mojiCat === c ? ' active' : '') + '" data-act="moji-cat" data-val="' + esc(c) + '">' + esc(c) + '<span class="cnt">' + n + '</span></button>';
    }).join('');
    var cards = list.length ? list.map(function (k) {
      return '<button type="button" class="moji-char moji-small" data-act="moji-copy" data-idx="' + k._i + '" title="눌러서 복사">' + esc(k.char) + '</button>';
    }).join('') : '<div class="empty" style="grid-column:1/-1">조건에 맞는 카오모지가 없어.</div>';

    return ''
      + '<section class="page-head">'
      + '  <div class="ph-top"><h1 class="ph-title">카오모지</h1><span class="ph-badge">' + KAOMOJI.length + '종</span></div>'
      + '  <p class="ph-sub">누르면 바로 복사돼요</p>'
      + '</section>'
      + '<div class="chips scroll">' + cats + '</div>'
      + '<div class="search-wrap" style="margin-top:10px">' + ICON_SEARCH + '<input class="search" id="mojiQuery" type="search" data-input="moji-query" value="' + esc(state.ui.mojiQuery || '') + '" placeholder="이름·분위기 검색 (예: 토끼, 화이팅)" autocomplete="off"></div>'
      + '<div class="moji-grid">' + cards + '</div>';
  }

  /* ══════════════════════════════════════════════════════════════
     14. 탭 4 — ⚙️ 설정 (전체 바로가기 + 구글 시트 동기화)
     ══════════════════════════════════════════════════════════════ */
  function shortcutsHTML() {
    var cats = SHORTCUTS.map(function (c) {
      var items = c.items.map(function (it) {
        return '<a class="shortcut" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">'
          + '<span class="shortcut-top"><span class="shortcut-name">' + esc(it.name) + '</span><span class="ext">↗</span></span>'
          + '<span class="shortcut-url">' + esc(it.note || '') + '</span>'
          + '</a>';
      }).join('');
      return '<div class="sc-cat"><div class="sc-cat-title">' + esc(c.cat) + '</div><div class="shortcut-grid">' + items + '</div></div>';
    }).join('');
    return ''
      + '<section class="sec-block" id="shortcuts">'
      + '  <div class="sec-head"><h2 class="sec-title">전체 바로가기</h2><span class="sec-sub">한눈에 보고 1클릭으로 열기 · 공개 안전 URL만</span></div>'
      + '  <div class="shortcut-cats">' + cats + '</div>'
      + '  <p class="tiny muted" style="margin-top:10px">🔒 구글 시트·드라이브는 예나님 계정 권한이 있어야 열려요. 이 페이지에는 이메일·전화번호·토큰을 넣지 않습니다.</p>'
      + '</section>';
  }

  function syncStatusHTML() {
    var s = state.sync;
    var apiKey = readApiKey();
    var rows = ''
      + '<dt>웹앱 URL</dt><dd>' + (s.url ? '<code>' + esc(s.url.replace(/(\/s\/)[^/]+(\/exec)/, '$1••••$2')) + '</code>' : '아직 없음') + '</dd>'
      + '<dt>비밀 키</dt><dd>' + (apiKey ? '설정됨 · ' + apiKey.length + '자 (이 브라우저에만 저장)' : '없음 — <code>setupHubSync()</code> 실행 로그의 <code>AJIT_API_KEY=</code>') + '</dd>'
      + '<dt>자동 동기화</dt><dd>' + (s.auto ? '켜짐 (변경 후 2.5초)' : '꺼짐 — 「지금 동기화」로만') + '</dd>'
      + '<dt>마지막 동기화</dt><dd>' + esc(fmtDateTime(s.lastSync)) + '</dd>'
      + '<dt>대기 변경</dt><dd>' + (s.dirty || 0) + '건</dd>'
      + '<dt>최근 결과</dt><dd>' + esc(s.lastMsg || '—') + '</dd>';
    if (syncRuntime.lastPing && syncRuntime.lastPing.spreadsheet) {
      var sp = syncRuntime.lastPing.spreadsheet;
      rows += '<dt>연결된 시트</dt><dd>' + esc(sp.name || '—') + ' · 탭 ' + (sp.tabs ? Object.keys(sp.tabs).filter(function (k) { return sp.tabs[k]; }).length + '개 확인' : '확인됨') + '</dd>';
      if (sp.tabs) {
        rows += '<dt>읽기 전용 확인</dt><dd>🗄️ 기준·규칙 ' + (sp.tabs.rules ? '✅' : '—') + ' · 🤖 AI 업무판 ' + (sp.tabs.board ? '✅' : '—') + '</dd>';
      }
    }
    return '<dl class="kv">' + rows + '</dl>';
  }

  function syncHTML() {
    var s = state.sync;
    return '<section class="page-head">'
      + '  <div class="ph-top"><h1 class="ph-title">설정</h1><span class="ph-badge">' + (s.url && s.lastSync ? '동기화 중' : '설정 1단계') + '</span></div>'
      + '  <p class="ph-sub">Google Apps Script 웹앱 URL 1줄로 「예나 현황판」과 실시간 동기화</p>'
      + '</section>'
      + '<section class="card set-card">'
      + '  <div class="set-head"><span class="set-title">Apps Script 웹앱 연결</span><span class="set-sub">GET / POST · JSON</span></div>'
      + '  <div class="set-field">'
      + '    <label for="syncUrl">웹앱 URL (…/exec)</label>'
      + '    <input id="syncUrl" type="url" inputmode="url" data-input="sync-url" value="' + esc(s.url) + '" placeholder="https://script.google.com/macros/s/XXXXXXXX/exec" autocomplete="off" spellcheck="false">'
      + '  </div>'
      + '  <div class="set-field">'
      + '    <label for="syncKey">비밀 키 (토큰)</label>'
      + '    <div class="key-wrap">'
      + '      <input id="syncKey" type="' + (authRuntime.keyVisible ? 'text' : 'password') + '" data-input="sync-key" value="' + esc(readApiKey()) + '" placeholder="AJIT_API_KEY (32자 영숫자)" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-describedby="syncKeyHint">'
      + '      <button type="button" class="key-eye" data-act="sync-key-eye" aria-label="' + (authRuntime.keyVisible ? '비밀 키 숨기기' : '비밀 키 보기') + '" aria-pressed="' + (authRuntime.keyVisible ? 'true' : 'false') + '" title="보기/숨기기">' + (authRuntime.keyVisible ? ICON_EYE_OFF : ICON_EYE) + '</button>'
      + '    </div>'
      + '    <p class="tiny muted key-hint" id="syncKeyHint">Apps Script <code>setupHubSync()</code> 실행 로그의 <code>AJIT_API_KEY=</code> 값을 붙여넣어요. 이 브라우저(<code>localStorage</code> <code>yexna_ajit_api_key</code>)에만 저장되고 GitHub·백업 JSON에는 들어가지 않아요.</p>'
      + '  </div>'
      + '  <label class="set-row"><span class="set-lb">자동 동기화<small>바뀌면 2.5초 뒤 자동으로 (디바운스)</small></span><input class="switch" type="checkbox" role="switch" data-change="sync-auto"' + (s.auto ? ' checked' : '') + '></label>'
      + '  <div class="btn-row">'
      + '    <button type="button" class="btn btn-accent" data-act="sync-ping">연결 테스트</button>'
      + '    <button type="button" class="btn btn-green" data-act="sync-now">지금 동기화</button>'
      + '    <button type="button" class="btn btn-blue" data-act="sync-backup">JSON 백업</button>'
      + '    <button type="button" class="btn btn-blue" data-act="sync-restore">JSON 복원</button>'
      + '    <input id="restoreFile" type="file" accept="application/json,.json" data-change="restore-file" hidden>'
      + '  </div>'
      + '  <div id="syncStatusBox" class="status-box">' + syncStatusHTML() + '</div>'
      + '</section>'
      + shortcutsHTML()
      + '<details class="acc">'
      + '  <summary>표준 JSON 프로토콜 (앱 ↔ Apps Script)</summary>'
      + '  <div class="acc-body">'
      + '    <table class="proto-table"><thead><tr><th>호출</th><th>요청</th><th>응답</th></tr></thead><tbody>'
      + '      <tr><td>GET <code>?action=ping&amp;key=…</code></td><td>—</td><td><code>{ok, app, time, spreadsheet, counts}</code></td></tr>'
      + '      <tr><td>GET <code>?action=pull&amp;key=…</code></td><td>—</td><td><code>{ok, chat[], approvals[]}</code></td></tr>'
      + '      <tr><td>GET <code>?action=calendar&amp;key=…</code></td><td>—</td><td><code>{ok, updatedAt, items[{date, title, status, platform, reward}]}</code> (읽기 전용)</td></tr>'
      + '      <tr><td>GET <code>?action=pending_feedback&amp;key=…</code></td><td>—</td><td><code>{ok, count, items[]}</code> — 예나님 의견·승인·거절만 최신순</td></tr>'
      + '      <tr><td>POST</td><td><code>{action:"sync", key, chat[], approvals[]}</code></td><td><code>{ok, chat[], approvals[], message}</code></td></tr>'
      + '      <tr><td>POST</td><td><code>{action:"chat_post", key, roomId, sender, text, taskDone?, id?}</code></td><td><code>{ok, item}</code> — AI 답장 1건 upsert</td></tr>'
      + '      <tr><td>POST</td><td><code>{action:"approval_upsert", key, item}</code></td><td><code>{ok, item}</code> — 결재 신규 · 재승인 요청</td></tr>'
      + '    </tbody></table>'
      + '    <p style="margin-top:8px"><b>🔒 비밀 키</b> · 모든 요청에 <code>key</code> 필수. Apps Script Script Properties <code>AJIT_API_KEY</code> 와 다르면 <code>ping</code> 포함 전부 <code>{ok:false, error:"unauthorized"}</code> 로 거절합니다. (키는 이 파일·저장소에 적지 않으며, 이 브라우저의 <code>localStorage</code> <code>yexna_ajit_api_key</code> 에만 저장)</p>'
      + '    <p style="margin-top:8px"><b>시트 탭</b> · <code>💬 AI채팅로그</code>(id·시각·보낸이·받는이·상태·완수·메시지·결재연동·갱신시각·방) 와 <code>✅ 결재동기화</code>(id·구분·그룹·기기·제목·설명·추천·상태·의견·갱신시각)에 id 기준 upsert. <code>🗄️ 기준·규칙</code>·<code>🤖 AI 업무판</code>·<code>🔥 제작</code>·<code>🎬 상세</code>·<code>🔑 계정</code>는 읽기 전용으로만 읽습니다. (시트 원본 디자인은 건드리지 않아요.)</p>'
      + '    <p style="margin-top:6px">코드: <a href="apps-script/Code.gs" target="_blank" rel="noopener noreferrer"><code>apps-script/Code.gs</code></a> · <a href="https://github.com/yexnax/ai-hub" target="_blank" rel="noopener noreferrer">저장소</a></p>'
      + '  </div>'
      + '</details>'
      + '<details class="acc">'
      + '  <summary>⚡ 총괄(AI)이 1번만 하는 설치 — Code.gs 붙여넣고 배포</summary>'
      + '  <div class="acc-body">'
      + '    <ol>'
      + '      <li>⚠️ <b>기존 시트 자동화는 절대 지우거나 합치지 않아요.</b> <code>script.google.com</code> → <b>+ 새 프로젝트</b>(독립 실행형)를 열고 거기에 <a href="apps-script/Code.gs" target="_blank" rel="noopener noreferrer"><code>apps-script/Code.gs</code></a> 전체를 붙여넣기</li>'
      + '      <li>새 프로젝트의 <code>CONFIG.SPREADSHEET_ID</code> 에 본인 스프레드시트 ID를 넣기 (예: <code>&lt;스프레드시트_ID&gt;</code> · 공개 저장소에는 적지 않음). 비어 있으면 <code>SpreadsheetApp.getActiveSpreadsheet()</code>, 넣으면 <code>SpreadsheetApp.openById(...)</code> 사용</li>'
      + '      <li>함수 <code>setupHubSync</code> 한 번 실행 → <code>💬 AI채팅로그</code>·<code>✅ 결재동기화</code> 탭이 자동 생성되고, 처음이면 실행 로그에 <code>AJIT_API_KEY=…</code> 32자 키가 1회 표시됩니다. 그 키를 복사하세요. (다시 보기: <code>showApiKey()</code> · 새 발급: <code>rotateApiKey()</code>)</li>'
      + '      <li>배포 → 새 배포 → 유형 «웹 앱» → 실행 계정 «나» → 액세스 «모든 사용자(Anyone)» → 배포 → <code>…/exec</code> URL 복사</li>'
      + '      <li>이 페이지 맨 위 URL 칸과 <b>비밀 키 (토큰)</b> 칸에 붙여넣고 <b>연결 테스트</b> → <b>지금 동기화</b></li>'
      + '      <li>📅 달력은 같은 URL·키로 <code>?action=calendar</code>를 읽어 <code>🔥 제작</code>·<code>🎬 상세</code>에서 자동으로 채워집니다. (읽기 전용)</li>'
      + '      <li>🤖 AI 10명은 같은 키로 <code>pending_feedback</code> 로 예나님 의견을 읽고, <code>chat_post</code> 로 답장, <code>approval_upsert</code> 로 재승인 요청을 올립니다.</li>'
      + '    </ol>'
      + '  </div>'
      + '</details>';
  }

  /* ══════════════════════════════════════════════════════════════
     15. 탭 5 — 🎬 편집 견본판 (인스타 릴스 편집기 카드/그리드 · 실제 자산 썸네일)
     ══════════════════════════════════════════════════════════════ */
  var editRuntime = { audio: null, audioKey: null };

  function stopEditAudio() {
    if (editRuntime.audio) { try { editRuntime.audio.pause(); } catch (e) { /* noop */ } }
    editRuntime.audio = null; editRuntime.audioKey = null;
    var els = document.querySelectorAll('.audio-btn.playing');
    for (var i = 0; i < els.length; i++) els[i].classList.remove('playing');
  }
  function playEditAudio(key, src) {
    if (!src) { toast('오디오 파일이 없어요.'); return; }
    if (editRuntime.audioKey === key) { stopEditAudio(); return; }
    stopEditAudio();
    try {
      var a = new Audio(src);
      editRuntime.audio = a; editRuntime.audioKey = key;
      var els = document.querySelectorAll('[data-audio="' + key + '"]');
      for (var i = 0; i < els.length; i++) els[i].classList.add('playing');
      a.onended = function () { if (editRuntime.audio === a) stopEditAudio(); };
      var pr = a.play();
      if (pr && pr.catch) {
        pr.catch(function () {
          if (editRuntime.audio === a) stopEditAudio();
          toast('재생이 막혔어요 — 다시 한 번 눌러 주세요.');
        });
      }
    } catch (e) { toast('이 브라우저에서는 소리를 재생할 수 없어요.'); }
  }

  // 썸네일: 실제 이미지(img) 또는 스프라이트 시트(sheet·sx·sy·cols·rows)를 CSS로 잘라 표시
  function editThumb(item, kind) {
    if (!item) return '';
    if (kind !== 'font' && item.img) {
      return '<span class="th th-' + kind + '"><img src="' + esc(item.img) + '" alt="" loading="lazy" decoding="async"></span>';
    }
    if (item.sheet) {
      var cols = Number(item.cols) || 1, rows = Number(item.rows) || 1;
      var sx = Number(item.sx) || 0, sy = Number(item.sy) || 0;
      var col = cols > 1 ? Math.round(sx / 100 * (cols - 1)) : 0;
      var row = rows > 1 ? Math.round(sy / 100 * (rows - 1)) : 0;
      var st = 'background-image:url(' + item.sheet + ');background-size:' + (cols * 100) + '% ' + (rows * 100) + '%;'
        + 'background-position:' + (cols > 1 ? (col * 100 / (cols - 1)) : 0) + '% ' + (rows > 1 ? (row * 100 / (rows - 1)) : 0) + '%;';
      if (kind === 'sticker') st += 'background-color:' + (item.bg === 'dark' ? '#141414' : '#F3F3F3') + ';';
      return '<span class="th th-' + kind + ' sp" style="' + st + '"></span>';
    }
    return '<span class="th th-' + kind + ' th-empty">' + esc(item.code || '') + '</span>';
  }

  function editHTML() {
    syncEditDefaults();
    var dd = designData();
    var ed = state.edit;
    var pk = dd.pick || {};
    var meta = dd.meta || {};
    var counts = meta.counts || {};
    var connected = !!meta.connected;
    var layout = pickLayout(ed.layout);
    var sub = pickSub(ed.sub_tpl);
    var xs = pickXscale(ed.xscale);
    var font = pickFont(ed.font);
    var colorObj = ed.colorMode === 'mood' ? pickMood(ed.mood) : pickColorBasic(ed.color);
    var colorLabel = ed.colorMode === 'mood'
      ? ((colorObj.group || colorObj.name || '') + ' · ' + (colorObj.level || ed.strength || ''))
      : (colorObj.code + ' (' + colorObj.name + ')');
    var sticker = ed.sticker ? pickSticker(ed.sticker) : null;
    var stage = pickStage(ed.stage) || pickStage('c');
    var stages = pk.stages || [];
    var stagesReal = stages.length > 0;

    var titleText = (ed.titleText || '').trim() || (layout.sample || '아침 머리 5분 컷');
    var subText = (ed.subText || '').trim() || (sub.sample || '오늘 진짜 잘 샀어요!');
    var stg = layout.stage || { y: 16, align: 'center', ink: 'light' };
    var al = stg.align === 'left' ? 'left' : (stg.align === 'right' ? 'right' : 'center');
    var filterCss = (colorObj && colorObj.css && colorObj.css !== 'none') ? colorObj.css : 'none';

    /* ── 내 선택 요약 칩 ── */
    var selSummary = ''
      + '<span class="tag t-green">제목 ' + esc(layout.code) + '</span>'
      + '<span class="tag t-blue">자막 ' + esc(sub.code) + '</span>'
      + '<span class="tag t-amber">' + esc(colorLabel) + '</span>'
      + '<span class="tag t-purple">' + esc((font.code ? font.code + ' ' : '') + font.name) + '</span>'
      + '<span class="tag t-teal">' + esc(xs.code) + '</span>'
      + (sticker ? '<span class="tag t-gray">스티커 ' + esc(sticker.code) + '</span>' : '');

    /* ── 상단 스테이지 미리보기 (실제 무대 c.jpg · k.jpg + 선택 색감 필터) ── */
    var stageHtml = '';
    if (stagesReal) {
      var stageBtns = stages.map(function (s) {
        var on = stage && s.id === stage.id;
        return '<button type="button" class="stage-pick' + (on ? ' active' : '') + '" data-act="pick-stage" data-id="' + esc(s.id) + '">'
          + '<span class="stage-pick-img" style="background-image:url(' + s.img + ')"></span>'
          + '<span class="stage-pick-lb">' + esc(s.name) + '</span></button>';
      }).join('');
      stageHtml = ''
        + '<section class="reel-card">'
        + '  <div class="reel-stage">'
        + '    <img class="reel-bg" src="' + esc(stage.img) + '" alt="무대 미리보기" style="filter:' + esc(filterCss) + '">'
        + '    <div class="reel-txt' + (stg.ink === 'dark' ? ' ink-dark' : '') + '" style="top:' + Math.max(6, Math.min(72, Number(stg.y) || 16)) + '%;text-align:' + al + '">'
        + '      <div class="reel-title" style="transform:scaleX(' + (xs.ratio || 1) + ')">' + esc(titleText) + '</div>'
        + '      <div class="reel-sub">' + esc(subText) + '</div>'
        + '    </div>'
        + '    <span class="reel-badge">' + esc(layout.code) + ' · ' + esc(colorObj.code || '') + ' · ' + esc(font.code || '') + '</span>'
        + '    <span class="reel-safe" aria-hidden="true"></span>'
        + '  </div>'
        + '  <div class="reel-side">'
        + '    <div class="reel-side-title">무대 배경 <span class="hint">실제 촬영 프레임</span></div>'
        + '    <div class="stage-picks">' + stageBtns + '</div>'
        + '    <p class="tiny muted">필터는 선택한 색감의 CSS를, 제목은 템플릿 위치·글자색·장평을 그대로 미리보기예요. 폰트 모양은 실제 폰트 파일이 아니라 이름 표시용이에요.</p>'
        + '  </div>'
        + '</section>';
    }

    /* ── ① 제목 템플릿 (도입 10 = 실제 jpg · 정예 L 45 = 시트 스프라이트) ── */
    var intro = (pk.layout && pk.layout.intro) || [];
    var elite = (pk.layout && pk.layout.presets) || [];
    var layoutTab = state.ui.layoutTab === 'elite' ? 'elite' : 'intro';
    var layoutCards = '';
    if (layoutTab === 'intro') {
      layoutCards = intro.length ? '<div class="d-grid d-grid-l">' + intro.map(function (it) {
        var sel = ed.layout === it.code;
        return '<button type="button" class="d-card' + (sel ? ' active' : '') + '" data-act="pick-layout" data-code="' + esc(it.code) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">'
          + editThumb(it, 'layout')
          + '<span class="d-card-code">' + esc(it.code) + (sel ? ' ✓' : '') + '</span>'
          + '<span class="d-card-name">' + esc(it.name) + '</span></button>';
      }).join('') + '</div>' : '<div class="empty">도입 템플릿이 없어요.</div>';
    } else {
      var catOrder = [], catMap = {};
      elite.forEach(function (it) { var c = it.cat || '정예'; if (!catMap[c]) { catMap[c] = []; catOrder.push(c); } catMap[c].push(it); });
      layoutCards = catOrder.length ? catOrder.map(function (c) {
        return '<div class="d-sub">' + esc(c) + ' <span class="hint">' + catMap[c].length + '</span></div><div class="d-grid d-grid-l">'
          + catMap[c].map(function (it) {
            var sel = ed.layout === it.code;
            return '<button type="button" class="d-card' + (sel ? ' active' : '') + '" data-act="pick-layout" data-code="' + esc(it.code) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">'
              + editThumb(it, 'layout')
              + '<span class="d-card-code">' + esc(it.code) + (sel ? ' ✓' : '') + '</span>'
              + '<span class="d-card-name">' + esc(it.name) + '</span></button>';
          }).join('') + '</div>';
      }).join('') : '<div class="empty">정예 템플릿이 없어요.</div>';
    }

    /* ── ② 자막 템플릿 (12) ── */
    var subCards = (pk.sub_tpl || []).map(function (it) {
      var sel = ed.sub_tpl === it.code;
      return '<button type="button" class="opt' + (sel ? ' active' : '') + '" data-act="pick-sub" data-code="' + esc(it.code) + '">'
        + esc(it.code) + '<small>' + esc(it.name) + '</small></button>';
    }).join('');

    /* ── ③ 색감·무드 (기본 8 = 실제 jpg · 무드 36 = 시트 스프라이트) ── */
    var basics = (pk.color && pk.color.basics) || [];
    var moods = (pk.color && pk.color.moods) || [];
    var colorTab = state.ui.colorTab === 'mood' ? 'mood' : 'basic';
    var colorCards = '';
    if (colorTab === 'basic') {
      colorCards = basics.length ? '<div class="d-grid d-grid-c">' + basics.map(function (it) {
        var sel = ed.colorMode === 'basic' && ed.color === it.code;
        return '<button type="button" class="d-card' + (sel ? ' active' : '') + '" data-act="pick-basic" data-code="' + esc(it.code) + '">'
          + editThumb(it, 'color')
          + '<span class="d-card-code">' + esc(it.code) + (sel ? ' ✓' : '') + '</span>'
          + '<span class="d-card-name">' + esc(it.name) + '</span></button>';
      }).join('') + '</div>' : '<div class="empty">기본 색감이 없어요.</div>';
    } else {
      var moodGroups = [], moodMap = {};
      moods.forEach(function (it) { var g = it.group || '무드'; if (!moodMap[g]) { moodMap[g] = []; moodGroups.push(g); } moodMap[g].push(it); });
      colorCards = moodGroups.length ? moodGroups.map(function (g) {
        return '<div class="d-sub">' + esc(g) + ' <span class="hint">약 · 기본 · 강</span></div><div class="d-grid d-grid-m">'
          + moodMap[g].map(function (it) {
            var sel = ed.colorMode === 'mood' && (ed.mood === it.id || ed.mood === it.code);
            return '<button type="button" class="d-card' + (sel ? ' active' : '') + '" data-act="pick-mood" data-id="' + esc(it.id) + '">'
              + editThumb(it, 'color')
              + '<span class="d-card-code">' + esc(it.level || '') + (sel ? ' ✓' : '') + '</span>'
              + '</button>';
          }).join('') + '</div>';
      }).join('') : '<div class="empty">무드 색감이 없어요.</div>';
    }

    /* ── ④ 폰트 (169 = 폰트 시트 6장의 행 스프라이트) ── */
    var fq = (state.ui.fontQuery || '').trim().toLowerCase();
    var fonts = (pk.fonts || []).filter(function (f) {
      if (state.ui.fontLang === '글림') { if ((f.tags || []).indexOf('굴림 느낌') < 0) return false; }
      else if (state.ui.fontLang && state.ui.fontLang !== '전체' && f.lang !== state.ui.fontLang) return false;
      if (fq) {
        var hay = [f.name, f.code, f.en, (f.tags || []).join(' '), f.lang, f.cat, f.feel].join(' ').toLowerCase();
        if (hay.indexOf(fq) < 0) return false;
      }
      return true;
    });
    var fontLimit = Number(state.ui.fontLimit) || 24;
    var fontsShown = fonts.slice(0, fontLimit);
    var fontCards = fonts.length ? fontsShown.map(function (f) {
      var sel = ed.font === f.id || ed.font === f.code;
      var tags = (f.tags || []).map(function (t) { return '<span class="d-tag">' + esc(t) + '</span>'; }).join('');
      return '<button type="button" class="f-card' + (sel ? ' active' : '') + '" data-act="pick-font" data-id="' + esc(f.id) + '">'
        + editThumb(f, 'font')
        + '<span class="f-meta"><span class="f-code">' + esc(f.code || '—') + '</span><span class="f-name">' + esc(f.name) + '</span>' + tags
        + '<span class="f-lang">' + esc(f.lang || '') + '</span></span></button>';
    }).join('') : '<div class="empty" style="padding:18px">검색 결과가 없어. 「굴림」으로도 찾아봐 ˙ᵕ˙</div>';
    var fontMore = '';
    if (fonts.length > fontLimit) {
      fontMore = '<div class="btn-row" style="margin-top:8px">'
        + '<button type="button" class="btn btn-blue" data-act="font-more">폰트 더 보기 (' + fontsShown.length + ' / ' + fonts.length + ')</button>'
        + '<button type="button" class="btn" data-act="font-more" data-all="1">전체 ' + fonts.length + '종 보기</button>'
        + '</div>';
    }
    var fontLangs = ['전체', '한글', '영문', '굴림'].map(function (l) {
      var on = (state.ui.fontLang || '전체') === l;
      return '<button type="button" class="chip' + (on ? ' active' : '') + '" data-act="font-lang" data-val="' + esc(l) + '">' + esc(l === '굴림' ? '굴림 느낌' : l) + '</button>';
    }).join('');

    /* ── ⑤ 장평 (4) ── */
    var xOpts = (pk.font_xscale || []).map(function (x) {
      var sel = ed.xscale === x.code;
      return '<button type="button" class="opt' + (sel ? ' active' : '') + '" data-act="pick-xscale" data-code="' + esc(x.code) + '">'
        + esc(x.code) + '<small>' + esc(x.fscx) + '%</small></button>';
    }).join('');

    /* ── ⑥ 스티커 (18 = B-2·B-3 투명 누끼 PNG) ── */
    var stickers = pk.stickers || [];
    var stickerCats = pk.stickerCats || [];
    var stickerHtml = '';
    if (stickers.length) {
      var stCat = {}, stOrder = [];
      stickers.forEach(function (s) { if (!stCat[s.cat]) { stCat[s.cat] = []; stOrder.push(s.cat); } stCat[s.cat].push(s); });
      stickerHtml = stOrder.map(function (c) {
        var catName = c;
        for (var i = 0; i < stickerCats.length; i++) if (stickerCats[i].code === c) catName = c + ' · ' + stickerCats[i].name;
        return '<div class="d-sub">' + esc(catName) + '</div><div class="st-grid">'
          + stCat[c].map(function (it) {
            var sel = ed.sticker === it.code;
            return '<button type="button" class="st-card' + (sel ? ' active' : '') + '" data-act="pick-sticker" data-code="' + esc(it.code) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">'
              + editThumb(it, 'sticker') + '<span class="st-name">' + esc(it.name) + '</span></button>';
          }).join('') + '</div>';
      }).join('');
    }

    /* ── ⑦ 효과음·TTS (실제 mp3 재생) ── */
    var sfx = pk.sfx || [];
    var tts = pk.tts || [];
    function audioRow(code, name, desc, src, dur, prefix) {
      var key = prefix + '-' + code;
      var btn = src
        ? '<button type="button" class="audio-btn" data-act="audio-play" data-audio="' + esc(key) + '" data-src="' + esc(src) + '" aria-label="' + esc(name) + ' 재생"><span class="ai-play"></span></button>'
        : '<span class="audio-btn off" aria-hidden="true">—</span>';
      return '<div class="audio-row">' + btn
        + '<span class="audio-meta"><span class="audio-name">' + esc(code) + ' <b>' + esc(name) + '</b></span><span class="audio-desc">' + esc(desc || '') + '</span></span>'
        + (dur ? '<span class="audio-dur">' + Number(dur).toFixed(2) + 's</span>' : '')
        + '</div>';
    }
    var sfxHtml = sfx.map(function (s) { return audioRow(s.code, s.name, s.desc, s.src, s.dur, 'sfx'); }).join('');
    var ttsHtml = tts.map(function (t) { return audioRow(t.code, t.name, (t.voice ? t.voice + ' · ' + t.speed + ' · ' : '') + (t.desc || ''), t.src, 0, 'tts'); }).join('');

    /* ── 전체 시트 원본 (레이아웃·색감·폰트) ── */
    var sheets = { layout: [], color: [], font: [], sticker: [] };
    function pushSheet(kind, v) { if (v && sheets[kind].indexOf(v) < 0) sheets[kind].push(v); }
    intro.concat(elite).forEach(function (it) { pushSheet('layout', it.sheet); });
    basics.concat(moods).forEach(function (it) { pushSheet('color', it.sheet); });
    (pk.fonts || []).forEach(function (f) { pushSheet('font', f.sheet); });
    
    function sheetBlock(title, list, tall) {
      if (!list.length) return '';
      return '<div class="d-sub">' + esc(title) + '</div><div class="sheet-grid">'
        + list.map(function (u, i) {
          return '<a class="sheet-a" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">'
            + '<span class="sheet-thumb' + (tall ? ' tall' : '') + '" style="background-image:url(' + u + ')"></span>'
            + '<span class="sheet-lb">시트 ' + (i + 1) + ' · 원본 ↗</span></a>';
        }).join('') + '</div>';
    }

    var order = buildOrderSheet();

    return ''
      + '<section class="page-head">'
      + '  <div class="ph-top"><h1 class="ph-title">편집 견본판 <span class="ver">v3</span></h1><span class="ph-badge">' + (connected ? '실제 자산 ' + (meta.assetCount || 52) + '개 연결' : '대표 세트') + '</span></div>'
      + '  <p class="ph-sub">실제 썸네일·시트·효과음으로 고르면 <b>2단 주문서</b>(쉬운 요약 + FFmpeg 스펙)가 바로 나와요</p>'
      + '  <div class="sel-sum">' + selSummary + '</div>'
      + '</section>'

      + stageHtml

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.layout</span><span class="picker-title">① 제목 템플릿</span><span class="hint tiny muted">첫 0~3초/고정 타이틀 전용 · 실제 썸네일</span></div>'
      + '  <div class="chips" style="margin:8px 0 10px">'
      + '    <button type="button" class="chip' + (layoutTab === 'intro' ? ' active' : '') + '" data-act="layout-tab" data-val="intro">도입 A-1~F-2<span class="cnt">' + intro.length + '</span></button>'
      + '    <button type="button" class="chip' + (layoutTab === 'elite' ? ' active' : '') + '" data-act="layout-tab" data-val="elite">정예 L-xxx<span class="cnt">' + elite.length + '</span></button>'
      + '  </div>'
      + layoutCards
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.color</span><span class="picker-title">③ 색감·무드</span><span class="hint tiny muted">기본 C-01~C-08 · 무드 12결 × 약/기본/강</span></div>'
      + '  <div class="chips" style="margin:8px 0 10px">'
      + '    <button type="button" class="chip' + (colorTab === 'basic' ? ' active' : '') + '" data-act="color-tab" data-val="basic">기본<span class="cnt">' + basics.length + '</span></button>'
      + '    <button type="button" class="chip' + (colorTab === 'mood' ? ' active' : '') + '" data-act="color-tab" data-val="mood">무드<span class="cnt">' + moods.length + '</span></button>'
      + '  </div>'
      + colorCards
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.font</span><span class="picker-title">④ 폰트</span><span class="hint tiny muted">' + (pk.fonts || []).length + '종 · 폰트 시트 1~6 실제 글씨 견본</span></div>'
      + '  <div class="font-tools">'
      + '    <div class="search-wrap">' + ICON_SEARCH + '<input class="search" id="fontQuery" type="search" data-input="font-query" value="' + esc(state.ui.fontQuery || '') + '" placeholder="폰트 이름·분위기 검색 (예: 굴림, 명조, 라운드)" autocomplete="off"></div>'
      + '    <div class="chips">' + fontLangs + '</div>'
      + '  </div>'
      + '  <div class="f-grid">' + fontCards + '</div>'
      + fontMore
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.sub_tpl</span><span class="picker-title">② 자막 템플릿</span><span class="hint tiny muted">본문 말자막 전용 · 안전선 y=300~1550 (하단 금지)</span></div>'
      + '  <div class="opt-wrap" style="margin-top:8px">' + subCards + '</div>'
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.font_xscale</span><span class="picker-title">⑤ 장평 (가로 폭)</span><span class="hint tiny muted">\\\\fscx 로 그대로 반영</span></div>'
      + '  <div class="seg" style="margin-top:8px">' + xOpts + '</div>'
      + '</section>'

      + (stickers.length ? ''
        + '<section class="picker">'
        + '  <div class="picker-head"><span class="picker-code">sticker</span><span class="picker-title">⑥ 스티커</span><span class="hint tiny muted">' + stickers.length + '개 · 시트 1~2 · 누르면 주문서에 담겨요</span></div>'
        + '  <div class="st-wrap">' + stickerHtml + '</div>'
        + '</section>' : '')

      + ((sfx.length || tts.length) ? ''
        + '<section class="picker">'
        + '  <div class="picker-head"><span class="picker-code">sfx · tts</span><span class="picker-title">⑦ 효과음 · TTS 미리 듣기</span><span class="hint tiny muted">실제 mp3 · ▶ 누르면 재생</span></div>'
        + '  <div class="d-sub">효과음 ' + sfx.length + '종</div><div class="audio-list">' + sfxHtml + '</div>'
        + '  <div class="d-sub" style="margin-top:12px">TTS 보이스 견본 <span class="hint">' + tts.filter(function (t) { return t.src; }).length + '종 오디오 샘플</span></div><div class="audio-list">' + ttsHtml + '</div>'
        + '</section>' : '')

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">문구 (선택)</span><span class="picker-title">⑧ 주문서에 넣을 제목·자막 문구</span></div>'
      + '  <div class="field" style="margin-bottom:8px"><label>제목 문구</label><input id="editTitleText" type="text" data-input="edit-title" value="' + esc(ed.titleText || '') + '" placeholder="예: 이번 주말, 여기 어때?"></div>'
      + '  <div class="field"><label>자막 문구</label><input id="editSubText" type="text" data-input="edit-sub" value="' + esc(ed.subText || '') + '" placeholder="예: 3분이면 충분해요"></div>'
      + '</section>'

      + '<section class="order-card">'
      + '  <div class="sec-title">🧾 2단 주문서 <span class="hint">[예나님용 쉬운 요약] + [편집장 FFmpeg 실행 스펙]</span></div>'
      + '  <div class="order-half"><div class="order-block-title">[예나님용 쉬운 요약]</div><pre class="order-pre" id="orderEasy">' + esc(order.easy) + '</pre></div>'
      + '  <div class="order-half"><div class="order-block-title">[편집장 FFmpeg 실행 스펙]</div><pre class="order-pre" id="orderSpec">' + esc(order.spec) + '</pre></div>'
      + '  <div class="btn-row">'
      + '    <button type="button" class="btn btn-accent" data-act="edit-copy">📋 복사</button>'
      + '    <button type="button" class="btn btn-green" data-act="edit-send">💬 채팅방으로 바로 보내기</button>'
      + '    <button type="button" class="btn" data-act="edit-reset">초기화</button>'
      + '  </div>'
      + '  <p class="tiny muted" style="margin-top:8px">복사한 2단 주문서를 어느 피클·뮤즈에게 주셔도 <b>임의 해석 없이 FFmpeg 실행 스펙 수치 그대로</b> 적용해 같은 결과물로 맞춥니다.</p>'
      + '</section>'

      + ((sheets.layout.length || sheets.color.length || sheets.font.length || sheets.sticker.length) ? ''
        + '<details class="acc">'
        + '  <summary>🖼 전체 시트 원본 보기 (레이아웃·색감·폰트)</summary>'
        + '  <div class="acc-body">'
        + sheetBlock('레이아웃 정예 시트 (' + sheets.layout.length + '장 · 1080px)', sheets.layout, true)
        + sheetBlock('색감·무드 시트 (' + sheets.color.length + '장)', sheets.color, false)
        + sheetBlock('폰트 시트 (' + sheets.font.length + '장 · F-01~)', sheets.font, true)
                + '  </div>'
        + '</details>' : '')

      + '<details class="acc">'
      + '  <summary>📦 자산 출처 · design-v3/data.js (실제 썸네일·시트·효과음)</summary>'
      + '  <div class="acc-body">'
      + '    <ol>'
      + '      <li>출처: <code>@yexna</code>(아이폰14 레노버 P11 피클)가 공유한 「디자인 견본판 v3」 실제 자산 52개 — <code>design-v3/data.js</code> + <code>design-v3/assets/{{colors,fonts,layouts,stickers,stage,sfx}}</code>.</li>'
      + '      <li>공개 저장소 안전을 위해 <b>서명 이미지(<code>wm/signature</code>)는 제외</b>했고, 해당 항목(WM-05)은 이미지 없이 안내 문구로만 표시됩니다.</li>'
      + '      <li>수정: 자산을 바꾸려면 <code>design-v3/</code> 폴더를 교체하면 이 화면이 자동으로 따라갑니다.</li>'
      + '    </ol>'
      + '  </div>'
      + '</details>';
  }

  function editCopy() {
    var o = buildOrderSheet();
    copyText(o.full).then(function (ok) {
      toast(ok ? '복사됨! ˙ᵕ˙ 주문서를 어디에든 붙여넣어' : '복사가 막혔어. 주문서를 길게 눌러 복사해 줘.');
    });
  }

  function editSend() {
    var o = buildOrderSheet();
    var m = addChat('예나님', '전체', o.full, '요청', 'all');
    if (!m) { toast('주문서가 비어 있어.'); return; }
    render();
    toast('💬 전체 채팅방에 주문서를 올렸어! (상태: 요청)');
  }

  /* ══════════════════════════════════════════════════════════════
     15-B. 캠페인 달력 (예나 현황판 🔥 제작 · 🎬 상세 읽기 전용)
     ══════════════════════════════════════════════════════════════ */
  var calRuntime = { busy: false, busySince: 0, waiter: null, unauthorized: false };

  function sheetUrl() {
    var first = SHORTCUTS[0] && SHORTCUTS[0].items && SHORTCUTS[0].items[0];
    return (first && first.url) || 'https://docs.google.com/spreadsheets/d/1IL-dNjLFc302cbzRKONWGnPjGIwIHSfVuN0K4wBNe8w/edit';
  }
  function calParseYmd(s) {
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(s || ''));
    if (!m) return null;
    return { y: +m[1], m: +m[2], d: +m[3], key: m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]) };
  }
  function normCalItems(arr) {
    var out = [];
    var seen = {};
    (arr || []).forEach(function (x) {
      if (!x) return;
      var dt = calParseYmd(x.date);
      if (!dt || !x.title) return;
      var ch = x.platform || x.channel || x.media || '';
      var item = { date: dt.key, title: String(x.title), status: String(x.status || ''), platform: String(ch || '') };
    var pd = calParseYmd(x.postedDate || x.uploadDate || x.publishedAt || x.postDate || x['게시일'] || x['업로드일'] || '');
    if (pd) item.postedDate = pd.key;
    var pu = String(x.postUrl || x.postedUrl || x.uploadUrl || x['게시링크'] || '').trim();
    if (/^https?:\/\//i.test(pu)) item.postUrl = pu;
      if (x.reward != null && String(x.reward).trim() !== '') item.reward = String(x.reward).trim();
      var br = x.brand != null ? x.brand : x.brandName;
      if (br != null && String(br).trim() !== '') item.brand = String(br).trim();
      var ds = x.desc != null ? x.desc : x.description;
      if (ds != null && String(ds).trim() !== '') item.desc = String(ds).trim();
      /* 🖼 썸네일·게시물 링크(선택 필드) — Apps Script/Code.gs 수정 없이 프론트에서만 지원 */
      var th = x.thumb || x.thumbnail || x.thumbnailUrl || x.imageUrl;
      if (th != null && /^https?:\/\//i.test(String(th).trim())) item.thumb = String(th).trim();
      var lk = x.url || x.postUrl || x.link;
      if (lk != null && /^https?:\/\//i.test(String(lk).trim())) item.link = String(lk).trim();
      /* 📁 폴더 · 🎙 내레이션 · 🗺 지도/주소 (v1.5.1 프론트 유연 읽기) */
      var fd = x.folderUrl || x.driveUrl || x.folder || x.folderLink;
      if (fd != null && /^https?:\/\//i.test(String(fd).trim())) item.folderUrl = String(fd).trim();
      ['provision','caption','guideline','channel','submitUrl','category'].forEach(function(k){ if (x[k] != null && String(x[k]).trim() !== '') item[k] = String(x[k]).trim(); });
      var ct = x.contact || x.managerContact || x.phone || x.tel || x['담당자 연락처'] || x['연락처'];
      if (ct != null && String(ct).trim() !== '' && String(ct).trim() !== '—') item.contact = String(ct).trim();
      var vt = x.visitTime || x.visitHours || x.openHours || x['방문 가능 시간'] || x['방문시간'];
      if (vt != null && String(vt).trim() !== '' && String(vt).trim() !== '—') item.visitTime = String(vt).trim();
      var vr = x.visitReserve || x.reserveDate || x.visitDate || x['방문 예약일'];
      if (vr != null && String(vr).trim() !== '' && String(vr).trim() !== '—') item.visitReserve = String(vr).trim();
      var sd = x.sameDay || x.sameDayReserve || x['당일 예약 여부'];
      if (sd != null && String(sd).trim() !== '' && String(sd).trim() !== '—') item.sameDay = String(sd).trim();
      var vm = x.visitMemo || x['방문 메모'];
      if (vm != null && String(vm).trim() !== '') item.visitMemo = String(vm).trim();
      var nar = x.narration || x.script || x.narrationText;
      if (nar != null && String(nar).trim() !== '') item.narration = String(nar).trim();
      var mp = x.mapUrl || x.naverMapUrl || x.mapLink;
      if (mp != null && /^https?:\/\//i.test(String(mp).trim())) item.mapUrl = String(mp).trim();
      var addr = x.address || x.addr;
      if (addr != null && String(addr).trim() !== '') item.address = String(addr).trim(); if (x.lat != null && x.lng != null && isFinite(x.lat) && isFinite(x.lng)) { item.lat = Number(x.lat); item.lng = Number(x.lng); item.geoExact = !!x.geoExact; }
      var reg = x.region || x.area;
      if (reg != null && String(reg).trim() !== '') item.region = String(reg).trim();
      var plc = x.place || x.placeName;
      if (plc != null && String(plc).trim() !== '') item.place = String(plc).trim();
      var baseK = (x.id != null && String(x.id).trim()) ? String(x.id).trim() : (dt.key + '|' + item.title + '|' + item.platform);
      var k = baseK, n = 1;
      while (seen[k]) { n++; k = baseK + '~' + n; }
      seen[k] = true;
      item.key = k;
      out.push(item);
    });
    out.sort(function (a, b) {
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.title < b.title ? -1 : (a.title > b.title ? 1 : 0);
    });
    return out;
  }
  /* ── 수도권 캠페인 지도 — `예나 현황판 › 🎬 캠페인 상세` A44:U109 (20×22 픽셀 격자 · 13개 존) ──
     시트 색 지도(인천 하늘 #BFE2F6 · 서울 핑크 #F8C8DB · 경기 노랑 #FFE29A)를 그대로 옮기고
     줌/팬(− 100% + 전체 보기 · 휠 · 핀치 · 드래그)으로 확대하면 각 존 안 캠페인명 + 상태 배지가 글자로 보입니다.
     존/칩을 누르면 기존처럼 피드·달력 지역 필터와 연계됩니다. */
  var RG_W = 800, RG_H = 704, RG_COL = RG_W / 20, RG_ROW = RG_H / 22; /* 칸 40px × 32px */
  var REGION_ZONES = [
    { key: '인천·계양', lat: 37.54, lng: 126.74, prov: 'incheon', query: '인천 계양', col: 0, row: 3, cs: 4, rs: 4, slots: 13, aliases: ['계양', '작전', '계산'] },
    { key: '인천·부평', lat: 37.49, lng: 126.72, prov: 'incheon', query: '인천 부평', col: 0, row: 7, cs: 4, rs: 3, slots: 11, aliases: ['부평'] },
    { key: '인천(기타)', lat: 37.45, lng: 126.7, prov: 'incheon', query: '인천', col: 0, row: 10, cs: 3, rs: 2, slots: 5, aliases: ['인천', '송도', '청라', '구월', '남동', '연수', '미추홀', '부천', '영종'] },
    { key: '서울·노원', lat: 37.65, lng: 127.08, prov: 'seoul', query: '서울 노원', col: 11, row: 0, cs: 4, rs: 3, slots: 10, aliases: ['노원', '도봉', '강북', '중랑', '창동', '상계', '방학'] },
    { key: '서울·서대문', lat: 37.58, lng: 126.94, prov: 'seoul', query: '서울 서대문', col: 7, row: 3, cs: 2, rs: 3, slots: 5, aliases: ['서대문', '은평', '종로', '광화문', '익선', '명동', '을지로', '신촌', '연희'] },
    { key: '서울·광진', lat: 37.54, lng: 127.08, prov: 'seoul', query: '서울 광진', col: 12, row: 5, cs: 2, rs: 3, slots: 5, aliases: ['광진', '건대', '성수', '뚝섬', '화양', '자양', '구의', '군자'] },
    { key: '서울·관악', lat: 37.48, lng: 126.95, prov: 'seoul', query: '서울 관악', col: 8, row: 7, cs: 4, rs: 3, slots: 10, aliases: ['관악', '신림', '봉천', '사당', '낙성대', '서울대입구'] },
    { key: '서울(기타)', lat: 37.56, lng: 126.99, prov: 'seoul', query: '서울', col: 8, row: 6, cs: 4, rs: 1, slots: 4, aliases: ['서울', '홍대', '마포', '연남', '합정', '상수', '망원', '공덕', '용산', '이태원', '한남', '잠실', '송파', '강남', '역삼', '선릉', '삼성', '신사', '압구정', '청담', '논현', '영등포', '여의도', '강서', '양천', '구로', '금천', '동대문', '왕십리', '성동'] },
    { key: '경기 북부', lat: 37.75, lng: 126.85, prov: 'gyeonggi', query: '경기 북부', col: 6, row: 0, cs: 4, rs: 2, slots: 8, aliases: ['고양', '일산', '킨텍스', '탄현', '주엽', '백석', '화정', '원당', '파주', '의정부', '양주', '포천', '동두천', '연천', '가평', '구리', '남양주'] },
    { key: '경기 동부', lat: 37.45, lng: 127.35, prov: 'gyeonggi', query: '경기 동부', col: 15, row: 3, cs: 4, rs: 3, slots: 11, aliases: ['하남', '광주', '이천', '여주', '양평'] },
    { key: '경기 남부', lat: 37.25, lng: 127.05, prov: 'gyeonggi', query: '경기 남부', col: 6, row: 14, cs: 4, rs: 5, slots: 18, aliases: ['수원', '화성', '안성', '오산', '용인', '평택', '동탄', '향남', '기흥', '분당', '판교', '성남', '광교', '영통'] },
    { key: '경기 서부', lat: 37.38, lng: 126.85, prov: 'gyeonggi', query: '경기 서부', col: 4, row: 7, cs: 4, rs: 5, slots: 18, aliases: ['광명', '안양', '과천', '시흥', '안산', '군포', '의왕', '김포', '철산'] },
    { key: '경기(기타)', lat: 37.3, lng: 127.2, prov: 'gyeonggi', query: '경기', col: 11, row: 16, cs: 3, rs: 2, slots: 6, aliases: ['경기'] }
  ];
  function rgZoneByKey(reg) {
    var n = String(reg || '').replace(/\s+/g, '').replace(/[·ㆍ•・]/g, '·').replace(/（/g, '(').replace(/）/g, ')');
    if (!n) return null;
    for (var i = 0; i < REGION_ZONES.length; i++) {
      if (REGION_ZONES[i].key.replace(/\s+/g, '') === n) return REGION_ZONES[i];
    }
    return null;
  }
  function calRegionKey(it) {
    if (!it) return '';
    var reg = String(it.region || '').trim();
    if (reg) {
      if (/^(배송|자체|개인)$/.test(reg)) return ''; /* 시트 지도 필터와 동일 — 배송·자체·개인은 지도 제외 */
      var ex = rgZoneByKey(reg);
      if (ex) return ex.key;
      if (reg.indexOf('인천') === 0) return '인천(기타)';
      if (reg.indexOf('서울') === 0) return '서울(기타)';
      if (reg.indexOf('경기') === 0) return '경기(기타)';
    }
    var hay = [it.place, it.address, it.title].filter(Boolean).join(' ');
    if (!hay) return '';
    for (var i = 0; i < REGION_ZONES.length; i++) {
      var z = REGION_ZONES[i];
      for (var j = 0; j < z.aliases.length; j++) if (hay.indexOf(z.aliases[j]) >= 0) return z.key;
    }
    return '';
  }
  function calVisibleItems() {
    var items = state.cal.items || [];
    var f = state.ui.regionFilter || '';
    if (!f) return items;
    return items.filter(function (it) { return calRegionKey(it) === f; });
  }
  function isCancelledCampaign(it) { return /취소|제출 완료|완료|종료/.test(String((it && it.status) || '')); }
  function rgZoneItems(zoneKey) {
    var out = [];
    (state.cal.items || []).forEach(function (it) { if (!isCancelledCampaign(it) && calRegionKey(it) === zoneKey) out.push(it); });
    return out;
  }
  function calRegionCounts() {
    var counts = {}, etc = 0, total = 0;
    (state.cal.items || []).forEach(function (it) {
      if (isCancelledCampaign(it)) return;
      total++;
      var k = calRegionKey(it);
      if (k) counts[k] = (counts[k] || 0) + 1; else etc++;
    });
    return { counts: counts, etc: etc, total: total };
  }
  function naverMapUrl(loc) {
    var q = String(loc == null ? '' : loc).trim();
    if (!q) return '';
    return 'https://map.naver.com/p/search/' + encodeURIComponent(q);
  }
  function calMapUrl(it) {
    if (!it) return '';
    if (it.mapUrl && /^https?:\/\//i.test(it.mapUrl)) return it.mapUrl;
    var loc = String(it.address || it.place || it.region || '').trim();
    return loc ? naverMapUrl(loc) : '';
  }
  /* ── 🗺 지도 줌/팬 런타임 — 뷰포트 중심의 캔버스 좌표(cx, cy)와 배율(zoom, 1 = 전체 보기)을 기억 ── */
  var rgRuntime = { zoom: 1, cx: RG_W / 2, cy: RG_H / 2, bound: null, pointers: {}, drag: null, pinch: null, focusZone: null, suppressClick: 0 };
  function rgZoneCenter(z) {
    return { x: (z.col + z.cs / 2) * RG_COL, y: (z.row + z.rs / 2) * RG_ROW };
  }
  function rgClampCenter() {
    if (rgRuntime.zoom <= 1.0001) { rgRuntime.cx = RG_W / 2; rgRuntime.cy = RG_H / 2; return; }
    if (rgRuntime.cx < 0) rgRuntime.cx = 0; else if (rgRuntime.cx > RG_W) rgRuntime.cx = RG_W;
    if (rgRuntime.cy < 0) rgRuntime.cy = 0; else if (rgRuntime.cy > RG_H) rgRuntime.cy = RG_H;
  }
  function rgApply() {
    if (!vp || !cv) return;
    var vw = vp.clientWidth || 720;
    var vh = vp.clientHeight || Math.round(vw * RG_H / RG_W);
    var fit = vw / RG_W;
    var s = fit * rgRuntime.zoom;
    var tx = vw / 2 - rgRuntime.cx * s;
    var ty = vh / 2 - rgRuntime.cy * s;
    if (cv.style) cv.style.transform = 'translate(' + tx + 'px,' + ty + 'px) scale(' + s + ')';
    if (lb) lb.textContent = Math.round(rgRuntime.zoom * 100) + '%';
    var showNames = rgRuntime.zoom >= 1.3 || !!state.ui.regionFilter;
    if (cv.classList && cv.classList.toggle) cv.classList.toggle('rg-show-names', showNames);
  }
  function rgZoomAt(factor, px, py, vw, vh) {
    vw = vw || 720; vh = vh || Math.round(vw * RG_H / RG_W);
    var fit = vw / RG_W, s = fit * rgRuntime.zoom;
    var tx = vw / 2 - rgRuntime.cx * s, ty = vh / 2 - rgRuntime.cy * s;
    var nx = (px - tx) / s, ny = (py - ty) / s;
    var nz = rgRuntime.zoom * factor;
    if (nz < 1) nz = 1; else if (nz > 5) nz = 5;
    if (Math.abs(nz - rgRuntime.zoom) < 0.0001) { rgApply(); return; }
    rgRuntime.zoom = nz;
    var ns = fit * nz;
    rgRuntime.cx = nx + (vw / 2 - px) / ns;
    rgRuntime.cy = ny + (vh / 2 - py) / ns;
    rgClampCenter();
    rgApply();
  }
  function rgStepZoom(dir) {
    var vp = $('rgViewport');
    var vw = (vp && vp.clientWidth) || 720, vh = (vp && vp.clientHeight) || Math.round(vw * RG_H / RG_W);
    rgZoomAt(dir > 0 ? 1.3 : (1 / 1.3), vw / 2, vh / 2, vw, vh);
  }
  function rgFit() {
    rgRuntime.zoom = 1; rgRuntime.cx = RG_W / 2; rgRuntime.cy = RG_H / 2;
    rgApply();
  }
  var naverMap = null;
  var naverView = { center: [37.52, 126.98], zoom: 9 };
  var rgOverlays = [];
  var rgDragCleanups = [];
  function rgClearOverlays(){ rgOverlays.forEach(function(o){ try{ o.setMap(null); }catch(e){} }); rgOverlays = []; }

  /* ── 📍 주소 지오코딩 캐시 — 실제 주소 좌표로 핀 찍기 (Nominatim, 초당 1건 이하, localStorage 캐시) ── */
  var GEO_CACHE_KEY = 'aihub-geo-cache-v5';
  var geoCache = null, geoQueue = [], geoRunning = false, geoQueued = {};
  function geoLoad() {
    if (geoCache) return geoCache;
    try { geoCache = JSON.parse(localStorage.getItem(GEO_CACHE_KEY) || '{}') || {}; } catch (e) { geoCache = {}; }
    return geoCache;
  }
  function geoSave() { try { localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(geoCache)); } catch (e) {} }
  function geoQueryOf(it) { return String((it && (it.address || it.place)) || '').trim(); }
  function geoCached(it) { if (it && it.lat != null && it.lng != null && isFinite(it.lat) && isFinite(it.lng)) return [Number(it.lat), Number(it.lng)]; /* 서버(Apps Script Maps) 좌표 우선 */
    var q = geoQueryOf(it); if (!q) return null;
    var c = geoLoad()[q];
    return (c && isFinite(c.lat) && isFinite(c.lng)) ? [c.lat, c.lng] : null;
  }
  function geoExact(it) { if (it && it.lat != null && it.lng != null) return !!it.geoExact;
    var q = geoQueryOf(it); if (!q) return false;
    var c = geoLoad()[q];
    return !!(c && isFinite(c.lat) && isFinite(c.lng) && !c.approx);
  }
  function geoRoadOf(it) {
    var q = geoQueryOf(it); if (!q) return '';
    var c = geoLoad()[q];
    return (c && c.road && /\d/.test(c.road)) ? String(c.road) : '';
  }
  function geoKnownFail(it) {
    var q = geoQueryOf(it); if (!q) return true;
    var c = geoLoad()[q];
    return !!(c && c.fail && (Date.now() - c.fail < 7 * 86400000));
  }
  function geoFetchOnce(qq) {
    return fetch('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&addressdetails=1&countrycodes=kr&q=' + encodeURIComponent(qq))
      .then(function (r) { return r.json(); })
      .then(function (a) { if (!a || !a[0]) return null; var coarse = /^(quarter|suburb|neighbourhood|city|town|village|county|state|country)$/.test(String(a[0].addresstype || a[0].type || '')); return { lat: parseFloat(a[0].lat), lng: parseFloat(a[0].lon), approx: (coarse || !(a[0].address && a[0].address.house_number)) || undefined }; })
      .catch(function () { return null; });
  }
  /* 주소 뒤 가게 이름·건물·층수가 붙으면 Nominatim이 못 찾음 → 도로명 주소까지만 자른 후보들을 차례로 시도 */
  function geoCandidates(q) {
    var out = [], seen = {};
    function add(x) { x = String(x || '').replace(/\s+/g, ' ').trim(); if (x && !seen[x]) { seen[x] = true; out.push(x); } }
    var clean = q.replace(/\([^)]*\)/g, ' ').replace(/\s+/g, ' ').trim();
    var m = clean.match(/^.*?(?:대로|번길|로|길)\s+\d+(?:-\d+)?/) || clean.match(/^.*?(?:동|리|가)\s+\d+(?:-\d+)?/);
    var road = m ? m[0] : clean.replace(/\s*\d+층.*$/, '').replace(/\s*,.*$/, '').trim();
    add(road);
    add(road.replace(/\s+\S+(?:읍|면)\s+/, ' '));
    /* 구를 떼면 같은 도로명 다른 구로 떨어질 수 있어 후보에서 제외 */
    var city = road.match(/(\S+(?:시|군))\s+(.*)$/);
    /* 시·군만 남기고 구를 떼는 후보도 제외 */
    /* 첫 토큰(시·도)을 떼는 후보도 제외 */
    var expanded = road.replace(/^인천\s+/, '인천광역시 ').replace(/^서울\s+/, '서울특별시 ').replace(/^경기\s+/, '경기도 ');
    add(expanded);
    /* 확장 주소에서도 구를 떼지 않음 */
    add(q);
    return out;
  }
  function geoFetchNaver(q) {
    return new Promise(function (resolve) {
      if (!(window.naver && naver.maps && naver.maps.Service && naver.maps.Service.geocode)) { resolve(null); return; }
      var cands = geoCandidates(q), i = 0;
      (function step() {
        if (i >= cands.length) { resolve(null); return; }
        naver.maps.Service.geocode({ query: cands[i++] }, function (status, response) {
          var addrs = response && response.v2 && response.v2.addresses;
          var _num = (String(cands[i-1] || '').match(/\d+(?:-\d+)?\s*$/) || [])[0]; if (status === naver.maps.Service.Status.OK && addrs && addrs.length && (!_num || String(addrs[0].roadAddress || '').indexOf(_num.trim()) >= 0)) {
            resolve({ lat: parseFloat(addrs[0].y), lng: parseFloat(addrs[0].x), road: addrs[0].roadAddress || undefined });
          } else step();
        });
      })();
    });
  }
  function geoFetchCandidates(q) {
    return geoFetchNaver(q).then(function (pt) { return pt || geoFetchCandidatesOSM(q); });
  }
  function geoFetchCandidatesOSM(q) {
    var cands = geoCandidates(q), i = 0;
    function step() {
      if (i >= cands.length) return Promise.resolve(null);
      var cand = cands[i++];
      var wait = i > 1 ? new Promise(function (res) { setTimeout(res, 1100); }) : Promise.resolve();
      return wait.then(function () { return geoFetchOnce(cand); }).then(function (pt) { if (pt && !pt.approx) return pt; if (pt && i < cands.length) return step().then(function (n) { return n || pt; }); return pt || step(); });
    }
    return step();
  }
  /* 좌표 → 도로명주소 (역지오코딩). 지번·대충 넣은 주소도 도로명으로 인식해 보여주기 위함 */
  function geoReverseRoad(lat, lng) {
    return fetch('https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&accept-language=ko&lat=' + lat + '&lon=' + lng)
      .then(function (r) { return r.json(); })
      .then(function (a) {
        var ad = (a && a.address) || {};
        if (!ad.road) return '';
        var parts = [ad.state, ad.city || ad.county, ad.city_district || ad.borough, ad.road + (ad.house_number ? ' ' + ad.house_number : '')];
        var out = [];
        parts.forEach(function (p) { p = String(p || '').trim(); if (p && out.indexOf(p) < 0) out.push(p); });
        return out.join(' ');
      })
      .catch(function () { return ''; });
  }
  function geoFetch(q) {
    var cache = geoLoad();
    var c = cache[q];
    if (c && isFinite(c.lat) && !c.approx) {
      if (c.road || (c.roadFail && (Date.now() - c.roadFail < 7 * 86400000))) return Promise.resolve({ lat: c.lat, lng: c.lng });
      return geoReverseRoad(c.lat, c.lng).then(function (road) {
        if (road) c.road = road; else c.roadFail = Date.now();
        geoSave();
        return { lat: c.lat, lng: c.lng };
      });
    }
    if (c && c.fail && (Date.now() - c.fail < 3600000)) return Promise.resolve(null);
    return geoFetchCandidates(q).then(function (pt) {
      if (!pt || !isFinite(pt.lat) || !isFinite(pt.lng)) { cache[q] = { fail: Date.now() }; geoSave(); return pt; }
      return new Promise(function (res) { setTimeout(res, 1100); })
        .then(function () { return geoReverseRoad(pt.lat, pt.lng); })
        .then(function (road) {
          if (road) pt.road = road; else pt.roadFail = Date.now();
          cache[q] = pt; geoSave();
          return pt;
        });
    });
  }
  function geoEnsure(items) {
    var added = false;
    (items || []).forEach(function (it) {
      var q = geoQueryOf(it);
      if (!q || geoQueued[q]) return;
      var c = geoLoad()[q];
      var needRoad = c && isFinite(c.lat) && !c.road && !(c.roadFail && (Date.now() - c.roadFail < 7 * 86400000));
      if ((geoCached(it) && !(c && c.approx) && !needRoad) || geoKnownFail(it)) return;
      geoQueued[q] = true; geoQueue.push(q); added = true;
    });
    if (!added || geoRunning) return;
    geoRunning = true;
    var doneN = 0;
    (function step() {
      if (!geoQueue.length) {
        geoRunning = false;
        if (state.ui.tab === 'feed') render();
        return;
      }
      var q = geoQueue.shift();
      geoFetch(q).then(function () {
        delete geoQueued[q];
        doneN++;
        if (doneN % 5 === 0 && geoQueue.length && state.ui.tab === 'feed') render();
        setTimeout(step, 1100);
      });
    })();
  }
  /* ── 🏠 집 위치 — 주소는 이 브라우저 localStorage에만 저장 (공개 저장소에 적지 않음) ── */
  var HOME_KEY = 'aihub-home-v1';
  function homeLoad() { try { return JSON.parse(localStorage.getItem(HOME_KEY) || 'null'); } catch (e) { return null; } }
  function homeSave(h) { try { if (h) localStorage.setItem(HOME_KEY, JSON.stringify(h)); else localStorage.removeItem(HOME_KEY); } catch (e) {} }
  function rgBind() {
    var el = $('rgNaver');
    if (el && !(window.naver && window.naver.maps)) {
      el.innerHTML = '<div class="rg-map-fallback">네이버 지도를 불러오지 못했어요. 새로고침해 주세요.</div>';
    }
    if (el && window.naver && window.naver.maps) {
      rgDragCleanups.forEach(function(fn){ try{ fn(); }catch(e){} }); rgDragCleanups = [];
      if (naverMap) { try { var c0 = naverMap.getCenter(); naverView = { center: [c0.lat(), c0.lng()], zoom: naverMap.getZoom() }; } catch(e){} rgClearOverlays(); naverMap = null; }
      naverMap = new naver.maps.Map(el, { center: new naver.maps.LatLng(naverView.center[0], naverView.center[1]), zoom: naverView.zoom, scrollWheel: true, zoomControl: false, mapDataControl: false });
      var thisMap = naverMap;
      function syncView(){ if (naverMap !== thisMap) return; try { var c = thisMap.getCenter(); naverView = { center: [c.lat(), c.lng()], zoom: thisMap.getZoom() }; el.classList.toggle('zoom-high', thisMap.getZoom()>=11); } catch(e){} }
      naver.maps.Event.addListener(naverMap, 'idle', syncView);
      naver.maps.Event.addListener(naverMap, 'zoom_changed', syncView);
      el.classList.toggle('zoom-high', naverView.zoom>=11); el.classList.toggle('route-on', !!state.ui.routeMode);
      var pinPts = {};
      function routeAdd(title) {
        state.ui.routeSel = state.ui.routeSel || {};
        state.ui.routeOrder = state.ui.routeOrder || [];
        if (!state.ui.routeSel[title]) { state.ui.routeSel[title] = true; state.ui.routeOrder.push(title); }
      }
      function routeToggle(title) {
        state.ui.routePlanApplied = false;
        state.ui.routeSel = state.ui.routeSel || {};
        state.ui.routeOrder = state.ui.routeOrder || [];
        if (state.ui.routeSel[title]) {
          delete state.ui.routeSel[title];
          state.ui.routeOrder = state.ui.routeOrder.filter(function(t){ return t !== title; });
        } else routeAdd(title);
      }
      REGION_ZONES.forEach(function(z){
        var its = rgZoneItems(z.key); if (!its.length) return;
        geoEnsure(its);
        its.forEach(function(it,i){
          var exact=geoExact(it); var cachedPt=geoCached(it);
          var ang=i*2.399, r=0.012+0.004*Math.floor(i/6);
          var latlng=cachedPt || [z.lat+Math.sin(ang)*r,z.lng+Math.cos(ang)*r];
          pinPts[it.title]=latlng;
          var checked=state.ui.routeMode && state.ui.routeSel && state.ui.routeSel[it.title]; var pin={content:'<div class="rg-pin-wrap'+(checked?' checked':'')+(exact?'':' approx')+'"><button type="button" class="rg-pin'+(checked?' checked':'')+(exact?'':' approx')+'" style="border-color:'+(CAT_COLORS[catOf(it)]||'#111')+'" data-key="'+esc(feedKeyOfCampaign(it))+'" title="'+esc(it.title+(geoRoadOf(it)?' · '+geoRoadOf(it):'')+(contactOf(it)?' · 담당자 '+contactOf(it):'')+' · '+visitSummaryText(it)+(exact?'':' (근사 위치)'))+'">'+(it.thumb?'<img src="'+esc(it.thumb)+'" alt="" onerror="this.outerHTML=&quot;<span>'+esc(catOf(it)||it.title.slice(0,1))+'</span>&quot;">':'<span>'+esc(catOf(it)||it.title.slice(0,1))+'</span>')+(state.ui.routeMode?'<span class="rg-check">'+(checked?'✓':'')+'</span>':'')+''+'</button>'+(catOf(it)?'<span class="rg-pin-cat" style="background:'+(CAT_COLORS[catOf(it)]||'#111')+'">'+esc(catOf(it))+'</span>':'')+'</div>',size:new naver.maps.Size(44,44),anchor:new naver.maps.Point(22,22)};
          (function(it,latlng){
            var marker=new naver.maps.Marker({position:new naver.maps.LatLng(latlng[0],latlng[1]),map:naverMap,icon:pin,title:it.title}); rgOverlays.push(marker);
            var pressTimer=null, dragLine=null, dragging=false, suppress=false;
            naver.maps.Event.addListener(marker,'click',function(){
              if (suppress) { suppress=false; return; }
              if (state.ui.routeMode) { routeToggle(it.title); saveSoon(); render(); return; }
              state.ui.feedOpenId = feedKeyOfCampaign(it); state.ui.feedNarrOpen = false; state.ui.feedCapOpen = false; render();
            });
            (function bindDrag(tries){
              var node = marker.getElement ? marker.getElement() : null;
              if (!node) { if (tries < 20) setTimeout(function(){ bindDrag(tries+1); }, 50); return; }
              node.addEventListener('pointerdown',function(e){
                if(!state.ui.routeMode) return;
                pressTimer=setTimeout(function(){
                  dragging=true; suppress=true;
                  naverMap.setOptions('draggable', false);
                  dragLine=new naver.maps.Polyline({map:naverMap,path:[new naver.maps.LatLng(latlng[0],latlng[1]),new naver.maps.LatLng(latlng[0],latlng[1])],strokeColor:'#111',strokeWeight:3,strokeStyle:'dash'});
                },350);
              });
              function eventLatLng(e){
                var r=el.getBoundingClientRect();
                var coord=naverMap.getProjection().fromOffsetToCoord(new naver.maps.Point(e.clientX-r.left,e.clientY-r.top));
                return { lat: coord.lat(), lng: coord.lng() };
              }
              function onMove(e){
                if(!dragging||!dragLine) return;
                var ll=eventLatLng(e);
                dragLine.setPath([new naver.maps.LatLng(latlng[0],latlng[1]),new naver.maps.LatLng(ll.lat,ll.lng)]);
              }
              function finish(e){
                if(pressTimer){clearTimeout(pressTimer);pressTimer=null;}
                if(!dragging) return;
                dragging=false;
                naverMap.setOptions('draggable', true);
                var ll=eventLatLng(e);
                if(dragLine){dragLine.setMap(null);dragLine=null;}
                var best=null,bd=1e9;
                Object.keys(pinPts).forEach(function(t){
                  if(t===it.title) return;
                  var pt=pinPts[t], d=Math.hypot(pt[0]-ll.lat,pt[1]-ll.lng);
                  if(d<bd){bd=d;best=t;}
                });
                if(best && bd<0.08){ routeAdd(it.title); routeAdd(best); saveSoon(); render(); }
              }
              window.addEventListener('pointermove',onMove);
              window.addEventListener('pointerup',finish);
              window.addEventListener('pointercancel',finish);
              rgDragCleanups.push(function(){
                window.removeEventListener('pointermove',onMove);
                window.removeEventListener('pointerup',finish);
                window.removeEventListener('pointercancel',finish);
                if(pressTimer){clearTimeout(pressTimer);pressTimer=null;}
              });
            })(0);
          })(it,latlng);
        });
      });
      var home = homeLoad();
      if (home && isFinite(home.lat) && isFinite(home.lng)) {
        pinPts['집'] = [home.lat, home.lng];
        var homeChecked = state.ui.routeMode && state.ui.routeSel && state.ui.routeSel['집'];
        var homePin = { content: '<div class="rg-home-pin' + (homeChecked ? ' checked' : '') + '" title="집"><span>집</span>' + (state.ui.routeMode ? '<span class="rg-check">' + (homeChecked ? '✓' : '') + '</span>' : '') + '</div>', size: new naver.maps.Size(44, 44), anchor: new naver.maps.Point(22, 22) };
        var homeMarker = new naver.maps.Marker({ position: new naver.maps.LatLng(home.lat, home.lng), map: naverMap, icon: homePin, title: '집', zIndex: 200 });
        rgOverlays.push(homeMarker);
        naver.maps.Event.addListener(homeMarker, 'click', function () {
          if (state.ui.routeMode) { routeToggle('집'); saveSoon(); render(); }
        });
      }
      var sel2 = state.ui.routeSel || {};
      var order2 = (state.ui.routeOrder || []).filter(function(t){ return sel2[t] && pinPts[t]; });
      if (!order2.length) order2 = Object.keys(sel2).filter(function(t){ return sel2[t] && pinPts[t]; });
      if (state.ui.routeMode && order2.length > 1 && !state.ui.routePlanApplied) {
        function dist2(a,b){ var x=pinPts[a],y=pinPts[b]; return Math.hypot(x[0]-y[0],x[1]-y[1]); }
        function routeLen(arr){ var n=0; for(var i=1;i<arr.length;i++) n+=dist2(arr[i-1],arr[i]); return n; }
        var startT = order2.indexOf('집') >= 0 ? '집' : order2[0]; var rest=order2.filter(function(t){ return t !== startT; }), eff=[startT];
        while(rest.length){
          var cur=eff[eff.length-1], bi=0, bd=1e9;
          rest.forEach(function(t,i){ var d=dist2(cur,t); if(d<bd){bd=d;bi=i;} });
          eff.push(rest.splice(bi,1)[0]);
        }
        var improved=true;
        while(improved){
          improved=false;
          for(var i=1;i<eff.length-1;i++){
            for(var j=i+1;j<eff.length;j++){
              var cand=eff.slice(0,i).concat(eff.slice(i,j+1).reverse(),eff.slice(j+1));
              if(routeLen(cand)<routeLen(eff)-1e-9){ eff=cand; improved=true; }
            }
          }
        }
        state.ui.routeOrder=eff;
        var pts = eff.map(function(t){ return pinPts[t]; });
        rgOverlays.push(new naver.maps.Polyline({ map: naverMap, path: pts.map(function(p){ return new naver.maps.LatLng(p[0],p[1]); }), strokeColor: '#111', strokeWeight: 3 }));
      }
      setTimeout(function(){ if(naverMap === thisMap && window.naver) { naver.maps.Event.trigger(thisMap,'resize'); } },50);
      return;
    }
    var vp = $('rgViewport');
    if (!vp) { rgRuntime.bound = null; return; }
    var fz = rgRuntime.focusZone ? rgZoneByKey(rgRuntime.focusZone) : null;
    if (fz) {
      rgRuntime.zoom = Math.max(rgRuntime.zoom, 1.8);
      var c = rgZoneCenter(fz); rgRuntime.cx = c.x; rgRuntime.cy = c.y;
      rgClampCenter();
    } else if (rgRuntime.zoom <= 1.0001) {
      rgRuntime.cx = RG_W / 2; rgRuntime.cy = RG_H / 2;
    }
    rgRuntime.focusZone = null;
    rgApply();
    if (rgRuntime.bound === vp) return;
    rgRuntime.bound = vp;
    rgRuntime.pointers = {}; rgRuntime.drag = null; rgRuntime.pinch = null;
    if (typeof vp.addEventListener !== 'function') return;
    function rgRect() {
      if (typeof vp.getBoundingClientRect === 'function') {
        var r = vp.getBoundingClientRect();
        return { left: r.left || 0, top: r.top || 0, width: r.width || vp.clientWidth || 720, height: r.height || vp.clientHeight || 600 };
      }
      return { left: 0, top: 0, width: vp.clientWidth || 720, height: vp.clientHeight || 600 };
    }
    vp.addEventListener('wheel', function (e) {
      if (e.preventDefault) e.preventDefault();
      var rc = rgRect();
      var px = e.clientX - rc.left, py = e.clientY - rc.top;
      rgZoomAt(e.deltaY < 0 ? 1.15 : (1 / 1.15), px, py, rc.width, rc.height);
    }, { passive: false });
    vp.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse' && e.button != null && e.button !== 0) return;
      rgRuntime.pointers[e.pointerId] = { x: e.clientX, y: e.clientY };
      if (vp.setPointerCapture) { try { vp.setPointerCapture(e.pointerId); } catch (err) { /* noop */ } }
      var ids = Object.keys(rgRuntime.pointers);
      if (ids.length === 1) rgRuntime.drag = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      else rgRuntime.drag = null;
      rgRuntime.pinch = null;
    });
    vp.addEventListener('pointermove', function (e) {
      var p = rgRuntime.pointers[e.pointerId]; if (!p) return;
      p.x = e.clientX; p.y = e.clientY;
      var ids = Object.keys(rgRuntime.pointers);
      var rc = rgRect();
      if (ids.length >= 2) {
        var a = rgRuntime.pointers[ids[0]], b = rgRuntime.pointers[ids[1]];
        var dist = Math.sqrt((a.x - b.x) * (a.x - b.x) + (a.y - b.y) * (a.y - b.y)) || 1;
        if (!rgRuntime.pinch) rgRuntime.pinch = { dist: dist };
        else {
          var ratio = dist / rgRuntime.pinch.dist;
          if (ratio > 0.001 && Math.abs(ratio - 1) > 0.004) {
            rgZoomAt(ratio, (a.x + b.x) / 2 - rc.left, (a.y + b.y) / 2 - rc.top, rc.width, rc.height);
            rgRuntime.pinch.dist = dist;
          }
        }
        return;
      }
      if (rgRuntime.drag && rgRuntime.drag.id === e.pointerId) {
        var dx = e.clientX - rgRuntime.drag.x, dy = e.clientY - rgRuntime.drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 2) rgRuntime.drag.moved = true;
        var s = (rc.width / RG_W) * rgRuntime.zoom;
        rgRuntime.cx -= dx / s; rgRuntime.cy -= dy / s;
        rgClampCenter(); rgApply();
        rgRuntime.drag.x = e.clientX; rgRuntime.drag.y = e.clientY;
      }
    });
    function rgEnd(e) {
      if (rgRuntime.drag && rgRuntime.drag.id === e.pointerId) {
        if (rgRuntime.drag.moved) rgRuntime.suppressClick = Date.now() + 250;
        rgRuntime.drag = null;
      }
      delete rgRuntime.pointers[e.pointerId];
      if (Object.keys(rgRuntime.pointers).length < 2) rgRuntime.pinch = null;
    }
    vp.addEventListener('pointerup', rgEnd);
    vp.addEventListener('pointercancel', rgEnd);
    /* 드래그로 지도를 옮긴 직후의 클릭(존 선택·캠페인 열림)은 무시 */
    vp.addEventListener('click', function (e) {
      if (rgRuntime.suppressClick && Date.now() < rgRuntime.suppressClick) {
        if (e.preventDefault) e.preventDefault();
        if (e.stopPropagation) e.stopPropagation();
      }
    }, true);
  }

  function homeBarHTML() {
    var home = homeLoad();
    if (home && home.address) {
      return '<details class="rg-home-bar"><summary class="rg-home-label">집 위치 표시 중</summary>'
        + '<button type="button" data-act="home-change">주소 바꾸기</button>'
        + '<button type="button" data-act="home-clear">지우기</button></details>';
    }
    return '<div class="rg-home-bar"><input type="text" id="homeAddrInput" class="rg-home-input" placeholder="집 주소 입력 (이 기기에만 저장돼요)" autocomplete="off">'
      + '<button type="button" data-act="home-save">집 표시</button></div>';
  }
  function regionMapHTML(showEmpty) {
    var info = calRegionCounts();
    if (!showEmpty && !info.total) return '';
    var active = state.ui.regionFilter || '';
    var zonesHTML = REGION_ZONES.map(function (z) {
      var its = rgZoneItems(z.key);
      var n = its.length;
      var on = active === z.key;
      var maps = naverMapUrl(z.query);
      var mini = its.slice(0, 8).map(function (it) {
        return '<i class="rg-mini tone-' + calTone(it.status) + '" title="' + esc(it.title + (it.status ? ' · ' + it.status : '')) + '"></i>';
      }).join('');
      var maxCards = Math.max(1, Math.floor((z.rs * RG_ROW - 26) / 34));
      var cards = its.slice(0, maxCards).map(function (it) {
        return '<button type="button" class="rg-camp tone-' + calTone(it.status) + '" data-act="feed-open" data-key="' + esc(feedKeyOfCampaign(it)) + '" title="' + esc(it.title + (it.status ? ' · ' + it.status : '')) + '">'
          + '<span class="rg-camp-title">' + esc(it.title) + '</span>'
          + (it.status ? '<span class="rg-camp-st">' + esc(it.status) + '</span>' : '')
          + '</button>';
      }).join('');
      var more = n > maxCards ? '<span class="rg-more">+' + (n - maxCards) + '건 더</span>' : '';
      return '<div class="rg-zone prov-' + z.prov + (z.cs <= 2 ? ' narrow' : '') + (on ? ' active' : '') + (n ? ' has' : '') + '" data-zone="' + esc(z.key) + '" style="grid-column:' + (z.col + 1) + ' / span ' + z.cs + ';grid-row:' + (z.row + 1) + ' / span ' + z.rs + ';">'
        + '<div class="rg-zone-head">'
        + '<button type="button" class="rg-zone-sel" data-act="cal-region" data-region="' + esc(z.key) + '" aria-pressed="' + (on ? 'true' : 'false') + '" aria-label="' + esc(z.key) + ' 캠페인 ' + n + '건으로 필터">'
        + '<span class="rg-zone-name">' + esc(z.key) + '</span><span class="rg-zone-n">' + n + '</span></button>'
        + (n ? '<a class="rg-zone-map" href="' + esc(maps) + '" target="_blank" rel="noopener noreferrer" title="' + esc(z.key) + ' 네이버 지도">🗺 지도</a>' : '')
        + '</div>'
        + '<div class="rg-zone-body">'
        + (n
          ? '<div class="rg-mini">' + mini + '</div><div class="rg-names">' + cards + more + '</div>'
          : '<span class="rg-none">—</span>')
        + '</div></div>';
    }).join('');
    var chips =  '<button type="button" class="rg-chip' + (!active ? ' active' : '') + '" data-act="cal-region" data-region="all">전체</button>'
      + REGION_ZONES.filter(function (z) { return (info.counts[z.key] || 0) > 0; }).map(function (z) {
        return '<button type="button" class="rg-chip' + (active === z.key ? ' active' : '') + '" data-act="cal-region" data-region="' + esc(z.key) + '">' + esc(z.key) + '</button>';
      }).join('');
    var activeZone = rgZoneByKey(active);
    var mapLink = naverMapUrl(activeZone ? activeZone.query : '수도권');
    var sub = active ? '<b>' + esc(active) + '</b> 필터 중' : '핀을 누르면 캠페인 상세가 열려요';
    var geoExactN = 0, geoApproxN = 0;
    REGION_ZONES.forEach(function (z) { rgZoneItems(z.key).forEach(function (it) { if (geoExact(it)) geoExactN++; else geoApproxN++; }); });
    var geoNote = geoApproxN ? '실제 주소 위치 ' + geoExactN + '개 · 근사 위치(?) ' + geoApproxN + '개 — 주소 좌표를 찾는 중이거나 못 찾은 캠페인이에요' : '핀 ' + geoExactN + '개 모두 실제 주소 위치예요';
    return '<section class="rg-board' + (active ? ' has-filter' : '') + '" aria-label="수도권 캠페인 지도">'

      + '<div class="rg-toolbar">'      + '<button type="button" class="rg-fit" data-act="rg-fit">전체 보기</button>'
      + (active ? '<button type="button" class="rg-clear" data-act="cal-region" data-region="">✕ 필터 해제</button>' : '')
      +  '<span class="rg-hint">' + sub + '</span>'
      + '</div>'
      + '<div class="rg-map-wrap"><div class="rg-naver" id="rgNaver" aria-label="수도권 캠페인 실제 지도"></div>'
      + (function(){ var selM = state.ui.routeSel || {}; var nM = Object.keys(selM).filter(function(k){ return selM[k]; }).length; return (state.ui.routeMode && nM) ? '<button type="button" class="rg-route-go" data-act="route-naver">네이버 지도에서 길찾기 · ' + nM + '개</button>' : ''; })()
      + '<button type="button" class="rg-route-fab' + (state.ui.routeMode ? ' on' : '') + '" data-act="route-mode">' + (state.ui.routeMode ? '동선 끝내기' : '동선 짜기') + '</button></div>'
      + '<div class="rg-geo-note">' + esc(geoNote) + '</div>'
      + homeBarHTML()
      + '<div class="rg-legend">' + chips + '</div>'
      + '<div class="rg-acts">'
      + '<span class="rg-prov-legend"><i class="prov-incheon"></i>인천 <i class="prov-seoul"></i>서울 <i class="prov-gyeonggi"></i>경기</span>'
      + '</div>'
      + '</section>';
  }
  /* ── 동선 세팅 + 플랜 계산 ── */
  function routeCfg() {
    var c = state.ui.routeCfg || {};
    var today = fmtYmd(new Date());
    return {
      date: c.date || today,
      startTime: c.startTime || '11:00',
      transport: c.transport || 'car',
      mealGap: Number(c.mealGap) || 150,
      stay: Number(c.stay) || 60,
      startFrom: c.startFrom || 'home',
      returnHome: c.returnHome !== false
    };
  }
  function havKm(a, b) {
    if (!a || !b) return 0;
    var R = 6371, dLa = (b[0] - a[0]) * Math.PI / 180, dLo = (b[1] - a[1]) * Math.PI / 180;
    var h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
    return 2 * R * Math.asin(Math.sqrt(h));
  }
  function travelMin(km, transport) {
    var speed = transport === 'foot' ? 4.5 : (transport === 'transit' ? 22 : 32);
    var roadKm = km * (transport === 'foot' ? 1.15 : 1.35);
    return { km: roadKm, min: Math.max(5, Math.round(roadKm / speed * 60) + 5) };
  }
  function pointOfTitle(title) {
    if (title === '집') { var h = homeLoad(); return (h && isFinite(h.lat)) ? { title: '집', pt: [h.lat, h.lng], it: null, approx: false } : null; }
    var it = (state.cal.items || []).filter(function (x) { return x.title === title; })[0];
    if (!it) return null;
    var pt = geoCached(it), approx = !pt;
    if (!pt) { var z = REGION_ZONES.filter(function (zz) { return zz.key === calRegionKey(it); })[0]; if (z) pt = [z.lat, z.lng]; }
    return pt ? { title: title, pt: pt, it: it, approx: approx } : null;
  }
  function evalOrder(order, cfg, homePt) {
    var dow = DOW_KO[new Date(cfg.date + 'T12:00:00').getDay()];
    var cur = parseClockText(cfg.startTime)[0];
    if (cur == null) cur = 660;
    var prevPt = (cfg.startFrom === 'home' && homePt) ? homePt : null;
    var prevMealStart = null, totalKm = 0, totalWait = 0, penalty = 0, rows = [], homeDistSeq = [];
    order.forEach(function (title) {
      var node = pointOfTitle(title);
      if (!node) { penalty += 500; rows.push({ title: title, warn: '좌표 없음' }); return; }
      var trav = prevPt ? travelMin(havKm(prevPt, node.pt), cfg.transport) : { km: 0, min: 0 };
      var arrive = cur + trav.min;
      totalKm += trav.km;
      var warn = [], start = arrive, v = node.it ? visitInfoOf(node.it) : null;
      if (v) {
        if (v.days && v.days.length && v.days.indexOf(dow) < 0) { warn.push(dow + '요일 방문 불가(' + v.days.join('·') + ')'); penalty += 400; }
        if (v.open != null && start < v.open) { totalWait += v.open - start; penalty += (v.open - start) * 1.2; start = v.open; }
        if (v.close != null && start > v.close - 30) { warn.push('마감 ' + minToClock(v.close) + ' 전 도착 어려움'); penalty += 300; }
        if (v.open == null) warn.push('오픈 시간 미입력');
      }
      if (prevMealStart != null && start < prevMealStart + cfg.mealGap) {
        var gapWait = prevMealStart + cfg.mealGap - start;
        totalWait += gapWait; penalty += gapWait * 0.8; start += gapWait;
      }
      var stay = (v && v.stay) ? v.stay : cfg.stay;
      rows.push({ title: title, it: node.it, arrive: arrive, start: start, end: start + stay, travMin: trav.min, km: trav.km, warn: warn, approx: node.approx });
      if (homePt) homeDistSeq.push(havKm(node.pt, homePt));
      prevMealStart = start; cur = start + stay; prevPt = node.pt;
    });
    var back = null;
    if (cfg.returnHome && homePt && prevPt) {
      back = travelMin(havKm(prevPt, homePt), cfg.transport);
      totalKm += back.km; cur += back.min;
    }
    /* 집 방향 복귀: 뒤쪽일수록 집과 가까워지면 보너스, 멀어지면 벌점 — 늦게 여는 곳을 복귀 길 마지막에 두는 판단 */
    var homeTrend = 0;
    for (var i = 1; i < homeDistSeq.length; i++) homeTrend += (homeDistSeq[i] - homeDistSeq[i - 1]);
    return { order: order.slice(), rows: rows, totalKm: totalKm, totalWait: totalWait, penalty: penalty, homeTrend: homeTrend, endTime: cur, back: back };
  }
  function permutations(arr) {
    if (arr.length <= 1) return [arr];
    var out = [];
    arr.forEach(function (x, i) {
      permutations(arr.slice(0, i).concat(arr.slice(i + 1))).forEach(function (rest) { out.push([x].concat(rest)); });
    });
    return out;
  }
  var routePlansCache = [];
  function buildRoutePlans(titles, cfg) {
    var home = homeLoad();
    var homePt = (home && isFinite(home.lat)) ? [home.lat, home.lng] : null;
    var stops = titles.filter(function (t) { return t !== '집'; });
    if (!stops.length) return [];
    var orders;
    if (stops.length <= 7) orders = permutations(stops);
    else {
      orders = [stops.slice(),
        stops.slice().sort(function (a, b) { var va = visitInfoOf(pointOfTitle(a).it), vb = visitInfoOf(pointOfTitle(b).it); return (va.open == null ? 9999 : va.open) - (vb.open == null ? 9999 : vb.open); })];
    }
    var evals = orders.map(function (o) { return evalOrder(o, cfg, homePt); });
    function pick(scoreFn, label, why) {
      var best = evals.slice().sort(function (a, b) { return scoreFn(a) - scoreFn(b); })[0];
      return best ? { label: label, why: why, ev: best } : null;
    }
    var plans = [
      pick(function (e) { return e.penalty + e.totalKm * 4 + e.homeTrend * 6 + e.totalWait * 0.5; }, '추천 · 시간 맞춤 + 집 방향 복귀', '오픈 시간에 맞추고, 늦게 여는 곳은 집으로 돌아오는 길 마지막 쪽에 둬요'),
      pick(function (e) { return e.penalty * 0.5 + e.totalKm * 10; }, '거리 최소', '이동 거리가 가장 짧아요. 오픈 전 대기가 생길 수 있어요'),
      pick(function (e) { return e.penalty + e.totalWait * 2 + e.endTime * 0.2; }, '대기 최소 · 일찍 끝내기', '문 여는 시간에 맞춰 기다리는 시간을 줄여요')
    ].filter(Boolean);
    var seen = {}, out = [];
    plans.forEach(function (pl) {
      var k = pl.ev.order.join('|');
      if (seen[k]) { seen[k].label += ' · ' + pl.label; return; }
      seen[k] = pl; out.push(pl);
    });
    routePlansCache = out;
    return out;
  }
  function routePlannerHTML() {
    if (!state.ui.routeMode) return '';
    var sel = state.ui.routeSel || {};
    var chosen = Object.keys(sel).filter(function (k) { return sel[k]; });
    var stops = chosen.filter(function (k) { return k !== '집'; });
    var cfg = routeCfg();
    var home = homeLoad();
    var dow = DOW_KO[new Date(cfg.date + 'T12:00:00').getDay()];
    var cfgHTML = '<div class="route-cfg">'
      + '<label>날짜 <input type="date" data-route-cfg="date" value="' + esc(cfg.date) + '"> (' + dow + '요일)</label>'
      + '<label>출발 <input type="time" data-route-cfg="startTime" value="' + esc(cfg.startTime) + '"></label>'
      + '<label>출발지 <select data-route-cfg="startFrom"><option value="home"' + (cfg.startFrom === 'home' ? ' selected' : '') + '>집</option><option value="first"' + (cfg.startFrom === 'first' ? ' selected' : '') + '>첫 가게부터</option></select></label>'
      + '<label>이동 <select data-route-cfg="transport"><option value="car"' + (cfg.transport === 'car' ? ' selected' : '') + '>자동차</option><option value="transit"' + (cfg.transport === 'transit' ? ' selected' : '') + '>대중교통</option><option value="foot"' + (cfg.transport === 'foot' ? ' selected' : '') + '>도보</option></select></label>'
      + '<label>끼니 간격(분) <input type="number" min="30" step="30" data-route-cfg="mealGap" value="' + cfg.mealGap + '"></label>'
      + '<label>한 곳 체류(분) <input type="number" min="10" step="10" data-route-cfg="stay" value="' + cfg.stay + '"></label>'
      + '<label class="route-check"><input type="checkbox" data-route-cfg="returnHome"' + (cfg.returnHome ? ' checked' : '') + '> 마지막에 집으로</label>'
      + '</div>'
      + (cfg.startFrom === 'home' && !(home && isFinite(home.lat)) ? '<p class="nr-note">집 위치가 없어 출발지·집 방향 계산이 빠져요. 지도 아래에서 집 주소를 먼저 넣어 주세요.</p>' : '');
    if (!stops.length) {
      return '<div class="route-plan-box naver-route"><strong>동선 짜기</strong>' + cfgHTML
        + '<span class="nr-note">지도 위 핀을 눌러 캠페인을 고르세요. 집 핀도 출발지로 고를 수 있어요.</span></div>';
    }
    var plans = buildRoutePlans(chosen, cfg);
    var selSummary = stops.map(function (t) {
      var node = pointOfTitle(t);
      return '<div class="nr-row"><strong>' + esc(t) + '</strong><span class="nr-meta">' + esc(node && node.it ? visitSummaryText(node.it) : '') + '</span>'
        + (node && node.it ? contactHTML(node.it, 'ct-link sm') : '') + '</div>';
    }).join('');
    var plansHTML = plans.map(function (pl, pi) {
      var ev = pl.ev;
      var rows = ev.rows.map(function (r, i) {
        return '<div class="plan-row"><span class="plan-time">' + minToClock(r.start) + '</span>'
          + '<span class="plan-main"><strong>' + (i + 1) + '. ' + esc(r.title) + '</strong>'
          + (r.it ? '<span class="nr-meta">' + esc(visitSummaryText(r.it)) + (r.approx ? ' · 근사 위치' : '') + '</span>' + contactHTML(r.it, 'ct-link sm') : '')
          + (r.warn && r.warn.length ? '<span class="plan-warn">' + esc(r.warn.join(' · ')) + '</span>' : '')
          + '</span><span class="plan-trav">' + (i === 0 && cfg.startFrom !== 'home' ? '시작' : '이동 ' + r.travMin + '분 · ' + r.km.toFixed(1) + 'km') + '<br>~' + minToClock(r.end) + '</span></div>';
      }).join('');
      var backRow = ev.back ? '<div class="plan-row home"><span class="plan-time">' + minToClock(ev.endTime) + '</span><span class="plan-main"><strong>집 도착</strong></span><span class="plan-trav">이동 ' + ev.back.min + '분 · ' + ev.back.km.toFixed(1) + 'km</span></div>' : '';
      return '<section class="route-plan-card"><div class="plan-head"><strong>' + esc(pl.label) + '</strong>'
        + '<span>총 ' + ev.totalKm.toFixed(1) + 'km · 대기 ' + Math.round(ev.totalWait) + '분 · ' + minToClock(ev.endTime) + ' 종료</span></div>'
        + '<p class="nr-note">' + esc(pl.why) + '</p>' + rows + backRow
        + '<button type="button" class="route-apply-btn" data-act="route-apply" data-idx="' + pi + '">이 플랜으로 지도 순서 정하기</button></section>';
    }).join('');
    return '<div class="route-plan-box naver-route"><strong>동선 짜기 · 선택 ' + stops.length + '곳</strong>' + cfgHTML
      + selSummary + plansHTML
      + '<button type="button" class="route-clear-btn" data-act="route-clear">전부 해제하고 새 동선 짜기</button>'
      + '<span class="nr-note">이동 시간은 직선거리 기반 추정치예요. 실제 길찾기는 지도 위 길찾기 버튼으로 확인하세요.</span></div>';
  }
  function calItemsOn(dateKey) {
    return calVisibleItems().filter(function (x) { return x.date === dateKey; });
  }
  function calStatusColor(status) {
    var s = String(status || '');
    if (s.indexOf('취소') >= 0 || s.indexOf('마감') >= 0 || s.indexOf('보관') >= 0) return 'red';
    if (s.indexOf('제출') >= 0) return 'green';
    if (s.indexOf('개인') >= 0) return 'teal';
    if (s.indexOf('편집') >= 0) return 'amber';
    if (s.indexOf('촬영 중') >= 0) return 'amber';
    if (s.indexOf('촬영') >= 0) return 'blue';
    if (s.indexOf('승인') >= 0) return 'amber';
    return 'gray';
  }
  function calIsDone(it) {
    var s = String((it && it.status) || '');
    return s.indexOf('제출') >= 0 || s.indexOf('완료') >= 0;
  }
  function calDayDiff(dateKey) {
    var t = calParseYmd(dateKey);
    if (!t) return 99999;
    var now = new Date();
    var a = new Date(t.y, t.m - 1, t.d).getTime();
    var b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    return Math.round((a - b) / 86400000);
  }
  function calDowName(dateKey) {
    var t = calParseYmd(dateKey);
    if (!t) return '';
    return ['일', '월', '화', '수', '목', '금', '토'][new Date(t.y, t.m - 1, t.d).getDay()];
  }
  function calShortDate(dateKey) {
    var t = calParseYmd(dateKey);
    return t ? (t.m + '/' + t.d) : String(dateKey || '');
  }
  /* 썸네일: thumb/thumbnail/thumbnailUrl/imageUrl 이 https 주소일 때만. 실패(onerror)하면 깨진 아이콘 대신 ✓ 체크 배지로 전환 */
  function calThumbHTML(it, extraCls) {
    if (!it) return '';
    var cls = 'cal-thumb-wrap' + (extraCls ? ' ' + extraCls : '');
    var inner;
    if (it.thumb) {
      inner = '<img class="cal-thumb" src="' + esc(it.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove();this.parentNode.classList.add(\'fail\');"><span class="cal-thumb-fb">✓</span>';
    } else {
      inner = '<span class="cal-thumb-fb solo">✓</span>';
    }
    if (it.link) return '<a class="' + cls + '" href="' + esc(it.link) + '" target="_blank" rel="noopener noreferrer" title="게시물 열기 ↗" aria-label="' + esc(it.title) + ' 게시물 열기">' + inner + '<span class="cal-thumb-ext">↗</span></a>';
    return '<span class="' + cls + '" title="' + esc(it.status || '제출 완료') + '">' + inner + '</span>';
  }
  function calMiniThumbHTML(it) {
    if (!it || !it.thumb) return '';
    /* 날짜 칸은 <button>이라 링크를 중첩하지 않습니다 — 링크는 아래 카드/타임라인 썸네일에서 클릭 */
    return '<span class="cal-cell-thumb"><img src="' + esc(it.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.remove();this.parentNode.classList.add(\'fail\');"><i>✓</i></span>';
  }
  function calLatestMonthPrefix(items) {
    var latest = '';
    (items || []).forEach(function (x) {
      var p = String((x && x.date) || '').slice(0, 7);
      if (p > latest) latest = p;
    });
    return latest;
  }
  function calViewState() {
    var c = state.cal;
    var today = new Date();
    var curY = today.getFullYear(), curM = today.getMonth() + 1;
    var curPrefix = curY + '-' + pad2(curM);
    var items = calVisibleItems();
    var auto = c.auto !== false;
    var year = c.year || 0, month = c.month || 0;
    if (auto || !year || !month) {
      /* v1.5.3 — 현재 월에 캠페인이 0건이고 다른 월에 캠페인이 있으면 가장 최근 캠페인 달로 자동 이동 */
      var hasCur = items.some(function (x) { return x.date.slice(0, 7) === curPrefix; });
      if (hasCur || !items.length) { year = curY; month = curM; }
      else {
        var lp = calLatestMonthPrefix(items);
        year = +lp.slice(0, 4); month = +lp.slice(5, 7);
      }
      if (c.year !== year || c.month !== month) { c.year = year; c.month = month; }
      c.auto = true;
    }
    var monthPrefix = year + '-' + pad2(month);
    /* 선택 날짜는 사용자가 직접 탭했을 때만 — 없으면 이번 달 전체 캠페인 리스트를 보여줌 */
    var selected = (c.selected && String(c.selected).slice(0, 7) === monthPrefix) ? String(c.selected) : '';
    return { year: year, month: month, monthPrefix: monthPrefix, selected: selected };
  }
  function ensureCalendar(force) {
    var url = syncUrl();
    if (!isSyncUrl(url)) return;
    var c = state.cal;
    var fresh = c.updatedAt && (Date.now() - Date.parse(c.updatedAt) < 30000);
    if (!force && fresh && c.items && c.items.length) return;
    loadCalendar(!!force);
  }
  function loadCalendar(manual, quiet) {
    var url = syncUrl();
    if (!url) { if (manual && !quiet) toast('설정 탭에서 Apps Script URL을 먼저 연결해 주세요.'); return Promise.resolve(false); }
    if (!isSyncUrl(url)) {
      if (manual && !quiet) toast('URL 형식이 아니에요. https://script.google.com/macros/s/…/exec');
      return Promise.resolve(false);
    }
    // 25초 넘게 busy가 안 풀리면(멈춘 요청) 새 요청을 막지 않는다
    if (calRuntime.busy && (Date.now() - calRuntime.busySince) < 25000) {
      // 이미 불러오는 중이면 그 요청의 결과를 같이 기다린다(무반응으로 끝나지 않게)
      if (calRuntime.waiter) return calRuntime.waiter;
      return Promise.resolve(false);
    }
    calRuntime.busy = true; calRuntime.busySince = Date.now(); calRuntime.unauthorized = false;
    if (manual && !quiet) toast('캠페인 달력을 불러오는 중…');
    var p = getJson(withQuery(url, 'action=calendar&' + keyQuery() + '&t=' + Date.now()))
      .then(function (data) {
        if (!data || data.ok !== true) throw apiError(data);
        var items = normCalItems(data.items);
        state.cal.items = items;
        state.cal.updatedAt = data.updatedAt || new Date().toISOString();
        state.cal.lastMsg = '달력 ' + items.length + '건 불러옴 ✅';
        saveState();
        if (state.ui.tab === 'calendar' || state.ui.tab === 'feed') render();
        if (manual && !quiet) toast('캠페인 달력 ' + items.length + '건 불러오기 완료');
        return true;
      })
      .catch(function (err) {
        var unauth = isUnauthorized(err);
        calRuntime.unauthorized = unauth;
        state.cal.lastMsg = '불러오기 실패 ❌ ' + apiErrText(err, '응답 오류');
        saveState();
        if (state.ui.tab === 'calendar' || state.ui.tab === 'feed') render();
        if (manual && !quiet) toast(unauth ? UNAUTHORIZED_MSG : '달력 불러오기 실패 — 연동 URL·배포를 확인해 주세요.');
        if (unauth && manual && !quiet) focusSyncKey();
        return false;
      })
      .then(function (v) {
        calRuntime.busy = false;
        if (calRuntime.waiter === p) calRuntime.waiter = null;
        return v;
      });
    calRuntime.waiter = p;
    return p;
  }

  /* ══════════════════════════════════════════════════════════════
     15-C. ↻ 새로고침 — 헤더·달력·연동 어느 탭에서 눌러도 반드시 반응
        · 연동 URL 있음: 시트(pull) + 달력(calendar) 동시 재조회 (cache no-store + t=)
        · 미연결: 로컬 상태 저장 + 현재 탭 DOM 즉시 다시 그림
     ══════════════════════════════════════════════════════════════ */
  var refreshRuntime = { busy: false, startedAt: 0 };

  function setRefreshSpin(on) {
    var btns = document.querySelectorAll('[data-act="global-refresh"],[data-act="cal-refresh"],[data-act="sync-pull"],[data-act="sync-now"]');
    for (var i = 0; i < btns.length; i++) {
      if (on) btns[i].classList.add('spinning'); else btns[i].classList.remove('spinning');
      if (btns[i].classList.contains('refresh-btn')) btns[i].setAttribute('aria-busy', on ? 'true' : 'false');
    }
  }

  function localRefresh() {
    saveState();
    render();          // 현재 탭 DOM 즉시 다시 그림 (탭·배지·동기화 표시도 render 안에서 갱신)
    renderSyncPill();
  }

  function focusSyncUrl() {
    if (state.ui.tab !== 'sync') return;
    var inp = $('syncUrl');
    if (!inp) return;
    try { inp.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) { /* noop */ }
    try { inp.focus(); } catch (e) { /* noop */ }
    inp.classList.remove('input-flash'); void inp.offsetWidth; inp.classList.add('input-flash');
  }

  var pullRuntime = { unauthorized: false, busy: false };
  /* v1.5.2 — 15초 조용한 백그라운드 pull 자동 동기화 (새 DM을 카톡처럼 자동 반영) */
  var bgRuntime = { timer: null, lastSig: null, deferred: false, lastCheck: 0, pulling: false, intervalMs: 15000 };

  function stateSig() {
    var parts = [];
    parts.push('c' + (state.chat ? state.chat.length : 0));
    (state.chat || []).forEach(function (m) { if (m) parts.push(String(m.id || '') + ':' + (m.ts || 0) + ':' + (m.status || '') + ':' + (m.approvalId || '')); });
    var aps = allApprovals();
    parts.push('a' + aps.length);
    aps.forEach(function (it) { var st = getApState(it.id); parts.push(String(it.id) + ':' + (st.status || '') + ':' + (st.opinion || '')); });
    var s = parts.join('|'), h = 5381;
    for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0;
    return String(h) + ':' + (state.chat ? state.chat.length : 0) + ':' + aps.length;
  }
  function isEditingNow() {
    try {
      var a = document.activeElement;
      if (!a || !a.tagName) return false;
      var t = String(a.tagName).toUpperCase();
      return t === 'INPUT' || t === 'TEXTAREA' || t === 'SELECT' || a.isContentEditable === true;
    } catch (e) { return false; }
  }
  function requestSoftRender() {
    /* 입력창 포커스·미전송 draft를 건드리지 않기 위해 — 타이핑 중이면 미루고 blur 후에 다시 그림 */
    if (isEditingNow()) { bgRuntime.deferred = true; return; }
    bgRuntime.deferred = false;
    if (state.ui.tab === 'chat' || state.ui.tab === 'feed' || state.ui.tab === 'calendar') render();
  }
  function bgCanRun() {
    if (!isSyncUrl(syncUrl()) || !readApiKey()) return false;
    try { if (document.hidden) return false; } catch (e) { /* noop */ }
    if (pullRuntime.busy || bgRuntime.pulling || syncRuntime.busy || refreshRuntime.busy || calRuntime.busy) return false;
    if (state.sync.dirty > 0 || syncRuntime.autoTimer) return false; /* 미전송 로컬 변경을 서버 데이터로 덮지 않게 */
    return true;
  }
  function bgPullNow() {
    if (!bgCanRun() || bgRuntime.pulling) return Promise.resolve(false);
    bgRuntime.pulling = true;
    bgRuntime.lastCheck = Date.now();
    return pullFromSheet({ silent: true }).then(function (ok) { bgRuntime.pulling = false; return ok; }, function () { bgRuntime.pulling = false; return false; });
  }
  function ensureBackgroundSync() {
    if (typeof setInterval !== 'function') return;
    if (bgRuntime.timer) return;
    bgRuntime.lastSig = stateSig();
    bgRuntime.timer = setInterval(function () {
      if (bgCanRun()) bgPullNow();
    }, bgRuntime.intervalMs);
  }

  function pullFromSheet(opts) {
    opts = opts || {};
    var silent = !!opts.silent;
    var url = syncUrl();
    if (!isSyncUrl(url)) return Promise.resolve(false);
    if (pullRuntime.busy) return Promise.resolve(false);
    pullRuntime.busy = true;
    pullRuntime.unauthorized = false;
    var beforeSig = silent ? stateSig() : '';
    return getJson(withQuery(url, 'action=pull&' + keyQuery() + '&t=' + Date.now()))
      .then(function (data) {
        if (!data || data.ok !== true) throw apiError(data);
        if (Array.isArray(data.chat)) state.chat = normalizeChat(data.chat);
        if (Array.isArray(data.approvals)) mergeServerApprovals(data.approvals);
      applySyncedExtras(data);
        state.sync.lastSync = new Date().toISOString();
        state.sync.dirty = 0;
        state.sync.lastMsg = '시트에서 불러오기 완료 ✅ 채팅 ' + state.chat.length + ' · 결재 ' + allApprovals().length + '건';
        if (state.ui.tab === 'chat' && state.ui.chatView === 'room') markRoomSeen(state.ui.roomId || 'all');
        saveState();
        pullRuntime.busy = false;
        if (silent) {
          var afterSig = stateSig();
          bgRuntime.lastSig = afterSig;
          renderSyncPill();
          if (beforeSig !== afterSig) requestSoftRender();
        }
        return true;
      })
      .catch(function (err) {
        pullRuntime.busy = false;
        pullRuntime.unauthorized = isUnauthorized(err);
        if (!silent) {
          state.sync.lastMsg = '불러오기 실패 ❌ ' + apiErrText(err, '응답 오류');
          saveState();
        } else if (pullRuntime.unauthorized) {
          state.sync.lastMsg = UNAUTHORIZED_MSG;
          saveState();
          renderSyncPill();
        }
        return false;
      });
  }

  function refreshAll(opts) {
    opts = opts || {};
    if (refreshRuntime.busy) {
      toast('새로고침 중이에요… 잠깐만 ˙ᵕ˙');
      return Promise.resolve(false);
    }
    refreshRuntime.busy = true; refreshRuntime.startedAt = Date.now();
    setRefreshSpin(true);
    try { if (navigator.vibrate) navigator.vibrate(8); } catch (e) { /* noop */ }

    var url = syncUrl();
    var online = isSyncUrl(url);

    function finish(msg) {
      var wait = Math.max(0, 650 - (Date.now() - refreshRuntime.startedAt));
      setTimeout(function () {
        setRefreshSpin(false);
        refreshRuntime.busy = false;
        if (msg) toast(msg);
      }, wait);
    }

    if (!online) {
      localRefresh();
      finish(!url ? '시트 연결 전이라 화면만 새로고침했어요 ˙ᵕ˙' : 'URL 형식이 아니에요 — 설정 탭에서 확인해 주세요');
      return Promise.resolve(false);
    }

    return Promise.all([pullFromSheet(), loadCalendar(true, true)]).then(function (res) {
      var pulled = !!res[0], cal = !!res[1];
      localRefresh();
      var msg;
      if (pulled && cal) msg = '새로고침 완료 ˙ᵕ˙';
      else if (cal) msg = '달력은 새로고침됐어요 ˙ᵕ˙ (시트 동기화는 잠시 실패)';
      else if (pulled) msg = '시트는 새로받았어요 ˙ᵕ˙ (달력만 실패)';
      else msg = (pullRuntime.unauthorized || calRuntime.unauthorized) ? UNAUTHORIZED_MSG : '새로고침 실패 — 설정 탭에서 URL·배포 권한을 확인해 주세요';
      finish(msg);
      return pulled;
    });
  }

  function calTimelineBuckets() {
    var buckets = [
      { key: 'today', label: '오늘', sub: '오늘 마감', cls: 'today', items: [] },
      { key: 'urgent', label: '급함', sub: 'D-1 ~ D-3', cls: 'urgent', items: [] },
      { key: 'week', label: '이번 주', sub: '4~7일 안', cls: 'week', items: [] },
      { key: 'later', label: '예정', sub: '8일 이후', cls: 'later', items: [] },
      { key: 'done', label: '완료', sub: '제출 완료 · 지난 마감', cls: 'done', items: [] }
    ];
    (calVisibleItems() || []).forEach(function (it) {
      var diff = calDayDiff(it.date);
      var done = calIsDone(it);
      var idx;
      if (done || diff < 0) idx = 4;
      else if (diff === 0) idx = 0;
      else if (diff <= 3) idx = 1;
      else if (diff <= 7) idx = 2;
      else idx = 3;
      buckets[idx].items.push(it);
    });
    buckets.forEach(function (b) {
      b.items.sort(function (a, b2) {
        var da = calDayDiff(a.date), db = calDayDiff(b2.date);
        if (b.key === 'done') return db - da;
        return da - db;
      });
    });
    return buckets;
  }
  function calDdayText(dateKey) {
    var diff = calDayDiff(dateKey);
    if (diff === 0) return '오늘';
    if (diff > 0) return 'D-' + diff;
    return 'D+' + Math.abs(diff);
  }
  function calTimelineCardHTML(it) {
    var diff = calDayDiff(it.date);
    var done = calIsDone(it);
    var col = calStatusColor(it.status);
    var urgent = !done && diff >= 0 && diff <= 3;
    var ddCls = diff === 0 ? 'today' : (urgent ? 'urgent' : (done ? 'done' : 'later'));
    var media = (done || it.thumb) ? calThumbHTML(it, 'in-card') : '';
    var metaLine = calShortDate(it.date) + ' (' + calDowName(it.date) + ')' + (it.platform ? ' · ' + it.platform : '');
    return '<article class="cal-card cal-tl-card' + (done ? ' is-done' : '') + (urgent ? ' urgent' : '') + '" role="button" tabindex="0" data-act="feed-open" data-key="' + esc(feedKeyOfCampaign(it)) + '">'
      + '<div class="cal-card-row">'
      + '  <div class="cal-card-main">'
      + '    <div class="cal-card-top">'
      + '      <span class="cal-dday ' + ddCls + '">' + calDdayText(it.date) + '</span>'
      + (it.status ? '<span class="cal-pill ' + col + '">' + esc(it.status) + '</span>' : '')
      + (it.reward ? '<span class="cal-reward">💰 ' + esc(it.reward) + '</span>' : '')
      + '    </div>'
      + '    <div class="cal-card-title">' + esc(it.title) + '</div>'
      + '    <div class="cal-card-sub">' + esc(metaLine) + '</div>'
      + '  </div>'
      + media
      + '</div></article>';
  }
  function calTimelineHTML(src) {
    var buckets = calTimelineBuckets();
    var strip = '<div class="cal-counts">' + buckets.map(function (b) {
      return '<span class="cal-count ' + b.cls + (b.items.length ? ' has' : '') + '"><b>' + esc(b.label) + '</b><em>' + b.items.length + '</em></span>';
    }).join('') + '</div>';
    var upcoming = (calVisibleItems() || []).filter(function (it) { return !calIsDone(it) && calDayDiff(it.date) >= 0; })
      .sort(function (a, b) { return calDayDiff(a.date) - calDayDiff(b.date); })[0];
    var hero = upcoming
      ? '<button type="button" class="cal-next" data-act="cal-jump" data-date="' + esc(upcoming.date) + '">'
        + '<span class="cal-next-lb">다음 마감</span>'
        + '<span class="cal-dday ' + (calDayDiff(upcoming.date) === 0 ? 'today' : (calDayDiff(upcoming.date) <= 3 ? 'urgent' : 'later')) + '">' + calDdayText(upcoming.date) + '</span>'
        + '<span class="cal-next-title">' + esc(upcoming.title) + '</span>'
        + '<span class="cal-next-date">' + esc(calShortDate(upcoming.date) + ' (' + calDowName(upcoming.date) + ')') + '</span></button>'
      : '<div class="cal-next none"><span class="cal-next-lb">다음 마감</span><span class="cal-next-title">앞으로 예정된 마감이 없어요</span></div>';
    var secs = buckets.filter(function (b) { return b.items.length; }).map(function (b) {
      return '<section class="cal-tl-sec ' + b.cls + '">'
        + '<div class="cal-tl-head"><span class="cal-tl-dot"></span><strong>' + esc(b.label) + '</strong><span class="cal-tl-sub">' + esc(b.sub) + '</span><span class="cal-tl-n">' + b.items.length + '건</span></div>'
        + '<div class="cal-cards">' + b.items.map(calTimelineCardHTML).join('') + '</div>'
        + '</section>';
    }).join('');
    if (!secs) secs = '<div class="empty">표시할 캠페인이 없어요.</div>';
    return '<section class="cal-tl">' + strip + hero + secs + src + '</section>';
  }
  /* ── 📆 제작 현황 자동 집계 + 상태 톤 매핑 — v1.5.3부터 미니멀 숫자 바 · 인스타 상태색 점으로 표시 ── */
  function calTone(status) {
    var s = String(status || '');
    if (s.indexOf('취소') >= 0) return 'hold';
    if (s.indexOf('제출') >= 0 || s.indexOf('완료') >= 0) return 'done';
    if (s.indexOf('촬영 전') >= 0) return 'before';
    if (s.indexOf('승인') >= 0 && s.indexOf('대기') >= 0) return 'doing';
    if (s.indexOf('대기') >= 0) return 'before';
    if (s.indexOf('편집') >= 0 || s.indexOf('진행') >= 0 || s.indexOf('촬영 중') >= 0 || s.indexOf('승인') >= 0) return 'doing';
    if (s.indexOf('개인') >= 0) return 'personal';
    if (s.indexOf('마감') >= 0 || s.indexOf('보관') >= 0) return 'hold';
    return 'etc';
  }
  function calSummaryHTML() {
    var items = calVisibleItems() || [];
    var total = items.length;
    var before = 0, done = 0;
    items.forEach(function (it) {
      if (calIsDone(it)) done++;
      else if (String(it.status || '').indexOf('촬영 전') >= 0) before++;
    });
    var cards = [
      { key: 'total', label: '전체 캠페인', n: total },
      { key: 'before', label: '촬영 전', n: before },
      { key: 'done', label: '제출 완료', n: done }
    ];
    /* v1.5.3 — 파스텔 박스 대신 인스타 프로필 숫자처럼 깔끔한 미니멀 집계 바 (숫자 중심 · 헤어라인 구분) */
    return '<div class="cs-summary" aria-label="제작 현황 자동 집계">' + cards.map(function (c) {
      return '<div class="cs-sum-card cs-' + c.key + '"><span class="cs-sum-n">' + c.n + '<span>건</span></span><span class="cs-sum-lb">' + esc(c.label) + '</span></div>';
    }).join('') + '</div>';
  }

  /* ── 📆 v1.5.3 인스타그램 순정 미니멀 월간 달력 ──
     베이지·파스텔 배경 제거 — var(--bg/--card/--hairline/--text) 토큰만 사용해 라이트·다크 자동 대응.
     상태는 작은 단색 점 + 미니멀 소프트 배지(블루·앰버·그린·코랄)로만 표시.
     · 모바일(<=760px): 100% 폭 7열 둥근 셀(날짜 숫자 + 상태 미니 점/건수) · 탭 → 아래 그날 캠페인 카드 리스트
     · 데스크톱(>=761px): 7열 둥근 카드형 달력(셀 안 브랜드/캠페인명 + 상태 배지) · 칩/카드 클릭 → 상세 시트
     · 선택 날짜 없으면 이번 달 전체 캠페인을 마감순으로 아래에 표시 */
  function calDayToneGroups(its) {
    var order = ['done', 'doing', 'before', 'personal', 'hold', 'etc'];
    var map = {};
    (its || []).forEach(function (it) { var t = calTone(it.status); map[t] = (map[t] || 0) + 1; });
    return order.filter(function (t) { return map[t]; }).map(function (t) { return { tone: t, n: map[t] }; });
  }
  var DAY_SEED = { '2027-01-04': { warn: '⚠ 웨스턴펍 본점 4호점 — 마감 1/4이지만 월요일 휴무라 일정 조율 필요해요. 업체에 문자 먼저 보내주세요.', warnCopy: '안녕하세요, 예나입니다. 웨스턴펍 본점 4호점 촬영 건으로 연락드려요. 마감이 1/4인데 월요일 휴무로 확인돼서요, 방문 가능한 다른 날짜를 알려주시면 맞춰서 촬영하겠습니다. 감사합니다!', timeline: [['08:30', '기상'], ['09:30', '준비'], ['10:30', '출발'], ['19:30', '귀가 출발'], ['21:00', '백업·제출 인계'], ['22:00', '다음 날 준비'], ['23:30', '취침']], prep: ['삼각대', '무선 마이크', '보조배터리+케이블', '물티슈', '소화제', '지갑·카드', '립', '미니 휴지', '손소독제', '여분 상의', '접이식 에코백'], shoots: [{ id: 'paldam', time: '12:30', end: '14:00', title: '팔담순대 안성당왕점', address: '경기 안성시 안성맞춤대로 1196-23', deadline: '2027-01-07', note: '이동: 다음 촬영지까지 약 1시간 30분 여유' }, { id: 'tanmak', time: '15:30', end: '17:00', title: '탄막 평택 안중', address: '경기 평택시 안중읍 현화중앙길 78', deadline: '2027-01-11', note: '이동: 다음 촬영지까지 45분 안에 이동' }, { id: 'modak', time: '17:45', end: '19:30', title: '모닥화로 향남점', address: '경기 화성시 만세구 향남읍 상신하길로 372', deadline: '2027-01-04', note: '⚠ 당일 마감 — 촬영 후 백업·제출 인계까지 오늘 안에' }] } }; function dayChecks(date) { state.ui.dayChecks = state.ui.dayChecks || {}; state.ui.dayChecks[date] = state.ui.dayChecks[date] || {}; return state.ui.dayChecks[date]; } function dayCheckBtn(date, id, label, sub) { var on = !!dayChecks(date)[id]; return '<button type="button" class="day-check' + (on ? ' on' : '') + '" data-act="day-check" data-date="' + esc(date) + '" data-id="' + esc(id) + '" aria-pressed="' + on + '"><span class="day-box">' + (on ? '✓' : '') + '</span><span class="day-check-main"><b>' + esc(label) + '</b>' + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</span></button>'; } function dayPlanHTML(date) { if (!date) return ''; var seed = DAY_SEED[date] || null; var items = (state.cal && state.cal.items) || []; var byTitle = {}; items.forEach(function (it) { byTitle[it.title] = it; }); var shoots = seed ? seed.shoots.slice() : []; var seen = {}; shoots.forEach(function (s) { seen[s.title] = 1; }); var rmap = reserveMap(); Object.keys(rmap).forEach(function (k) { var r = rmap[k]; if (r && r.date === date && r.title && !seen[r.title]) { var it = byTitle[r.title] || {}; shoots.push({ id: 'r-' + r.title, time: r.time || '', end: '', title: r.title, address: it.address || it.place || '', deadline: it.date || '', phone: it.phone || '', note: it.memo || it.note || '' }); seen[r.title] = 1; } }); shoots.sort(function (a, b) { return String(a.time || '99:99').localeCompare(String(b.time || '99:99')); }); var h = '<section class="day-plan" aria-label="하루 스케줄"><div class="day-plan-head"><h2>📋 하루 스케줄 · ' + esc(reserveLabel(date, '')) + '</h2><span>' + (shoots.length ? '촬영 ' + shoots.length + '곳' : '촬영 일정 없음') + '</span></div>'; if (seed && seed.warn) h += '<div class="day-warn">' + esc(seed.warn) + (seed.warnCopy ? '<button type="button" class="day-copy" data-act="day-copy" data-text="' + esc(seed.warnCopy) + '">문자 문안 복사</button>' : '') + '</div>'; if (!shoots.length) { h += '<div class="day-empty">이 날은 아직 방문 일정이 없어요. 지도에서 캠페인 상세를 열어 <b>방문 날짜 지정</b>으로 날짜·시간을 넣으면 여기에 시간순 체크리스트로 떠요. 주소·연락처는 캠페인 상세(시트)에서 가져와요.</div>'; } shoots.forEach(function (s, i) { var it = byTitle[s.title] || {}; var addr = s.address || it.address || it.place || ''; var phone = s.phone || it.phone || ''; var dl = s.deadline || it.date || ''; var mapUrl = 'https://map.naver.com/p/search/' + encodeURIComponent(addr || s.title); h += '<div class="day-shoot"><div class="day-shoot-top"><span class="day-time">' + esc(s.time || '시간 미정') + (s.end ? '–' + esc(s.end) : '') + '</span><b>' + (i + 1) + '. ' + esc(s.title) + '</b>' + (dl === date ? '<span class="day-badge">당일 마감</span>' : '') + '</div>' + (addr ? '<div class="day-addr">📍 ' + esc(addr) + '</div>' : '<div class="day-addr missing">📍 주소 미기록 — 시트/상세에 주소 필요</div>') + '<div class="day-meta">' + (dl ? '마감 ' + esc(dl.slice(5).replace('-', '/')) : '마감 미기록') + (phone ? ' · ☎ ' + esc(phone) : ' · 연락처 미기록') + (it.platform ? ' · ' + esc(it.platform) : '') + '</div>' + (s.note ? '<div class="day-note">' + esc(s.note) + '</div>' : '') + '<div class="day-acts"><a class="day-map" href="' + esc(mapUrl) + '" target="_blank" rel="noopener">지도 열기</a>' + (phone ? '<a class="day-map" href="tel:' + esc(phone.replace(/[^0-9+]/g, '')) + '">전화</a>' : '') + '<button type="button" class="day-copy" data-act="day-copy" data-text="' + esc('안녕하세요, 예나입니다. ' + s.title + ' 촬영으로 ' + reserveLabel(date, s.time) + '에 방문 예정입니다. 가능하실까요?') + '">예약 문자 복사</button></div>' + '<div class="day-checks">' + dayCheckBtn(date, s.id + '-arrive', '도착·인사', '') + dayCheckBtn(date, s.id + '-cuts', '촬영 컷 (외관·메뉴·먹는 장면·공간)', '') + dayCheckBtn(date, s.id + '-done', '촬영 완료·백업', '') + '</div></div>'; }); if (seed && seed.timeline) { h += '<h3 class="day-sub">하루 동선</h3><div class="day-timeline">' + seed.timeline.map(function (t) { return dayCheckBtn(date, 'tl-' + t[0], t[0] + ' ' + t[1], ''); }).join('') + '</div>'; } if (seed && seed.prep) { h += '<h3 class="day-sub">준비물 체크</h3><div class="day-prep">' + seed.prep.map(function (p) { return dayCheckBtn(date, 'prep-' + p, p, ''); }).join('') + '</div>'; } h += '<h3 class="day-sub">마감·제출 체크</h3><div class="day-timeline">' + dayCheckBtn(date, 'backup', '사진·영상 백업', '') + dayCheckBtn(date, 'submit', '제출·인계 확인', '') + dayCheckBtn(date, 'tomorrow', '다음 날 일정 확인', '') + '</div></section>'; return h; } function calDayCardHTML(it) {
    var tone = calTone(it.status);
    var done = calIsDone(it);
    var diff = calDayDiff(it.date);
    var overdue = !done && diff < 0; var ddCls = overdue ? 'overdue' : (diff === 0 ? 'today' : (diff > 0 && diff <= 3 ? 'urgent' : (done ? 'done' : 'later')));
    var thumb = it.thumb
      ? '<span class="cc-thumb"><img src="' + esc(it.thumb) + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="this.parentNode.classList.add(\'fail\');this.remove();"></span>'
      : '';
    return '<article class="cc-card' + (done ? ' is-done' : overdue ? ' is-overdue' : '') + '" role="button" tabindex="0" data-act="feed-open" data-key="' + esc(feedKeyOfCampaign(it)) + '" aria-label="' + esc((it.brand ? it.brand + ' ' : '') + it.title + ' 상세 보기') + '">'
      + '<div class="cc-top">'
      + (it.status && !done ? '<span class="cc-st tone-' + tone + '"><i></i>' + esc(it.status) + '</span>' : (done ? '<span class="cc-st-done">제출 완료</span>' : ''))
      + (overdue ? '<span class="cc-overdue-lb">⚠ 마감일 지남</span>' : '') + (done ? '' : '<span class="cal-dday ' + ddCls + '">' + esc(calDdayText(it.date)) + '</span>')
      + (it.brand ? '<span class="cc-brand">' + esc(it.brand) + '</span>' : '')
      + (it.reward ? '<span class="cc-reward">💰 ' + esc(it.reward) + '</span>' : '')
      + '</div>'
      + '<div class="cc-main">'
      + '<div class="cc-body"><div class="cc-title">' + esc(it.title) + '</div>'
      + '<div class="cc-meta">' + esc([it.platform, calShortDate(it.date) + ' (' + calDowName(it.date) + ')'].filter(Boolean).join(' · ')) + '</div></div>'
      + thumb
      + '</div></article>';
  }
  function calMonthCellHTML(key, d, its, wdIdx, v, todayKey) {
    var wknd = wdIdx >= 5;
    var sel = v.selected === key;
    var cls = 'mc-cell' + (wknd ? ' wknd' : '') + (key === todayKey ? ' today' : '') + (sel ? ' selected' : '') + (its.length ? ' has' : '');
    var groups = calDayToneGroups(its);
    var shown = groups.slice(0, 3);
    var moreN = groups.slice(3).reduce(function (a, g) { return a + g.n; }, 0);
    var dots = shown.map(function (g) { return '<span class="mc-p tone-' + g.tone + '">' + g.n + '</span>'; }).join('');
    if (moreN) dots += '<span class="mc-p more">+' + moreN + '</span>';
    var activeIts = its.filter(function(it){ return !/제출 완료|완료|취소/.test(it.status || ''); });
    var chips = activeIts.slice(0, 4).map(function (it) {
      var tone = calTone(it.status);
      return '<button type="button" class="mc-chip' + (calDayDiff(it.date) < 0 && !calIsDone(it) ? ' is-overdue' : '') + '" style="border-left:3px solid ' + (CAT_COLORS[catOf(it)] || '#111') + '" data-act="feed-open" data-key="' + esc(feedKeyOfCampaign(it)) + '" title="' + esc((it.brand ? it.brand + ' · ' : '') + it.title + (it.status ? ' · ' + it.status : '')) + '">'
        + '<span class="mc-chip-top">' + (it.status ? '<i class="mc-dot tone-' + tone + '"></i>' : '') + (it.brand ? '<span class="mc-chip-brand">' + esc(it.brand) + '</span>' : '') + '</span>'
        + (calDayDiff(it.date) < 0 && !calIsDone(it) ? '<span class="mc-overdue-lb">⚠ 마감일 지남</span>' : '') + '<span class="mc-chip-title">' + esc(it.title) + '</span>'
        + '</button>';
    }).join('');
    var reserves = reservationsOn(key);
  var reserveChips = reserves.map(function (r) { return '<span class="mc-chip mc-reserve" title="방문 일정 ' + (r.time ? esc(r.time) + ' ' : '') + esc(r.title || '') + '">📅 방문 일정' + (r.time ? ' ' + esc(r.time) : '') + '<span class="mc-chip-title">' + esc(r.title || '') + '</span></span>'; }).join('');
  var reserveDots = reserves.length ? '<span class="mc-p mc-reserve-dot"></span>' : '';
  var moreC = activeIts.length > 4 ? '<button type="button" class="mc-more" data-act="cal-day" data-date="' + key + '">+' + (activeIts.length - 4) + '건 더</button>' : '';
    var lbl = v.month + '월 ' + d + '일 (' + ['월', '화', '수', '목', '금', '토', '일'][wdIdx] + ') · ' + its.length + '건' + (its.length ? ' — 이 날 캠페인 보기' : '');
    return '<div class="' + cls + '">'
      + '<button type="button" class="mc-daybtn" data-act="cal-day" data-date="' + key + '" aria-label="' + esc(lbl) + '" aria-pressed="' + (sel ? 'true' : 'false') + '">'
      + '<span class="mc-num">' + d + '</span>' + (key === todayKey ? '<span class="mc-today-lb">오늘</span>' : '')
      + '<span class="mc-pills">' + dots + reserveDots + '</span>'
      + '</button>'
      + '<div class="mc-chips">' + reserveChips + chips + moreC + '</div>'
      + '</div>';
  }
  function calMonthListHTML(v) {
    var all = (calVisibleItems() || []).filter(function (x) { return x.date.slice(0, 7) === v.monthPrefix; });
    if (v.selected) {
      var selItems = calItemsOn(v.selected).slice().sort(function(a,b){return (/제출 완료|완료|취소/.test(a.status||'')?1:0)-(/제출 완료|완료|취소/.test(b.status||'')?1:0);});
      var sd = calParseYmd(v.selected);
    var reserveRows = reservationsOn(v.selected).map(function (r) { return '<div class="cal-reserve-row">📅 <strong>방문 일정</strong>' + (r.time ? ' ' + esc(r.time) : '') + ' · ' + esc(r.title || '') + '</div>'; }).join('');
      return '<section class="cal-daylist" aria-label="선택한 날짜 캠페인">'
        + '<div class="cal-daylist-head"><strong>' + (sd ? sd.m + '월 ' + sd.d + '일 (' + calDowName(v.selected) + ')' : esc(v.selected)) + '</strong><span>' + selItems.length + '건</span>'
        + '<button type="button" class="cal-daylist-clear" data-act="cal-day-clear">이번 달 전체</button></div>'
        + dayPlanHTML(v.selected) + reserveRows + '<div class="cc-list">' + (selItems.length ? selItems.map(calDayCardHTML).join('') : '<div class="empty">이 날에는 캠페인이 없어요.</div>') + '</div></section>';
    }
    if (!all.length) {
      var lp = calLatestMonthPrefix(calVisibleItems());
      var hasOther = !!lp && lp !== v.monthPrefix;
      return '<div class="cal-month-empty">'
        + '<div class="cal-empty-ic">🍃</div>'
        + '<p class="cal-empty-msg">' + v.year + '년 ' + v.month + '월에는 캠페인이 없어요.</p>'
        + (hasOther ? '<button type="button" class="btn btn-accent" data-act="cal-latest">가장 최근 캠페인 달 보기</button>' : '') 
        + '</div>';
    }
    var sorted = all.slice().sort(function (a, b) {
      var ad = /제출 완료|완료|취소/.test(a.status || '') ? 1 : 0;
      var bd = /제출 완료|완료|취소/.test(b.status || '') ? 1 : 0;
      if (ad !== bd) return ad - bd;
      if (a.date !== b.date) return a.date < b.date ? -1 : 1;
      return a.title < b.title ? -1 : (a.title > b.title ? 1 : 0);
    });
    return '<section class="cal-daylist" aria-label="이번 달 전체 캠페인">'
      + '<div class="cal-daylist-head"><strong>' + v.month + '월 전체 캠페인</strong><span>' + sorted.length + '건 · 마감순</span></div>'
      + '<div class="cc-list">' + sorted.map(calDayCardHTML).join('') + '</div></section>';
  }
  function calSheetHTML(src) {
    var v = calViewState();
    var todayKey = fmtYmd(new Date());
    var firstDow = new Date(v.year, v.month - 1, 1).getDay(); /* 일요일 시작 */
    var days = new Date(v.year, v.month, 0).getDate();
    var wds = ['일', '월', '화', '수', '목', '금', '토'];
    var cells = wds.map(function (w, i) { return '<div class="mc-wd' + (i >= 5 ? ' wknd' : '') + '">' + w + '</div>'; }).join('');
    for (var b = 0; b < firstDow; b++) cells += '<div class="mc-blank" aria-hidden="true"></div>';
    var monthItems = [];
    for (var d = 1; d <= days; d++) {
      var key = v.year + '-' + pad2(v.month) + '-' + pad2(d);
      var its = calItemsOn(key);
      monthItems = monthItems.concat(its);
      var wdIdx = (firstDow + d - 1) % 7;
      cells += calMonthCellHTML(key, d, its, wdIdx, v, todayKey);
    }
    var tail = (firstDow + days) % 7;
    if (tail) for (var t = 0; t < 7 - tail; t++) cells += '<div class="mc-blank" aria-hidden="true"></div>';

    var legendKeys = [];
    monthItems.forEach(function (it) { var s = it.status || '기타'; if (legendKeys.indexOf(s) < 0) legendKeys.push(s); });
    var legend = legendKeys.length ? '<div class="mc-legend">' + legendKeys.map(function (s) {
      return '<span class="mc-lg"><i class="mc-dot tone-' + calTone(s) + '"></i>' + esc(s) + '</span>';
    }).join('') + '</div>' : '';

    return '<section class="cal-sheet-sec">'
      + '  <div class="cal-bar">'
      + '    <div class="cal-month"><button type="button" class="cal-nav" data-act="cal-move" data-dir="-1" aria-label="이전 달">‹</button>'
      + '      <strong>' + v.year + '년 ' + v.month + '월</strong>'
      + '      <button type="button" class="cal-nav" data-act="cal-move" data-dir="1" aria-label="다음 달">›</button></div>'
      + '    <div class="cal-bar-acts"><button type="button" class="cal-mini" data-act="cal-today">오늘</button><button type="button" class="cal-mini" data-act="cal-refresh" aria-label="새로고침"><span class="rf-ic" aria-hidden="true">↻</span> 새로고침</button></div>'
      + '  </div>'
      + '  <div class="mc-wrap">'
      + '    <div class="mc-grid">' + cells + '</div>'
      + legend
      + '  </div>'
      + calMonthListHTML(v)
      + '  <p class="cs-hint">날짜를 누르면 그날 캠페인 카드가 아래에 펼쳐지고, 카드나 달력 칩을 누르면 폴더·내레이션·네이버 지도 상세 시트가 열려요.</p>'
      + '</section>'
      + src;
  }
  function postedHTML() {
    /* 게시 달력은 캠페인 마감일(it.date)이 아니라 실제 업로드일(postedDate) 기준. 게시일 데이터가 없으면 표시하지 않음. */
  var items = (state.cal.items || []).filter(function (it) { return /제출 완료|완료/.test(it.status || '') && calParseYmd(it.postedDate || ''); })
    .map(function (it) { var c = Object.assign({}, it); c.date = calParseYmd(it.postedDate).key; c.submitUrl = it.postUrl || it.submitUrl || it.link || ''; return c; });
    var undated = (state.cal.items || []).filter(function (it) { return /제출 완료|완료/.test(it.status || '') && !calParseYmd(it.postedDate || '') && (it.postUrl || it.submitUrl || it.link); }).map(function (it) { var c = Object.assign({}, it); c.submitUrl = it.postUrl || it.submitUrl || it.link || ''; return c; }); if (!items.length) { var _now = new Date(), _y = _now.getFullYear(), _mo = _now.getMonth() + 1, _fd = new Date(_y, _mo - 1, 1).getDay(), _days = new Date(_y, _mo, 0).getDate(), _cells = ['일','월','화','수','목','금','토'].map(function (w) { return '<div class="posted-wd">' + w + '</div>'; }).join(''); for (var _b = 0; _b < _fd; _b++) _cells += '<div class="posted-day blank"></div>'; for (var _d = 1; _d <= _days; _d++) _cells += '<div class="posted-day"><span class="posted-dnum">' + _d + '</span></div>'; return '<section class="posted-month"><h3 class="posted-month-title">' + _y + '년 ' + _mo + '월</h3><div class="posted-cal">' + _cells + '</div></section>' + (undated.length ? '<section class="posted-month"><h3 class="posted-month-title">게시일 미기록 · 게시 링크 있음 ' + undated.length + '개</h3><p class="cs-hint">실제 업로드일이 시트에 없어 달력 날짜에는 올리지 않았어요. 누르면 게시 링크로 가요.</p><div class="posted-reels">' + undated.map(reel).join('') + '</div></section>' : '<div class="empty">실제 게시일 데이터가 있는 콘텐츠가 아직 없어요. 게시 달력은 캠페인 마감일이 아니라 실제 업로드한 날짜로만 표시해요.</div>'); }
    function reel(it) {
      var yt = (it.submitUrl||'').match(/(?:youtube\.com\/(?:shorts\/|watch\?v=)|youtu\.be\/)([\w-]{6,})/);
      var ig = (it.submitUrl||'').match(/instagram\.com\/(?:reel|p)\/([\w-]+)/);
      var th = ig ? 'https://www.instagram.com/p/' + ig[1] + '/media/?size=l' : (yt ? 'https://i.ytimg.com/vi/' + yt[1] + '/hqdefault.jpg' : (it.thumb || ''));
      var inner = (th ? '<img src="' + esc(th) + '" data-fb="' + esc(it.thumb || '') + '" alt="" loading="lazy" referrerpolicy="no-referrer" onerror="if(this.dataset.fb&&this.src!==this.dataset.fb){this.src=this.dataset.fb;}else{this.remove();}">' : '')
        + '<span class="posted-name">' + esc(it.title) + '</span>';
      return it.submitUrl
        ? '<a class="posted-reel" href="' + esc(it.submitUrl) + '" target="_blank" rel="noopener" title="' + esc(it.title) + '">' + inner + '</a>'
        : '<div class="posted-reel" title="' + esc(it.title) + '">' + inner + '</div>';
    }
    var months = [];
    items.forEach(function (it) { var m = String(it.date || '').slice(0, 7); if (m && months.indexOf(m) < 0) months.push(m); });
    months.sort().reverse();
    return months.map(function (mp) {
      var y = Number(mp.slice(0, 4)), mo = Number(mp.slice(5, 7));
      var firstDow = new Date(y, mo - 1, 1).getDay();
      var days = new Date(y, mo, 0).getDate();
      var cells = ['일','월','화','수','목','금','토'].map(function (w) { return '<div class="posted-wd">' + w + '</div>'; }).join('');
      for (var b = 0; b < firstDow; b++) cells += '<div class="posted-day blank"></div>';
      for (var d = 1; d <= days; d++) {
        var key = y + '-' + pad2(mo) + '-' + pad2(d);
        var dayItems = items.filter(function (it) { return it.date === key; });
        cells += '<div class="posted-day' + (dayItems.length ? ' has' : '') + '"><span class="posted-dnum">' + d + '</span>'
          + (dayItems.length ? '<div class="posted-reels">' + dayItems.map(reel).join('') + '</div>' : '') + '</div>';
      }
      return '<section class="posted-month"><h3 class="posted-month-title">' + y + '년 ' + mo + '월</h3><div class="posted-cal">' + cells + '</div></section>';
    }).join('');
  }
  function feedPlatformOf(it) { var s = ((it.platform || '') + ' ' + (it.postUrl || it.submitUrl || it.link || '') + ' ' + (it.category || '')).toLowerCase(); if (/youtube|youtu\.be|유튜브/.test(s)) return 'youtube'; if (/tiktok|틱톡/.test(s)) return 'tiktok'; if (/naver|clip|클립/.test(s)) return 'clip'; return 'instagram'; } function platformFeedHTML() { var platforms = [{ key: 'instagram', label: '인스타그램' }, { key: 'youtube', label: '유튜브' }, { key: 'tiktok', label: '틱톡' }, { key: 'clip', label: '네이버 클립' }]; var cur = state.ui.feedPlatform || 'instagram'; var instaFilter = state.ui.feedInstaFilter || 'all'; var items = ((state.cal && state.cal.items) || []).filter(function (it) { return feedPlatformOf(it) === cur; }); if (cur === 'instagram') { if (instaFilter === 'reels') items = items.filter(function (it) { return /릴스|reels/i.test((it.category || '') + (it.platform || '') + (it.postUrl || it.submitUrl || '')); }); if (instaFilter === 'feed') items = items.filter(function (it) { return !/릴스|reels/i.test((it.category || '') + (it.platform || '') + (it.postUrl || it.submitUrl || '')); }); if (instaFilter === 'collab') items = items.filter(function (it) { return /협업/.test((it.category || '') + (it.status || '')) || it.reward || it.provision; }); } items = items.slice().sort(function (a, b) { return String(b.postedDate || b.date || '').localeCompare(String(a.postedDate || a.date || '')); }); var tabs = platforms.map(function (p) { return '<button type="button" class="platform-tab' + (cur === p.key ? ' is-active' : '') + '" data-act="platform-feed" data-platform="' + p.key + '">' + p.label + '</button>'; }).join(''); var filters = cur === 'instagram' ? '<div class="insta-filters">' + [['all', '전체'], ['reels', '릴스'], ['feed', '피드'], ['collab', '협업만 보기']].map(function (f) { return '<button type="button" class="insta-filter' + (instaFilter === f[0] ? ' is-active' : '') + '" data-act="insta-filter" data-filter="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>' : ''; var cards = items.map(function (it) { var url = it.postUrl || it.submitUrl || it.link || ''; var isReels = /릴스|reels/i.test((it.category || '') + (it.platform || '') + url); var collab = /협업/.test((it.category || '') + (it.status || '')) || it.reward || it.provision; var firstLine = String(it.caption || it.title || '').split('
')[0]; var thumb = it.thumb ? '<img src="' + esc(it.thumb) + '" alt="" loading="lazy">' : '<span class="feed-thumb-empty">썸네일 없음</span>'; var main = url ? '<a class="feed-card-main" href="' + esc(url) + '" target="_blank" rel="noopener">' + thumb + '</a>' : '<span class="feed-card-main">' + thumb + '</span>'; var title = url ? '<a href="' + esc(url) + '" target="_blank" rel="noopener">' + esc(firstLine || it.title || '') + '</a>' : esc(firstLine || it.title || ''); var source = it.folderUrl ? '<a class="btn ghost sm" href="' + esc(it.folderUrl) + '" target="_blank" rel="noopener">원본</a>' : '<span class="feed-source-none">원본 미연결</span>'; return '<article class="feed-card">' + main + '<div class="feed-card-body"><div class="feed-badges">' + (collab ? '<span class="feed-badge collab">협업</span>' : '') + (cur === 'instagram' ? '<span class="feed-badge">' + (isReels ? '릴스' : '피드') + '</span>' : '') + '</div><div class="feed-date">' + esc(it.postedDate || it.date || '') + '</div><h4>' + title + '</h4>' + source + '</div></article>'; }).join(''); return '<section class="platform-feed"><h2>플랫폼 피드</h2><div class="platform-tabs">' + tabs + '</div>' + filters + (cards ? '<div class="feed-grid feed-' + cur + '">' + cards + '</div>' : '<p class="feed-empty">이 플랫폼 게시물이 아직 연결되지 않았어요. 시트에 게시 링크·썸네일이 들어오면 협업 게시물부터 여기에 보여요.</p>') + '</section>'; } function memoRooms() { var muses = AI_MEMBERS.filter(function (m) { return m.kind === 'muse'; }); return [{ key: 'all', name: '전체 메모방', short: '전체', color: '#7a5af8', role: '모든 뮤즈가 같이 쓰는 메모장' }].concat(muses.map(function (m) { return { key: m.name, name: m.name, short: m.short, color: m.color, role: m.role }; })); } function memoData() { if (!state.ui.profile.memoData) state.ui.profile.memoData = { rooms: {} }; if (!state.ui.profile.memoData.rooms) state.ui.profile.memoData.rooms = {}; return state.ui.profile.memoData; } function memoHTML() { var rooms = memoRooms(); var curKey = state.ui.memoRoom || ''; var data = memoData(); if (!curKey) { var list = rooms.map(function (r) { var msgs = data.rooms[r.key] || []; var last = msgs[msgs.length - 1]; return '<button type="button" class="memo-room-row" data-act="memo-open" data-room="' + esc(r.key) + '"><span class="memo-avatar" style="background:' + esc(r.color) + '">' + esc(r.short) + '</span><span class="memo-room-main"><strong>' + esc(r.name) + '</strong><small>' + esc(last ? (last.author + ': ' + last.text) : r.role) + '</small></span><span class="memo-room-time">' + (last ? fmtListTime(last.ts) : '') + '</span></button>'; }).join(''); return '<section class="memo-board"><div class="memo-dm-head"><h2>메모장</h2><span>모든 뮤즈가 같이 쓰는 메모장</span></div><div class="memo-room-list">' + list + '</div></section>'; } var room = rooms.filter(function (r) { return r.key === curKey; })[0] || rooms[0]; var msgs = data.rooms[room.key] || []; var bubbles = msgs.map(function (m) { var am = AI_MEMBERS.filter(function (x) { return x.name === m.author; })[0]; var ac = am ? am.color : '#e1306c'; var as = am ? am.short : String(m.author || '?').slice(0, 2); return '<div class="memo-msg"><span class="memo-avatar sm" title="' + esc(m.author) + '" style="background:' + esc(ac) + '">' + esc(as) + '</span><div><div class="memo-meta"><strong>' + esc(m.author) + '</strong> · ' + new Date(m.ts).toLocaleString('ko-KR') + '</div><div class="memo-bubble">' + esc(m.text) + '</div></div></div>'; }).join(''); var authors = ['예나님'].concat(AI_MEMBERS.map(function (m) { return m.name; })); var opts = authors.map(function (a) { return '<option value="' + esc(a) + '">' + esc(a) + '</option>'; }).join(''); return '<section class="memo-board"><div class="memo-dm-head"><button type="button" class="memo-back" data-act="memo-back">‹</button><span class="memo-avatar" style="background:' + esc(room.color) + '">' + esc(room.short) + '</span><div><h2>' + esc(room.name) + '</h2><span>메모장</span></div></div><div class="memo-messages">' + (bubbles || '<p class="memo-empty">아직 메모가 없어요. 예나님이 메모장에 넣어달라고 한 것을 여기에 넣어주세요.</p>') + '</div><div class="memo-input-row"><select id="memo-author" aria-label="넣은 사람">' + opts + '</select><input id="memo-text" type="text" placeholder="메모 입력…" autocomplete="off"><button type="button" class="memo-send" data-act="memo-send" data-room="' + esc(room.key) + '">넣기</button></div></section>'; } function profileHTML() {
    var items = state.cal.items || [];
    var done = items.filter(function (it) { return /제출 완료|완료/.test(it.status || ''); }).length;
    var active = items.filter(function (it) { return !/제출 완료|완료|취소/.test(it.status || ''); }).length;
    var prof = state.ui.profile || {};
    return '<section class="profile-head"><label class="profile-ava" title="프로필 사진 바꾸기">' + (prof.photo ? '<img src="' + prof.photo + '" alt="">' : '예') + '<input type="file" accept="image/*" data-profile-photo hidden></label><div class="profile-stats">'
      + '<button type="button" data-act="profile-posted"><strong>' + done + '</strong><span>게시</span></button><button type="button" data-act="profile-active"><strong>' + active + '</strong><span>진행 중</span></button></div></section>'
      + '<div class="profile-bio"><strong>' + esc(prof.name || '한예나') + '</strong><p>' + esc(prof.bio || 'Instagram @yetable · @yexna\n네이버 블로그·클립 @yexnax\nYouTube @Yexna').replace(/\n/g, '<br>') + '</p>'
      + '<button type="button" class="fd-sheet-btn" data-act="profile-edit">프로필 편집</button>' + (state.ui.profileEditing ? '<div class="profile-form"><label>사진<input type="file" accept="image/*" data-profile-photo></label><label>이름<input id="profName" value="' + esc(prof.name || '한예나') + '"></label><label>소개<textarea id="profBio" rows="4">' + esc(prof.bio || 'Instagram @yetable · @yexna\n네이버 블로그·클립 @yexnax\nYouTube @Yexna') + '</textarea></label><button type="button" class="fd-sheet-btn" data-act="profile-save">저장</button></div>' : '') + '</div>'
      + '<section class="memo-box"><h2>메모</h2><textarea id="memoText" rows="3" placeholder="메모를 적어 보세요"></textarea><button type="button" class="fd-sheet-btn" data-act="memo-add">메모 남기기</button>'
      + (state.ui.memos || []).map(function (m) { return '<article class="memo-post"><strong>' + esc(prof.name || '한예나') + '</strong><p>' + esc(m.text) + '</p><button type="button" data-act="memo-edit" data-ts="' + m.ts + '">수정</button> <button type="button" data-act="memo-del" data-ts="' + m.ts + '">삭제</button></article>'; }).join('')
      + '</section>'
      + '<section class="posted-history"><h2 class="posted-history-title">게시 이력</h2>' + postedHTML() + '</section>';
  }
  function calendarHTML() {
    var url = syncUrl();
    var urlOk = isSyncUrl(url);
    var c = state.cal;
    var head = '<section class="page-head">'
      + '  <div class="ph-top"><h1 class="ph-title">캠페인 달력</h1>'
      + '</div>'
      + '  <p class="ph-sub">예나 현황판 <b>🔥 제작</b> · <b>🎬 상세</b>를 읽기 전용으로 불러와 마감일·상태·플랫폼·예상 보상을 보여줘요</p>'
      + '</section>';

    if (!urlOk) {
      return head
        + '<section class="cal-empty">'
        + '  <div class="cal-empty-ic">📅</div>'
        + '  <p class="cal-empty-msg">설정 탭에서 Apps Script URL을 연결하면 예나 현황판 캠페인 달력이 실시간으로 표시돼요</p>'
        + '  <div class="cal-empty-acts">'
        + '    <button type="button" class="btn btn-accent" data-act="goto-sync">설정 바로가기</button>'
        + '    <a class="btn" href="' + esc(sheetUrl()) + '" target="_blank" rel="noopener noreferrer">예나 현황판 열기 ↗</a>'
        + '    <button type="button" class="btn" data-act="cal-refresh" aria-label="새로고침"><span class="rf-ic" aria-hidden="true">↻</span> 새로고침</button>'
        + '  </div>'
        + '  <p class="tiny muted">아직 URL이 연결되지 않아 가짜 캠페인 데이터는 표시하지 않아요.</p>'
        + '</section>';
    }

    if (!c.items || !c.items.length) {
      var failed = /실패/.test(c.lastMsg || '');
      if (failed) {
        return head
          + '<section class="cal-empty">'
          + '  <div class="cal-empty-ic">⚠️</div>'
          + '  <p class="cal-empty-msg">캠페인 달력을 불러오지 못했어요.<br><span class="tiny muted">' + esc(c.lastMsg || '') + '</span></p>'
          + '  <div class="cal-empty-acts">'
          + '    <button type="button" class="btn btn-accent" data-act="cal-refresh"><span class="rf-ic" aria-hidden="true">↻</span> 다시 불러오기</button>'
          + '    <button type="button" class="btn" data-act="goto-sync">설정</button>'
          + '    <a class="btn" href="' + esc(sheetUrl()) + '" target="_blank" rel="noopener noreferrer">예나 현황판 열기 ↗</a>'
          + '  </div>'
          + '</section>';
      }
      return head
        + '<section class="cal-empty">'
        + '  <div class="cal-empty-ic">📅</div>'
        + '  <p class="cal-empty-msg">캠페인 달력을 불러오는 중…</p>'
        + '  <div class="cal-empty-acts"><button type="button" class="btn btn-accent" data-act="cal-refresh"><span class="rf-ic" aria-hidden="true">↻</span> 새로고침</button></div>'
        + '</section>';
    }

    var src = '<p class="cal-src">예나 현황판 🔥 제작 · 🎬 상세 읽기 전용' + (c.updatedAt ? ' · ' + esc(fmtDateTime(c.updatedAt)) + ' 불러옴' : '') + '</p>';
    var body = (state.ui.regionFilter && !calVisibleItems().length)
      ? '<div class="empty">「' + esc(state.ui.regionFilter) + '」 지역 캠페인이 없어요. 다른 존을 누르거나 필터를 해제해 보세요 ˙ᵕ˙</div>'
      : calSheetHTML(src);
    return head + calSummaryHTML() + body + feedSheetHTML();
  }

  /* ══════════════════════════════════════════════════════════════
     16. 이벤트 위임
     ══════════════════════════════════════════════════════════════ */

  /* 인스타 DM식: 내 메시지를 꾹 누르면 보내기 취소 메뉴 */
  var dmPressTimer = null;
  function closeDmMenu() { var old = document.querySelector('.dm-press-menu'); if (old) old.remove(); }
  function openDmMenu(id, x, y) {
    closeDmMenu();
    var menu = document.createElement('div');
    menu.className = 'dm-press-menu';
    menu.innerHTML = '<button type="button" data-dm-unsend="' + esc(id) + '">보내기 취소</button>';
    document.body.appendChild(menu);
    var w = 160, h = 48;
    menu.style.left = Math.max(12, Math.min(x - w / 2, window.innerWidth - w - 12)) + 'px';
    menu.style.top = Math.max(12, Math.min(y - h - 14, window.innerHeight - h - 12)) + 'px';
    if (navigator.vibrate) navigator.vibrate(10);
  }
  document.addEventListener('pointerdown', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-own-msg]') : null;
    if (!b) { if (!(e.target && e.target.closest && e.target.closest('.dm-press-menu'))) closeDmMenu(); return; }
    var id = b.getAttribute('data-own-msg'), x = e.clientX, y = e.clientY;
    clearTimeout(dmPressTimer);
    dmPressTimer = setTimeout(function () { openDmMenu(id, x, y); }, 500);
  });
  ['pointerup','pointercancel','pointermove','scroll'].forEach(function (ev) {
    document.addEventListener(ev, function () { clearTimeout(dmPressTimer); }, { passive: true });
  });
  document.addEventListener('contextmenu', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-own-msg]') : null;
    if (b) { e.preventDefault(); openDmMenu(b.getAttribute('data-own-msg'), e.clientX, e.clientY); }
  });
  document.addEventListener('click', function (e) {
    var unsend = e.target && e.target.closest ? e.target.closest('[data-dm-unsend]') : null;
    if (unsend) {
      var uid = unsend.getAttribute('data-dm-unsend');
      state.chat = state.chat.filter(function (x) { return x.id !== uid; });
      closeDmMenu(); saveSoon(); markDirty(); render(); toast('메시지 보내기를 취소했어.');
      e.preventDefault(); e.stopPropagation(); return;
    }
    if (!(e.target && e.target.closest && e.target.closest('.dm-press-menu'))) closeDmMenu();
  }, true);

  document.addEventListener('click', function (e) {
    /* 카드 안의 실제 링크(게시물·폴더·지도)를 누를 때는 링크 이동을 우선한다 */
    if (e.target && e.target.closest && e.target.closest('a[href]')) return;
    var el = e.target.closest ? (e.target.closest('[data-act]') || e.target.closest('[data-route]')) : null;
    if (!el) return;
    var act = el.getAttribute('data-act');
    if (el.hasAttribute && el.hasAttribute('data-profile-photo')) return;
    if (act === 'gemini-key-save') {
      var gk = document.getElementById('geminiKeyInput');
      var gv = gk ? gk.value.trim() : '';
      if (!gv) { toast('키를 붙여넣어 주세요.'); return; }
      var _saved = false; try { localStorage.setItem('aihub-gemini-key', gv); _saved = localStorage.getItem('aihub-gemini-key') === gv; if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) {} if (!_saved) { toast('키 저장이 이 브라우저에서 막혔어요. 시크릿 모드인지 확인해 주세요.'); return; }
      render({ focusId: 'geminiText' }); toast('키를 이 브라우저에만 저장했어요.'); return;
    }
    if (act === 'gemini-key-clear') {
      try { localStorage.removeItem('aihub-gemini-key'); } catch (e) {}
      render(); toast('키를 지웠어요.'); return;
    }
    if (act === 'gemini-clear') {
      geminiSaveMsgs([]); render({ focusId: 'geminiText' }); toast('대화를 지웠어요.'); return;
    }
    if (act === 'mac-chat-open') {
      var mu = macChatUrl();
      if (!mu) { render(); return; }
      var mw = window.open(mu, '_blank', 'noopener');
      if (!mw) toast('팝업을 허용하고 다시 눌러주세요.');
      return;
    }
    if (act === 'ai-tab') {
      try { localStorage.setItem('aihub-ai-tab', el.dataset.val || 'pollinations'); } catch (e) {}
      render(); return;
    }
    if (act === 'free-model') {
      try { localStorage.setItem('aihub-free-model', el.dataset.val || 'pollinations'); } catch (e) {}
      render(); return;
    }
    if (act === 'free-clear') { freeSaveMsgs([]); render(); return; }
    if (act === 'mac-open-frame') {
      var mf = document.getElementById('macFrame');
      if (mf) mf.src = macChatUrl() || 'http://localhost:8080/';
      return;
    }
    if (act === 'mac-chat-save') {
      var mi = document.getElementById('macChatUrlInput');
      var mv = mi ? mi.value.trim() : '';
      if (!mv) { toast('Open WebUI 주소를 붙여넣어 주세요.'); return; }
      if (!/^https?:\/\//i.test(mv)) mv = 'http://' + mv;
      try { localStorage.setItem('aihub-mac-chat-url', mv); } catch (e) {}
      render(); toast('Open WebUI 주소를 이 브라우저에만 저장했어요.'); return;
    }
    if (act === 'mac-chat-clear') {
      try { localStorage.removeItem('aihub-mac-chat-url'); } catch (e) {}
      render(); toast('Open WebUI 주소를 지웠어요.'); return;
    }
    if (act === 'profile-edit') { state.ui.profileEditing = !state.ui.profileEditing; render(); return; }
    if (act === 'profile-save') {
      var pr2 = state.ui.profile || {};
      state.ui.profile = Object.assign({}, pr2, { name: document.getElementById('profName').value, bio: document.getElementById('profBio').value });
      touchProfile(); state.ui.profileEditing = false; markDirty(); render(); toast('프로필을 저장했어요. 다른 기기에도 동기화돼요.'); return;
  
    }
    if (act === 'route-mode') { state.ui.routeMode = !state.ui.routeMode; render(); return; }
    if (act === 'route-clear') { state.ui.routeSel = {}; state.ui.routeOrder = []; state.ui.routePlanApplied = false; saveSoon(); render(); return; }
    if (act === 'route-apply') {
      var plA = routePlansCache[Number(el.getAttribute('data-idx'))];
      if (plA) {
        var cfgA = routeCfg();
        state.ui.routeOrder = (cfgA.startFrom === 'home' && (state.ui.routeSel || {})['집'] ? ['집'] : []).concat(plA.ev.order);
        state.ui.routePlanApplied = true; saveSoon(); render();
        toast('이 플랜 순서로 정했어요. 지도 길찾기 버튼을 누르면 그대로 열려요.');
      }
      return;
    }
    if (act === 'day-check') { var dc = dayChecks(el.getAttribute('data-date') || ''); var did = el.getAttribute('data-id') || ''; dc[did] = !dc[did]; markDirty(); render(); return; } if (act === 'day-copy') { copyText(el.getAttribute('data-text') || ''); return; } if (act === 'reserve-open') { reserveRuntime.openKey = el.getAttribute('data-key') || ''; reserveRuntime.month = null; render(); var rd = document.getElementById('reserveDate'); if (false) { try { rd.focus(); } catch (e) {} } return; }
  if (act === 'reserve-pick-date' || act === 'reserve-quick-date') { var pdi = document.getElementById('reserveDate'); if (pdi) { pdi.value = el.getAttribute('data-date') || ''; reserveSyncUI(true); } return; } if (act === 'reserve-pick-time') { var pti = document.getElementById('reserveTime'); if (pti) { pti.value = el.getAttribute('data-time') || ''; reserveSyncUI(); } return; } if (act === 'reserve-month') { var mdi = document.getElementById('reserveDate'); var curM = reserveRuntime.month || ((mdi && mdi.value) ? mdi.value.slice(0, 7) : reserveTodayISO().slice(0, 7)); var mp = curM.split('-'); reserveRuntime.month = reserveISO(new Date(+mp[0], +mp[1] - 1 + (+el.getAttribute('data-delta') || 0), 1)).slice(0, 7); var mcal = document.getElementById('reserveCal'); if (mcal) mcal.innerHTML = reserveCalHTML(mdi ? mdi.value : ''); reserveSyncUI(); return; } if (act === 'reserve-cancel') { reserveRuntime.openKey = null; render(); return; }
  if (act === 'reserve-save') {
    var rKey = el.getAttribute('data-key') || ''; var rItem = findCalItemByKey(rKey);
    var rDateEl = document.getElementById('reserveDate'); var rTimeEl = document.getElementById('reserveTime');
    var rDate = rDateEl ? rDateEl.value : ''; var rTime = rTimeEl ? rTimeEl.value : '';
    if (!rDate) { toast('방문 날짜를 골라 주세요.'); return; }
    var rMap = reserveMap();
    rMap[rItem ? visitKeyOf(rItem) : rKey] = { date: rDate, time: rTime || '', title: rItem ? rItem.title : '', key: rKey };
    state.ui.visitReservationsUpdatedAt = Date.now(); reserveRuntime.openKey = null;
    markDirty(); render(); toast('방문 일정을 저장했어요. 달력에서 확인하세요.'); return;
  }
  if (act === 'reserve-clear') {
    var cKey = el.getAttribute('data-key') || ''; var cItem = findCalItemByKey(cKey); var cMap = reserveMap();
    if (cItem) delete cMap[visitKeyOf(cItem)]; delete cMap[cKey]; if (cItem) delete cMap[cItem.title];
    state.ui.visitReservationsUpdatedAt = Date.now(); reserveRuntime.openKey = null;
    markDirty(); render(); toast('방문 일정을 삭제했어요.'); return;
  }
  if (act === 'visit-save') {
      var vit = findCalItemByKey(el.getAttribute('data-key'));
      if (vit) {
        var daysV = Array.prototype.map.call(document.querySelectorAll('.visit-day:checked'), function (x) { return x.value; });
        state.ui.visitInfo = state.ui.visitInfo || {};
        state.ui.visitInfo[visitKeyOf(vit)] = {
          days: daysV,
          open: ($('visitOpen') || {}).value || '',
          close: ($('visitClose') || {}).value || '',
          stay: ($('visitStay') || {}).value || '',
          contact: (($('visitContact') || {}).value || '').trim()
        };
        saveState(); render(); toast('방문 가능 시간을 이 기기에 저장했어요.');
      }
      return;
    }
    if (act === 'route-naver') {
      var selN = state.ui.routeSel || {};
      var orderN = (state.ui.routeOrder || []).filter(function(k){ return selN[k]; });
      if (!orderN.length) orderN = Object.keys(selN).filter(function(k){ return selN[k]; });
      var itemsN = orderN.map(function(k){ if (k === '집') { var h = homeLoad(); return { title: '집', address: h && h.address ? h.address : '' }; } var cands = (state.cal.items || []).filter(function(it){ return it.title === k; }); return cands.filter(function(it){ return it.address; })[0] || cands[0] || { title: k }; });
      var winN = window.open('', '_blank');
      function finishRoute(opened) {
        if (!opened) { toast('새 창이 막혔어요. 팝업을 허용하고 다시 눌러주세요.'); return; }
        state.ui.routeSel = {}; state.ui.routeOrder = []; state.ui.routeMode = false;
        saveSoon(); render();
      }
      toast('경유지 ' + itemsN.length + '개 주소 찾는 중…');
      itemsN.reduce(function(chain, it){
        return chain.then(function(acc){
          var q = String(it.address || it.place || it.title || '').trim();
          var cached = geoCached(it);
          if (cached) { acc.push({ lng: cached[1], lat: cached[0], name: it.title + (geoRoadOf(it) ? ' ' + geoRoadOf(it) : '') }); return acc; }
          return geoFetch(q).then(function(pt){
            acc.push(pt ? { lng: pt.lng, lat: pt.lat, name: it.title + (geoRoadOf(it) ? ' ' + geoRoadOf(it) : '') } : null);
            return new Promise(function(res){ setTimeout(function(){ res(acc); }, 1100); });
          });
        });
      }, Promise.resolve([])).then(function(pts){
        var missing = pts.filter(function(pt){ return !pt; }).length;
        pts = pts.filter(Boolean);
        if (missing) toast('좌표를 못 찾은 캠페인 ' + missing + '개는 동선에서 빠졌어요.');
        if (!pts.length) { var q0 = String(itemsN[0].address || itemsN[0].place || itemsN[0].title || ''); var u0 = 'https://map.naver.com/p/search/' + encodeURIComponent(q0); if (winN) { winN.location = u0; finishRoute(true); } else finishRoute(!!window.open(u0, '_blank', 'noopener')); return; }
        if (pts.length > 7) { toast('네이버 길찾기는 경유지 5개까지라 처음 7곳만 넣었어요.'); pts = pts.slice(0, 7); }
        function seg(pt){ return pt.lng + ',' + pt.lat + ',' + encodeURIComponent(String(pt.name || '').replace(/[,\/:]/g, ' ')) + ',,'; }
        var start = pts[0];
        var dest = pts[pts.length - 1];
        var vias = pts.slice(1, -1);
        var url = pts.length === 1
          ? 'https://map.naver.com/p/directions/-/' + seg(dest) + '/-/car'
          : 'https://map.naver.com/p/directions/' + seg(start) + '/' + seg(dest) + '/' + (vias.length ? vias.map(seg).join(':') : '-') + '/car';
        if (winN) { winN.location = url; finishRoute(true); } else finishRoute(!!window.open(url, '_blank', 'noopener'));
      });
      return;
    }
    if (act === 'profile-posted') { var ph = document.querySelector('.posted-history'); if (ph) ph.scrollIntoView({ behavior: 'smooth' }); return; }
    if (act === 'profile-active') { state.ui.tab = 'calendar'; try { history.pushState({ tab: 'calendar' }, '', '#calendar'); } catch (e) {} render(); return; }
    if (act === 'memo-del') { state.ui.memos = (state.ui.memos || []).filter(function(m){ return String(m.ts) !== el.getAttribute('data-ts'); }); saveSoon(); render(); return; }
    if (act === 'memo-edit') {
      var mm = (state.ui.memos || []).find(function(m){ return String(m.ts) === el.getAttribute('data-ts'); });
      if (mm) { var nt = prompt('메모 수정', mm.text); if (nt !== null) mm.text = nt; saveSoon(); render(); }
      return;
    }
    if (act === 'memo-add') {
      var ta = document.getElementById('memoText'); var txt = ta ? ta.value.trim() : '';
      if (!txt) return;
      state.ui.memos = [{ text: txt, ts: Date.now() }].concat(state.ui.memos || []);
      saveSoon(); render(); return;
    }
    if (el.hasAttribute && el.hasAttribute('data-route')) {
      state.ui.routeSel = state.ui.routeSel || {};
      state.ui.routeSel[el.getAttribute('data-route')] = el.checked;
      saveSoon(); render(); return;
    }
    /* 탭 */
    if (act === 'tab') {
      var tabKey = el.getAttribute('data-key');
      if (tabKey === 'chat') { state.ui.chatView = 'room'; state.ui.roomId = 'all'; }
      if (tabKey !== 'edit') stopEditAudio();
      state.ui.tab = tabKey; try { history.pushState({ tab: tabKey }, '', '#' + tabKey); } catch (e) {}
      saveSoon(); render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      if (tabKey === 'feed') ensureCalendar(false);
      return;
    }
    if (act === 'goto-shortcuts') {
      state.ui.tab = 'sync'; saveSoon(); render();
      setTimeout(function () {
        var s = $('shortcuts');
        if (s) { s.scrollIntoView({ behavior: 'smooth', block: 'start' }); s.classList.remove('anchor-flash'); void s.offsetWidth; s.classList.add('anchor-flash'); }
      }, 40);
      return;
    }
    if (act === 'goto-sync') {
      state.ui.tab = 'sync'; saveSoon(); render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    if (act === 'global-refresh') { refreshAll(); return; }
    if (act === 'theme-toggle') { toggleTheme(); return; }
    if (act === 'open-calendar') {
      state.ui.tab = 'calendar'; saveSoon(); render();
      window.scrollTo({ top: 0, behavior: 'auto' });
      ensureCalendar(false);
      return;
    }

    /* 채팅방 (인스타 DM 2단계) */
    if (act === 'room-open') { openRoom(el.getAttribute('data-room')); return; }
    if (act === 'room-back') { backToInbox(); return; }
    if (act === 'chat-filter') { state.ui.chatFilter = el.getAttribute('data-val'); saveSoon(); render(); return; }
    if (act === 'chat-toggle') { toggleChatStatus(el.getAttribute('data-id')); return; }
    if (act === 'chat-to-approval') { chatToApproval(el.getAttribute('data-id')); return; }
    if (act === 'chat-moji-toggle') { stopEditAudio(); state.ui.chatMojiOpen = !state.ui.chatMojiOpen; saveSoon(); render({ focusId: 'chatText' }); return; }
    if (act === 'chat-opinion-open') { chatOpinionToggle(el.getAttribute('data-id')); return; }
    if (act === 'chat-opinion-cancel') { chatRuntime.opinionId = null; chatRuntime.opinionText = ''; render(); return; }
    if (act === 'chat-opinion-save') { chatSaveOpinion(el.getAttribute('data-id')); return; }
    if (act === 'chat-delete') {
      var cid = el.getAttribute('data-id');
      state.chat = state.chat.filter(function (x) { return x.id !== cid; });
      saveSoon(); markDirty(); render(); toast('메시지를 삭제했어.');
      return;
    }

    /* 💭 인스타 DM 메모(Notes) — 하단 시트 (v1.5.3) */
    if (act === 'note-open') { stopEditAudio(); openNote(el.getAttribute('data-member') || 'owner'); return; }
    if (act === 'note-close') { closeNote(); return; }
    if (act === 'note-save') {
      var ninp = $('noteInput');
      var nval = noteClean(ninp ? ninp.value : '', NOTE_MAX);
      state.ui.notes = state.ui.notes || {};
      state.ui.notes.owner = nval;
      saveState();
      closeNote(); render();
      toast(nval ? '메모를 저장했어! ✎' : '메모를 비웠어.');
      return;
    }
    if (act === 'note-clear') {
      state.ui.notes = state.ui.notes || {};
      state.ui.notes.owner = '';
      saveState();
      closeNote(); render();
      toast('메모를 지웠어.');
      return;
    }
    if (act === 'note-dm') { var nroom = el.getAttribute('data-room') || 'all'; closeNote(); openRoom(nroom); return; }

    /* 🎞 스토리 풀스크린 뷰어 (레거시 — v1.5.3부터 수신함에서는 메모 하단 시트를 사용) */
    if (act === 'story-open') { stopEditAudio(); openNote(el.getAttribute('data-member') || 'owner'); return; }
    if (act === 'story-close') { closeStory(); return; }
    if (act === 'story-prev') { storyStep(-1); return; }
    if (act === 'story-next') { storyStep(1); return; }
    if (act === 'story-dm') {
      var sdm = el.getAttribute('data-room') || 'all';
      closeStory(); openRoom(sdm);
      return;
    }

    /* 📷 피드 */
    if (act === 'feed-view') { state.feed.view = el.getAttribute('data-val') === 'list' ? 'list' : 'grid'; saveSoon(); render(); return; }
    if (act === 'feed-open') { state.ui.feedOpenId = el.getAttribute('data-key'); state.ui.feedNarrOpen = false; saveSoon(); render(); return; }
    if (act === 'feed-close') { state.ui.feedOpenId = null; state.ui.feedNarrOpen = false; saveSoon(); render(); return; }
    if (act === 'feed-narr-toggle') { var sc1 = document.querySelector('.fd-sheet'); var y1 = sc1 ? sc1.scrollTop : 0; state.ui.feedNarrOpen = !state.ui.feedNarrOpen; saveSoon(); render(); var ns1 = document.querySelector('.fd-sheet'); if (ns1) { ns1.scrollTop = y1; requestAnimationFrame(function(){ ns1.scrollTop = y1; }); } return; }
    if (act === 'feed-cap-toggle') { var sc2 = document.querySelector('.fd-sheet'); var y2 = sc2 ? sc2.scrollTop : 0; state.ui.feedCapOpen = !state.ui.feedCapOpen; saveSoon(); render(); var ns2 = document.querySelector('.fd-sheet'); if (ns2) { ns2.scrollTop = y2; requestAnimationFrame(function(){ ns2.scrollTop = y2; }); } return; }
    if (act === 'feed-copy-cap') { var cit = findCalItemByKey(el.getAttribute('data-key')); if (cit && cit.caption) copyText(cit.caption).then(function (ok) { toast(ok ? '캡션을 복사했어!' : '복사가 막혔어요.'); }); return; }
    if (act === 'narr-next') { requestNarrNextSet(el.getAttribute('data-key')); return; }
if (act === 'narr-select') { var nkey = el.getAttribute('data-key'); var nentry = narrMaterializeSeed(nkey); nentry.selected = { v: Number(el.getAttribute('data-v')), taste: el.getAttribute('data-taste') }; touchProfile(); saveSoon(); render(); toast('선택된 내레이션을 맨 위에 고정했어요!'); return; }
if (act === 'narr-copy') { var ckey = el.getAttribute('data-key'); var centry = narrMaterializeSeed(ckey); var cset = centry.sets.filter(function (s) { return s.v === Number(el.getAttribute('data-v')); })[0]; var citem = cset ? (cset.items || []).filter(function (x) { return x.taste === el.getAttribute('data-taste'); })[0] : null; var ckind = el.getAttribute('data-kind'); if (citem && citem[ckind]) copyText(citem[ckind]).then(function (ok) { toast(ok ? '복사했어요!' : '복사가 막혔어요.'); }); return; }
if (act === 'feed-copy-narr') {
      var nk = el.getAttribute('data-key');
      var nit = findCalItemByKey(nk);
      if (!nit || !nit.narration) return;
      copyText(nit.narration).then(function (ok) { toast(ok ? '🎙 내레이션을 복사했어!' : '복사가 막혔어요.'); });
      return;
    }
    if (act === 'cal-region') {
      var rg = el.getAttribute('data-region') || '';
      if (rg === 'all') rg = '';
      state.ui.regionFilter = (rg && rg === state.ui.regionFilter) ? '' : rg;
      if (state.ui.regionFilter) rgRuntime.focusZone = state.ui.regionFilter;
      else { rgRuntime.zoom = 1; rgRuntime.cx = RG_W / 2; rgRuntime.cy = RG_H / 2; rgRuntime.focusZone = null; }
      saveSoon(); render();
      var z = rgZoneByKey(state.ui.regionFilter);
      if (window.__rgBorder) { try { window.__rgBorder.setMap(null); } catch(e){} window.__rgBorder = null; }
      if (z) { naverView = { center: [z.lat, z.lng], zoom: 12 }; if (naverMap && window.naver) { naverMap.morph(new naver.maps.LatLng(z.lat, z.lng), 12); window.__rgBorder = new naver.maps.Circle({ map: naverMap, center: new naver.maps.LatLng(z.lat, z.lng), radius: 6000, strokeColor: '#111', strokeWeight: 2, strokeStyle: 'dash', fillOpacity: 0 }); } }
      else { naverView = { center: [37.52, 126.98], zoom: 9 }; if (naverMap && window.naver) naverMap.morph(new naver.maps.LatLng(37.52, 126.98), 9); }
      return;
    }
    if (act === 'rg-zoom-in') { if (naverMap) naverMap.setZoom(Math.min(21, naverMap.getZoom()+1), true); else rgStepZoom(1); return; }
    if (act === 'rg-zoom-out') { if (naverMap) naverMap.setZoom(Math.max(6, naverMap.getZoom()-1), true); else rgStepZoom(-1); return; }
    if (act === 'home-save') {
      var inp = document.getElementById('homeAddrInput');
      var addr = inp ? String(inp.value || '').trim() : '';
      if (!addr) { toast('집 주소를 입력해 주세요.'); return; }
      toast('집 주소 찾는 중…');
      geoFetchCandidates(addr).then(function (pt) {
        if (!pt) { toast('주소를 못 찾았어요. 도로명 주소로 다시 입력해 주세요.'); return; }
        homeSave({ address: addr, lat: pt.lat, lng: pt.lng, approx: pt.approx });
        naverView = { center: [pt.lat, pt.lng], zoom: Math.max(naverView.zoom, 12) };
        toast(pt.approx ? '집 위치를 대략 표시했어요.' : '집 위치를 표시했어요.');
        render();
      });
      return;
    }
    if (act === 'home-clear') { homeSave(null); toast('집 위치를 지웠어요.'); render(); return; }
    if (act === 'home-change') { homeSave(null); render(); return; }
    if (act === 'rg-fit') { naverView = { center: [37.52, 126.98], zoom: 9 }; if (naverMap && window.naver) naverMap.morph(new naver.maps.LatLng(37.52, 126.98), 9); else rgFit(); return; }
    if (act === 'feed-compose-toggle') { state.feed.open = !state.feed.open; saveSoon(); render(); return; }
    if (act === 'feed-compose-cancel') { state.feed.open = false; saveSoon(); render(); return; }
    if (act === 'feed-like') { feedToggleLike(el.getAttribute('data-key')); return; }
    if (act === 'feed-dm') { openRoom(el.getAttribute('data-room') || 'all'); return; }
    if (act === 'feed-delete') {
      var fid = el.getAttribute('data-id');
      state.feed.posts = (state.feed.posts || []).filter(function (x) { return x.id !== fid; });
      saveSoon(); render(); toast('피드 카드를 삭제했어.'); return;
    }
    if (act === 'feed-open-ap') {
      var fapid = el.getAttribute('data-id');
      var fap = baseItem(fapid);
      /* 결재 전용 탭 제거 — 해당 결재의 담당 DM 방을 열거나 없으면 스토리 뷰어로 안내 */
      var fOwner = fap ? approvalOwner(fap) : null;
      if (fOwner && fOwner !== '예나님') { openRoom('dm:' + fOwner); return; }
      openRoom('all');
      return;
    }

    /* 결재 대기 */
    if (act === 'ap-filter') { state.ui.apFilter = el.getAttribute('data-val'); state.ui.opEditing = null; saveSoon(); render(); return; }
    if (act === 'ap-toggle-group') {
      var g = el.getAttribute('data-group');
      var sec = el.parentElement;
      var open = sec.classList.toggle('open');
      state.ui.apOpen[g] = open; saveSoon();
      return;
    }
    if (act === 'ap-open-item') { state.ui.apOpenItem = state.ui.apOpenItem === el.getAttribute('data-id') ? null : el.getAttribute('data-id'); render(); return; }
    if (act === 'ap-status') { apSetStatus(el.getAttribute('data-id'), el.getAttribute('data-status')); return; }
    if (act === 'ap-reset') { apSetStatus(el.getAttribute('data-id'), 'todo'); return; }
    if (act === 'ap-opinion-open') { apOpenOpinion(el.getAttribute('data-id')); return; }
    if (act === 'ap-opinion-cancel') { state.ui.opEditing = null; saveSoon(); render(); return; }
    if (act === 'ap-opinion-save') { apSaveOpinion(el.getAttribute('data-id')); return; }
    if (act === 'ap-reask') { apReask(el.getAttribute('data-id')); return; }
    if (act === 'ap-log-toggle') { state.ui.apLogOpen = !state.ui.apLogOpen; saveSoon(); render(); return; }

    /* 카오모지 */
    if (act === 'moji-cat') { state.ui.mojiCat = el.getAttribute('data-val'); saveSoon(); render(); return; }
    if (act === 'moji-copy') {
      var k1 = KAOMOJI[Number(el.getAttribute('data-idx'))];
      if (!k1) return;
      copyText(k1.char).then(function (ok) { toast(ok ? ('복사됨! ' + k1.char) : '복사가 막혔어요.'); });
      return;
    }
    if (act === 'moji-send') {
      var k2 = KAOMOJI[Number(el.getAttribute('data-idx'))];
      if (!k2) return;
      var t = state.draft.chatText || '';
      state.draft.chatText = (t ? (t.replace(/\s+$/, '') + ' ') : '') + k2.char;
      state.ui.chatMojiOpen = false;
      state.ui.tab = 'chat';
      if (state.ui.chatView !== 'room') { state.ui.chatView = 'room'; state.ui.roomId = state.ui.roomId || 'all'; markRoomSeen(state.ui.roomId); }
      saveSoon(); render({ focusId: 'chatText', scrollBottom: true });
      toast('채팅 입력창에 넣었어! ' + k2.char);
      return;
    }

    /* 설정 */
    if (act === 'sync-ping') {
      if (!syncUrl()) { toast('시트 연결 전이에요 — 설정 탭에서 웹앱 URL을 먼저 넣어 주세요.'); focusSyncUrl(); return; }
      doPing(); return;
    }
    if (act === 'sync-now') {
      if (!syncUrl()) { localRefresh(); focusSyncUrl(); toast('시트 연결 전이라 화면만 새로고침했어요 ˙ᵕ˙'); return; }
      if (!isSyncUrl(syncUrl())) { focusSyncUrl(); toast('URL 형식이 아니에요. https://script.google.com/macros/s/…/exec'); return; }
      doSync(true); return;
    }
    if (act === 'sync-pull') {
      var u = syncUrl();
      if (!isSyncUrl(u)) {
        localRefresh(); focusSyncUrl();
        toast(u ? 'URL 형식이 아니에요 — 설정 탭에서 확인해 주세요' : '시트 연결 전이라 화면만 새로고침했어요 ˙ᵕ˙');
        return;
      }
      if (refreshRuntime.busy) { toast('새로고침 중이에요… 잠깐만 ˙ᵕ˙'); return; }
      refreshRuntime.busy = true; refreshRuntime.startedAt = Date.now();
      setRefreshSpin(true);
      toast('시트에서 불러오는 중…');
      pullFromSheet().then(function (ok) {
        var wait = Math.max(0, 650 - (Date.now() - refreshRuntime.startedAt));
        setTimeout(function () {
          refreshRuntime.busy = false;
          localRefresh();
          setRefreshSpin(false);
          var unauth = pullRuntime.unauthorized;
          toast(ok ? '시트에서 불러왔어 ✅' : (unauth ? UNAUTHORIZED_MSG : '불러오기 실패 — 연동 URL·배포를 확인해 주세요.'));
          if (unauth) focusSyncKey();
        }, wait);
      });
      return;
    }
    if (act === 'sync-key-eye') {
      authRuntime.keyVisible = !authRuntime.keyVisible;
      var kinp = $('syncKey');
      if (kinp) {
        kinp.type = authRuntime.keyVisible ? 'text' : 'password';
        try { kinp.focus(); } catch (e) { /* noop */ }
      }
      el.innerHTML = authRuntime.keyVisible ? ICON_EYE_OFF : ICON_EYE;
      el.setAttribute('aria-pressed', authRuntime.keyVisible ? 'true' : 'false');
      el.setAttribute('aria-label', authRuntime.keyVisible ? '비밀 키 숨기기' : '비밀 키 보기');
      el.setAttribute('title', authRuntime.keyVisible ? '비밀 키 숨기기' : '비밀 키 보기');
      return;
    }
    if (act === 'sync-backup') { backupState(); return; }
    if (act === 'sync-restore') { var fi = $('restoreFile'); if (fi) fi.click(); return; }

    /* 편집 견본판 */
    if (act === 'layout-tab') { state.ui.layoutTab = el.getAttribute('data-val'); saveSoon(); render(); return; }
    if (act === 'color-tab') { state.ui.colorTab = el.getAttribute('data-val'); saveSoon(); render(); return; }
    if (act === 'pick-layout') { state.edit.layout = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-sub') { state.edit.sub_tpl = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-basic') { state.edit.colorMode = 'basic'; state.edit.color = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-mood') {
      var mid = el.getAttribute('data-id');
      state.edit.colorMode = 'mood'; state.edit.mood = mid;
      var moodSel = pickMood(mid); if (moodSel && moodSel.level) state.edit.strength = moodSel.level;
      saveSoon(); render(); return;
    }
    if (act === 'pick-strength') { state.edit.colorMode = 'mood'; state.edit.strength = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-font') { state.edit.font = el.getAttribute('data-id'); saveSoon(); render(); return; }
    if (act === 'pick-xscale') { state.edit.xscale = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-sticker') {
      var scode = el.getAttribute('data-code');
      state.edit.sticker = state.edit.sticker === scode ? '' : scode;
      saveSoon(); render(); toast(state.edit.sticker ? ('스티커 담기 · ' + scode) : '스티커를 뺐어요.'); return;
    }
    if (act === 'pick-stage') { state.edit.stage = el.getAttribute('data-id'); saveSoon(); render(); return; }
    if (act === 'audio-play') { playEditAudio(el.getAttribute('data-audio'), el.getAttribute('data-src')); return; }
    if (act === 'font-lang') { state.ui.fontLang = el.getAttribute('data-val'); saveSoon(); render(); return; }
    if (act === 'font-more') {
      state.ui.fontLimit = el.getAttribute('data-all') === '1' ? 9999 : (Number(state.ui.fontLimit) || 24) + 24;
      saveSoon(); render(); return;
    }
    if (act === 'edit-copy') { editCopy(); return; }
    if (act === 'edit-send') { editSend(); return; }
    if (act === 'edit-reset') {
      stopEditAudio();
      state.edit = defaultState().edit;
      saveSoon(); render(); toast('선택을 초기화했어.');
      return;
    }

    /* 캠페인 달력 */
    if (act === 'cal-refresh') { refreshAll(); return; }
    if (act === 'cal-move') {
      var dir = Number(el.getAttribute('data-dir')) || 1;
      var cv = calViewState();
      var nm = cv.month + dir, ny = cv.year;
      if (nm < 1) { nm = 12; ny--; } else if (nm > 12) { nm = 1; ny++; }
      state.cal.year = ny; state.cal.month = nm;
      state.cal.auto = false; state.cal.selected = '';
      saveSoon(); render();
      return;
    }
    if (act === 'cal-today') {
      var nowD = new Date();
      state.cal.year = nowD.getFullYear(); state.cal.month = nowD.getMonth() + 1;
      state.cal.auto = false; state.cal.selected = '';
      saveSoon(); render(); return;
    }
    if (act === 'cal-latest') {
      var lp2 = calLatestMonthPrefix(calVisibleItems());
      if (lp2) { state.cal.year = +lp2.slice(0, 4); state.cal.month = +lp2.slice(5, 7); }
      state.cal.auto = false; state.cal.selected = '';
      saveSoon(); render(); return;
    }
    if (act === 'cal-day') {
      var dk = el.getAttribute('data-date');
      var dkp = calParseYmd(dk);
      if (state.cal.selected === dk) state.cal.selected = '';
      else {
        state.cal.selected = dk;
        if (dkp) { state.cal.year = dkp.y; state.cal.month = dkp.m; }
      }
      state.cal.auto = false;
      saveSoon(); render(); return;
    }
    if (act === 'cal-day-clear') { state.cal.selected = ''; saveSoon(); render(); return; }
    if (act === 'cal-day-open') {
      var dko = el.getAttribute('data-date');
      state.cal.selected = dko;
      state.cal.auto = false;
      var itsO = calItemsOn(dko);
      if (itsO.length) {
        state.ui.feedOpenId = feedKeyOfCampaign(itsO[0]);
        state.ui.feedNarrOpen = false;
      }
      saveSoon(); render(); return;
    }
    if (act === 'cal-view') { state.cal.view = el.getAttribute('data-val') === 'list' ? 'list' : 'sheet'; saveSoon(); render(); return; }
    if (act === 'cal-jump') {
      var jd = el.getAttribute('data-date');
      var jp = calParseYmd(jd);
      if (jp) { state.cal.view = 'sheet'; state.cal.year = jp.y; state.cal.month = jp.m; state.cal.selected = jp.key; state.cal.auto = false; }
      saveSoon(); render(); return;
    }
  });

  /* input 이벤트 */
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var key = el.getAttribute('data-input');
    if (!key) return;
    if (key === 'chat-text') {
      state.draft.chatText = el.value; saveSoon();
      el.style.height = 'auto';
      el.style.height = Math.min(el.scrollHeight, 108) + 'px';
      return;
    }
    if (key === 'chat-query') { state.ui.chatQuery = el.value; saveSoon(); render({ focusId: 'chatQuery' }); return; }
    if (key === 'ap-query') { state.ui.apQuery = el.value; saveSoon(); render({ focusId: 'apQuery' }); return; }
    if (key === 'moji-query') { state.ui.mojiQuery = el.value; saveSoon(); render({ focusId: 'mojiQuery' }); return; }
    if (key === 'font-query') { state.ui.fontQuery = el.value; saveSoon(); render({ focusId: 'fontQuery' }); return; }
    if (key === 'sync-url') { state.sync.url = el.value.trim(); saveSoon(); renderSyncPill(); return; }
    if (key === 'sync-key') {
      saveApiKey(el.value);
      var sbox = $('syncStatusBox'); if (sbox) sbox.innerHTML = syncStatusHTML();
      return;
    }
    if (key === 'edit-title') { state.edit.titleText = el.value; saveSoon(); updateOrderOnly(); return; }
    if (key === 'edit-sub') { state.edit.subText = el.value; saveSoon(); updateOrderOnly(); return; }
    if (key === 'note-text') {
      var ncnt = $('noteCount');
      if (ncnt) ncnt.textContent = String(el.value || '').length + '/14';
      return;
    }
    if (key === 'story-opinion') { storyRuntime.opinionText = el.value; return; }
    if (key === 'chat-opinion') { chatRuntime.opinionText = el.value; return; }
    if (key === 'feed-title') { state.feed.draft.title = el.value; saveSoon(); return; }
    if (key === 'feed-body') { state.feed.draft.body = el.value; saveSoon(); return; }
    if (key === 'feed-img') { state.feed.draft.img = el.value; saveSoon(); return; }
  });

  /* change 이벤트 */
  document.addEventListener('change', function (e) { if (e.target && (e.target.id === 'reserveDate' || e.target.id === 'reserveTime')) reserveSyncUI(true);
    var el = e.target;
    if (!el || !el.getAttribute) return;

    if (el.id === 'restoreFile') {
      var f = el.files && el.files[0];
      if (!f) return;
      var r = new FileReader();
      r.onload = function () { restoreStateFromText(String(r.result || '')); };
      r.readAsText(f);
      el.value = '';
      return;
    }
    var cfgKey = el.getAttribute('data-route-cfg');
    if (cfgKey) {
      state.ui.routeCfg = Object.assign({}, routeCfg(), state.ui.routeCfg || {});
      state.ui.routeCfg[cfgKey] = el.type === 'checkbox' ? el.checked : el.value;
      saveState(); render(); return;
    }
    var key = el.getAttribute('data-change');
    if (!key) return;
    if (key === 'chat-from') {
      state.draft.chatFrom = el.value; saveSoon();
      if (state.ui.tab === 'chat' && state.ui.chatView === 'room' && (isMemberDmId(canonRoomId(state.ui.roomId)) || isAiRoomId(canonRoomId(state.ui.roomId)))) render();
      return;
    }
    if (key === 'chat-to') { state.draft.chatTo = el.value; saveSoon(); return; }
    if (key === 'chat-status') { state.draft.chatStatus = el.value; saveSoon(); return; }
    if (key === 'feed-author') { state.feed.draft.author = el.value; saveSoon(); return; }
    if (key === 'feed-tag') { state.feed.draft.tag = el.value; saveSoon(); return; }
    if (key === 'sync-auto') { state.sync.auto = el.checked; saveSoon(); render(); if (el.checked && state.sync.url) scheduleAutoSync(); return; }
  });

  document.addEventListener('keydown', function (e) {
    if (e.target && e.target.id === 'geminiText' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault();
      var f = e.target.closest('form'); if (f) f.requestSubmit();
    }
  });

  /* submit 이벤트 */
  document.addEventListener('submit', function (e) {
    var form = e.target.closest ? e.target.closest('[data-submit]') : null;
    if (!form) return;
    e.preventDefault();
    var act = form.getAttribute('data-submit');
    if (act === 'send-chat') {
      var ta = $('chatText');
      var text = ta ? ta.value.trim() : '';
      if (!text) { toast('메시지 내용을 적어 주세요.'); return; }
      var roomId = canonRoomId(state.ui.roomId || 'all');
      var from = state.draft.chatFrom, to = state.draft.chatTo, status = state.draft.chatStatus;
      if (isMemberDmId(roomId)) {
        var peer = roomId.slice(3);
        if (displayName(from) === peer) { to = '예나님'; } else { from = '예나님'; to = peer; }
      } else if (isAiRoomId(roomId)) {
        var aim = aiRoomMeta(roomId);
        var afm = memberOf(from);
        from = afm ? afm.name : '예나님';
        to = aim.name;
      } else {
        var cfm = memberOf(from); if (cfm) from = cfm.name;
        var ctm = memberOf(to); if (ctm) to = ctm.name;
      }
      addChat(from, to, text, status, roomId);
      markRoomSeen(roomId);
      state.draft.chatText = '';
      saveSoon(); render({ focusId: 'chatText', scrollBottom: true });
      var roomLabel = roomId === 'all' ? '전체 채팅방' : (roomId === 'approval' ? '결재 요청 방' : (isAiRoomId(roomId) ? 'AI 대화방' : '1:1 DM'));
    }
    if (act === 'feed-post') { submitFeedPost(); }
    if (act === 'gemini-send') {
      var gt = document.getElementById('geminiText');
      var gtext = gt ? gt.value.trim() : '';
      if (!gtext) { toast('물어볼 말을 적어 주세요.'); return; }
      geminiSend(gtext);
    }
    if (act === 'free-send') {
      var ft = document.getElementById('freeText');
      var ftext = ft ? ft.value.trim() : '';
      if (!ftext) { toast('물어볼 말을 적어 주세요.'); return; }
      freeSend(ftext);
    }
  });

  /* 주문서만 갱신 (입력 중 포커스 유지) */
  function updateOrderOnly() {
    var o = buildOrderSheet();
    var a = $('orderEasy'), b = $('orderSpec');
    if (a) a.textContent = o.easy;
    if (b) b.textContent = o.spec;
  }

  /* ══════════════════════════════════════════════════════════════
     17. 시작
     ══════════════════════════════════════════════════════════════ */
  function seedRoomSeen() {
    if (state.ui.roomSeenInit) return;
    state.ui.roomSeen = state.ui.roomSeen || {};
    var now = Date.now();
    allRoomIds().forEach(function (id) { if (!state.ui.roomSeen[id]) state.ui.roomSeen[id] = now; });
    state.ui.roomSeenInit = true;
    saveSoon();
  }

  function normalizeUiNames() {
    /* 이름 형식 통일 전(가운데점·공백 변형) 저장된 UI 상태만 정규화 — 메시지 원문·시트 데이터는 건드리지 않음 */
    if (state.ui.roomId) state.ui.roomId = canonRoomId(state.ui.roomId);
    var seen = state.ui.roomSeen || {};
    var mapped = {};
    Object.keys(seen).forEach(function (k) {
      var ck = canonRoomId(k);
      if (!mapped[ck] || seen[k] > mapped[ck]) mapped[ck] = seen[k];
    });
    state.ui.roomSeen = mapped;
    var fm = memberOf(state.draft.chatFrom);
    if (fm) state.draft.chatFrom = fm.name;
    var tm = memberOf(state.draft.chatTo);
    if (tm) state.draft.chatTo = tm.name;
  }

  /* 백그라운드 pull 후 미뤄 둔 화면 갱신 — 입력창에서 손을 떼면(blur) 반영 */
  document.addEventListener('focusout', function () {
    if (!bgRuntime.deferred) return;
    setTimeout(function () {
      if (bgRuntime.deferred && !isEditingNow()) { bgRuntime.deferred = false; requestSoftRender(); }
    }, 0);
  });
  /* 탭으로 돌아오면 바로 한 번 조용히 pull */
  document.addEventListener('visibilitychange', function () {
    try { if (!document.hidden) bgPullNow(); } catch (e) { /* noop */ }
  });

  function init() {
    applyTheme(readTheme(), false);
    var validTab = TABS.some(function (t) { return t.key === state.ui.tab; }) || state.ui.tab === 'calendar';
    if (!state.ui.tab || !validTab) state.ui.tab = 'calendar';
    if (state.ui.tab === 'chat') state.ui.chatView = 'list';
    normalizeUiNames();
    syncEditDefaults();
    seedRoomSeen();
    ensureBackgroundSync();
    render();
    if (state.ui.tab === 'calendar' && state.sync.url) ensureCalendar(false);
    if (state.ui.tab === 'feed' && state.sync.url) ensureCalendar(false);
    if (state.sync.url && state.sync.auto && state.sync.dirty > 0) scheduleAutoSync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 테스트·디버그용 (읽기 전용 노출)
  function memoMember(n){return AI_MEMBERS.filter(function(m){return m.name===n;})[0]||{name:n||'예나님',short:(n||'예나').slice(0,2),color:'#8b5cf6'};} function memoStore(){state.ui.profile=state.ui.profile||{};state.ui.profile.memoData=state.ui.profile.memoData||{rooms:{}};state.ui.profile.memoData.rooms=state.ui.profile.memoData.rooms||{};return state.ui.profile.memoData.rooms;} function memoHTML(){try{var rooms=memoStore();var cur=state.ui.memoRoom||'';var head='<div class="page-head"><h1>메모장</h1><p>예나님이 메모해줘라고 하신 내용을 뮤즈가 기재하는 곳입니다. 채팅방이 아닙니다.</p></div>';if(!cur){var list=[{name:'전체 메모방',short:'전체',color:'#8b5cf6'}].concat(AI_MEMBERS);return head+'<div>'+list.map(function(m){var arr=rooms[m.name]||[];var last=arr[arr.length-1];return '<button data-act="memo-room" data-id="'+esc(m.name)+'" style="display:flex;gap:12px;align-items:center;width:100%;text-align:left;padding:14px;border:0;border-bottom:1px solid #eee;background:#fff"><span style="width:52px;height:52px;border-radius:50%;background:'+esc(m.color||'#999')+';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none">'+esc(m.short||m.name.slice(0,2))+'</span><span style="flex:1;min-width:0"><b>'+esc(m.name)+'</b><br><small style="color:#777">'+esc(last?last.text:'기재된 메모 없음')+'</small></span><small>'+arr.length+'개</small></button>';}).join('')+'</div>';}var arr2=rooms[cur]||[];var cards=arr2.length?arr2.map(function(x){var a=memoMember(x.author);return '<article style="display:flex;gap:12px;background:#fff;border:1px solid #eee;border-radius:16px;padding:14px;margin:10px 0"><span style="width:48px;height:48px;border-radius:50%;background:'+esc(a.color||'#999')+';color:#fff;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none">'+esc(a.short||a.name.slice(0,2))+'</span><div style="flex:1;min-width:0"><b>'+esc(x.author||'예나님')+'</b> <small style="color:#888">'+esc(x.time||'')+'</small><p style="white-space:pre-wrap;margin:6px 0 0">'+esc(x.text||'')+'</p></div></article>';}).join(''):'<p style="color:#777">아직 기재된 메모가 없습니다.</p>';var opts=['예나님'].concat(AI_MEMBERS.map(function(m){return m.name;})).map(function(n){return '<option'+(n===cur?' selected':'')+'>'+esc(n)+'</option>';}).join('');return head+'<button data-act="memo-back">← 메모장 목록</button><h2>'+esc(cur)+'</h2>'+cards+'<div style="background:#fafafa;border:1px solid #eee;border-radius:16px;padding:14px;margin-top:16px"><label>기재한 뮤즈</label><select id="memo-author" style="width:100%;padding:10px;margin:6px 0">'+opts+'</select><textarea id="memo-text" rows="3" placeholder="기재할 메모" style="width:100%;padding:10px;box-sizing:border-box"></textarea><button data-act="memo-add2" style="width:100%;padding:12px;margin-top:8px;font-weight:800">메모 기재</button></div>';}catch(e){return '<div class="page-head"><h1>메모장</h1><p>'+esc(e.message)+'</p></div>';}} function pfOf(it){var s=((it.platform||'')+' '+(it.postUrl||it.submitUrl||it.link||'')+' '+(it.category||'')).toLowerCase();if(s.indexOf('youtube')>=0||s.indexOf('youtu.be')>=0||s.indexOf('유튜브')>=0)return 'youtube';if(s.indexOf('tiktok')>=0||s.indexOf('틱톡')>=0)return 'tiktok';if(s.indexOf('naver')>=0||s.indexOf('클립')>=0)return 'clip';return 'instagram';} function platformFeedHTML(){try{var cur=state.ui.feedPlatform||'instagram';var f=state.ui.feedFilter||'all';var tabs=[['instagram','인스타그램'],['youtube','유튜브'],['tiktok','틱톡'],['clip','네이버 클립']];var items=((state.cal&&state.cal.items)||[]).concat(state.campaigns||[]);var seen={};items=items.filter(function(it){var k=it&&(it.id||JSON.stringify(it).slice(0,80));if(!it||seen[k])return false;seen[k]=1;return pfOf(it)===cur;});if(cur==='instagram'&&f!=='all'){items=items.filter(function(it){var s=((it.category||'')+' '+(it.type||'')+' '+(it.postUrl||''));if(f==='collab')return /협업|협찬|collab/i.test(s)||it.collab;if(f==='reels')return /릴스|reel/i.test(s);return !/릴스|reel/i.test(s);});}var head='<div class="page-head"><h1>피드</h1><p>플랫폼별로 따로 봅니다.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">'+tabs.map(function(t){return '<button data-act="pf-tab" data-id="'+t[0]+'" style="padding:10px 14px;border-radius:999px;font-weight:'+(cur===t[0]?'800':'400')+'">'+t[1]+'</button>';}).join('')+'</div>';if(cur==='instagram'){head+='<div style="display:flex;gap:8px;margin:8px 0">'+[['all','전체'],['reels','릴스'],['feed','피드'],['collab','협업만 보기']].map(function(t){return '<button data-act="pf-filter" data-id="'+t[0]+'" style="padding:8px 12px;border-radius:999px;font-weight:'+(f===t[0]?'800':'400')+'">'+t[1]+'</button>';}).join('')+'</div>';}var cols=cur==='instagram'?'repeat(3,1fr)':(cur==='youtube'?'1fr':'repeat(2,1fr)');var ratio=cur==='youtube'?'16/9':(cur==='instagram'?'1/1':'9/16');var cards=items.length?items.map(function(it){var url=it.postUrl||it.submitUrl||it.link||'#';var thumb=it.thumb||it.thumbnail||it.image||it.thumbUrl||'';var title=String(it.title||it.brand||it.name||it.caption||'게시물').split(String.fromCharCode(10))[0];var collab=/협업|협찬|collab/i.test(it.category||'')||it.collab;var reels=/릴스|reel/i.test((it.category||'')+(it.type||'')+url);var src=it.sourceUrl||it.folderUrl||it.driveUrl||'';return '<article style="background:#fff;border:1px solid #eee;border-radius:14px;overflow:hidden"><a href="'+esc(url)+'" target="_blank" rel="noopener" style="color:inherit;text-decoration:none">'+(thumb?'<img src="'+esc(thumb)+'" style="width:100%;aspect-ratio:'+ratio+';object-fit:cover;display:block">':'<div style="aspect-ratio:'+ratio+';background:#f3f0ff;display:flex;align-items:center;justify-content:center;padding:10px;text-align:center">'+esc(title)+'</div>')+'<div style="padding:10px"><small>'+(collab?'협업 · ':'')+(cur==='instagram'?(reels?'릴스 · ':'피드 · '):'')+esc(it.postDate||it.date||it.postedAt||'')+'</small><p style="margin:4px 0;font-weight:700">'+esc(title)+'</p></div></a><div style="padding:0 10px 10px">'+(src?'<a href="'+esc(src)+'" target="_blank" rel="noopener">원본</a>':'<small style="color:#999">원본 미연결</small>')+'</div></article>';}).join(''):'<p style="color:#777">이 플랫폼에 표시할 게시물이 아직 없습니다. 협업 게시물이 연결되면 여기에 보입니다.</p>';return head+'<div style="display:grid;grid-template-columns:'+cols+';gap:10px">'+cards+'</div>';}catch(e){return '<div class="page-head"><h1>피드</h1><p>'+esc(e.message)+'</p></div>';}} document.addEventListener('click',function(ev){var b=ev.target.closest&&ev.target.closest('[data-act]');if(!b)return;var act=b.getAttribute('data-act');var id=b.getAttribute('data-id')||'';if(act==='memo-room'){state.ui.memoRoom=id;render();}else if(act==='memo-back'){state.ui.memoRoom='';render();}else if(act==='memo-add2'){var t=document.getElementById('memo-text');var a=document.getElementById('memo-author');if(!t||!t.value.trim())return;var rooms=memoStore();var room=state.ui.memoRoom||'전체 메모방';rooms[room]=rooms[room]||[];rooms[room].push({author:a?a.value:'예나님',text:t.value.trim(),time:new Date().toLocaleString('ko-KR')});if(typeof saveSoon==='function')saveSoon();if(typeof scheduleAutoSync==='function')scheduleAutoSync();render();}else if(act==='pf-tab'){state.ui.feedPlatform=id;render();}else if(act==='pf-filter'){state.ui.feedFilter=id;render();}}); window.__AI_HUB__ = {
    version: APP_VERSION,
    getState: function () { return state; },
    getTheme: function () { return readTheme(); },
    hasApiKey: function () { return !!readApiKey(); },
    buildOrderSheet: buildOrderSheet,
    approvalCount: function () { return allApprovals().length; },
    refresh: function () { return refreshAll(); },
    render: function () { render(); },
    openStory: openStory,
    closeStory: closeStory,
    openNote: openNote,
    closeNote: closeNote,
    openRoom: openRoom,
    feedCards: feedCards,
    normCalItems: normCalItems,
    canonRoomId: canonRoomId,
    bgPullNow: bgPullNow,
    bgStatus: function () { return { canRun: bgCanRun(), pulling: bgRuntime.pulling, deferred: bgRuntime.deferred, timer: !!bgRuntime.timer, intervalMs: bgRuntime.intervalMs }; },
    rgState: function () { return { zoom: rgRuntime.zoom, cx: rgRuntime.cx, cy: rgRuntime.cy }; }
  };
})();
