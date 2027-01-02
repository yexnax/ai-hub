/* 아지트 초대 링크 (보기 전용) — v148
   초대 링크: #invite=<토큰>&api=<Apps Script URL> (해시는 서버로 전송되지 않음)
   토큰 원문은 서버에 저장하지 않고 SHA-256 해시만 저장 (Code.gs 참고)
   친구는 보기 전용: 쓰기 액션은 서버에서도, 이 파일에서도 차단
   예나님(비밀 키 보유)만 설정 화면에서 초대 생성/취소/재발급 가능 */
(function () {
  'use strict';
  var OWNER_KEY = 'yexna_ajit_api_key';
  var OWNER_BACKUP = 'yexna_ajit_owner_key_backup';
  var GUEST_KEY = 'yexna_ajit_guest_v1';
  var STORE_KEY = 'yexna_ai_hub_v1';
  function lsGet(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }
  function guest() { try { return JSON.parse(lsGet(GUEST_KEY) || 'null'); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  (function acceptInvite() {
    var h = String(location.hash || '').replace(/^#/, '');
    if (h.indexOf('invite=') < 0) return;
    var p = new URLSearchParams(h);
    var token = p.get('invite') || '';
    var api = p.get('api') || '';
    if (!token || !/^https:\/\/script\.google\.com\//.test(api)) return;
    var cur = lsGet(OWNER_KEY);
    if (cur && cur !== token && !guest()) lsSet(OWNER_BACKUP, cur);
    lsSet(GUEST_KEY, JSON.stringify({ api: api, token: token, at: Date.now() }));
    lsSet(OWNER_KEY, token);
    try {
      var st = JSON.parse(lsGet(STORE_KEY) || '{}');
      st.sync = st.sync || {}; st.sync.url = api;
      lsSet(STORE_KEY, JSON.stringify(st));
    } catch (e) {}
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
  })();

  var G = guest();
  var IS_GUEST = !!(G && G.token && lsGet(OWNER_KEY) === G.token);

  if (IS_GUEST && window.fetch) {
    var origFetch = window.fetch.bind(window);
    window.fetch = function (input, init) {
      var url = String((input && input.url) || input || '');
      var method = String((init && init.method) || (input && input.method) || 'GET').toUpperCase();
      if (method !== 'GET' && url.indexOf('script.google.com') >= 0) {
        return Promise.resolve(new Response(JSON.stringify({ ok: true, guestReadOnly: true }), { status: 200, headers: { 'Content-Type': 'application/json' } }));
      }
      return origFetch(input, init).then(function (res) {
        if (url.indexOf('script.google.com') >= 0) {
          res.clone().json().then(function (j) {
            if (j && j.ok === false && /unauthorized/i.test(String(j.error || ''))) inviteExpired();
          }).catch(function () {});
        }
        return res;
      });
    };
  }

  function inviteExpired() {
    lsDel(GUEST_KEY); lsDel(STORE_KEY); var bak = lsGet(OWNER_BACKUP); if (bak) { lsSet(OWNER_KEY, bak); lsDel(OWNER_BACKUP); } else lsDel(OWNER_KEY);
    showLock('초대가 만료됐거나 취소됐어요', '예나님께 새 초대 링크를 받아 다시 열어 주세요.');
  }
  function exitGuest() {
    lsDel(GUEST_KEY); lsDel(STORE_KEY);
    var bak = lsGet(OWNER_BACKUP);
    if (bak) { lsSet(OWNER_KEY, bak); lsDel(OWNER_BACKUP); } else lsDel(OWNER_KEY);
    location.href = location.pathname + location.search;
  }

  var setupMode = false;
  function showLock(title, desc) {
    if (document.getElementById('ajit-lock')) return;
    var d = document.createElement('div');
    d.id = 'ajit-lock';
    d.setAttribute('style', 'position:fixed;inset:0;z-index:99999;background:rgba(250,247,242,.97);display:flex;align-items:center;justify-content:center;padding:24px;font-family:inherit');
    d.innerHTML = '<div style="max-width:420px;text-align:center;background:#fff;border:1px solid #e8e0d4;border-radius:20px;padding:36px 28px;box-shadow:0 12px 40px rgba(0,0,0,.08)">'
      + '<div style="font-size:44px">🏠</div>'
      + '<h1 style="font-size:22px;margin:12px 0 8px">' + esc(title || '아지트는 초대받은 분만 볼 수 있어요') + '</h1>'
      + '<p style="color:#666;line-height:1.6;margin:0 0 20px">' + esc(desc || '예나님이 보내준 초대 링크를 클릭하면 바로 열려요. 링크가 없다면 예나님께 요청해 주세요.') + '</p>'
      + '<button id="ajit-lock-owner" style="border:1px solid #ddd;background:#fff;border-radius:999px;padding:10px 18px;cursor:pointer;font-size:14px">예나님이신가요? 연동 설정 열기</button></div>';
    document.body.appendChild(d);
    document.getElementById('ajit-lock-owner').addEventListener('click', function () {
      setupMode = true; d.remove();
      var btns = document.querySelectorAll('nav button, button');
      for (var i = 0; i < btns.length; i++) if (btns[i].textContent.trim().endsWith('설정')) { btns[i].click(); break; }
      var t = setInterval(function () { if (lsGet(OWNER_KEY) && !guest()) { setupMode = false; clearInterval(t); } }, 1000);
    });
  }

  var DENY = /(승인|거절|의견 남기|전송|저장|삭제|지금 동기화|연결 테스트|JSON 백업|JSON 복원|새 캠페인|캠페인 추가|추가하기|편집|수정하기|완수|체크 완료)/;
  document.addEventListener('click', function (e) {
    if (!IS_GUEST && !setupMode) return;
    var btn = e.target.closest ? e.target.closest('button, a') : null;
    if (!btn || btn.id === 'ajit-guest-exit' || btn.id === 'ajit-lock-owner') return;
    var txt = (btn.textContent || '').trim();
    if (setupMode && !IS_GUEST) {
      if (/달력|지도|AI 채팅|프로필/.test(txt) && btn.closest('nav')) { e.preventDefault(); e.stopPropagation(); alert('먼저 설정에서 연동을 마쳐 주세요.'); }
      return;
    }
    if (btn.closest('nav') && /설정/.test(txt)) { e.preventDefault(); e.stopPropagation(); alert('보기 전용 초대에서는 설정을 열 수 없어요.'); return; }
    if (DENY.test(txt)) { e.preventDefault(); e.stopPropagation(); alert('보기 전용 초대예요. 편집은 예나님만 할 수 있어요.'); }
  }, true);

  function applyGuestUi() {
    if (!IS_GUEST || document.getElementById('ajit-guest-bar')) return;
    var bar = document.createElement('div');
    bar.id = 'ajit-guest-bar';
    bar.setAttribute('style', 'position:sticky;top:0;z-index:9998;background:#fff7e6;border-bottom:1px solid #f0dfba;color:#7a5b12;padding:8px 14px;font-size:13px;display:flex;gap:10px;align-items:center;justify-content:center;flex-wrap:wrap');
    bar.innerHTML = '<span>💌 초대받은 보기 전용으로 보고 있어요 · 편집은 예나님만 가능해요</span>'
      + '<button id="ajit-guest-exit" style="border:1px solid #e3cf9a;background:#fff;border-radius:999px;padding:4px 12px;cursor:pointer">초대 나가기</button>';
    document.body.insertBefore(bar, document.body.firstChild);
    document.getElementById('ajit-guest-exit').addEventListener('click', exitGuest);
  }
  function disableGuestInputs() {
    if (!IS_GUEST) return;
    document.querySelectorAll('input, textarea, select').forEach(function (el) {
      if (el.closest('#ajit-guest-bar')) return;
      if (/검색/.test(el.getAttribute('placeholder') || '')) return;
      el.disabled = true;
    });
  }

  function apiUrl() {
    try { var st = JSON.parse(lsGet(STORE_KEY) || '{}'); if (st.sync && st.sync.url) return st.sync.url; } catch (e) {}
    var inputs = document.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) if (/script\.google\.com/.test(inputs[i].value || '')) return inputs[i].value.trim();
    return '';
  }
  function inviteApi(action, extra) {
    var body = Object.assign({ key: lsGet(OWNER_KEY), action: action }, extra || {});
    return fetch(apiUrl(), { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body) }).then(function (r) { return r.json(); });
  }
  function inviteLink(token) {
    return location.origin + location.pathname + '?v=149#invite=' + encodeURIComponent(token) + '&api=' + encodeURIComponent(apiUrl());
  }
  function fmtDate(s) { if (!s) return '무기한'; var d = new Date(s); return isNaN(d) ? s : d.toLocaleDateString('ko-KR') + '까지'; }
  function createInvite(panel, label, days) {
    return inviteApi('invite_create', { label: label || '', expiresDays: days }).then(function (j) {
      if (!j.ok) throw new Error(j.error || '실패');
      var out = panel.querySelector('#invite-result');
      out.style.display = 'block';
      out.querySelector('input').value = inviteLink(j.token);
    });
  }
  function renderInviteList(panel) {
    var box = panel.querySelector('#invite-list');
    box.innerHTML = '<p style="color:#888;font-size:13px">초대 목록 불러오는 중…</p>';
    inviteApi('invite_list').then(function (j) {
      if (!j.ok) throw new Error(j.error || '실패');
      var list = (j.invites || []).filter(function (x) { return !x.revoked; });
      if (!list.length) { box.innerHTML = '<p style="color:#888;font-size:13px">아직 유효한 초대가 없어요. 위에서 링크를 만들어 친구에게 보내세요.</p>'; return; }
      box.innerHTML = list.map(function (x) {
        return '<div style="display:flex;gap:8px;align-items:center;justify-content:space-between;border-top:1px solid #f0e9dc;padding:10px 0;flex-wrap:wrap">'
          + '<div><b>' + esc(x.label || '친구 초대') + '</b> <span style="color:#888;font-size:12px">' + esc(fmtDate(x.expiresAt)) + (x.lastUsedAt ? ' · 마지막 접속 ' + esc(new Date(x.lastUsedAt).toLocaleDateString('ko-KR')) : ' · 아직 접속 전') + '</span></div>'
          + '<div style="display:flex;gap:6px"><button data-reissue="' + esc(x.id) + '" data-label="' + esc(x.label || '') + '" style="border:1px solid #ddd;background:#fff;border-radius:999px;padding:6px 12px;cursor:pointer">재발급</button>'
          + '<button data-revoke="' + esc(x.id) + '" style="border:1px solid #f3c2c2;background:#fff5f5;color:#b33;border-radius:999px;padding:6px 12px;cursor:pointer">취소</button></div></div>';
      }).join('');
      box.querySelectorAll('[data-revoke]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (b.getAttribute('data-armed') !== '1') { b.setAttribute('data-armed', '1'); b.textContent = '정말 취소?'; return; }
          inviteApi('invite_revoke', { id: b.getAttribute('data-revoke') }).then(function () { renderInviteList(panel); });
        });
      });
      box.querySelectorAll('[data-reissue]').forEach(function (b) {
        b.addEventListener('click', function () {
          createInvite(panel, b.getAttribute('data-label'), 30)
            .then(function () { return inviteApi('invite_revoke', { id: b.getAttribute('data-reissue') }); })
            .then(function () { renderInviteList(panel); });
        });
      });
    }).catch(function (err) {
      box.innerHTML = '<p style="color:#b33;font-size:13px">초대 목록을 불러오지 못했어요 (' + esc(err.message) + '). Apps Script 재배포가 됐는지 확인해 주세요.</p>';
    });
  }
  function mountInvitePanel() {
    if (IS_GUEST || document.getElementById('invite-panel')) return;
    var h1 = document.querySelector('main h1');
    if (!h1 || h1.textContent.trim() !== '설정') return;
    if (!lsGet(OWNER_KEY) || !apiUrl()) return;
    var main = h1.closest('main');
    var panel = document.createElement('section');
    panel.id = 'invite-panel';
    panel.setAttribute('style', 'background:#fff;border:1px solid #e8e0d4;border-radius:16px;padding:18px;margin:16px 0');
    panel.innerHTML = '<h2 style="margin:0 0 6px;font-size:17px">💌 친구 초대 링크</h2>'
      + '<p style="color:#666;font-size:13px;line-height:1.6;margin:0 0 14px">링크 하나만 보내면 친구는 API 주소나 키 입력 없이 클릭만으로 <b>보기 전용</b>으로 아지트를 봐요. 링크를 받은 사람만 볼 수 있고, 아래에서 언제든 취소·재발급할 수 있어요.</p>'
      + '<div style="display:flex;gap:8px;flex-wrap:wrap"><input id="invite-label" placeholder="누구에게? (예: 민지)" style="flex:1;min-width:140px;border:1px solid #ddd;border-radius:10px;padding:10px 12px;font-size:14px">'
      + '<select id="invite-days" style="border:1px solid #ddd;border-radius:10px;padding:10px;font-size:14px"><option value="7">7일</option><option value="30" selected>30일</option><option value="90">90일</option><option value="0">무기한</option></select>'
      + '<button id="invite-create" style="border:0;background:#111;color:#fff;border-radius:999px;padding:10px 18px;cursor:pointer;font-size:14px">초대 링크 만들기</button></div>'
      + '<div id="invite-result" style="display:none;margin-top:12px"><div style="display:flex;gap:8px"><input readonly style="flex:1;border:1px solid #cfe3cf;background:#f6fbf6;border-radius:10px;padding:10px 12px;font-size:12px">'
      + '<button id="invite-copy" style="border:0;background:#1a9e54;color:#fff;border-radius:999px;padding:10px 16px;cursor:pointer">복사</button></div>'
      + '<p style="color:#888;font-size:12px;margin:6px 0 0">이 링크는 지금만 보여요. 잃어버리면 재발급하면 돼요. 링크를 아는 사람은 누구나 볼 수 있으니 친구에게만 보내세요.</p></div>'
      + '<div id="invite-list" style="margin-top:8px"></div>';
    main.insertBefore(panel, main.children[1] || null);
    panel.querySelector('#invite-create').addEventListener('click', function () {
      var btn = this; btn.disabled = true; btn.textContent = '만드는 중…';
      createInvite(panel, panel.querySelector('#invite-label').value.trim(), Number(panel.querySelector('#invite-days').value))
        .then(function () { renderInviteList(panel); })
        .catch(function (err) { alert('초대 링크를 만들지 못했어요: ' + err.message + ' Apps Script 재배포가 됐는지 확인해 주세요.'); })
        .then(function () { btn.disabled = false; btn.textContent = '초대 링크 만들기'; });
    });
    panel.querySelector('#invite-copy').addEventListener('click', function () {
      var input = panel.querySelector('#invite-result input');
      input.select();
      var done = function () { alert('초대 링크를 복사했어요. 친구에게 보내면 끝!'); };
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(input.value).then(done, function () { document.execCommand('copy'); done(); });
      else { document.execCommand('copy'); done(); }
    });
    renderInviteList(panel);
  }
  function init() {
    if (IS_GUEST) applyGuestUi();
    else if (!lsGet(OWNER_KEY)) showLock();
    mountInvitePanel();
    disableGuestInputs();
    new MutationObserver(function () { mountInvitePanel(); disableGuestInputs(); if (IS_GUEST) { applyGuestUi(); var h = document.querySelector('main h1'); if (h && h.textContent.trim() === '설정') { var nb = document.querySelectorAll('nav button'); for (var i = 0; i < nb.length; i++) if (/달력/.test(nb[i].textContent)) { nb[i].click(); break; } } } })
      .observe(document.body, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
