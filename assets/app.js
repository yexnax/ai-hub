/*!
 * yexnax/ai-hub — 아지트 (예나 · AI 9명 공용 · 피클 4 · 뮤즈 5 · 예나님 = 10명)
 * 5탭: 💬 AI 공용 채팅방 · ✅ 결재 대기 · (•͈ᴗ•͈) 카오모지 · ⚙️ 연동·관리 · 🎬 편집 견본판
 * 저장: 브라우저 localStorage + (선택) Google Apps Script 웹앱 실시간 동기화
 * 공개 페이지이므로 개인 연락처·이메일·토큰은 넣지 않습니다.
 */
(function () {
  'use strict';

  /* ══════════════════════════════════════════════════════════════
     1. 상수 — 멤버 10명 (AI 9 + 예나님)
     ══════════════════════════════════════════════════════════════ */
  var MEMBERS = [
    { name: '예나님', kind: 'owner', role: '대표 · 최종 결재', device: '예나님' },
    { name: '폴드 레노버 노트북 피클', kind: 'pickle', role: '총괄 · 메일·협상·브리핑·Apps Script', device: '폴드 레노버 노트북 피클' },
    { name: '알도큐브 피클', kind: 'pickle', role: '까다로운 앱 플랫폼 · 검수', device: '알도큐브 피클' },
    { name: '아이폰14·레노버 P11 피클', kind: 'pickle', role: '영상 최종 편집 · 품질 검수', device: '아이폰14·레노버 P11 피클' },
    { name: '맥북 피클', kind: 'pickle', role: '수익 분석 · Drive·외장하드', device: '맥북 피클' },
    { name: '폴드·알도큐브 뮤즈', kind: 'muse', role: '영상 업로드 · 캡션 · 링크 기록', device: '폴드·알도큐브 뮤즈' },
    { name: '레노버 P11 뮤즈', kind: 'muse', role: '체험단 신청 · 블로그 · 이벤트', device: '레노버 P11 뮤즈' },
    { name: '아이폰14·맥북 크롬 뮤즈', kind: 'muse', role: '해외 협찬 · 웹 신청 · bletter.kr', device: '아이폰14·맥북 크롬 뮤즈' },
    { name: '맥북 앱 뮤즈', kind: 'muse', role: '맥북 로컬 정리 · 클린본 체크', device: '맥북 앱 뮤즈' },
    { name: '레노버 노트북 뮤즈', kind: 'muse', role: '가벼운 웹 · 메모 · 보조', device: '레노버 노트북 뮤즈' }
  ];
  var MEMBER_NAMES = MEMBERS.map(function (m) { return m.name; });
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
    { id: 'd_global_plat', cat: 'decide', group: '오늘·내일 급한 결정', device: '아이폰14·맥북 크롬 뮤즈', devColor: 'blue', priority: 'urgent',
      title: '고단가 해외·국내 유료 매칭 플랫폼 가입', desc: 'Upfluence · GRIN · ShopMy · Connector Club · 콜랩파이 · Koreator.',
      rec: '추천: 무료 시작 가능한 1~2곳만 시범 가입' },
    { id: 'd_kt_genie', cat: 'decide', group: '오늘·내일 급한 결정', device: '아이폰14·레노버 P11 피클', devColor: 'amber', priority: 'urgent',
      title: '필름메이커스 KT스튜디오지니 지원', desc: '아이폰14·레노버 P11 피클이 1줄 요약 설명 올린 뒤 결정.' },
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
    { id: 'd_bletter_supa', cat: 'decide', group: '돈·계정·보안 결정', device: '아이폰14·맥북 크롬 뮤즈', devColor: 'blue',
      title: '브레터 Supabase SQL · Send-as ON + Google AI Pro 5TB 포토 백업', rec: '추천: 진행' },
    { id: 'd_meta_chwi', cat: 'decide', group: '돈·계정·보안 결정', device: '공통', devColor: 'gray',
      title: '메타 취향 오피셜(chwihyang_official) 계정 센터 배정', desc: '이메일당 인스타 최대 5개 기준.', rec: '추천: 상업/포트폴리오 묶음' },
    { id: 'd_yetable_left', cat: 'decide', group: '돈·계정·보안 결정', device: '폴드·알도큐브 뮤즈', devColor: 'teal',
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
    { id: 'd_bletter_sns', cat: 'decide', group: '가볍게 확인', device: '아이폰14·맥북 크롬 뮤즈', devColor: 'blue',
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
    opinion: { label: '의견 대기', tag: 't-amber' },
    reask: { label: '재승인 요청', tag: 't-blue' }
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

  var TABS = [
    { key: 'chat', label: '💬 AI 공용 채팅방', short: '💬 채팅방' },
    { key: 'approvals', label: '✅ 결재 대기', short: '✅ 결재 대기' },
    { key: 'moji', label: '(•͈ᴗ•͈) 카오모지', short: '카오모지' },
    { key: 'sync', label: '⚙️ 연동·관리', short: '⚙️ 연동·관리' },
    { key: 'edit', label: '🎬 편집 견본판', short: '🎬 편집 견본판' }
  ];

  var STORE_KEY = 'yexna_ai_hub_v1';
  var APP_VERSION = '1.0.0';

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
  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function $(id) { return document.getElementById(id); }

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
      edit: {
        layout: 'A-1', sub_tpl: 'SUB-01', colorMode: 'basic', color: 'C-01',
        mood: 'MOOD-01', strength: '기본', font: 'f19', xscale: 'XS-100',
        titleText: '', subText: ''
      },
      ui: {
        tab: 'chat', chatFilter: 'all', chatQuery: '', apFilter: 'all', apQuery: '',
        apOpen: {}, opEditing: null, mojiCat: '전체', mojiQuery: '',
        fontQuery: '', fontLang: '전체'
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

  function getJson(url) {
    return fetch(url, { method: 'GET', redirect: 'follow', cache: 'no-store' }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function postJson(url, payload) {
    return fetch(url, {
      method: 'POST', redirect: 'follow',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(payload)
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function withQuery(url, q) {
    return url + (url.indexOf('?') >= 0 ? '&' : '?') + q;
  }

  function doPing() {
    var url = syncUrl();
    if (!url) { toast('Apps Script 웹앱 URL을 먼저 넣어 주세요.'); return Promise.resolve(false); }
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(url)) {
      toast('URL 형식이 아니에요. https://script.google.com/macros/s/…/exec 를 넣어 주세요.');
      return Promise.resolve(false);
    }
    toast('연결 테스트 중…');
    return getJson(withQuery(url, 'action=ping&t=' + Date.now()))
      .then(function (data) {
        if (!data || data.ok !== true) throw new Error((data && data.error) || '응답 오류');
        syncRuntime.lastPing = data;
        state.sync.lastMsg = '연결 확인 ✅ ' + (data.spreadsheet && data.spreadsheet.name ? data.spreadsheet.name : 'Apps Script') + ' · 채팅 ' + ((data.counts && data.counts.chat) || 0) + '행 · 결재 ' + ((data.counts && data.counts.approvals) || 0) + '행';
        saveState(); render();
        toast('연결 확인 ✅');
        return true;
      })
      .catch(function (err) {
        syncRuntime.lastPing = null;
        state.sync.lastMsg = '연결 실패 ❌ ' + (err && err.message ? err.message : err);
        saveState(); render();
        toast('연결 실패 — URL·배포 권한(Anyone)을 확인해 주세요.');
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
    if (!url) { if (manual) toast('Apps Script 웹앱 URL을 먼저 넣어 주세요.'); return Promise.resolve(false); }
    if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec/.test(url)) {
      if (manual) toast('URL 형식이 아니에요. https://script.google.com/macros/s/…/exec');
      return Promise.resolve(false);
    }
    if (syncRuntime.busy) return Promise.resolve(false);
    syncRuntime.busy = true;
    if (manual) { state.sync.lastMsg = '동기화 중…'; renderSyncOnly(); }
    return postJson(url, {
      action: 'sync', client: 'ai-hub-web', appVersion: APP_VERSION,
      syncedAt: new Date().toISOString(),
      chat: state.chat,
      approvals: approvalSyncArray()
    }).then(function (data) {
      if (!data || data.ok !== true) throw new Error((data && data.error) || '응답 오류');
      if (Array.isArray(data.chat)) state.chat = normalizeChat(data.chat);
      if (Array.isArray(data.approvals)) mergeServerApprovals(data.approvals);
      state.sync.lastSync = new Date().toISOString();
      state.sync.dirty = 0;
      state.sync.lastMsg = '동기화 완료 ✅ ' + (data.message || ('채팅 ' + state.chat.length + ' · 결재 ' + allApprovals().length + '건'));
      saveState();
      if (manual) { render(); toast('동기화 완료 ✅'); }
      else renderSyncPill();
      return true;
    }).catch(function (err) {
      state.sync.lastMsg = '동기화 실패 ❌ ' + (err && err.message ? err.message : err);
      saveState();
      if (manual) { render(); toast('동기화 실패 — 잠시 뒤 다시 시도해 주세요.'); }
      return false;
    }).then(function (v) {
      syncRuntime.busy = false;
      renderSyncPill();
      return v;
    });
  }

  function normalizeChat(arr) {
    return arr.slice().sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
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
      state.ui.tab = 'sync';
      saveState(); render();
      toast('JSON을 복원했어요.');
    } catch (e) {
      toast('복원 실패 — AI 허브 백업 JSON 파일인지 확인해 주세요.');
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

  function addChat(from, to, text, status) {
    var m = {
      id: uid('m'), ts: Date.now(),
      from: MEMBER_NAMES.indexOf(from) >= 0 ? from : '예나님',
      to: to || '전체', status: CHAT_STATUSES.indexOf(status) >= 0 ? status : '요청',
      text: String(text || '').trim()
    };
    if (!m.text) return null;
    state.chat.unshift(m);
    saveSoon(); markDirty();
    return m;
  }

  function memberDevice(name) {
    for (var i = 0; i < MEMBERS.length; i++) if (MEMBERS[i].name === name) return MEMBERS[i].device;
    return '공통';
  }

  function chatDoneCount() {
    return state.chat.filter(function (m) { return m.status === '완수 ✅'; }).length;
  }
  function apPendingCount() {
    return allApprovals().filter(function (it) {
      var st = getApState(it.id).status;
      return it.cat !== 'waiting' && (st === 'todo' || st === 'opinion' || st === 'reask');
    }).length;
  }

  /* ══════════════════════════════════════════════════════════════
     9. 디자인 데이터 (design-data.js)
     ══════════════════════════════════════════════════════════════ */
  function designData() {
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
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return arr[0] || { id: id, name: id };
  }
  function pickFont(id) {
    var arr = designData().pick.fonts || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return arr[0] || { id: id, name: 'F-19 나눔스퀘어 라운드', code: 'F-19', tags: [] };
  }
  function pickXscale(code) {
    var arr = designData().pick.font_xscale || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].code === code) return arr[i];
    return arr.find ? arr.find(function (x) { return x.code === 'XS-100'; }) || arr[0] : arr[0] || { code: code, fscx: 100, ratio: 1 };
  }

  function buildOrderSheet() {
    var ed = state.edit;
    var dd = designData();
    var layout = pickLayout(ed.layout);
    var sub = pickSub(ed.sub_tpl);
    var xs = pickXscale(ed.xscale);
    var font = pickFont(ed.font);
    var colorCode, colorEasy, colorFfmpeg;

    if (ed.colorMode === 'mood') {
      var mood = pickMood(ed.mood);
      colorCode = mood.name + ' · ' + ed.strength;
      colorEasy = mood.name + ' × ' + ed.strength;
      colorFfmpeg = mood.name + ' / 강도 ' + ed.strength + ' (' + (mood.id || '') + '-' + ed.strength + ')';
    } else {
      var basic = pickColorBasic(ed.color);
      colorCode = basic.code;
      colorEasy = basic.code + ' (' + basic.name + ')';
      colorFfmpeg = basic.code;
    }
    var fontLabel = (font.code ? font.code + ' ' : '') + font.name + (font.code ? '' : ' (코드 data.js 확인)');
    var gulim = (font.tags || []).indexOf('굴림 느낌') >= 0 ? ' · 굴림 느낌' : '';
    var titleText = (ed.titleText || '').trim();
    var subText = (ed.subText || '').trim();

    var easyLines = [
      '[예나님용 쉬운 요약]',
      '🎬 편집 주문서 · ' + fmtTime(Date.now()),
      '',
      '· 제목 템플릿 : ' + layout.code + ' — ' + (layout.name || '') + ' (첫 0~3초 고정 타이틀)',
      '· 자막 템플릿 : ' + sub.code + ' — 본문 말자막 전용 · 안전선 y=300~1550 (하단 금지)',
      '· 색감·무드 : ' + colorEasy,
      '· 폰트 : ' + fontLabel + gulim,
      '· 장평(가로 폭) : ' + xs.code + ' (' + Math.round((xs.ratio || 1) * 100) + '%' + (xs.code === 'XS-100' ? ' · 기본' : '') + ')'
    ];
    if (titleText) easyLines.push('· 제목 문구 : ' + titleText);
    if (subText) easyLines.push('· 자막 문구 : ' + subText);
    easyLines.push('· 총 옵션 그룹 : ' + ((dd.meta && dd.meta.counts && dd.meta.counts.optionGroups) || 39) + '개 중 위 선택값 적용');

    // FFmpeg 스펙 — data.js에 ffmpeg 수치가 있으면 그대로, 없으면 확정 규칙만 명시
    var specLines = [];
    specLines.push('[편집장 FFmpeg 실행 스펙]');
    specLines.push('pick.layout = ' + layout.code);
    specLines.push('pick.sub_tpl = ' + sub.code);
    specLines.push('pick.color = ' + colorFfmpeg);
    specLines.push('pick.font = ' + (font.code || 'F-?? (data.js 연결 시 확정) ') + '   # ' + font.name + gulim);
    specLines.push('pick.fontfile = ' + (font.fontfile || ('<' + font.name + ' 폰트 파일 경로 — design-data.js fontfile 값 그대로>')));
    specLines.push('pick.font_xscale = ' + xs.code + '   # \\fscx' + xs.fscx);
    specLines.push('pick.safe_line = y=300~1550 (하단 금지)');
    if (titleText) specLines.push('pick.title_text = ' + titleText);
    if (subText) specLines.push('pick.sub_text = ' + subText);
    specLines.push('');

    var ffs = [];
    function collect(obj) {
      if (!obj || !obj.ffmpeg) return;
      Object.keys(obj.ffmpeg).forEach(function (k) {
        if (obj.ffmpeg[k] != null && obj.ffmpeg[k] !== '') ffs.push(k + ' = ' + obj.ffmpeg[k]);
      });
    }
    collect(layout); collect(sub);
    if (ed.colorMode === 'mood') collect(pickMood(ed.mood)); else collect(pickColorBasic(ed.color));
    collect(font);
    if (dd.meta && dd.meta.ffmpeg) collect(dd.meta);

    if (ffs.length) {
      ffs.forEach(function (l) { specLines.push(l); });
    } else {
      specLines.push('# drawtext / eq·colorbalance / setpts·atempo / afftdn / loudnorm / crop·scale');
      specLines.push('drawtext      = <' + layout.code + ' · ' + sub.code + ' · ' + font.name + ' 항목의 data.js drawtext 수치 그대로>');
      specLines.push('eq/colorbalance = <' + colorFfmpeg + ' 항목의 data.js 수치 그대로>');
      specLines.push('setpts/atempo = <data.js 수치 그대로>');
      specLines.push('afftdn        = <data.js 수치 그대로>');
      specLines.push('loudnorm      = <data.js 수치 그대로>');
      specLines.push('crop/scale    = <data.js 수치 그대로>');
    }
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
    var counts = { chat: state.chat.filter(function (m) { return m.status !== '완수 ✅'; }).length, approvals: apPendingCount() };
    var html = TABS.map(function (t) {
      var active = state.ui.tab === t.key ? ' active' : '';
      var cnt = counts[t.key] ? '<span class="cnt">' + counts[t.key] + '</span>' : '';
      return '<button type="button" class="tab' + active + '" data-act="tab" data-key="' + t.key + '">' + esc(t.short) + cnt + '</button>';
    }).join('');
    var el = $('tabs'); if (el) el.innerHTML = html;
  }

  function renderSyncPill() {
    var el = $('syncPill'); if (!el) return;
    var on = !!(state.sync.url && state.sync.lastSync);
    var pending = state.sync.dirty > 0;
    el.className = 'sync-pill' + (pending ? (state.sync.url ? ' pending' : '') : (on ? ' ok' : ''));
    var txt = !state.sync.url ? '시트 연동 전' : (pending ? '동기화 대기 ' + state.sync.dirty : (on ? '시트 동기화됨' : '연동 대기'));
    el.innerHTML = '<i></i>' + esc(txt);
  }

  function render(opts) {
    opts = opts || {};
    renderTabs();
    renderSyncPill();
    var app = $('app'); if (!app) return;
    var html = '';
    if (state.ui.tab === 'chat') html = chatHTML();
    else if (state.ui.tab === 'approvals') html = approvalsHTML();
    else if (state.ui.tab === 'moji') html = mojiHTML();
    else if (state.ui.tab === 'sync') html = syncHTML();
    else if (state.ui.tab === 'edit') html = editHTML();
    app.innerHTML = html;
    if (opts.focusId) {
      var f = $(opts.focusId);
      if (f) {
        f.focus();
        if (f.setSelectionRange && typeof f.value === 'string') {
          try { f.setSelectionRange(f.value.length, f.value.length); } catch (e) { /* noop */ }
        }
      }
    }
  }

  function renderSyncOnly() {
    if (state.ui.tab === 'sync') { var box = $('syncStatusBox'); if (box) box.innerHTML = syncStatusHTML(); }
  }

  /* ══════════════════════════════════════════════════════════════
     11. 탭 1 — 💬 AI 공용 채팅방
     ══════════════════════════════════════════════════════════════ */
  function chatFiltered() {
    var q = (state.ui.chatQuery || '').trim().toLowerCase();
    return state.chat.filter(function (m) {
      if (state.ui.chatFilter !== 'all' && m.status !== state.ui.chatFilter) return false;
      if (q) {
        var hay = (m.text + ' ' + m.from + ' ' + m.to + ' ' + m.status).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function chatHTML() {
    var total = state.chat.length;
    var done = chatDoneCount();
    var pct = total ? Math.round((done / total) * 100) : 0;
    var counts = { all: total };
    CHAT_STATUSES.forEach(function (s) { counts[s] = state.chat.filter(function (m) { return m.status === s; }).length; });

    var chips = CHAT_FILTERS.map(function (f) {
      return '<button type="button" class="chip' + (state.ui.chatFilter === f.key ? ' active' : '') + '" data-act="chat-filter" data-val="' + esc(f.key) + '">' + esc(f.label) + '<span class="cnt">' + (counts[f.key] || 0) + '</span></button>';
    }).join('');

    var fromOpts = MEMBERS.map(function (m) {
      return '<option' + (state.draft.chatFrom === m.name ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');
    var toOpts = '<option' + (state.draft.chatTo === '전체' ? ' selected' : '') + '>전체</option>' + MEMBERS.map(function (m) {
      return '<option' + (state.draft.chatTo === m.name ? ' selected' : '') + '>' + esc(m.name) + '</option>';
    }).join('');
    var stOpts = CHAT_STATUSES.map(function (s) {
      return '<option' + (state.draft.chatStatus === s ? ' selected' : '') + '>' + esc(s) + '</option>';
    }).join('');

    var list = chatFiltered();
    var listHTML = list.length ? list.map(chatMsgHTML).join('') : '<div class="empty">조건에 맞는 메시지가 없어. 위에서 새 요청을 남겨 봐 ˙ᵕ˙</div>';

    return ''
      + '<section class="hero">'
      + '  <div class="hero-top"><div><h1>💬 AI 공용 채팅방</h1>'
      + '  <p class="hero-sub">피클 4 · 뮤즈 5 · 예나님 = 10명이 함께 보는 요청·진행·완수 보드</p></div>'
      + '  <div class="hero-acts"><span class="hero-badge">완수율 ' + pct + '%</span></div></div>'
      + '  <div class="progress-wrap"><div class="progress-meta"><span>완수 ✅ <strong>' + done + '</strong> / ' + total + '건</span><span>' + pct + '%</span></div>'
      + '  <div class="track"><div class="bar" style="width:' + pct + '%"></div></div></div>'
      + '  <div class="metrics">'
      + '    <button type="button" class="metric" data-act="chat-filter" data-val="요청"><div class="metric-val">' + counts['요청'] + '<span>건</span></div><div class="metric-lbl">요청</div></button>'
      + '    <button type="button" class="metric" data-act="chat-filter" data-val="진행 중"><div class="metric-val">' + counts['진행 중'] + '<span>건</span></div><div class="metric-lbl">진행 중</div></button>'
      + '    <button type="button" class="metric" data-act="chat-filter" data-val="결재 필요"><div class="metric-val">' + counts['결재 필요'] + '<span>건</span></div><div class="metric-lbl">결재 필요</div></button>'
      + '    <button type="button" class="metric" data-act="chat-filter" data-val="완수 ✅"><div class="metric-val">' + counts['완수 ✅'] + '<span>건</span></div><div class="metric-lbl">완수 ✅</div></button>'
      + '  </div>'
      + '</section>'
      + '<section class="card">'
      + '  <div class="sec-title">✏️ 새 메시지 <span class="hint">보낸이 · 받는이 · 상태 태그</span></div>'
      + '  <form class="compose" data-submit="send-chat">'
      + '    <div class="compose-row">'
      + '      <div class="field"><label>보낸이</label><select data-change="chat-from">' + fromOpts + '</select></div>'
      + '      <div class="field"><label>받는이</label><select data-change="chat-to">' + toOpts + '</select></div>'
      + '      <div class="field"><label>상태 태그</label><select data-change="chat-status">' + stOpts + '</select></div>'
      + '    </div>'
      + '    <div class="field"><label>내용</label><textarea id="chatText" data-input="chat-text" placeholder="요청·진행·완수 내용을 적어 주세요.">' + esc(state.draft.chatText) + '</textarea></div>'
      + '    <button type="submit" class="btn btn-accent btn-full">채팅방에 남기기</button>'
      + '  </form>'
      + '</section>'
      + '<div class="chips scroll" style="margin-bottom:8px">' + chips + '</div>'
      + '<input class="search" id="chatQuery" type="search" data-input="chat-query" value="' + esc(state.ui.chatQuery || '') + '" placeholder="메시지·보낸이·받는이 검색" style="margin-bottom:10px">'
      + listHTML;
  }

  function chatMsgHTML(m) {
    var isDone = m.status === '완수 ✅';
    var statusTag = m.status === '완수 ✅' ? 't-green' : (m.status === '진행 중' ? 't-blue' : (m.status === '결재 필요' ? 't-amber' : 't-gray'));
    var toggleLabel = isDone ? '완수 ✅ · 되돌리기' : (m.status === '진행 중' ? '진행 중 → 완수 ✅' : '미완 → 진행 중');
    return ''
      + '<article class="msg' + (isDone ? ' done' : '') + '">'
      + '  <div class="msg-top">'
      + '    <span class="msg-from">' + esc(m.from) + '</span><span class="msg-arrow">→</span><span class="msg-to">' + esc(m.to) + '</span>'
      + '    <span class="tag ' + statusTag + '">' + esc(m.status) + '</span>'
      + '    <span class="msg-time">' + esc(fmtTime(m.ts)) + '</span>'
      + '  </div>'
      + '  <div class="msg-text">' + esc(m.text) + '</div>'
      + '  <div class="msg-acts">'
      + '    <button type="button" class="btn ' + (isDone ? 'btn-green on' : (m.status === '진행 중' ? 'btn-blue' : '')) + '" data-act="chat-toggle" data-id="' + esc(m.id) + '">' + toggleLabel + '</button>'
      + '    <button type="button" class="btn btn-amber" data-act="chat-to-approval" data-id="' + esc(m.id) + '">결재로 올리기</button>'
      + '    <button type="button" class="btn" data-act="chat-delete" data-id="' + esc(m.id) + '">삭제</button>'
      + '  </div>'
      + '</article>';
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
    var first = m.text.split('\n')[0].trim();
    var title = first.length > 58 ? first.slice(0, 58) + '…' : first;
    var device = m.from === '예나님' ? (m.to === '전체' ? '공통' : m.to) : memberDevice(m.from);
    var item = {
      id: uid('c'), cat: 'decide', group: '채팅방에서 올라온 결재', device: device, devColor: device === '공통' ? 'gray' : 'teal',
      title: title || '(제목 없음)',
      desc: '[' + m.from + ' → ' + m.to + '] ' + m.text,
      rec: '', createdAt: new Date().toISOString()
    };
    state.customApprovals.push(item);
    state.approvals[item.id] = { status: 'todo', opinion: '', updatedAt: new Date().toISOString() };
    m.status = '결재 필요';
    saveSoon(); markDirty(); render();
    toast('✅ 결재 대기에 올렸어! (탭 ✅ 결재 대기)');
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
      bodyHTML = '<div class="empty">조건에 맞는 결재 항목이 없어. ' + (q ? '검색어를 바꿔 봐.' : '여기 남은 항목이 없어! ˙ᵕ˙') + '</div>';
    } else {
      order.forEach(function (gname) {
        var list = byGroup[gname];
        var meta = GROUP_META[gname] || { dot: 'gray' };
        var autoOpen = !!(q || state.ui.apFilter !== 'all');
        var isOpen = autoOpen ? true : (Object.prototype.hasOwnProperty.call(state.ui.apOpen, gname) ? state.ui.apOpen[gname] : !!meta.defaultOpen);
        bodyHTML += ''
          + '<section class="group' + (isOpen ? ' open' : '') + '" data-group="' + esc(gname) + '">'
          + '  <button type="button" class="group-head" data-act="ap-toggle-group" data-group="' + esc(gname) + '">'
          + '    <span class="group-left"><span class="dot ' + meta.dot + '"></span><span class="group-title">' + esc(gname) + '</span></span>'
          + '    <span class="group-right">' + list.length + '건 <span class="chev">⌄</span></span>'
          + '  </button>'
          + '  <div class="group-body">' + list.map(approvalItemHTML).join('') + '</div>'
          + '</section>';
      });
    }

    return ''
      + '<section class="hero">'
      + '  <div class="hero-top"><div><h1>✅ 결재 대기</h1>'
      + '  <p class="hero-sub">승인 · 거절 · 의견 · 재승인 요청까지 한 곳에서 (기기명 표기)</p></div>'
      + '  <div class="hero-acts"><span class="hero-badge">' + items.length + '건</span></div></div>'
      + '  <div class="progress-wrap"><div class="progress-meta"><span>승인·거절 완료 <strong>' + closed + '</strong> / ' + items.length + '건</span><span>' + pct + '%</span></div>'
      + '  <div class="track"><div class="bar" style="width:' + pct + '%"></div></div></div>'
      + '  <div class="metrics three">'
      + '    <button type="button" class="metric" data-act="ap-filter" data-val="decide"><div class="metric-val">' + pendingCnt + '<span>건</span></div><div class="metric-lbl">대기 중</div></button>'
      + '    <button type="button" class="metric" data-act="ap-filter" data-val="review"><div class="metric-val">' + opinionCnt + '<span>건</span></div><div class="metric-lbl">의견·재승인</div></button>'
      + '    <button type="button" class="metric" data-act="ap-filter" data-val="closed"><div class="metric-val">' + closed + '<span>건</span></div><div class="metric-lbl">승인·거절 완료</div></button>'
      + '  </div>'
      + '</section>'
      + '<div class="chips scroll" style="margin-bottom:8px">' + chips + '</div>'
      + '<input class="search" id="apQuery" type="search" data-input="ap-query" value="' + esc(state.ui.apQuery || '') + '" placeholder="기기 이름·캠페인·사이트 검색 (예: 맥북, 4blog, 레노버)" style="margin-bottom:10px">'
      + bodyHTML;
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
      + (it.desc ? '<div class="item-desc">' + esc(it.desc) + '</div>' : '')
      + (it.rec ? '<div class="item-rec">' + esc(it.rec) + '</div>' : '')
      + opinionHTML + editorHTML
      + '  <div class="item-acts">'
      + '    <button type="button" class="btn btn-green' + (st.status === 'approved' ? ' on' : '') + '" data-act="ap-status" data-id="' + esc(it.id) + '" data-status="approved">✓ 승인</button>'
      + '    <button type="button" class="btn btn-red' + (st.status === 'rejected' ? ' on' : '') + '" data-act="ap-status" data-id="' + esc(it.id) + '" data-status="rejected">✕ 거절</button>'
      + '    <button type="button" class="btn btn-amber' + (st.opinion || editing ? ' on' : '') + '" data-act="ap-opinion-open" data-id="' + esc(it.id) + '">💬 의견 남기기</button>'
      + '    <button type="button" class="btn btn-blue' + (st.status === 'reask' ? ' on' : '') + '" data-act="ap-reask" data-id="' + esc(it.id) + '"' + (canReask ? '' : ' disabled title="의견 대기 또는 거절 상태에서 사용할 수 있어요"') + '>↻ 재승인 요청</button>'
      + (closed ? '<button type="button" class="btn" data-act="ap-reset" data-id="' + esc(it.id) + '">대기로 되돌리기</button>' : '')
      + '  </div>'
      + '</div>';
  }

  function apLog(toDevice, text, status) {
    addChat('예나님', toDevice || '전체', text, status || '요청');
  }

  function apSetStatus(id, status) {
    var it = baseItem(id); if (!it) return;
    setApState(id, { status: status });
    if (status === 'approved') toast('승인 처리 ✅ · ' + it.title.slice(0, 22));
    else if (status === 'rejected') toast('거절 처리 · ' + it.title.slice(0, 22));
    else toast('대기로 되돌렸어.');
    render();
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
    setApState(id, { status: 'opinion', opinion: text });
    state.ui.opEditing = null;
    apLog(it.device && it.device !== '공통' ? it.device : '전체', '[결재 의견] ' + it.title + '\n' + text, '요청');
    toast('의견을 저장했어. 상태 → 의견 대기 · 채팅방에 로그 남김');
    render();
  }

  function apReask(id) {
    var it = baseItem(id); if (!it) return;
    var st = getApState(id);
    if (!(st.status === 'opinion' || st.status === 'rejected' || st.status === 'reask')) return;
    setApState(id, { status: 'reask' });
    addChat('폴드 레노버 노트북 피클', '예나님',
      '[재승인 요청] ' + it.title + ' — 예나님 의견을 반영해 수정 후 다시 올렸어요.' + (st.opinion ? '\n(반영 의견: ' + st.opinion + ')' : ''),
      '결재 필요');
    toast('재승인 요청으로 올렸어! 채팅방에도 남겼어.');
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
      return ''
        + '<div class="moji-card">'
        + '  <div class="moji-char">' + esc(k.char) + '</div>'
        + '  <div class="moji-name">' + esc(k.name) + ' · ' + esc(k.cat) + '</div>'
        + '  <div class="moji-acts">'
        + '    <button type="button" class="btn btn-accent" data-act="moji-copy" data-idx="' + k._i + '">복사</button>'
        + '    <button type="button" class="btn" data-act="moji-send" data-idx="' + k._i + '">채팅에 넣기</button>'
        + '  </div>'
        + '</div>';
    }).join('') : '<div class="empty" style="grid-column:1/-1">조건에 맞는 카오모지가 없어.</div>';

    return ''
      + '<section class="hero">'
      + '  <div class="hero-top"><div><h1>(•͈ᴗ•͈) 카오모지 복사판</h1>'
      + '  <p class="hero-sub">' + KAOMOJI.length + '종 · 누르면 복사, 「채팅에 넣기」로 채팅방 입력창에 바로 들어가요</p></div>'
      + '  <div class="hero-acts"><span class="hero-badge">˙ᵕ˙</span></div></div>'
      + '</section>'
      + '<div class="chips scroll" style="margin-bottom:8px">' + cats + '</div>'
      + '<input class="search" id="mojiQuery" type="search" data-input="moji-query" value="' + esc(state.ui.mojiQuery || '') + '" placeholder="이름·분위기 검색 (예: 토끼, 화이팅)" style="margin-bottom:10px">'
      + '<div class="moji-grid">' + cards + '</div>';
  }

  /* ══════════════════════════════════════════════════════════════
     14. 탭 4 — ⚙️ 연동·관리 (전체 바로가기 + 구글 시트 동기화)
     ══════════════════════════════════════════════════════════════ */
  function shortcutsHTML() {
    var cats = SHORTCUTS.map(function (c) {
      var items = c.items.map(function (it) {
        return '<a class="shortcut" href="' + esc(it.url) + '" target="_blank" rel="noopener noreferrer">'
          + '<span class="shortcut-top">' + esc(it.name) + '<span class="ext">↗</span></span>'
          + '<span class="shortcut-url">' + esc(it.note || '') + '</span>'
          + '</a>';
      }).join('');
      return '<div><div class="sc-cat-title">' + esc(c.cat) + '</div><div class="shortcut-grid">' + items + '</div></div>';
    }).join('');
    return ''
      + '<section class="card anchor-flash" id="shortcuts">'
      + '  <div class="sec-title">🔗 전체 바로가기 <span class="hint">한눈에 보고 1클릭으로 열기 · 공개 안전 URL만</span></div>'
      + '  <div class="shortcut-cats">' + cats + '</div>'
      + '  <p class="tiny muted" style="margin-top:9px">🔒 구글 시트·드라이브는 예나님 계정 권한이 있어야 열려요. 이 페이지에는 이메일·전화번호·토큰을 넣지 않습니다.</p>'
      + '</section>';
  }

  function syncStatusHTML() {
    var s = state.sync;
    var rows = ''
      + '<dt>웹앱 URL</dt><dd>' + (s.url ? '<code>' + esc(s.url.replace(/(\/s\/)[^/]+(\/exec)/, '$1••••$2')) + '</code>' : '아직 없음') + '</dd>'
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
    return shortcutsHTML()
      + '<section class="hero">'
      + '  <div class="hero-top"><div><h1>⚙️ 연동·관리</h1>'
      + '  <p class="hero-sub">Google Apps Script 웹앱 URL 1줄로 「예나 현황판」과 실시간 동기화</p></div>'
      + '  <div class="hero-acts"><span class="hero-badge">' + (s.url && s.lastSync ? '동기화 중' : '설정 1단계') + '</span></div></div>'
      + '</section>'
      + '<section class="card">'
      + '  <div class="sec-title">🔌 Apps Script 웹앱 연결 <span class="hint">GET / POST · JSON</span></div>'
      + '  <div class="field" style="margin-bottom:8px">'
      + '    <label>Apps Script 웹앱 URL (…/exec)</label>'
      + '    <input id="syncUrl" type="url" inputmode="url" data-input="sync-url" value="' + esc(s.url) + '" placeholder="https://script.google.com/macros/s/XXXXXXXX/exec" autocomplete="off" spellcheck="false">'
      + '  </div>'
      + '  <label class="small muted" style="display:flex;align-items:center;gap:6px;margin-bottom:8px"><input type="checkbox" data-change="sync-auto"' + (s.auto ? ' checked' : '') + '> 바뀌면 자동으로 동기화 (2.5초 디바운스)</label>'
      + '  <div class="btn-row">'
      + '    <button type="button" class="btn btn-accent" data-act="sync-ping">연결 테스트</button>'
      + '    <button type="button" class="btn btn-green" data-act="sync-now">지금 동기화</button>'
      + '    <button type="button" class="btn" data-act="sync-pull">시트에서 불러오기</button>'
      + '    <button type="button" class="btn btn-blue" data-act="sync-backup">JSON 백업</button>'
      + '    <button type="button" class="btn btn-blue" data-act="sync-restore">JSON 복원</button>'
      + '    <input id="restoreFile" type="file" accept="application/json,.json" data-change="restore-file" hidden>'
      + '  </div>'
      + '  <div id="syncStatusBox" style="margin-top:12px">' + syncStatusHTML() + '</div>'
      + '</section>'
      + '<details class="acc">'
      + '  <summary>📋 표준 JSON 프로토콜 (앱 ↔ Apps Script)</summary>'
      + '  <div class="acc-body">'
      + '    <table class="proto-table"><thead><tr><th>호출</th><th>요청</th><th>응답</th></tr></thead><tbody>'
      + '      <tr><td>GET <code>?action=ping</code></td><td>—</td><td><code>{ok, app, time, spreadsheet, counts}</code></td></tr>'
      + '      <tr><td>GET <code>?action=pull</code></td><td>—</td><td><code>{ok, chat[], approvals[]}</code></td></tr>'
      + '      <tr><td>POST</td><td><code>{action:"sync", chat[], approvals[]}</code></td><td><code>{ok, chat[], approvals[], message}</code></td></tr>'
      + '    </tbody></table>'
      + '    <p style="margin-top:8px"><b>시트 탭</b> · <code>💬 AI채팅로그</code>(id·시각·보낸이·받는이·상태·완수·메시지·결재연동·갱신시각) 와 <code>✅ 결재동기화</code>(id·구분·그룹·기기·제목·설명·추천·상태·의견·갱신시각)에 id 기준 upsert. <code>🗄️ 기준·규칙</code>·<code>🤖 AI 업무판</code>은 읽기 전용으로 상태 확인만 합니다. (시트 원본 디자인은 건드리지 않아요.)</p>'
      + '    <p style="margin-top:6px">코드: <a href="apps-script/Code.gs" target="_blank" rel="noopener noreferrer"><code>apps-script/Code.gs</code></a> · <a href="https://github.com/yexnax/ai-hub" target="_blank" rel="noopener noreferrer">github.com/yexnax/ai-hub</a></p>'
      + '  </div>'
      + '</details>'
      + '<details class="acc">'
      + '  <summary>⚡ 총괄(AI)이 1번만 하는 설치 — Code.gs 붙여넣고 배포</summary>'
      + '  <div class="acc-body">'
      + '    <ol>'
      + '      <li><code>예나 현황판</code> → 확장 프로그램 → Apps Script 에서 <a href="apps-script/Code.gs" target="_blank" rel="noopener noreferrer"><code>apps-script/Code.gs</code></a> 전체를 붙여넣기 (기존 스크립트는 아래에 추가하거나 새 파일로)</li>'
      + '      <li>함수 <code>setupHubSync</code> 한 번 실행 → <code>💬 AI채팅로그</code>·<code>✅ 결재동기화</code> 탭이 자동 생성</li>'
      + '      <li>배포 → 새 배포 → 유형 «웹 앱» → 실행 계정 «나» → 액세스 «모든 사용자(Anyone)» → 배포 → <code>…/exec</code> URL 복사</li>'
      + '      <li>이 페이지 맨 위 URL 칸에 붙여넣고 <b>연결 테스트</b> → <b>지금 동기화</b></li>'
      + '    </ol>'
      + '  </div>'
      + '</details>';
  }

  /* ══════════════════════════════════════════════════════════════
     15. 탭 5 — 🎬 편집 견본판 (디자인 견본판 v3)
     ══════════════════════════════════════════════════════════════ */
  function editHTML() {
    var dd = designData();
    var ed = state.edit;
    var pk = dd.pick;
    var meta = dd.meta || {};
    var layout = pickLayout(ed.layout);
    var sub = pickSub(ed.sub_tpl);
    var xs = pickXscale(ed.xscale);
    var font = pickFont(ed.font);
    var connected = !!meta.connected;

    var introOpts = (pk.layout.intro || []).map(function (x) {
      return '<button type="button" class="opt' + (ed.layout === x.code ? ' active' : '') + (x.placeholder ? ' placeholder-opt' : '') + '" data-act="pick-layout" data-code="' + esc(x.code) + '">' + esc(x.code) + '<small>' + esc(x.name === ('도입 템플릿 ' + x.code) ? '도입' : x.name) + '</small></button>';
    }).join('');
    var presetOpts = (pk.layout.presets || []).map(function (x) {
      return '<button type="button" class="opt' + (ed.layout === x.code ? ' active' : '') + '" data-act="pick-layout" data-code="' + esc(x.code) + '">' + esc(x.code) + '</button>';
    }).join('');
    var subOpts = (pk.sub_tpl || []).map(function (x) {
      return '<button type="button" class="opt' + (ed.sub_tpl === x.code ? ' active' : '') + '" data-act="pick-sub" data-code="' + esc(x.code) + '">' + esc(x.code) + '</button>';
    }).join('');
    var basicOpts = (pk.color.basics || []).map(function (x) {
      return '<button type="button" class="opt' + (ed.colorMode === 'basic' && ed.color === x.code ? ' active' : '') + '" data-act="pick-basic" data-code="' + esc(x.code) + '">' + esc(x.code) + '</button>';
    }).join('');
    var moodOpts = (pk.color.moods || []).map(function (x) {
      return '<button type="button" class="opt' + (ed.colorMode === 'mood' && ed.mood === x.id ? ' active' : '') + '" data-act="pick-mood" data-id="' + esc(x.id) + '">' + esc(x.name.replace('무드 ', '')) + '</button>';
    }).join('');
    var strengthOpts = (pk.color.strengths || []).map(function (x) {
      return '<button type="button" class="opt' + (ed.strength === x.code ? ' active' : '') + '" data-act="pick-strength" data-code="' + esc(x.code) + '">' + esc(x.label) + '</button>';
    }).join('');
    var xOpts = (pk.font_xscale || []).map(function (x) {
      return '<button type="button" class="opt' + (ed.xscale === x.code ? ' active' : '') + '" data-act="pick-xscale" data-code="' + esc(x.code) + '">' + esc(x.code) + '<small>\\fscx' + x.fscx + '</small></button>';
    }).join('');

    var fq = (state.ui.fontQuery || '').trim().toLowerCase();
    var fonts = (pk.fonts || []).filter(function (f) {
      if (state.ui.fontLang === '글림') { if ((f.tags || []).indexOf('굴림 느낌') < 0) return false; }
      else if (state.ui.fontLang !== '전체' && f.lang !== state.ui.fontLang) return false;
      if (fq) {
        var hay = (f.name + ' ' + (f.code || '') + ' ' + (f.tags || []).join(' ') + ' ' + f.lang).toLowerCase();
        if (hay.indexOf(fq) < 0) return false;
      }
      return true;
    });
    var fontOpts = fonts.length ? fonts.map(function (f) {
      var tags = (f.tags || []).filter(function (t) { return t === '굴림 느낌'; }).map(function (t) { return '<span class="ftag">' + esc(t) + '</span>'; }).join('');
      return '<button type="button" class="font-opt' + (ed.font === f.id ? ' active' : '') + '" data-act="pick-font" data-id="' + esc(f.id) + '">'
        + '<span class="fc">' + esc(f.code || '코드 대기') + '</span>'
        + '<span>' + esc(f.name) + '</span>' + tags
        + '<span class="fl">' + esc(f.lang) + '</span></button>';
    }).join('') : '<div class="empty" style="padding:18px">검색 결과가 없어. 「굴림」으로도 찾아봐 ˙ᵕ˙</div>';

    var fontLangs = ['전체', '한글', '영문', '굴림'].map(function (l) {
      return '<button type="button" class="chip' + (state.ui.fontLang === l ? ' active' : '') + '" data-act="font-lang" data-val="' + esc(l) + '">' + esc(l === '굴림' ? '굴림 느낌' : l) + '</button>';
    }).join('');

    var order = buildOrderSheet();
    var selSummary = ''
      + '<span class="tag t-green">제목 ' + esc(layout.code) + '</span>'
      + '<span class="tag t-blue">자막 ' + esc(sub.code) + '</span>'
      + '<span class="tag t-amber">' + esc(ed.colorMode === 'mood' ? (pickMood(ed.mood).name + '·' + ed.strength) : ed.color) + '</span>'
      + '<span class="tag t-purple">' + esc((font.code ? font.code + ' ' : '') + font.name) + '</span>'
      + '<span class="tag t-teal">' + esc(xs.code) + '</span>';

    var counts = meta.counts || {};
    var note = connected
      ? '실제 data.js가 연결되어 개별 이름·썸네일·FFmpeg 수치가 표시됩니다.'
      : '지금은 확정된 <b>코드 체계 선택기</b>예요. 실제 data.js(개별 이름·썸네일·FFmpeg 수치)가 이 저장소에 올라오면 ' + '<code>design-data.js</code> 위치에서 자동으로 꽂혀 확장됩니다.';

    return ''
      + '<section class="hero">'
      + '  <div class="hero-top"><div><h1>🎬 편집 견본판 <span class="tiny muted">v3</span></h1>'
      + '  <p class="hero-sub">캡컷형 UI + FFmpeg 직결 주문판 · 고른 조합으로 2단 주문서를 자동 생성</p></div>'
      + '  <div class="hero-acts"><span class="hero-badge">' + (connected ? 'data.js 연결됨' : 'design-data.js · 대표 세트') + '</span></div></div>'
      + '  <div class="sel-sum" style="margin-top:11px">' + selSummary + '</div>'
      + '  <p class="tiny muted" style="margin-top:9px">' + note + '</p>'
      + '  <p class="tiny muted" style="margin-top:4px">구성: 제목 ' + (counts.layout || 55) + '종(A-1~F-2 도입 10 + L-xxx 45) · 자막 ' + (counts.sub_tpl || 12) + '종 · 색감·무드 ' + (counts.color || 44) + '종 · 폰트 ' + (counts.font || 169) + '종 · 장평 4종 · 총 ' + (counts.optionGroups || 39) + '개 옵션 그룹</p>'
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.layout</span><span class="picker-title">① 제목 템플릿</span><span class="hint tiny muted">' + esc(layout.name || '') + ' · 첫 0~3초/고정 타이틀 전용</span></div>'
      + '  <div class="picker-sub">도입 A-1~F-2 (10종)</div>'
      + '  <div class="opt-wrap">' + introOpts + '</div>'
      + '  <div class="picker-sub" style="margin-top:11px">15결×3 정예 L-xxx (45종) — 코드만 확정, 이름은 data.js 연결 시</div>'
      + '  <div class="opt-wrap scroll-box">' + presetOpts + '</div>'
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.sub_tpl</span><span class="picker-title">② 자막 템플릿</span><span class="hint tiny muted">본문 말자막 전용 · 안전선 y=300~1550 (하단 금지)</span></div>'
      + '  <div class="opt-wrap">' + subOpts + '</div>'
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.color</span><span class="picker-title">③ 색감·무드</span><span class="hint tiny muted">기본 C-01~C-08 (8) + 12무드×약/기본/강 (36)</span></div>'
      + '  <div class="picker-sub">기본 색감</div>'
      + '  <div class="opt-wrap">' + basicOpts + '</div>'
      + '  <div class="picker-sub" style="margin-top:11px">무드 12종</div>'
      + '  <div class="opt-wrap">' + moodOpts + '</div>'
      + '  <div class="picker-sub" style="margin-top:11px">강도 (약 / 기본 / 강)</div>'
      + '  <div class="seg" style="max-width:240px">' + strengthOpts + '</div>'
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.font</span><span class="picker-title">④ 폰트</span><span class="hint tiny muted">전체 169종 = 한글 정품 123 + 대표 영문 46 · 18종에 「굴림 느낌」 태그</span></div>'
      + '  <div class="font-tools">'
      + '    <input class="search" id="fontQuery" type="search" data-input="font-query" value="' + esc(state.ui.fontQuery || '') + '" placeholder="폰트 이름·분위기 검색 (예: 굴림, 라운드, 명조)">'
      + '    <div class="chips">' + fontLangs + '</div>'
      + '  </div>'
      + '  <div class="font-list">' + fontOpts + '</div>'
      + '  <p class="tiny muted" style="margin-top:7px">현재 대표 세트 ' + (pk.fonts || []).length + '종 표시 · <b>F-19 나눔스퀘어 라운드</b>는 코드 확정, 나머지는 「코드 대기」로 표시됩니다.</p>'
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">pick.font_xscale</span><span class="picker-title">⑤ 장평 (가로 폭)</span><span class="hint tiny muted">\\fscx 로 그대로 반영</span></div>'
      + '  <div class="seg">' + xOpts + '</div>'
      + '</section>'

      + '<section class="picker">'
      + '  <div class="picker-head"><span class="picker-code">문구 (선택)</span><span class="picker-title">⑥ 주문서에 넣을 제목·자막 문구</span></div>'
      + '  <div class="field" style="margin-bottom:8px"><label>제목 문구</label><input id="editTitleText" type="text" data-input="edit-title" value="' + esc(ed.titleText) + '" placeholder="예: 이번 주말, 여기 어때?"></div>'
      + '  <div class="field"><label>자막 문구</label><input id="editSubText" type="text" data-input="edit-sub" value="' + esc(ed.subText) + '" placeholder="예: 3분이면 충분해요"></div>'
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
      + '  <p class="tiny muted" style="margin-top:8px">복사한 2단 주문서(또는 코드 조합)를 어느 피클·뮤즈에게 주셔도 <b>임의 해석 없이 FFmpeg 실행 스펙 수치 그대로</b> 적용해 같은 결과물로 맞춥니다.</p>'
      + '</section>'

      + '<details class="acc">'
      + '  <summary>📦 실제 data.js 연결 방법 (나중에 @yexna가 푸시하면 자동 확장)</summary>'
      + '  <div class="acc-body">'
      + '    <ol>'
      + '      <li>이 저장소 루트의 <code>design-data.js</code>를 실제 <code>data.js</code>로 교체하거나, 같은 위치에 <code>window.DESIGN_DATA_RAW = {…}</code>를 정의하는 파일을 두면 자동 병합됩니다.</li>'
      + '      <li>항목 형식: <code>{code, name, desc, thumb, ffmpeg:{drawtext, eq, setpts, atempo, afftdn, loudnorm, crop}}</code> — ffmpeg 문자열은 주문서에 그대로 출력됩니다.</li>'
      + '      <li><code>fonts</code> 169종 전체, <code>layout</code> 55종, <code>sub_tpl</code> 12종, <code>color</code> 44종을 같은 형식으로 넣으면 선택기·주문서가 바로 전체로 확장됩니다.</li>'
      + '      <li>연결 확인: <code>meta.connected = true</code> → 화면의 「design-data.js · 대표 세트」 배지가 「data.js 연결됨」으로 바뀝니다.</li>'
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
    var m = addChat('예나님', '전체', o.full, '요청');
    if (!m) { toast('주문서가 비어 있어.'); return; }
    render();
    toast('💬 채팅방에 주문서를 올렸어! (상태: 요청)');
  }

  /* ══════════════════════════════════════════════════════════════
     16. 이벤트 위임
     ══════════════════════════════════════════════════════════════ */
  document.addEventListener('click', function (e) {
    var el = e.target.closest ? e.target.closest('[data-act]') : null;
    if (!el) return;
    var act = el.getAttribute('data-act');

    /* 탭 */
    if (act === 'tab') {
      state.ui.tab = el.getAttribute('data-key');
      saveSoon(); render();
      window.scrollTo({ top: 0, behavior: 'auto' });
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

    /* 채팅방 */
    if (act === 'chat-filter') { state.ui.chatFilter = el.getAttribute('data-val'); saveSoon(); render(); return; }
    if (act === 'chat-toggle') { toggleChatStatus(el.getAttribute('data-id')); return; }
    if (act === 'chat-to-approval') { chatToApproval(el.getAttribute('data-id')); return; }
    if (act === 'chat-delete') {
      var cid = el.getAttribute('data-id');
      state.chat = state.chat.filter(function (x) { return x.id !== cid; });
      saveSoon(); markDirty(); render(); toast('메시지를 삭제했어.');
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
    if (act === 'ap-status') { apSetStatus(el.getAttribute('data-id'), el.getAttribute('data-status')); return; }
    if (act === 'ap-reset') { apSetStatus(el.getAttribute('data-id'), 'todo'); return; }
    if (act === 'ap-opinion-open') { apOpenOpinion(el.getAttribute('data-id')); return; }
    if (act === 'ap-opinion-cancel') { state.ui.opEditing = null; saveSoon(); render(); return; }
    if (act === 'ap-opinion-save') { apSaveOpinion(el.getAttribute('data-id')); return; }
    if (act === 'ap-reask') { apReask(el.getAttribute('data-id')); return; }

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
      state.ui.tab = 'chat'; saveSoon(); render({ focusId: 'chatText' });
      toast('채팅방 입력창에 넣었어! ' + k2.char);
      return;
    }

    /* 연동·관리 */
    if (act === 'sync-ping') { doPing(); return; }
    if (act === 'sync-now') { doSync(true); return; }
    if (act === 'sync-pull') {
      var u = syncUrl();
      if (!u) { toast('Apps Script 웹앱 URL을 먼저 넣어 주세요.'); return; }
      toast('시트에서 불러오는 중…');
      getJson(withQuery(u, 'action=pull&t=' + Date.now())).then(function (data) {
        if (!data || data.ok !== true) throw new Error((data && data.error) || '응답 오류');
        if (Array.isArray(data.chat)) state.chat = normalizeChat(data.chat);
        if (Array.isArray(data.approvals)) mergeServerApprovals(data.approvals);
        state.sync.lastMsg = '시트에서 불러오기 완료 ✅ 채팅 ' + state.chat.length + ' · 결재 ' + allApprovals().length + '건';
        saveState(); render(); toast('시트에서 불러왔어 ✅');
      }).catch(function (err) {
        state.sync.lastMsg = '불러오기 실패 ❌ ' + (err && err.message ? err.message : err);
        saveState(); render(); toast('불러오기 실패 — URL·배포를 확인해 주세요.');
      });
      return;
    }
    if (act === 'sync-backup') { backupState(); return; }
    if (act === 'sync-restore') { var fi = $('restoreFile'); if (fi) fi.click(); return; }

    /* 편집 견본판 */
    if (act === 'pick-layout') { state.edit.layout = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-sub') { state.edit.sub_tpl = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-basic') { state.edit.colorMode = 'basic'; state.edit.color = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-mood') { state.edit.colorMode = 'mood'; state.edit.mood = el.getAttribute('data-id'); saveSoon(); render(); return; }
    if (act === 'pick-strength') { state.edit.colorMode = 'mood'; state.edit.strength = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'pick-font') { state.edit.font = el.getAttribute('data-id'); saveSoon(); render(); return; }
    if (act === 'pick-xscale') { state.edit.xscale = el.getAttribute('data-code'); saveSoon(); render(); return; }
    if (act === 'font-lang') { state.ui.fontLang = el.getAttribute('data-val'); saveSoon(); render(); return; }
    if (act === 'edit-copy') { editCopy(); return; }
    if (act === 'edit-send') { editSend(); return; }
    if (act === 'edit-reset') {
      state.edit = defaultState().edit;
      saveSoon(); render(); toast('선택을 초기화했어.');
      return;
    }
  });

  /* input 이벤트 */
  document.addEventListener('input', function (e) {
    var el = e.target;
    if (!el || !el.getAttribute) return;
    var key = el.getAttribute('data-input');
    if (!key) return;
    if (key === 'chat-text') { state.draft.chatText = el.value; saveSoon(); return; }
    if (key === 'chat-query') { state.ui.chatQuery = el.value; saveSoon(); render({ focusId: 'chatQuery' }); return; }
    if (key === 'ap-query') { state.ui.apQuery = el.value; saveSoon(); render({ focusId: 'apQuery' }); return; }
    if (key === 'moji-query') { state.ui.mojiQuery = el.value; saveSoon(); render({ focusId: 'mojiQuery' }); return; }
    if (key === 'font-query') { state.ui.fontQuery = el.value; saveSoon(); render({ focusId: 'fontQuery' }); return; }
    if (key === 'sync-url') { state.sync.url = el.value.trim(); saveSoon(); renderSyncPill(); return; }
    if (key === 'edit-title') { state.edit.titleText = el.value; saveSoon(); updateOrderOnly(); return; }
    if (key === 'edit-sub') { state.edit.subText = el.value; saveSoon(); updateOrderOnly(); return; }
  });

  /* change 이벤트 */
  document.addEventListener('change', function (e) {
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
    var key = el.getAttribute('data-change');
    if (!key) return;
    if (key === 'chat-from') { state.draft.chatFrom = el.value; saveSoon(); return; }
    if (key === 'chat-to') { state.draft.chatTo = el.value; saveSoon(); return; }
    if (key === 'chat-status') { state.draft.chatStatus = el.value; saveSoon(); return; }
    if (key === 'sync-auto') { state.sync.auto = el.checked; saveSoon(); render(); if (el.checked && state.sync.url) scheduleAutoSync(); return; }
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
      addChat(state.draft.chatFrom, state.draft.chatTo, text, state.draft.chatStatus);
      state.draft.chatText = '';
      saveSoon(); render();
      toast('채팅방에 남겼어! ' + (state.draft.chatStatus === '완수 ✅' ? '' : '˙ᵕ˙'));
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
  function init() {
    if (!state.ui.tab || !TABS.some(function (t) { return t.key === state.ui.tab; })) state.ui.tab = 'chat';
    render();
    if (state.sync.url && state.sync.auto && state.sync.dirty > 0) scheduleAutoSync();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  // 테스트·디버그용 (읽기 전용 노출)
  window.__AI_HUB__ = {
    version: APP_VERSION,
    getState: function () { return state; },
    buildOrderSheet: buildOrderSheet,
    approvalCount: function () { return allApprovals().length; }
  };
})();
