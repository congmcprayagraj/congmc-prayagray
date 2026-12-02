/* shared/navigation.js — dashboard shell (sidebar / top bar / mobile bottom bar) + small UI helpers. */
(function () {
  'use strict';
  var UI = (window.UI = {});

  UI.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  UI.fmtDate = function (v, withTime) {
    if (!v) return '—';
    var d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00') : new Date(v);
    if (isNaN(d)) return '—';
    var o = { day: 'numeric', month: 'short', year: 'numeric' }; if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
    return d.toLocaleString('en-IN', o);
  };
  UI.initials = function (name) { var p = String(name || '?').trim().split(/\s+/); return ((p[0] || '?')[0] + (p.length > 1 ? p[p.length - 1][0] : '')).toUpperCase(); };
  UI.badge = function (text, cls) { return '<span class="badge ' + (cls || '') + '">' + UI.esc(text) + '</span>'; };
  UI.statusBadge = function (s) { return UI.badge(s, { active: 'b-ok', invited: 'b-warn', inactive: 'b-bad', published: 'b-ok', draft: 'b-warn', archived: 'b-grey' }[s] || ''); };
  UI.skeleton = function (n) { var h = ''; for (var i = 0; i < (n || 3); i++) h += '<div class="skel h"></div>'; return h; };

  var ICON = {
    dash: '<rect x="3" y="3" width="7" height="9" rx="1.5"/><rect x="14" y="3" width="7" height="5" rx="1.5"/><rect x="14" y="12" width="7" height="9" rx="1.5"/><rect x="3" y="16" width="7" height="5" rx="1.5"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/>',
    bell: '<path d="M6 16V11a6 6 0 0112 0v5l2 2H4z"/><path d="M10 21h4"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19 12a7 7 0 00-.1-1.2l2-1.5-2-3.4-2.3 1a7 7 0 00-2-1.2L14.2 3h-4l-.4 2.7a7 7 0 00-2 1.2l-2.3-1-2 3.4 2 1.5A7 7 0 005 12c0 .4 0 .8.1 1.2l-2 1.5 2 3.4 2.3-1a7 7 0 002 1.2l.4 2.7h4l.4-2.7a7 7 0 002-1.2l2.3 1 2-3.4-2-1.5c.1-.4.1-.8.1-1.2z"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6M17 5a3 3 0 010 6M22 20c0-2.5-1.5-4.5-4-5.5"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
    log: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 13h6M9 17h6"/>',
    out: '<path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4M16 17l5-5-5-5M21 12H9"/>',
    idcard: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.5 1.700-2 3-2s2.500.5 3 2M14 10h4M14 14h3"/>'
  };
  UI.icon = function (n) { return '<svg viewBox="0 0 24 24" aria-hidden="true">' + (ICON[n] || '') + '</svg>'; };

  function navFor(kind, role) {
    if (kind === 'student') return [
      ['dashboard.html', 'Dashboard', 'dash', 'dashboard'], ['profile.html', 'My Profile', 'idcard', 'profile'],
      ['notices.html', 'Notices', 'bell', 'notices'], ['settings.html', 'Settings', 'gear', 'settings']];
    if (role === 'faculty') return [['dashboard.html', 'Dashboard', 'dash', 'dashboard']];
    var items = [['dashboard.html', 'Dashboard', 'dash', 'dashboard'], ['students.html', 'Students', 'users', 'students'], ['notices.html', 'Notices', 'bell', 'notices']];
    if (role === 'super_admin') items.push(['staff.html', 'Staff & Roles', 'shield', 'staff']);
    if (role === 'super_admin' || role === 'principal') items.push(['audit.html', 'Audit Log', 'log', 'audit']);
    return items;
  }
  var ROLE_LABEL = { super_admin: 'Super Admin', principal: 'Principal', office_admin: 'Office Admin', faculty: 'Faculty' };
  UI.roleLabel = function (r) { return ROLE_LABEL[r] || r; };

  /* ctx = result of Portal.guard; opts.active = key of current nav item */
  UI.shell = function (ctx, opts) {
    var p = ctx.profile, kind = ctx.kind, root = Portal.root();
    var items = navFor(kind, p.role);
    var title = opts.title || '';
    var nav = items.map(function (i) {
      return '<a class="nav-i" href="' + i[0] + '"' + (i[3] === opts.active ? ' aria-current="page"' : '') + '>' + UI.icon(i[2]) + '<span>' + i[1] + '</span></a>';
    }).join('');
    var bottom = items.map(function (i) {
      return '<a href="' + i[0] + '"' + (i[3] === opts.active ? ' aria-current="page"' : '') + '>' + UI.icon(i[2]) + '<span>' + i[1].replace('Staff & Roles', 'Staff').replace('My Profile', 'Profile').replace('Audit Log', 'Audit') + '</span></a>';
    }).join('');
    var sub = kind === 'student' ? p.student_id : UI.roleLabel(p.role);
    var portalName = kind === 'student' ? 'Student Portal' : 'College Portal';
    var shell = document.getElementById('shell');
    shell.className = 'app';
    shell.innerHTML =
      '<aside class="side"><a class="brand" href="' + root + 'index.html"><img src="' + root + 'college-logo.png" alt=""><div><b>College of Nursing</b><span>' + portalName + ' · GMC Prayagraj</span></div></a>' +
      nav + '<div class="spacer"></div><a class="site-link" href="' + root + 'index.html">← Public website</a>' +
      '<button class="nav-i" type="button" data-logout style="border:0;background:none;cursor:pointer;width:100%;text-align:left">' + UI.icon('out') + '<span>Sign out</span></button></aside>' +
      '<div class="content"><header class="top"><div class="ttl">' + UI.esc(title) + '</div><div class="who"><div class="t"><b>' + UI.esc(p.full_name || sub) + '</b><span>' + UI.esc(sub) + '</span></div>' +
      '<div class="av" aria-hidden="true">' + UI.esc(UI.initials(p.full_name)) + '</div>' +
      '<button class="btn btn-ghost btn-sm" type="button" data-logout>Sign out</button></div></header>' +
      '<main class="main" id="view" tabindex="-1"></main></div><nav class="bottom-nav" aria-label="Portal navigation">' + bottom + '</nav>';
    document.title = (title ? title + ' | ' : '') + portalName + ' | College of Nursing GMC Prayagraj';
    Array.prototype.forEach.call(shell.querySelectorAll('[data-logout]'), function (b) { b.addEventListener('click', function () { Portal.logout(kind); }); });
    return document.getElementById('view');
  };

  /* ---- toast ---- */
  UI.toast = function (msg, type) {
    var box = document.querySelector('.toasts');
    if (!box) { box = document.createElement('div'); box.className = 'toasts'; box.setAttribute('role', 'status'); box.setAttribute('aria-live', 'polite'); document.body.appendChild(box); }
    var t = document.createElement('div'); t.className = 'toast ' + (type || ''); t.textContent = msg; box.appendChild(t);
    setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, 4200);
  };

  /* ---- modal: UI.modal({title, html, actions:[{label, cls, onClick(close,btn)}]}) ---- */
  UI.modal = function (o) {
    var bg = document.createElement('div'); bg.className = 'modal-bg';
    bg.innerHTML = '<div class="modal" role="dialog" aria-modal="true" aria-label="' + UI.esc(o.title) + '"><div class="modal-h"><h3>' + UI.esc(o.title) +
      '</h3><button class="modal-x" type="button" aria-label="Close">&times;</button></div><div class="modal-b">' + (o.html || '') + '</div><div class="modal-f"></div></div>';
    var box = bg.querySelector('.modal'), foot = bg.querySelector('.modal-f'), prev = document.activeElement;
    function close() { bg.remove(); document.removeEventListener('keydown', onKey); document.body.style.overflow = ''; if (prev && prev.focus) prev.focus(); }
    function onKey(e) { if (e.key === 'Escape') close(); }
    (o.actions || []).forEach(function (a) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'btn ' + (a.cls || ''); b.textContent = a.label;
      b.addEventListener('click', function () { a.onClick && a.onClick(close, b, box); }); foot.appendChild(b);
    });
    bg.querySelector('.modal-x').addEventListener('click', close);
    bg.addEventListener('mousedown', function (e) { if (e.target === bg && !o.persistent) close(); });
    document.addEventListener('keydown', onKey); document.body.style.overflow = 'hidden'; document.body.appendChild(bg);
    var first = box.querySelector('input,select,textarea,button.btn'); if (first) first.focus();
    return { close: close, el: box };
  };

  /* ---- button loading state ---- */
  UI.busy = function (btn, on, label) {
    if (!btn) return;
    if (on) { btn.dataset.label = btn.textContent; btn.disabled = true; btn.innerHTML = '<span class="spin" aria-hidden="true"></span>' + UI.esc(label || 'Please wait…'); }
    else { btn.disabled = false; btn.textContent = btn.dataset.label || btn.textContent; }
  };
  UI.copy = function (text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text).then(function () { UI.toast('Copied', 'ok'); }, function () { UI.toast('Copy failed — please select and copy manually', 'err'); });
    var ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); UI.toast('Copied', 'ok'); } catch (e) { UI.toast('Copy failed', 'err'); } ta.remove(); return Promise.resolve();
  };
  UI.denied = function (view) {
    view.innerHTML = '<div class="card"><div class="empty"><h3>Access restricted</h3><p>Your role does not have access to this section.</p><a class="btn" href="dashboard.html">Back to dashboard</a></div></div>';
  };
  /* password show/hide toggles: <div class="pw"><input ...><button type="button" data-pw>…</button></div> */
  UI.bindPasswordToggles = function (root) {
    Array.prototype.forEach.call((root || document).querySelectorAll('[data-pw]'), function (b) {
      b.addEventListener('click', function () {
        var inp = b.parentNode.querySelector('input'); var show = inp.type === 'password';
        inp.type = show ? 'text' : 'password'; b.setAttribute('aria-label', show ? 'Hide password' : 'Show password'); b.textContent = show ? '🙈' : '👁';
      });
    });
  };

  /* ---- notices: shared row + open file/link ---- */
  UI.noticeRow = function (n, extra) {
    var ini = UI.esc((n.category || 'N').charAt(0));
    var act = (n.file_path || n.external_url) ? '<button class="btn btn-ghost btn-sm" type="button" data-open="' + UI.esc(n.id) + '">' + (n.file_path ? 'Open PDF' : 'Open link') + '</button>' : '';
    return '<div class="row"><span class="dot">' + ini + '</span><div class="rt"><b>' + UI.esc(n.title) + (n.pinned ? ' ' + UI.badge('Important', 'b-bad') : '') + '</b>' +
      '<small>' + UI.esc(n.category || '') + ' · ' + UI.fmtDate(n.notice_date) + (extra || '') + '</small>' +
      (n.body ? '<p style="white-space:pre-wrap">' + UI.esc(n.body) + '</p>' : '') + (act ? '<div style="margin-top:8px">' + act + '</div>' : '') + '</div></div>';
  };
  UI.bindNoticeOpen = function (root, client, list) {
    Array.prototype.forEach.call(root.querySelectorAll('[data-open]'), function (b) {
      b.addEventListener('click', function () {
        var n = list.filter(function (x) { return x.id === b.getAttribute('data-open'); })[0]; if (!n) return;
        if (n.file_path) {
          var w = window.open('', '_blank');
          client.storage.from('notice-files').createSignedUrl(n.file_path, 300).then(function (r) {
            if (r.error || !r.data) { if (w) w.close(); UI.toast('Could not open the file. Please try again.', 'err'); return; }
            if (w) w.location.href = r.data.signedUrl; else window.location.href = r.data.signedUrl;
          });
        } else if (n.external_url) window.open(n.external_url, '_blank', 'noopener');
      });
    });
  };
  UI.comingSoon = function (names) {
    return '<div class="grid g4">' + names.map(function (n) { return '<div class="soon">' + UI.esc(n) + '<i>Soon</i></div>'; }).join('') + '</div>';
  };
})();
