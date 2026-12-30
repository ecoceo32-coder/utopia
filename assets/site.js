/* =====================================================================
   [도메인 확정 후 한 곳에서 일괄 치환 — SITE_CONFIG]
   - MOCK_MODE      : 시안 단계 true (외부 전송 없음) → 배포 시 false
   - SITE_URL       : 확정 도메인 (예: https://utopia-partner.kr)
   - CONTACT_EMAIL  : 확정 도메인의 info@ 주소 (예: info@utopia-partner.kr)
   - FORM_ENDPOINT  : 공용 Google Apps Script 웹앱 (배포 시 그대로 사용)
   ===================================================================== */
var SITE_CONFIG = {
  MOCK_MODE: true,
  SITE_URL: "https://EXAMPLE-DOMAIN.kr",
  CONTACT_EMAIL: "info@EXAMPLE-DOMAIN.kr",
  FORM_ENDPOINT: "https://script.google.com/macros/s/AKfycbzUdCHz-QzJ_j--yq1klr6GLsvODcN6lSFvLZ2AtEyr4Tjj36pgZISmFRJFI0fgggoC/exec"
};

(function () {
  'use strict';

  /* ---------- 모바일 메뉴 ---------- */
  var nav = document.getElementById('mainNav');
  var navToggle = document.getElementById('navToggle');
  if (navToggle) {
    navToggle.addEventListener('click', function () {
      var open = nav.classList.toggle('open');
      navToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      navToggle.setAttribute('aria-label', open ? '메뉴 닫기' : '메뉴 열기');
    });
    nav.querySelectorAll('a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('open');
        navToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  /* ---------- FAQ 아코디언 (하나씩 열기) ---------- */
  var faqItems = document.querySelectorAll('.faq details');
  faqItems.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) {
        faqItems.forEach(function (other) { if (other !== d) other.open = false; });
      }
    });
  });

  /* ---------- 개인정보 안내 모달 ---------- */
  var modal = document.getElementById('privacyModal');
  var privacyEmail = document.getElementById('privacyEmail');
  if (privacyEmail) privacyEmail.textContent = SITE_CONFIG.CONTACT_EMAIL;
  function openModal() {
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';
    var closeBtn = modal.querySelector('.modal-close');
    if (closeBtn) closeBtn.focus();
  }
  function closeModal() {
    modal.classList.remove('open');
    document.body.style.overflow = '';
  }
  ['openPrivacy', 'openPrivacyFooter'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('click', function (e) { e.preventDefault(); openModal(); });
  });
  modal.querySelectorAll('[data-close]').forEach(function (el) {
    el.addEventListener('click', closeModal);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && modal.classList.contains('open')) closeModal();
  });

  /* ---------- 상담 신청 폼 ---------- */
  var form = document.getElementById('consultForm');
  var statusBox = document.getElementById('formStatus');
  var summaryBox = document.getElementById('formSummary');
  var consentErr = document.getElementById('consentErr');

  function setInvalid(fieldId, invalid) {
    var f = document.getElementById(fieldId);
    if (f) f.classList.toggle('invalid', invalid);
  }
  function validEmail(v) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);
  }

  if (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();

      var org = document.getElementById('org').value.trim();
      var name = document.getElementById('name').value.trim();
      var email = document.getElementById('email').value.trim();
      var type = document.getElementById('type').value;
      var scale = document.getElementById('scale').value.trim();
      var message = document.getElementById('message').value.trim();
      var agree = document.getElementById('agree').checked;

      var bad = false;
      setInvalid('f-org', !org); if (!org) bad = true;
      setInvalid('f-name', !name); if (!name) bad = true;
      setInvalid('f-email', !validEmail(email)); if (!validEmail(email)) bad = true;
      setInvalid('f-type', !type); if (!type) bad = true;
      setInvalid('f-message', !message); if (!message) bad = true;
      consentErr.classList.toggle('show', !agree);
      if (!agree) bad = true;

      if (bad) {
        var firstInvalid = form.querySelector('.field.invalid input, .field.invalid select, .field.invalid textarea');
        if (firstInvalid) firstInvalid.focus();
        statusBox.classList.remove('show');
        return;
      }

      var payload = {
        org: org, name: name, email: email, type: type,
        scale: scale, message: message,
        agree: agree ? '동의' : '미동의',
        submittedAt: new Date().toISOString()
      };

      if (SITE_CONFIG.MOCK_MODE) {
        summaryBox.textContent = '접수 내용 미리보기\n· 단체/소속명 : ' + org + '\n· 담당자 성함 : ' + name + '\n· 이메일 : ' + email + '\n· 구분 : ' + type + (scale ? '\n· 예상 규모 : ' + scale : '');
        statusBox.classList.add('show');
        statusBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      /* 배포 시: Google Apps Script 웹앱으로 전송 */
      fetch(SITE_CONFIG.FORM_ENDPOINT, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' },
        body: new URLSearchParams(payload).toString()
      }).then(function () {
        summaryBox.textContent = '';
        statusBox.querySelector('strong').textContent = '상담 신청이 접수되었습니다';
        statusBox.querySelectorAll('p')[0].textContent = '담당자가 확인 후 기재하신 이메일로 회신드립니다.';
        statusBox.classList.add('show');
        form.reset();
      }).catch(function () {
        summaryBox.textContent = '';
        statusBox.querySelector('strong').textContent = '접수가 완료되지 않았습니다';
        statusBox.querySelectorAll('p')[0].textContent = '잠시 후 다시 시도해 주시거나 이메일로 문의해 주세요.';
        statusBox.classList.add('show');
      });
    });

    /* 입력 시 오류 표시 해제 */
    form.querySelectorAll('input, select, textarea').forEach(function (el) {
      el.addEventListener('input', function () {
        var field = el.closest ? el.closest('.field') : null;
        if (field) field.classList.remove('invalid');
        if (el.id === 'agree') consentErr.classList.remove('show');
      });
    });
  }
})();

/* =====================================================================
   2차 개편: 블로그 카테고리 필터 + 스타 추모관(방·게시판·간편 로그인 시안)
   ===================================================================== */
(function () {
  'use strict';

  /* ---------- 블로그 카테고리 필터 ---------- */
  var filterBtns = document.querySelectorAll('.blog-filters button');
  var postCards = document.querySelectorAll('.post-grid .post-card');
  if (filterBtns.length) {
    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
        btn.classList.add('active'); btn.setAttribute('aria-pressed', 'true');
        var cat = btn.getAttribute('data-cat');
        var shown = 0;
        postCards.forEach(function (card) {
          var ok = (cat === '전체') || (card.getAttribute('data-cat') === cat);
          card.hidden = !ok;
          if (ok) shown++;
        });
        var empty = document.getElementById('postEmpty');
        if (empty) empty.classList.toggle('show', shown === 0);
      });
    });
  }
})();

(function () {
  'use strict';

  var room = document.getElementById('starRoom');
  if (!room) return;

  /* ---------- 방 이름: ?room=shin|kim|song|choi (시안 템플릿) ---------- */
  var ROOMS = {
    shin: '故 신해철의 방',
    kim: '故 김새론의 방',
    song: '故 송대관의 방',
    choi: '故 최요삼의 방'
  };
  try {
    var rk = new URLSearchParams(window.location.search).get('room');
    if (rk && ROOMS[rk]) {
      document.title = ROOMS[rk] + ' | 스타와 함께하는 추모관';
      document.querySelectorAll('[data-room-name]').forEach(function (el) { el.textContent = ROOMS[rk]; });
    }
  } catch (err) {}

  var loggedIn = false;
  var pendingAction = null;
  var loginModal = document.getElementById('loginModal');
  var loginNote = document.getElementById('loginNote');
  var loginStateBtn = document.getElementById('loginStateBtn');
  var writePanel = document.getElementById('writePanel');
  var writeForm = document.getElementById('writeForm');
  var boardList = document.getElementById('boardList');
  var boardCounts = document.querySelectorAll('[data-board-count]');
  var boardStatus = document.getElementById('boardStatus');

  function todayStr() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function openLogin(action) {
    pendingAction = action || null;
    if (!loginModal) return;
    loginModal.classList.add('open');
    document.body.style.overflow = 'hidden';
  }
  function closeLogin() {
    if (loginModal) loginModal.classList.remove('open');
    document.body.style.overflow = '';
  }
  function requireLogin(action) {
    if (loggedIn) return true;
    openLogin(action);
    return false;
  }

  if (loginModal) {
    loginModal.querySelectorAll('[data-close-login]').forEach(function (el) {
      el.addEventListener('click', closeLogin);
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && loginModal.classList.contains('open')) closeLogin();
    });
    loginModal.querySelectorAll('.login-btn').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var provider = btn.getAttribute('data-provider');
        loggedIn = true;
        if (loginNote) loginNote.textContent = '시안 모드: ' + provider + ' 간편 로그인 연동 예정입니다. 실제 인증·회원가입은 정식 오픈 후 백엔드와 함께 연결됩니다. (지금은 화면 확인을 위해 로그인된 상태로 진행합니다.)';
        if (loginStateBtn) loginStateBtn.textContent = '간편 로그인됨 (시안)';
        var act = pendingAction;
        pendingAction = null;
        window.setTimeout(function () {
          closeLogin();
          if (act === 'write' && writePanel) {
            writePanel.hidden = false;
            writePanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
          if (act === 'comment') {
            var cf = document.querySelector('.comment-form input');
            if (cf) cf.focus();
          }
          if (act === 'oneline') {
            var of = document.querySelector('.one-line input');
            if (of) of.focus();
          }
        }, 1100);
      });
    });
  }
  if (loginStateBtn) {
    loginStateBtn.addEventListener('click', function () {
      if (!loggedIn) openLogin(null);
    });
  }
  document.querySelectorAll('[data-open-login]').forEach(function (el) {
    el.addEventListener('click', function (e) { e.preventDefault(); openLogin(null); });
  });

  /* ---------- 헌화 (시안: 화면 표시만) ---------- */
  var flowerBtn = document.getElementById('flowerBtn');
  var flowerCount = document.getElementById('flowerCount');
  var flowerMsg = document.getElementById('flowerMsg');
  if (flowerBtn && flowerCount) {
    flowerBtn.addEventListener('click', function () {
      var n = parseInt(flowerCount.textContent.replace(/[^0-9]/g, ''), 10) || 0;
      flowerCount.textContent = String(n + 1);
      if (flowerMsg) {
        flowerMsg.textContent = '시안 모드: 헌화가 기록되는 화면 미리보기입니다. 실제 기록은 정식 오픈 후 저장됩니다.';
        flowerMsg.classList.add('show');
      }
    });
  }

  /* ---------- 추억 한 줄 ---------- */
  var oneLineForm = document.getElementById('oneLineForm');
  var oneLineText = document.getElementById('oneLineText');
  if (oneLineForm) {
    var oneLineInput = oneLineForm.querySelector('input');
    oneLineForm.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!oneLineInput || !oneLineInput.value.trim()) return;
      if (!requireLogin('oneline')) return;
      if (oneLineText) oneLineText.textContent = '“' + oneLineInput.value.trim() + '”';
      var note = document.getElementById('oneLineMsg');
      if (note) { note.textContent = '시안 모드: 한 줄 기억이 화면에 반영되었습니다(실제 저장 없음).'; note.classList.add('show'); }
      oneLineInput.value = '';
    });
  }

  /* ---------- 글쓰기 ---------- */
  var writeBtn = document.getElementById('writeBtn');
  if (writeBtn) {
    writeBtn.addEventListener('click', function () {
      if (!requireLogin('write')) return;
      if (writePanel) {
        writePanel.hidden = false;
        writePanel.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  }
  var writeCancel = document.getElementById('writeCancel');
  if (writeCancel && writePanel) {
    writeCancel.addEventListener('click', function () { writePanel.hidden = true; });
  }
  if (writeForm) {
    var wTitle = document.getElementById('wTitle');
    var wBody = document.getElementById('wBody');
    var wTitleErr = document.getElementById('wTitleErr');
    var wBodyErr = document.getElementById('wBodyErr');
    writeForm.addEventListener('submit', function (e) {
      e.preventDefault();
      var t = wTitle.value.trim();
      var b = wBody.value.trim();
      wTitleErr.style.display = t ? 'none' : 'block';
      wBodyErr.style.display = b ? 'none' : 'block';
      if (!t || !b) return;
      var details = document.createElement('details');
      details.className = 'board-item';
      details.open = true;
      var date = todayStr();
      details.innerHTML =
        '<summary><span class="b-title"><span class="reply-mark">NEW</span>' + escapeHtml(t) + '</span>' +
        '<span class="b-author">시안 사용자</span><span class="b-date">' + date + '</span></summary>' +
        '<div class="b-body"><p class="b-content">' + escapeHtml(b) + '</p>' +
        '<div class="comments"><h4>댓글 0</h4><ul></ul>' +
        '<form class="comment-form"><input type="text" placeholder="댓글을 남겨 보세요 (간편 로그인 필요)" aria-label="댓글 입력">' +
        '<button class="btn btn-primary btn-sm" type="submit">댓글 쓰기</button></form>' +
        '<p class="login-msg" role="status"></p></div></div>';
      boardList.insertBefore(details, boardList.firstChild);
      var bc = boardCounts[0] ? (parseInt(boardCounts[0].textContent.replace(/[^0-9]/g, ''), 10) || 0) : 0;
      boardCounts.forEach(function (el) { el.textContent = String(bc + 1); });
      bindCommentForm(details.querySelector('.comment-form'));
      writeForm.reset();
      writePanel.hidden = true;
      if (boardStatus) {
        boardStatus.textContent = '시안 모드: 글이 목록에 추가되었습니다. 실제 게시글 저장은 정식 오픈 후 백엔드와 함께 연결됩니다.';
        boardStatus.classList.add('show');
      }
      details.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  }

  /* ---------- 댓글 ---------- */
  function escapeHtml(s) {
    return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function bindCommentForm(form) {
    if (!form) return;
    var input = form.querySelector('input');
    var list = form.parentNode.querySelector('ul');
    var msg = form.parentNode.querySelector('.login-msg');
    if (input) {
      input.addEventListener('focus', function () {
        if (!loggedIn) { input.blur(); openLogin('comment'); }
      });
    }
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!requireLogin('comment')) return;
      var v = input.value.trim();
      if (!v) return;
      var li = document.createElement('li');
      li.innerHTML = '<div class="c-meta"><b>시안 사용자</b>' + todayStr() + '</div><p>' + escapeHtml(v) + '</p>';
      list.appendChild(li);
      input.value = '';
      if (msg) { msg.textContent = '시안 모드: 댓글이 추가되었습니다(화면 표시만, 실제 저장 없음).'; msg.classList.add('show'); }
    });
  }
  document.querySelectorAll('.comment-form').forEach(bindCommentForm);
})();
