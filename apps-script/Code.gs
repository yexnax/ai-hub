/**
 * ═══════════════════════════════════════════════════════════════════════════
 * yexnax/ai-hub — 「예나 현황판」 실시간 동기화 백엔드 (Google Apps Script)
 * ═══════════════════════════════════════════════════════════════════════════
 * 사용법 (총괄 1회 설치)
 *   1) 「예나 현황판」 스프레드시트 → 확장 프로그램 → Apps Script
 *   2) 이 파일 전체를 붙여넣기 (새 파일 이름 예: Code.gs)
 *   3) 함수 `setupHubSync` 를 한 번 실행 → `💬 AI채팅로그` · `✅ 결재동기화` 탭 자동 생성
 *   4) 배포 → 새 배포 → 유형 «웹 앱»
 *        · 다음 사용자로 실행: 나
 *        · 액세스 권한: 모든 사용자 (Anyone)   ← 허브가 fetch 로 부를 수 있게
 *   5) 배포 URL(https://script.google.com/macros/s/…/exec)을
 *      ai-hub 의 ⚙️ 연동·관리 → Apps Script 웹앱 URL 칸에 붙여넣기
 *
 * 표준 JSON 프로토콜
 *   GET  ?action=ping     → { ok, app, time, spreadsheet:{name, tabs}, counts }   연결 테스트
 *   GET  ?action=pull     → { ok, chat:[…], approvals:[…] }                    시트 → 허브
 *   GET  ?action=calendar → { ok, updatedAt, items:[{date,title,status,platform,reward}] }  달력(읽기 전용)
 *   POST { action:"sync", chat:[…], approvals:[…] }  → { ok, chat, approvals, message }  허브 → 시트
 *
 * 시트 쓰기 범위
 *   · 쓰기: `💬 AI채팅로그` · `✅ 결재동기화` 두 탭만 (id 기준 upsert, 디자인 보존)
 *   · 읽기 전용: `🗄️ 기준·규칙` · `🤖 AI 업무판` · `🔥 제작` · `🎬 상세` 는 절대 수정하지 않습니다.
 *   · 개인 전화번호·이메일·토큰은 저장하지 마세요. (허브는 공개 GitHub Pages 입니다)
 * ═══════════════════════════════════════════════════════════════════════════
 */

var CONFIG = {
  // 스프레드시트에 바인딩된 스크립트면 빈 문자열로 두세요. (getActiveSpreadsheet 사용)
  // 독립 실행 스크립트로 만들었다면 여기에 스프레드시트 ID를 넣으세요.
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
  CHAT_HEADERS: ['id', '시각', '보낸이', '받는이', '상태', '완수', '메시지', '결재연동', '갱신시각'],
  AP_HEADERS: ['id', '구분', '그룹', '기기', '제목', '설명', '추천', '상태', '의견', '갱신시각'],
  CHAT_WIDTHS: [190, 150, 150, 110, 90, 60, 420, 120, 150],
  AP_WIDTHS: [190, 80, 200, 140, 300, 360, 220, 110, 320, 150]
};

/* ───────────────────────── 진입점 ───────────────────────── */

function doGet(e) {
  try {
    var action = (e && e.parameter && e.parameter.action) || 'ping';
    if (action === 'pull') return json_(pullAll_());
    if (action === 'calendar') return json_(calendar_());
    return json_(ping_());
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
    if (action === 'ping') return json_(ping_());
    if (action === 'pull') return json_(pullAll_());
    if (action === 'calendar') return json_(calendar_());
    if (action !== 'sync') return json_({ ok: false, error: 'unknown action: ' + action });

    lock.waitLock(25000);
    var result = syncAll_(body);
    return json_(result);
  } catch (err) {
    return json_({ ok: false, error: String(err && err.message ? err.message : err) });
  } finally {
    try { lock.releaseLock(); } catch (ignored) {}
  }
}

/**
 * 1회 설치용 — 두 동기화 탭을 만들고 서식을 잡습니다.
 * Apps Script 편집기에서 이 함수를 선택해 실행하세요.
 */
function setupHubSync() {
  var ss = getSS_();
  ensureSheet_(ss, CONFIG.CHAT_SHEET, CONFIG.CHAT_HEADERS, CONFIG.CHAT_WIDTHS);
  ensureSheet_(ss, CONFIG.AP_SHEET, CONFIG.AP_HEADERS, CONFIG.AP_WIDTHS);
  var info = ping_();
  Logger.log(JSON.stringify(info));
  return info;
}

/* ───────────────────────── 핸들러 내부 ───────────────────────── */

function ping_() {
  var ss = getSS_();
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
  return { ok: true, app: CONFIG.APP_ID, time: new Date().toISOString(), chat: readChat_(), approvals: readApprovals_() };
}

function syncAll_(body) {
  var ss = getSS_();
  var chatSheet = ensureSheet_(ss, CONFIG.CHAT_SHEET, CONFIG.CHAT_HEADERS, CONFIG.CHAT_WIDTHS);
  var apSheet = ensureSheet_(ss, CONFIG.AP_SHEET, CONFIG.AP_HEADERS, CONFIG.AP_WIDTHS);

  var chat = Array.isArray(body.chat) ? body.chat : [];
  var approvals = Array.isArray(body.approvals) ? body.approvals : [];
  var nowIso = new Date().toISOString();

  var chatRows = chat.map(function (m) {
    return {
      'id': String(m.id || ''),
      '시각': m.ts ? new Date(m.ts).toISOString() : nowIso,
      '보낸이': m.from || '',
      '받는이': m.to || '전체',
      '상태': m.status || '요청',
      '완수': m.status === '완수 ✅' ? '✅' : '',
      '메시지': m.text || '',
      '결재연동': m.approvalId || '',
      '갱신시각': m.updatedAt || nowIso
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
      '상태': a.statusLabel || a.status || '대기',
      '의견': a.opinion || '',
      '갱신시각': a.updatedAt || nowIso
    };
  });

  var cStats = upsertRows_(chatSheet, CONFIG.CHAT_HEADERS, chatRows);
  var aStats = upsertRows_(apSheet, CONFIG.AP_HEADERS, apRows);

  return {
    ok: true,
    app: CONFIG.APP_ID,
    time: nowIso,
    message: '채팅 ' + chatRows.length + '건(신규 ' + cStats.added + '·갱신 ' + cStats.updated + ') · 결재 ' + apRows.length + '건(신규 ' + aStats.added + '·갱신 ' + aStats.updated + ')',
    chat: readChat_(),
    approvals: readApprovals_()
  };
}

/* ───────────────────────── 시트 읽기 ───────────────────────── */

function readChat_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(CONFIG.CHAT_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, CONFIG.CHAT_HEADERS.length).getValues();
  var out = [];
  values.forEach(function (r) {
    var id = String(r[0] || '').trim();
    if (!id) return;
    var ts = r[1] ? new Date(r[1]).getTime() : Date.now();
    if (isNaN(ts)) ts = Date.now();
    out.push({
      id: id,
      ts: ts,
      from: String(r[2] || '예나님'),
      to: String(r[3] || '전체'),
      status: String(r[4] || '요청'),
      text: String(r[6] || ''),
      updatedAt: r[8] ? new Date(r[8]).toISOString() : null
    });
  });
  return out;
}

function readApprovals_() {
  var ss = getSS_();
  var sh = ss.getSheetByName(CONFIG.AP_SHEET);
  if (!sh || sh.getLastRow() < 2) return [];
  var values = sh.getRange(2, 1, sh.getLastRow() - 1, CONFIG.AP_HEADERS.length).getValues();
  var labelToCode = { '대기': 'todo', '승인': 'approved', '거절': 'rejected', '의견 대기': 'opinion', '재승인 요청': 'reask' };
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
      status: labelToCode[raw] || raw || 'todo',
      statusLabel: raw,
      opinion: String(r[8] || ''),
      updatedAt: r[9] ? new Date(r[9]).toISOString() : null
    });
  });
  return out;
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
  var ss = getSS_();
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
  items.push(out);
}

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

function readDetailCalendar_(ss) {
  var sh = findCalendarSheet_(ss, CONFIG.CAL_DETAIL_CANDIDATES, '상세');
  if (!sh) return [];
  var lastRow = sh.getLastRow();
  var lastCol = Math.min(sh.getLastColumn(), 30);
  if (lastRow < 2) return [];
  var values = sh.getRange(1, 1, Math.min(lastRow, 400), lastCol).getValues();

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
      reward: col.reward != null ? String(row[col.reward] || '').trim() : ''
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

function getSS_() {
  if (CONFIG.SPREADSHEET_ID) return SpreadsheetApp.openById(CONFIG.SPREADSHEET_ID);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('스프레드시트를 찾을 수 없습니다. CONFIG.SPREADSHEET_ID 를 채워 주세요.');
  return ss;
}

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
