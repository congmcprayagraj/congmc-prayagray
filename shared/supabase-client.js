/* shared/supabase-client.js
   Public config + Supabase clients.
   NOTE: Yeh "publishable" key public hoti hai (browser me honi hi chahiye) — data ki suraksha database ki RLS policies se hoti hai.
   service_role / secret key yahan KABHI nahi daalni. */
(function () {
  'use strict';
  var CONFIG = {
    SUPABASE_URL: 'https://mkjvfgwahyqpahgdebzi.supabase.co',
    SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_7fbBdcqYRggOYcjjrS7CnQ_SQwe1_sj',
    // Student accounts ka internal email domain — supabase/functions/activate-student/index.ts me bhi yahi hai.
    STUDENT_EMAIL_DOMAIN: 'student.portal.invalid',
    IDLE_MINUTES: { student: 60, staff: 30 },          // itni der koi activity nahi to auto logout
    ACTIVATE_URL: null                                   // neeche set hota hai
  };
  CONFIG.ACTIVATE_URL = CONFIG.SUPABASE_URL + '/functions/v1/activate-student';
  window.PORTAL_CONFIG = CONFIG;

  var clients = {};
  function make(kind) {
    if (!window.supabase || !window.supabase.createClient) return null;
    // Staff: browser band = logout (sessionStorage). Student: phone par login yaad rahe (localStorage).
    var storage = kind === 'staff' ? window.sessionStorage : window.localStorage;
    return window.supabase.createClient(CONFIG.SUPABASE_URL, CONFIG.SUPABASE_PUBLISHABLE_KEY, {
      auth: { storage: storage, storageKey: 'con-' + kind + '-auth', persistSession: true,
              autoRefreshToken: true, detectSessionInUrl: kind === 'staff' }
    });
  }
  window.PortalClient = function (kind) {
    if (!clients[kind]) clients[kind] = make(kind);
    return clients[kind];
  };
})();
