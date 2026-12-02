/* shared/auth.js — login helpers, page guard, idle logout, friendly errors.
   IMPORTANT: Page guard sirf user-experience ke liye hai. Asli suraksha database RLS policies se aati hai. */
(function () {
  'use strict';
  var C = window.PORTAL_CONFIG;
  var Portal = (window.Portal = {});

  Portal.root = function () { return document.body.getAttribute('data-root') || ''; };
  Portal.normId = function (id) { return String(id || '').trim().toUpperCase().replace(/\s+/g, ''); };
  Portal.studentEmail = function (id) { return Portal.normId(id).toLowerCase() + '@' + C.STUDENT_EMAIL_DOMAIN; };
  Portal.validId = function (id) { return /^[A-Z0-9]{6,24}$/.test(Portal.normId(id)); };

  var MESSAGES = {
    not_authorized: 'You do not have permission to do this.',
    student_exists: 'A student with this ID already exists.',
    invalid_student_id: 'Student ID must be 6 to 24 letters or numbers (no spaces).',
    invalid_name: 'Please enter the full name (at least 2 characters).',
    student_not_found: 'Student not found.',
    student_not_found_or_inactive: 'Student not found, or the account is inactive.',
    invalid_status: 'Invalid status.',
    invalid_role: 'Invalid role.',
    user_not_found: 'No login account exists with this email. Create the user in Supabase first (see setup steps).',
    cannot_downgrade_self: 'You cannot remove or lower your own Super Admin access.',
    is_student_account: 'This account belongs to a student and cannot be made staff.'
  };
  Portal.friendly = function (err) {
    if (!err) return 'Something went wrong. Please try again.';
    var m = String(err.message || err.code || err);
    if (MESSAGES[m]) return MESSAGES[m];
    if (/failed to fetch|networkerror|load failed|network/i.test(m)) return 'Network problem. Please check your internet connection and try again.';
    if (/jwt|token|session/i.test(m)) return 'Your session has expired. Please sign in again.';
    if (/row-level security|permission denied/i.test(m)) return 'You do not have permission to do this.';
    return 'Something went wrong. Please try again.';
  };

  Portal.rpc = function (client, name, args) {
    return client.rpc(name, args || {}).then(function (r) { if (r.error) throw r.error; return r.data; });
  };
  Portal.profile = function (client) { return Portal.rpc(client, 'my_profile'); };

  Portal.loginUrl = function (kind, reason) {
    var page = kind === 'staff' ? 'college-login.html' : 'student-login.html';
    return Portal.root() + page + (reason ? '?reason=' + encodeURIComponent(reason) : '');
  };
  function go(url) { window.location.replace(url); return new Promise(function () {}); }   // kabhi resolve nahi hota (page change ho raha hai)

  Portal.logout = function (kind, reason, scope) {
    var client = window.PortalClient(kind);
    var p = client ? client.auth.signOut(scope ? { scope: scope } : undefined).catch(function () {}) : Promise.resolve();
    return p.then(function () { return go(Portal.loginUrl(kind, reason)); });
  };

  function hideLoading() { var l = document.getElementById('pg-loading'); if (l) l.remove(); }
  Portal.fatal = function (msg, kind) {
    hideLoading();
    document.body.innerHTML = '<div class="lg-panel" style="min-height:100vh"><div class="lg-card"><h2>Unable to continue</h2><p class="sub">' + msg +
      '</p><a class="btn btn-block" href="' + Portal.loginUrl(kind || 'student') + '">Go to sign in</a></div></div>';
  };

  /* ---- idle auto-logout ---- */
  function startIdle(kind) {
    var limit = (C.IDLE_MINUTES[kind] || 30) * 60000, last = Date.now(), t;
    function bump() { last = Date.now(); }
    ['mousemove', 'keydown', 'click', 'touchstart', 'scroll'].forEach(function (ev) { window.addEventListener(ev, bump, { passive: true }); });
    t = setInterval(function () { if (Date.now() - last > limit) { clearInterval(t); Portal.logout(kind, 'idle'); } }, 15000);
  }

  /* ---- guard: har protected page par sabse pehle chalta hai ----
     opts: { kind:'student'|'staff', roles:['office_admin',...] (optional) } */
  Portal.guard = function (opts) {
    var kind = opts.kind, client = window.PortalClient(kind);
    if (!client) { Portal.fatal('The secure login service could not be loaded. Please check your internet connection and reload.', kind); return new Promise(function () {}); }
    return client.auth.getSession().then(function (r) {
      var session = r.data && r.data.session;
      if (!session) return go(Portal.loginUrl(kind));
      return client.auth.getUser().then(function (u) {                    // token ko server se verify karta hai
        if (u.error || !u.data || !u.data.user) return Portal.logout(kind, 'expired');
        return Portal.profile(client).then(function (profile) {
          if (kind === 'student') {
            if (profile.kind !== 'student') return Portal.logout(kind, 'unauthorized');
            if (profile.status !== 'active') return Portal.logout(kind, 'inactive');
          } else {
            if (profile.kind !== 'staff') return Portal.logout(kind, 'unauthorized');
            if (profile.mfa_required && profile.aal !== 'aal2') return go(Portal.root() + 'college-login.html?mfa=1');
          }
          var ctx = { client: client, profile: profile, user: u.data.user, kind: kind };
          if (opts.roles && opts.roles.indexOf(profile.role) < 0) { ctx.denied = true; }
          startIdle(kind);
          hideLoading();
          return ctx;
        });
      });
    }).catch(function (e) {
      if (e && (e.code === 'PGRST202' || /could not find the function|schema cache/i.test(String(e.message)))) { Portal.fatal('The portal database is not set up yet. Please run the setup steps (supabase/01_setup.sql).', kind); return new Promise(function () {}); }
      if (e && e.code === undefined && /network|fetch/i.test(String(e.message))) { Portal.fatal(Portal.friendly(e), kind); return new Promise(function () {}); }
      return Portal.logout(kind, 'expired');
    });
  };

  /* password rules (student activation + change password) */
  Portal.passwordScore = function (pw) {
    var s = 0; pw = pw || '';
    if (pw.length >= 8) s++; if (/[A-Za-z]/.test(pw) && /[0-9]/.test(pw)) s++; if (pw.length >= 12 || /[^A-Za-z0-9]/.test(pw)) s++;
    return pw.length >= 8 && /[A-Za-z]/.test(pw) && /[0-9]/.test(pw) ? Math.max(s, 2) : Math.min(s, 1);
  };
  Portal.passwordOk = function (pw) { return Portal.passwordScore(pw) >= 2 && pw.length <= 72; };
})();
