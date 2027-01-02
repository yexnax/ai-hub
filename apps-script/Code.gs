/**
 * ═══════════════════════════════════════════════════════════════════════════
 * 아지트 — 「예나 현황판」 실시간 동기화 백엔드 (Google Apps Script)
 * ═══════════════════════════════════════════════════════════════════════════
 * 사용법 (총괄 1회 설치 — ⚠️ 기존 시트 자동화는 절대 지우거나 합치지 않습니다)
 *   1) script.google.com → 「+ 새 프로젝트」 (독립 실행형 · 기존 「예나 현황판」의 Apps Script 는 그대로 둠)
 *   2) 이 파일 전체를 붙여넣기 (새 파일 이름 예: Code.gs)
 *      → CONFIG.SPREADSHEET_ID 값에 본인 스프레드시트 ID를 넣기 (공개 저장소에는 적지 않음)
 *   3) 함수 `setupHubSync` 를 한 번 실행
 *        → `💬 AI채팅로그` · `✅ 결재동기화` 탭 자동 생성
 *        → Script Properties `AJIT_API_KEY` 가 없으면 32자 랜덤 영숫자 키를 자동 생성
 *        → 실행 로그에 `AJIT_API_KEY=…` 1회 표시 (다시 보기: `showApiKey()`, 새 발급: `rotateApiKey()`)
 *   4) 배포 → 새 배포 → 유형 «웹 앱»
 *        · 다음 사용자로 실행: 나
 *        · 액세스 권한: 모든 사용자 (Anyone)   ← 아지트가 fetch 로 부를 수 있게
 *   5) 배포 URL(https://script.google.com/macros/s/…/exec)과 위 비밀 키를
 *      아지트의 ⚙️ 연동·관리 → Apps Script 웹앱 URL · 비밀 키 (토큰) 칸에 붙여넣기
 *
 * 🔒 인증 (fail-closed)
 *   · 모든 GET/POST 요청에 `key` 가 필수입니다. (GET `?key=…` · POST body `key`)
 *   · `AJIT_API_KEY` 가 없거나 key가 다르면 ping 포함 전부 `{ ok:false, error:'unauthorized' }`.
 *   · 비밀 키는 Script Properties 에만 저장하며 이 파일(공개 저장소)에는 절대 적지 않습니다.
 *
 * 표준 JSON 프로토콜 (모두 key 필수)
 *   GET  ?action=ping&key=…            → { ok, app, time, spreadsheet:{name, tabs}, counts }   연결 테스트
 *   GET  ?action=pull&key=…            → { ok, chat:[…], approvals:[…] }                    시트 → 아지트
 *   GET  ?action=calendar&key=…        → { ok, updatedAt, items:[{date,title,status,platform,reward}] }  달력(읽기 전용)
 *   GET  ?action=pending_feedback&key=…→ { ok, count, items:[…] }  예나님 의견·승인·거절만 최신순
 *   POST { action:"sync", key, chat:[…], approvals:[…] }  → { ok, chat, approvals, message }  아지트 → 시트
 *   POST { action:"chat_post", key, roomId, sender, text, taskDone?, id? } → { ok, item }  AI 답장 1건 upsert
 *   POST { action:"approval_upsert", key, item:{id?, cat?, …, status?, opinion?} } → { ok, item }  결재 등록/재승인 요청
 *
 * 시트 쓰기 범위
 *   · 쓰기: `💬 AI채팅로그` · `✅ 결재동기화` 두 탭만 (id 기준 upsert, 디자인 보존)
 *   · 읽기 전용: `🗄️ 기준·규칙` · `🤖 AI 업무판` · `🔥 제작` · `🎬 상세` · `🔑 계정` 는 절대 수정하지 않습니다.
 *   · 개인 전화번호·이메일·토큰은 저장하지 마세요. (아지트는 공개 GitHub Pages 입니다)
 * ═══════════════════════════════════════════════════════════════════════════
 */

var CONFIG = {
  // 🔒 공개 저장소에는 실제 시트 ID를 적지 않습니다. (빈 문자열 유지)
  // script.google.com → + 새 프로젝트(독립 실행형)로 따로 배포할 때는
  // Apps Script 편집기에서 이 값만 본인 스프레드시트 ID로 채우세요. (예: '1AbC…')
  //   → getSpreadsheet_() 가 SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID) 사용
  // 시트에 바인딩된 스크립트(기존 자동화를 건드리지 않는 별도 복사본)라면 빈 문자열 그대로 두면
  //   → SpreadsheetApp.getActiveSpreadsheet() 사용
  SPREADSHEET_ID: '',
  APP_ID: 'yexna-ai-hub',
  CHAT_SHEET: '💬 AI채팅로그',
  AP_SHEET: '✅ 결재동기화',
  CAL_SHEET: '🔥 제작',
  CAL_DETAIL_SHEET: '🎬 상세',
  CAL_DETAIL_CANDIDATES: ['🎬 상세', '🎬 캠페인 상세'],
  CAL_BOARD_CANDIDATES: ['🔥 제작', '🔥 제작 현황', '🔥 제작 현황판'],
  RULES_TABS: ['🗄️ 기준·규칙', '🗄️ 규칙'],
  BOARD_TABS: ['🤖 AI 업무판'],
  ACCENT: '#1F5F4A',
  API_KEY_PROP: 'AJIT_API_KEY',
  API_KEY_LENGTH: 32,
  CHAT_HEADERS: ['id', '시각', '보낸이', '받는이', '상태', '완수', '메시지', '결재연동', '갱신시각', '방'],
  AP_HEADERS: ['id', '구분', '그룹', '기기', '제목', '설명', '추천', '상태', '의견', '갱신시각'],
  CHAT_WIDTHS: [190, 150, 150, 110, 90, 60, 420, 120, 150, 150],
  AP_WIDTHS: [190, 80, 200, 140, 300, 360, 220, 110, 320, 150],
  SYNC_SHEET: '🔄 아지트동기화',
  SYNC_HEADERS: ['항목', '값', '갱신시각'],
  SYNC_WIDTHS: [220, 520, 180]
};

/* ───────────────────────── 진입점 ───────────────────────── */

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    var action = p.action || 'ping';

    // 🔒 fail-closed — 키가 없거나 틀리면 ping 포함 모든 액션 거부
    var denied = requireReadKey_(p.key, action);
    if (denied) return json_(denied);

    if (action === 'ping') return json_(ping_());
    if (action === 'pull') return json_(pullAll_());
    if (action === 'calendar') return json_(calendar_());
    if (action === 'pending_feedback') return json_(pendingFeedback_());
    return json_({ ok: false, error: 'unknown action: ' + action });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  }
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    var body = {};
    if (e && e.postData && e.postData.contents) {
      body = JSON.parse(e.postData.contents);
    } else if (e && e.parameter && e.parameter.payload) {
      body = JSON.parse(e.parameter.payload);
    }
    var action = body.action || 'sync';
    var key = body.key != null ? body.key : ((e && e.parameter && e.parameter.key) || '');

    // 🔒 fail-closed — 본문 key 검증을 모든 액션 앞에서
    var denied = requireApiKey_(key);
    if (denied) return json_(denied);

    if (action === 'ping') return json_(ping_());
    if (action === 'pull') return json_(pullAll_());
    if (action === 'calendar') return json_(calendar_());
    if (action === 'pending_feedback') return json_(pendingFeedback_());

    if (action === 'sync') { lock.waitLock(25000); return json_(syncAll_(body)); }
    if (action === 'chat_post') { lock.waitLock(25000); return json_(chatPost_(body)); }
    if (action === 'invite_create' || action === 'invite_list' || action === 'invite_revoke') { lock.waitLock(25000); return json_(handleInvite_(action, body)); } if (action === 'approval_upsert') { lock.waitLock(25000); return json_(approvalUpsert_(body)); }
    return json_({ ok: false, error: 'unknown action: ' + action });
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

/**
 * 1회 설치용 — 두 동기화 탭을 만들고 서식을 잡습니다.
 * AJIT_API_KEY 가 없으면 32자 랜덤 영숫자 키를 만들어 Script Properties 에 저장하고
 * 실행 로그에 1회 표시합니다. (다시 보기: showApiKey() · 새 발급: rotateApiKey())
 * Apps Script 편집기에서 이 함수를 선택해 실행하세요.
 */
/* 초대 링크 (보기 전용) 토큰 원문은 저장하지 않고 SHA-256 해시만 Script Properties에 보관 */ var INVITES_PROP = 'AJIT_INVITES_V1'; function hashInvite_(t) { var d = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(t), Utilities.Charset.UTF_8); return d.map(function (b) { var v = (b + 256) % 256; return ('0' + v.toString(16)).slice(-2); }).join(''); } function loadInvites_() { try { var a = JSON.parse(PropertiesService.getScriptProperties().getProperty(INVITES_PROP) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } } function saveInvites_(a) { PropertiesService.getScriptProperties().setProperty(INVITES_PROP, JSON.stringify(a)); } function authRole_(key) { if (!key) return ''; if (!requireApiKey_(key)) return 'owner'; var h = hashInvite_(key); var now = Date.now(); var list = loadInvites_(); for (var i = 0; i < list.length; i++) { var x = list[i]; if (x.hash === h && !x.revoked && (!x.expiresAt || new Date(x.expiresAt).getTime() > now)) { if (!x.lastUsedAt || now - new Date(x.lastUsedAt).getTime() > 3600000) { x.lastUsedAt = new Date(now).toISOString(); saveInvites_(list); } return 'guest'; } } return ''; } function requireReadKey_(key, action) { var role = authRole_(key); if (role === 'owner') return null; if (role === 'guest' && (action === 'ping' || action === 'pull' || action === 'calendar')) return null; if (role === 'guest') return { ok: false, error: 'forbidden: guest is read-only' }; return requireApiKey_(key); } function handleInvite_(action, body) { var list = loadInvites_(); if (action === 'invite_list') { return { ok: true, invites: list.map(function (x) { return { id: x.id, label: x.label, createdAt: x.createdAt, expiresAt: x.expiresAt, lastUsedAt: x.lastUsedAt || null, revoked: !!x.revoked }; }) }; } if (action === 'invite_revoke') { var found = false; list.forEach(function (x) { if (x.id === String(body.id || '')) { x.revoked = true; found = true; } }); saveInvites_(list); return { ok: found, error: found ? undefined : 'invite not found' }; } var days = Math.max(0, Math.min(365, Number(body.expiresDays == null ? 30 : body.expiresDays) || 0)); var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, ''); var invite = { id: Utilities.getUuid().slice(0, 8), label: String(body.label || '').slice(0, 40), hash: hashInvite_(token), createdAt: new Date().toISOString(), expiresAt: days ? new Date(Date.now() + days * 86400000).toISOString() : null, lastUsedAt: null, revoked: false }; list.push(invite); saveInvites_(list); return { ok: true, token: token, invite: { id: invite.id, label: invite.label, expiresAt: invite.expiresAt } }; } function setupHubSync() {
  var ss = getSpreadsheet_();
  ensureSheet_(ss, CONFIG.CHAT_SHEET, CONFIG.CHAT_HEADERS, CONFIG.CHAT_WIDTHS);
  ensureSheet_(ss, CONFIG.AP_SHEET, CONFIG.AP_HEADERS, CONFIG.AP_WIDTHS);

  var key = getApiKey_();
  var created = false;
  if (!key) {
    key = generateApiKey_();
    PropertiesService.getScriptProperties().setProperty(CONFIG.API_KEY_PROP, key);
    created = true;
    Logger.log('AJIT_API_KEY=' + key);
    Logger.log('🔒 위 키를 아지트 ⚙️ 연동 → 「비밀 키 (토큰)」 칸에 붙여넣으세요. 다시 보려면 showApiKey(), 새로 발급은 rotateApiKey()를 실행합니다.');
  } else {
    Logger.log('🔒 AJIT_API_KEY 는 이미 설정돼 있어요. 확인은 showApiKey(), 새 발급은 rotateApiKey().');
  }

  var info = ping_();
  info.apiKeyReady = true;
  info.apiKeyCreated = created;
  Logger.log(JSON.stringify(info));
  return info;
}

/** 비밀 키를 실행 로그에 다시 표시합니다. (복사용) */
function showApiKey() {
  var key = getApiKey_();
  if (!key) {
    Logger.log('AJIT_API_KEY 가 없습니다 — setupHubSync() 를 먼저 실행하세요.');
    return '';
  }
  Logger.log('AJIT_API_KEY=' + key);
  return key;
}

/** 새 비밀 키를 발급해 교체합니다. 기존 키는 즉시 무효화됩니다. */
function rotateApiKey() {
  var key = generateApiKey_();
  PropertiesService.getScriptProperties().setProperty(CONFIG.API_KEY_PROP, key);
  Logger.log('AJIT_API_KEY=' + key);
  Logger.log('🔁 새 키를 발급했어요. 기존 키는 즉시 무효화되니 아지트 ⚙️ 연동 → 비밀 키 칸도 새 키로 바꿔 주세요.');
  return key;
}

/* ───────────────────────── 🔒 비밀 키 인증 헬퍼 ───────────────────────── */

function getApiKey_() {
  try {
    var v = PropertiesService.getScriptProperties().getProperty(CONFIG.API_KEY_PROP);
    return v ? String(v) : '';
  } catch (e) { return ''; }
}

/** 상수 시간 비교 — 키 길이·문자 차이로 응답 시간이 새지 않게 */
function safeEq_(a, b) {
  a = String(a == null ? '' : a);
  b = String(b == null ? '' : b);
  var diff = a.length ^ b.length;
  var n = Math.max(a.length, b.length);
  for (var i = 0; i < n; i++) {
    var ca = i < a.length ? a.charCodeAt(i) : 0;
    var cb = i < b.length ? b.charCodeAt(i) : 0;
    diff = diff | (ca ^ cb);
  }
  return diff === 0;
}

/** 통과면 null, 거부면 { ok:false, error:'unauthorized', … } 를 돌려줍니다. */
function requireApiKey_(key) {
  var stored = getApiKey_();
  if (!stored) {
    return {
      ok: false,
      error: 'unauthorized',
      message: '비밀 키가 아직 설정되지 않았어요. Apps Script에서 setupHubSync()를 한 번 실행해 주세요.',
      hint: 'setupHubSync() 실행 → 실행 로그의 AJIT_API_KEY= 값을 아지트 ⚙️ 연동 → 비밀 키 (토큰) 칸에 입력'
    };
  }
  if (!safeEq_(key, stored)) {
    return { ok: false, error: 'unauthorized', message: '비밀 키가 맞지 않아요.' };
  }
  return null;
}

function generateApiKey_() {
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  var seed = '';
  try {
    for (var u = 0; u < 4; u++) seed += String(Utilities.getUuid()).replace(/-/g, '');
  } catch (e) { seed = ''; }
  var out = '';
  for (var i = 0; i < CONFIG.API_KEY_LENGTH; i++) {
    var r = Math.floor(Math.random() * chars.length);
    if (seed.length) r = (r + seed.charCodeAt(i % seed.length)) % chars.length;
    out += chars.charAt(r);
  }
  return out;
}

function genId_(prefix) {
  var rand = '';
  try { rand = String(Utilities.getUuid()).replace(/-/g, '').slice(0, 8); }
  catch (e) { rand = Math.floor(Math.random() * 0x100000000).toString(36); }
  return String(prefix || 'id') + '-' + Date.now().toString(36) + '-' + rand;
}

/* ───────────────────────── 핸들러 내부 ───────────────────────── */

function ping_() {
  var ss = getSpreadsheet_();
  var tabs = {};
  tabs.chat = !!ss.getSheetByName(CONFIG.CHAT_SHEET);
  tabs.approvals = !!ss.getSheetByName(CONFIG.AP_SHEET);
  tabs.rules = !!(findFirstSheet_(ss, CONFIG.RULES_TABS));
  tabs.board = !!(findFirstSheet_(ss, CONFIG.BOARD_TABS));
  return {
    ok: true,
    app: CONFIG.APP_ID,
    time: new Date().toISOString(),
    spreadsheet: { name: ss.getName(), tabs: tabs },
    counts: {
      chat: tabs.chat ? Math.max(0, ss.getSheetByName(CONFIG.CHAT_SHEET).getLastRow() - 1) : 0,
      approvals: tabs.approvals ? Math.max(0, ss.getSheetByName(CONFIG.AP_SHEET).getLastRow() - 1) : 0
    }
  };
}

function pullAll_() {
  return { ok: true, app: CONFIG.APP_ID, time: new Date().toISOString(), chat: readChat_(), approvals: readApprovals_(), profile: readExtra_('profile'), visitReservations: readExtra_('visitReservations') };
}

function syncAll_(body) {
  var ss = getSpreadsheet_();
  var chatSheet = ensureSheet_(ss, CONFIG.CHAT_SHEET, CONFIG.CHAT_HEADERS, CONFIG.CHAT_WIDTHS);
  var apSheet = ensureSheet_(ss, CONFIG.AP_SHEET, CONFIG.AP_HEADERS, CONFIG.AP_WIDTHS);

  var chat = Array.isArray(body.chat) ? body.chat : [];
  var approvals = Array.isArray(body.approvals) ? body.approvals : [];
  var nowIso = new Date().toISOString();

  var chatRows = chat.map(function (m) {
    var room = normalizeRoomId_(m.roomId);
    return {
      'id': String(m.id || ''),
      '시각': m.ts ? new Date(m.ts).toISOString() : nowIso,
      '보낸이': m.from || '',
      '받는이': m.to || '전체',
      '상태': m.status || '요청',
      '완수': m.status === '완수 ✅' ? '✅' : '',
      '메시지': m.text || '',
      '결재연동': m.approvalId || '',
      '갱신시각': m.updatedAt || nowIso,
      '방': room
    };
  });
  var apRows = approvals.map(function (a) {
    return {
      'id': String(a.id || ''),
      '구분': a.cat || '',
      '그룹': a.group || '',
      '기기': a.device || '',
      '제목': a.title || '',
      '설명': a.desc || '',
      '추천': a.rec || '',
      '상태': apStatusLabel_(a.statusLabel || a.status || '대기'),
      '의견': a.opinion || '',
      '갱신시각': a.updatedAt || nowIso
    };
  });

  var cStats = upsertRows_(chatSheet, CONFIG.CHAT_HEADERS, chatRows);
  var aStats = upsertRows_(apSheet, CONFIG.AP_HEADERS, apRows);
  writeExtra_('profile', body.profile);
  writeExtra_('visitReservations', body.visitReservations);

  return {
    ok: true,
    app: CONFIG.APP_ID,
    time: nowIso,
    message: '채팅 ' + chatRows.length + '건(신규 ' + cStats.added + '·갱신 ' + cStats.updated + ') · 결재 ' + apRows.length + '건(신규 ' + aStats.added + '·갱신 ' + aStats.updated + ')',
    chat: readChat_(),
    approvals: readApprovals_(),
    profile: readExtra_('profile'),
    visitReservations: readExtra_('visitReservations')
  };
}

/* ───────────────────────── 시트 읽기 ───────────────────────── */

/* 프로필·방문 일정 동기화 (🔄 아지트동기화 탭, 큰 값은 4만 자씩 나눠 저장) */
function readExtra_(key) {
  try {
    var sh = getSpreadsheet_().getSheetByName(CONFIG.SYNC_SHEET);
    if (!sh || sh.getLastRow() < 2) return null;
    var values = sh.getRange(2, 1, sh.getLastRow() - 1, 3).getValues();
    var chunks = {}; var meta = null;
    values.forEach(function (r) {
      var k = String(r[0] || '');
      if (k === key + '#__meta') { try { meta = JSON.parse(String(r[1] || '{}')); } catch (e) {} }
      else if (k.indexOf(key + '#') === 0) chunks[parseInt(k.slice(key.length + 1), 10)] = String(r[1] || '');
    });
    if (!meta) return null;
    var s = '';
    for (var i = 0; i < meta.chunks; i++) s += chunks[i] || '';
    try { return JSON.parse(s); } catch (e) { return null; }
  } catch (e) { return null; }
}
function writeExtra_(key, obj) {
  if (!obj) return;
  var cur = readExtra_(key);
  var curStamp = cur ? Number(cur.updatedAt) || 0 : 0;
  var stamp = Number(obj.updatedAt) || 0;
  if (stamp <= curStamp) return;
  var s = JSON.stringify(obj);
  var size = 40000;
  var n = Math.ceil(s.length / size) || 1;
  var nowIso = new Date().toISOString();
  var rows = [];
  for (var i = 0; i < n; i++) rows.push({ id: key + '#' + i, '항목': key + '#' + i, '값': s.slice(i * size, (i + 1) * size), '갱신시각': nowIso });
  rows.push({ id: key + '#__meta', '항목': key + '#__meta', '값': JSON.stringify({ chunks: n, updatedAt: stamp }), '갱신시각': nowIso });
  var sh = ensureSheet_(getSpreadsheet_(), CONFIG.SYNC_SHEET, CONFIG.SYNC_HEADERS, CONFIG.SYNC_WIDTHS);
  upsertRows_(sh, CONFIG.SYNC_HEADERS, rows);
}
function readChat_() {
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(CONFIG.CHAT_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  var cols = Math.min(CONFIG.CHAT_HEADERS.length, sh.getMaxColumns());
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, cols).getValues();
  var out = [];
  values.forEach(function (r) {
    var id = String(r[0] || '').trim();
    if (!id) return;
    var ts = r[1] ? new Date(r[1]).getTime() : Date.now();
    if (isNaN(ts)) ts = Date.now();
    var approvalId = String(r[7] || '').trim();
    var room = normalizeRoomId_(r[9]);
    if (!room && approvalId) room = 'approval';
    var item = {
      id: id,
      ts: ts,
      from: String(r[2] || '예나님'),
      to: String(r[3] || '전체'),
      status: String(r[4] || '요청'),
      text: String(r[6] || ''),
      updatedAt: r[8] ? new Date(r[8]).toISOString() : null
    };
    if (approvalId) item.approvalId = approvalId;
    // 방 열이 비어 있는 기존 행은 roomId 를 생략 — 앱이 로컬 roomId 를 그대로 보존합니다.
    if (room) item.roomId = room;
    out.push(item);
  });
  return out;
}

function readApprovals_() {
  var ss = getSpreadsheet_();
  var sh = ss.getSheetByName(CONFIG.AP_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, CONFIG.AP_HEADERS.length).getValues();
  var out = [];
  values.forEach(function (r) {
    var id = String(r[0] || '').trim();
    if (!id) return;
    var raw = String(r[7] || '대기').trim();
    out.push({
      id: id,
      cat: String(r[1] || 'decide'),
      group: String(r[2] || ''),
      device: String(r[3] || ''),
      title: String(r[4] || ''),
      desc: String(r[5] || ''),
      rec: String(r[6] || ''),
      status: apStatusCode_(raw),
      statusLabel: raw,
      opinion: String(r[8] || ''),
      updatedAt: r[9] ? new Date(r[9]).toISOString() : null
    });
  });
  return out;
}

/* ───────────────────────── 상태·방 정규화 ───────────────────────── */

/** 앱(AP_STATUS)과 시트 라벨·영문 상태를 모두 하나의 코드로. */
function apStatusCode_(raw) {
  var s = String(raw == null ? '' : raw).trim();
  var k = s.toLowerCase();
  var map = {
    'todo': 'todo', 'pending': 'todo', '대기': 'todo',
    'approved': 'approved', 'approve': 'approved', '승인': 'approved',
    'rejected': 'rejected', 'reject': 'rejected', '거절': 'rejected',
    'opinion': 'opinion', '의견 대기': 'opinion', '의견': 'opinion', 'commented': 'opinion', 'feedback': 'opinion',
    'reask': 'reask', 'reapproval': 'reask', '재승인 요청': 'reask', '재승인': 'reask'
  };
  return map[k] || map[s] || s;
}

function apStatusLabel_(raw) {
  var code = apStatusCode_(raw);
  if (code === 'approved') return '승인';
  if (code === 'rejected') return '거절';
  if (code === 'opinion') return '의견 대기';
  if (code === 'reask') return '재승인 요청';
  if (code === 'todo') return '대기';
  return String(raw == null ? '' : raw).trim() || '대기';
}

/** roomId: 'all' | 'approval'(=approvals 별칭) | 'dm:<멤버명>' */
function normalizeRoomId_(roomId) {
  var r = String(roomId == null ? '' : roomId).trim();
  if (!r) return '';
  var low = r.toLowerCase();
  if (low === 'all' || r === '전체' || r === '전체 공용 방' || r === '공용') return 'all';
  if (low === 'approval' || low === 'approvals' || r === '결재' || r === '결재 요청 방' || r === '결재요청') return 'approval';
  if (low.indexOf('dm:') === 0) return 'dm:' + r.slice(3).trim();
  return 'dm:' + r;
}

/* ───────────────────────── 📥 pending_feedback ───────────────────────── */

/** 예나님이 의견을 남겼거나 승인/거절한 상태만 (commented·feedback·approved·rejected) */
function isFeedbackStatus_(code) {
  var c = String(code || '').toLowerCase();
  return c === 'approved' || c === 'rejected' || c === 'opinion' || c === 'commented' || c === 'feedback';
}

function pendingFeedback_() {
  var out = [];

  // 1) 결재 — 의견·승인·거절 (재승인 요청·대기로 돌아간 항목은 빠짐)
  readApprovals_().forEach(function (a) {
    var code = apStatusCode_(a.status);
    var comment = String(a.opinion || '').trim();
    if (!isFeedbackStatus_(code)) {
      // 상태가 특수값이어도 코멘트를 보유하면 포함하되, 이미 AI가 재승인 요청한 항목은 제외
      if (!comment || code === 'reask' || code === 'todo') return;
    }
    var ts = a.updatedAt ? Date.parse(a.updatedAt) : NaN;
    out.push({
      source: 'approval', kind: 'approval', id: a.id, title: a.title,
      status: code, statusLabel: a.statusLabel || apStatusLabel_(code),
      comment: comment, opinion: comment, text: comment,
      cat: a.cat, group: a.group, device: a.device, desc: a.desc, rec: a.rec,
      ts: isNaN(ts) ? 0 : ts, updatedAt: a.updatedAt || null
    });
  });

  // 2) 채팅 — 상태가 코멘트/승인/거절로 표시된 메시지
  readChat_().forEach(function (m) {
    var code = apStatusCode_(m.status);
    if (!isFeedbackStatus_(code)) return;
    var first = String(m.text || '').split('\n')[0].trim();
    out.push({
      source: 'chat', kind: 'chat', id: m.id,
      title: first.length > 80 ? first.slice(0, 80) + '…' : first,
      status: code, statusLabel: String(m.status || ''),
      comment: String(m.text || ''), opinion: String(m.text || ''), text: String(m.text || ''),
      roomId: m.roomId || 'all', from: m.from, to: m.to,
      ts: m.ts || 0, updatedAt: m.updatedAt || null
    });
  });

  out.sort(function (x, y) {
    var tx = x.ts || (x.updatedAt ? Date.parse(x.updatedAt) : 0) || 0;
    var ty = y.ts || (y.updatedAt ? Date.parse(y.updatedAt) : 0) || 0;
    if (ty !== tx) return ty - tx;
    return String(y.id).localeCompare(String(x.id));
  });

  return { ok: true, app: CONFIG.APP_ID, time: new Date().toISOString(), count: out.length, items: out };
}

/* ───────────────────────── 💬 chat_post · ✅ approval_upsert ───────────────────────── */

function chatPost_(body) {
  var sender = String(body.sender == null ? '' : body.sender).trim() || 'AI';
  var text = String(body.text == null ? '' : body.text).trim();
  if (!text) return { ok: false, error: 'text is required' };

  var room = normalizeRoomId_(body.roomId) || 'all';
  var id = String(body.id == null ? '' : body.id).trim() || genId_('m');
  var nowIso = new Date().toISOString();
  var when = body.ts ? new Date(body.ts) : new Date();
  if (isNaN(when.getTime())) when = new Date();

  var done = body.taskDone === true || body.taskDone === 'true' || body.taskDone === '✅';
  var status = body.status != null ? String(body.status) : (done ? '완수 ✅' : '요청');
  if (done) status = '완수 ✅';

  var to = body.to != null ? String(body.to) : roomToLabel_(room, sender);

  var ss = getSpreadsheet_();
  var sh = ensureSheet_(ss, CONFIG.CHAT_SHEET, CONFIG.CHAT_HEADERS, CONFIG.CHAT_WIDTHS);
  var row = {
    'id': id,
    '시각': when.toISOString(),
    '보낸이': sender,
    '받는이': to,
    '상태': status,
    '완수': status === '완수 ✅' ? '✅' : '',
    '메시지': text,
    '결재연동': String(body.approvalId || ''),
    '갱신시각': nowIso,
    '방': room
  };
  var stats = upsertRows_(sh, CONFIG.CHAT_HEADERS, [row]);

  var item = {
    id: id, ts: when.getTime(), from: sender, to: to, status: status,
    text: text, roomId: room, updatedAt: nowIso
  };
  if (row['결재연동']) item.approvalId = row['결재연동'];
  return { ok: true, app: CONFIG.APP_ID, time: nowIso, id: id, roomId: room, stats: stats, item: item };
}

function roomToLabel_(room, sender) {
  if (room === 'all' || !room) return '전체';
  if (room === 'approval') return '결재 요청 방';
  if (room.indexOf('dm:') === 0) {
    var peer = room.slice(3);
    return sender === peer ? '예나님' : peer;
  }
  return '전체';
}

function approvalUpsert_(body) {
  var raw = (body && (body.item || body.approval)) || {};
  var id = String(raw.id == null ? '' : raw.id).trim();
  if (!id) id = 'c_' + Date.now().toString(36) + '_' + genId_('x').slice(-8);

  var ss = getSpreadsheet_();
  var sh = ensureSheet_(ss, CONFIG.AP_SHEET, CONFIG.AP_HEADERS, CONFIG.AP_WIDTHS);
  var existing = readApprovalRow_(sh, id);
  var nowIso = new Date().toISOString();

  var statusIn = raw.status != null ? raw.status : (raw.statusLabel != null ? raw.statusLabel : (existing ? existing.statusLabel : 'todo'));
  var statusLabel = apStatusLabel_(statusIn);

  var opinionIn = null;
  if (raw.opinion != null) opinionIn = String(raw.opinion);
  else if (raw.comment != null) opinionIn = String(raw.comment);
  else if (raw.userComment != null) opinionIn = String(raw.userComment);
  else if (raw.feedback != null) opinionIn = String(raw.feedback);
  var opinion = opinionIn != null ? opinionIn : (existing ? existing.opinion : '');

  var title = pick_(raw.title, existing && existing.title, '');
  if (!existing && !String(title).trim()) return { ok: false, error: 'item.title is required for a new approval' };

  var row = {
    'id': id,
    '구분': pick_(raw.cat, existing && existing.cat, 'decide') || 'decide',
    '그룹': pick_(raw.group, existing && existing.group, '아지트 결재') || '아지트 결재',
    '기기': pick_(raw.device, existing && existing.device, '공통') || '공통',
    '제목': title,
    '설명': pick_(raw.desc, existing && existing.desc, ''),
    '추천': pick_(raw.rec, existing && existing.rec, ''),
    '상태': statusLabel,
    '의견': opinion,
    '갱신시각': raw.updatedAt ? String(raw.updatedAt) : nowIso
  };
  var stats = upsertRows_(sh, CONFIG.AP_HEADERS, [row]);

  return {
    ok: true, app: CONFIG.APP_ID, time: nowIso, id: id, created: !existing, stats: stats,
    item: {
      id: id, cat: row['구분'], group: row['그룹'], device: row['기기'], title: row['제목'],
      desc: row['설명'], rec: row['추천'], status: apStatusCode_(row['상태']), statusLabel: row['상태'],
      opinion: row['의견'], updatedAt: row['갱신시각']
    }
  };
}

function pick_() {
  for (var i = 0; i < arguments.length; i++) {
    if (arguments[i] !== undefined && arguments[i] !== null) return arguments[i];
  }
  return '';
}

function findRowById_(sh, id) {
  if (!sh || sh.getLastRow() < 2) return -1;
  var ids = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues();
  for (var i = 0; i < ids.length; i++) {
    if (String(ids[i][0] || '').trim() === id) return i + 2;
  }
  return -1;
}

function readApprovalRow_(sh, id) {
  var r = findRowById_(sh, id);
  if (r < 0) return null;
  var v = sh.getRange(r, 1, 1, CONFIG.AP_HEADERS.length).getValues()[0];
  return {
    id: String(v[0] || ''), cat: String(v[1] || ''), group: String(v[2] || ''), device: String(v[3] || ''),
    title: String(v[4] || ''), desc: String(v[5] || ''), rec: String(v[6] || ''),
    statusLabel: String(v[7] || '대기'), opinion: String(v[8] || ''),
    updatedAt: v[9] ? new Date(v[9]).toISOString() : null
  };
}

/* ───────────────────────── 시트 쓰기 (upsert) ───────────────────────── */

function upsertRows_(sh, headers, rows) {
  if (!rows.length) return { added: 0, updated: 0 };
  var lastRow = sh.getLastRow();
  var idToRow = {};
  if (lastRow >= 2) {
    var ids = sh.getRange(2, 1, lastRow - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      var v = String(ids[i][0] || '').trim();
      if (v) idToRow[v] = i + 2;
    }
  }
  var updates = [];
  var appends = [];
  var stats = { added: 0, updated: 0 };
  var seen = {};
  rows.forEach(function (row) {
    var id = String(row.id || '').trim();
    if (!id || seen[id]) return;
    seen[id] = true;
    var arr = headers.map(function (h) { return row[h] != null ? row[h] : ''; });
    if (idToRow[id]) updates.push({ row: idToRow[id], values: arr });
    else appends.push(arr);
  });

  // 갱신 (개별 행)
  updates.forEach(function (u) {
    sh.getRange(u.row, 1, 1, headers.length).setValues([u.values]);
    stats.updated++;
  });
  // 신규 (한 번에)
  if (appends.length) {
    sh.getRange(sh.getLastRow() + 1, 1, appends.length, headers.length).setValues(appends);
    stats.added = appends.length;
  }
  return stats;
}

/* ───────────────────────── 📅 캠페인 달력 (읽기 전용) ─────────────────────────
 * `🎬 상세`(DB)를 먼저 읽고, `🔥 제작`(달력 카드) 중 상세에 없는 항목만 보충합니다.
 * 두 시트 모두 getValues 로만 읽으며 어떤 셀도 수정하지 않습니다.
 */

function calendar_() {
  var ss = getSpreadsheet_();
  var items = [];
  var seen = {};
  readDetailCalendar_(ss).forEach(function (it) { addCalItem_(items, seen, it); });
  readBoardCalendar_(ss).forEach(function (it) {
    if (!seen[calDedupeKey_(it)]) addCalItem_(items, seen, it);
  });
  items.sort(function (a, b) {
    if (a.date !== b.date) return a.date < b.date ? -1 : 1;
    return a.title < b.title ? -1 : (a.title > b.title ? 1 : 0);
  });
  return { ok: true, app: CONFIG.APP_ID, updatedAt: new Date().toISOString(), items: items };
}

function addCalItem_(items, seen, it) {
  if (!it || !it.date || !it.title) return;
  var key = calDedupeKey_(it);
  if (seen[key]) return;
  seen[key] = true;
  var out = { date: it.date, title: String(it.title), status: it.status || '', platform: it.platform || '' };
  if (it.reward != null && String(it.reward).trim() !== '') out.reward = String(it.reward).trim();
  ['region','place','address','folderUrl','narration','caption','provision','thumb','guideline','submitUrl','category','postedDate','postUrl','visitTime','visitReserve','sameDay','visitMemo','contact'].forEach(function(k){ if (it[k] != null && String(it[k]).trim() !== '') out[k] = String(it[k]).trim(); });
  if (it.lat != null) out.lat = Number(it.lat); if (it.lng != null) out.lng = Number(it.lng); out.geoExact = !!it.geoExact; items.push(out);
}

function extractUrl_(v) { var m = /https?:\/\/[^\s"'<>]+/.exec(String(v || '')); return m ? m[0] : ''; }
function calDedupeKey_(it) {
  return String(it.date || '') + '|' + String(it.title || '').replace(/\s+/g, '');
}

function pad2_(n) {
  var s = String(n);
  return s.length < 2 ? '0' + s : s;
}

function findCalendarSheet_(ss, candidates, keyword) {
  for (var i = 0; i < candidates.length; i++) {
    var sh = ss.getSheetByName(candidates[i]);
    if (sh) return sh;
  }
  var sheets = ss.getSheets();
  for (var s = 0; s < sheets.length; s++) {
    var n = sheets[s].getName();
    if (n.indexOf(keyword) >= 0 && n.indexOf('지난달') < 0) return sheets[s];
  }
  return null;
}

function calDateToYmd_(v) {
  if (v == null || v === '') return '';
  if (Object.prototype.toString.call(v) === '[object Date]' && !isNaN(v.getTime())) {
    return Utilities.formatDate(v, Session.getScriptTimeZone() || 'Asia/Seoul', 'yyyy-MM-dd');
  }
  var s = String(v).trim();
  var m = /^(\d{4})[-.\/]\s*(\d{1,2})[-.\/]\s*(\d{1,2})/.exec(s);
  if (!m) return '';
  return m[1] + '-' + pad2_(m[2]) + '-' + pad2_(m[3]);
}

function geocodeAddress_(addr) { addr = String(addr || '').trim(); if (!addr) return null; var cache = CacheService.getScriptCache(); var key = 'geo2:' + Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, addr).map(function (b) { return ('0' + (b & 255).toString(16)).slice(-2); }).join(''); var hit = cache.get(key); if (hit) { try { return JSON.parse(hit); } catch (e) {} } var out = null; try { var res = Maps.newGeocoder().setLanguage('ko').setRegion('kr').geocode(addr); if (res && res.status === 'OK' && res.results && res.results[0]) { var r = res.results[0]; var loc = r.geometry && r.geometry.location; var type = r.geometry && r.geometry.location_type; if (loc && isFinite(loc.lat) && isFinite(loc.lng)) out = { lat: loc.lat, lng: loc.lng, geoExact: (type === 'ROOFTOP' || type === 'RANGE_INTERPOLATED' || type === 'APPROXIMATE'), geoType: type || '' }; } } catch (e) {} try { cache.put(key, JSON.stringify(out), 21600); } catch (e) {} return out; } function geocodeTest_() { Logger.log(JSON.stringify(geocodeAddress_('인천광역시 계양구 아나지로 75'))); } function readDetailCalendar_(ss) {
  var sh = findCalendarSheet_(ss, CONFIG.CAL_DETAIL_CANDIDATES, '상세');
  if (!sh) return [];
  var lastRow = sh.getLastRow();
  var lastCol = Math.min(sh.getLastColumn(), 30);
  if (lastRow < 2) return [];
  var range = sh.getRange(1, 1, Math.min(lastRow, 400), lastCol);
  var values = range.getValues();
  var formulas = range.getFormulas();
  var richTexts = range.getRichTextValues();

  // 헤더 행을 이름으로 찾아 열을 유연하게 잡는다 (열 순서가 바뀌어도 동작)
  var headerRow = -1;
  var col = {};
  for (var r = 0; r < Math.min(values.length, 8) && headerRow < 0; r++) {
    var map = {};
    for (var c = 0; c < values[r].length; c++) {
      var h = String(values[r][c] || '').replace(/\s+/g, '');
      if (!h) continue;
      if (map.title == null && h.indexOf('캠페인명') >= 0) map.title = c;
      if (map.date == null && h.indexOf('마감일') >= 0) map.date = c;
      if (map.status == null && h.indexOf('상태') === 0) map.status = c;
      if (map.platform == null && h.indexOf('유형') === 0) map.platform = c;
      if (map.reward == null && h.indexOf('보상') === 0) map.reward = c;
      if (map.thumb == null && h.indexOf('썸네일') === 0) map.thumb = c;
      if (map.region == null && h.indexOf('지역') === 0) map.region = c;
      if (map.address == null && h === '주소') map.address = c;
      if (map.provision == null && h.indexOf('제공') === 0) map.provision = c;
      if (map.narration == null && h.indexOf('내레이션(제미나이)') === 0) map.narration = c;
      if (map.caption == null && h.indexOf('캡션(제미나이)') === 0) map.caption = c;
      if (map.guideline == null && h.indexOf('상세 가이드라인') === 0) map.guideline = c;
      if (map.folderUrl == null && h.indexOf('폴더') >= 0) map.folderUrl = c;
      if (map.submitUrl == null && h.indexOf('제출링크') >= 0) map.submitUrl = c;
      if (map.category == null && h.indexOf('카테고리') >= 0) map.category = c;
      if (map.postedDate == null && (h.indexOf('게시일') >= 0 || h.indexOf('업로드일') >= 0 || h.indexOf('게시날짜') >= 0 || h.indexOf('업로드날짜') >= 0)) map.postedDate = c;
      if (map.postUrl == null && (h.indexOf('게시링크') >= 0 || h.indexOf('게시URL') >= 0 || h.indexOf('업로드링크') >= 0)) map.postUrl = c;
    }
    if (map.title != null && map.date != null) { headerRow = r; col = map; }
  }
  if (headerRow < 0) return [];

  var out = [];
  for (var i = headerRow + 1; i < values.length; i++) {
    var row = values[i];
    var title = String(row[col.title] != null ? row[col.title] : '').trim();
    if (!title) continue;
    var date = calDateToYmd_(row[col.date]);
    if (!date) continue;
    out.push({
      date: date,
      title: title,
      status: col.status != null ? String(row[col.status] || '').trim() : '',
      platform: col.platform != null ? String(row[col.platform] || '').trim() : '',
      reward: col.reward != null ? String(row[col.reward] || '').trim() : '',
      region: col.region != null ? String(row[col.region] || '').trim() : '',
      place: title,
      address: col.address != null ? String(row[col.address] || '').trim() : '', lat: (geocodeAddress_((/\d+(?:-\d+)?\s*$/.test(col.address != null ? String(row[col.address] || '').trim() : '') ? '' : title + ' ') + (col.address != null ? String(row[col.address] || '').trim() : '')) || {}).lat || null, lng: (geocodeAddress_((/\d+(?:-\d+)?\s*$/.test(col.address != null ? String(row[col.address] || '').trim() : '') ? '' : title + ' ') + (col.address != null ? String(row[col.address] || '').trim() : '')) || {}).lng || null, geoExact: !!(geocodeAddress_((/\d+(?:-\d+)?\s*$/.test(col.address != null ? String(row[col.address] || '').trim() : '') ? '' : title + ' ') + (col.address != null ? String(row[col.address] || '').trim() : '')) || {}).geoExact,
      provision: col.provision != null ? String(row[col.provision] || '').trim() : '',
      narration: col.narration != null ? String(row[col.narration] || '').trim() : '',
      caption: col.caption != null ? String(row[col.caption] || '').trim() : '',
      guideline: col.guideline != null ? String(row[col.guideline] || '').trim() : '',
      folderUrl: col.folderUrl != null ? extractUrl_(row[col.folderUrl]) : '',
      submitUrl: col.submitUrl != null ? extractUrl_(row[col.submitUrl]) : '',
      postedDate: col.postedDate != null ? calDateToYmd_(row[col.postedDate]) : '',
      postUrl: col.postUrl != null ? extractUrl_(row[col.postUrl]) : '',
      category: col.category != null ? String(row[col.category] || '').trim() : '',
      thumb: col.thumb != null ? (extractUrl_(row[col.thumb]) || extractUrl_(formulas[i][col.thumb]) || richTextUrl_(richTexts[i][col.thumb])) : ''
    });
  }
  return out;
}

function readBoardCalendar_(ss) {
  var sh = findCalendarSheet_(ss, CONFIG.CAL_BOARD_CANDIDATES, '제작');
  if (!sh) return [];
  var lastRow = sh.getLastRow();
  var lastCol = Math.min(sh.getLastColumn(), 32);
  if (lastRow < 2 || lastCol < 2) return [];
  var values = sh.getRange(1, 1, Math.min(lastRow, 200), lastCol).getValues();

  // 기준 연·월 (예: '2027년 1월')
  var baseYear = 0, baseMonth = 0;
  for (var r = 0; r < Math.min(values.length, 20) && !baseYear; r++) {
    for (var c = 0; c < values[r].length; c++) {
      var ym = /(\d{4})\s*년\s*(\d{1,2})\s*월/.exec(String(values[r][c] || ''));
      if (ym) { baseYear = parseInt(ym[1], 10); baseMonth = parseInt(ym[2], 10); break; }
    }
  }
  if (!baseYear) baseYear = new Date().getFullYear();

  // 날짜 헤더 셀: '1/4 (월) · 3건' 같은 형식
  var headers = [];
  var headerRowSet = {};
  for (var r2 = 0; r2 < values.length; r2++) {
    for (var c2 = 0; c2 < values[r2].length; c2++) {
      var cell = String(values[r2][c2] || '').trim();
      var dm = /^(\d{1,2})\/(\d{1,2})\s*\([일월화수목금토]\)/.exec(cell);
      if (!dm) continue;
      var mo = parseInt(dm[1], 10), da = parseInt(dm[2], 10);
      var yr = baseYear;
      if (mo - baseMonth > 6) yr = baseYear - 1;
      else if (baseMonth - mo > 6) yr = baseYear + 1;
      headers.push({ row: r2, col: c2, date: yr + '-' + pad2_(mo) + '-' + pad2_(da) });
      headerRowSet[r2] = true;
    }
  }
  if (!headers.length) return [];
  var headerRows = Object.keys(headerRowSet).map(function (x) { return parseInt(x, 10); }).sort(function (a, b) { return a - b; });

  var STATUSES = ['촬영 전', '촬영 중', '편집 중', '제출 완료', '개인 일정', '취소', '승인 대기'];
  var out = [];
  headers.forEach(function (h) {
    var endRow = values.length - 1;
    for (var k = 0; k < headerRows.length; k++) {
      if (headerRows[k] > h.row) { endRow = headerRows[k] - 1; break; }
    }
    var titleCol = h.col + 1;
    for (var rr = h.row + 1; rr <= endRow; rr++) {
      var row = values[rr];
      if (!row || titleCol >= row.length) continue;
      var raw = String(row[titleCol] || '').trim();
      if (!raw) continue;
      // 카드 타이틀만: 📍 주소 줄이 있거나 [지역/유형] 대괄호로 시작 (보상·제공·버튼·플랫폼 행 제외)
      var firstLine = String(raw.split('\n')[0] || '').trim();
      if (firstLine.indexOf('[') !== 0 && raw.indexOf('\n📍') < 0 && raw.indexOf('📍') < 0) continue;
      if (STATUSES.indexOf(firstLine) >= 0) continue;

      var bracket = '';
      var title = firstLine;
      var bm = /^\[([^\]]+)\]\s*(.+)$/.exec(firstLine);
      if (bm) { bracket = bm[1]; title = bm[2].trim(); }
      if (!title) continue;

      var next = values[rr + 1] || [];
      var reward = '';
      var platform = '';
      var status = '';
      var v1 = String(next[titleCol] || '').trim();
      if (v1.indexOf('💰') === 0) reward = v1.replace(/^💰\s*/, '').trim();
      else if (v1 && !/^[🎁🎙️🗺️💬📁🔗]/.test(v1) && STATUSES.indexOf(v1) < 0) platform = v1;
      for (var cc = h.col; cc <= Math.min(h.col + 3, next.length - 1); cc++) {
        var sv = String(next[cc] || '').trim();
        if (STATUSES.indexOf(sv) >= 0) { status = sv; break; }
      }
      if (!platform && /자체|개인|협업/.test(bracket)) platform = bracket;
      out.push({ date: h.date, title: title, status: status, platform: platform, reward: reward });
    }
  });
  return out;
}

/* ───────────────────────── 공통 도우미 ───────────────────────── */

/**
 * 대상 스프레드시트 얻기.
 *   · CONFIG.SPREADSHEET_ID 가 비어 있지 않으면 → SpreadsheetApp.openById(SPREADSHEET_ID)
 *     (script.google.com 독립 실행형 새 프로젝트 배포용 — 이 경로를 기본으로 씁니다)
 *   · 빈 문자열이면 → SpreadsheetApp.getActiveSpreadsheet() (시트에 바인딩된 스크립트용)
 */
function getSpreadsheet_() {
  var id = String(CONFIG.SPREADSHEET_ID == null ? '' : CONFIG.SPREADSHEET_ID).trim();
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('스프레드시트를 찾을 수 없습니다. 독립 실행형 스크립트라면 CONFIG.SPREADSHEET_ID 에 시트 ID를 넣어 주세요.');
  return ss;
}

/** 이전 이름 호환용 별칭 */
function getSS_() { return getSpreadsheet_(); }

function findFirstSheet_(ss, names) {
  for (var i = 0; i < names.length; i++) {
    var sh = ss.getSheetByName(names[i]);
    if (sh) return sh;
  }
  return null;
}

function ensureSheet_(ss, name, headers, widths) {
  var sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
  }
  var headRange = sh.getRange(1, 1, 1, headers.length);
  var current = headRange.getValues()[0].join('|');
  if (current !== headers.join('|')) {
    headRange.setValues([headers]);
  }
  headRange
    .setFontWeight('bold')
    .setFontColor('#FFFFFF')
    .setBackground(CONFIG.ACCENT)
    .setVerticalAlignment('middle');
  sh.setFrozenRows(1);
  if (widths && widths.length === headers.length) {
    for (var c = 0; c < widths.length; c++) sh.setColumnWidth(c + 1, widths[c]);
  }
  return sh;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}

function richTextUrl_(rt) {
  try {
    if (!rt) return '';
    var link = rt.getLinkUrl && rt.getLinkUrl();
    if (link) return link;
    var runs = rt.getRuns ? rt.getRuns() : [];
    for (var i = 0; i < runs.length; i++) {
      var u = runs[i].getLinkUrl && runs[i].getLinkUrl();
      if (u) return u;
    }
  } catch (e) {}
  return '';
}
