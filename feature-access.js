/* NeuralFusion individual feature access: pure helpers.
   No network, no DOM. Loaded before app.js (window.NFAccess) and unit tested in Node.
   Real enforcement lives in the database (has_feature_access, RLS, RPCs). This file only
   decides what the interface shows. */
(function (root) {
  'use strict';

  var FALLBACK_FEATURES = {
    lesson_1: { id: 'lesson_1', name: 'Lesson 1: How your mind works', category: 'free', price_mode: 'free', show_request_button: false, is_available: true },
    lesson_2: { id: 'lesson_2', name: 'Lesson 2: Switching how you think', category: 'individual', price_mode: 'on_request', show_request_button: true, is_available: true },
    lesson_3: { id: 'lesson_3', name: 'Lesson 3: Making clearer decisions', category: 'individual', price_mode: 'on_request', show_request_button: true, is_available: true },
    lesson_4: { id: 'lesson_4', name: 'Lesson 4: Staying clear under pressure', category: 'individual', price_mode: 'on_request', show_request_button: true, is_available: true },
    lesson_5: { id: 'lesson_5', name: 'Lesson 5: Making it a habit', category: 'individual', price_mode: 'on_request', show_request_button: true, is_available: true },
    resource_quick_reference: { id: 'resource_quick_reference', name: 'Quick Reference Guide', category: 'individual', price_mode: 'on_request', show_request_button: true, is_available: true }
  };

  function featureIdForLesson(lessonId) {
    return Number(lessonId) === 6 ? 'resource_quick_reference' : 'lesson_' + Number(lessonId);
  }

  function isFree(feature) {
    return !!feature && (feature.category === 'free' || feature.price_mode === 'free');
  }

  // rows come from user_feature_access (the signed-in user's own rows)
  function buildAccessSet(rows, now) {
    var t = (now instanceof Date ? now : new Date()).getTime();
    var set = {};
    (rows || []).forEach(function (r) {
      if (!r || r.access_status !== 'active') return;
      if (r.expires_at && new Date(r.expires_at).getTime() <= t) return;
      set[r.feature_id] = true;
    });
    return set;
  }

  // ctx: { features: {id: feature}, accessSet: {id: true}, isAdmin: bool }
  function hasFeatureAccess(ctx, featureId) {
    var features = (ctx && ctx.features) || FALLBACK_FEATURES;
    var f = features[featureId];
    if (!f) return false;                       // unknown feature: closed
    if (isFree(f)) return true;
    if (ctx && ctx.isAdmin === true) return true;
    return !!(ctx && ctx.accessSet && ctx.accessSet[featureId] === true);
  }

  // requestsByFeature: { feature_id: 'Pending' | 'Contacted' | 'Approved' | 'Declined' | ... } for open requests
  function accessState(ctx, featureId, requestsByFeature) {
    var f = ((ctx && ctx.features) || FALLBACK_FEATURES)[featureId];
    if (!f) return 'unavailable';
    if (isFree(f)) return 'free';
    if (hasFeatureAccess(ctx, featureId)) return 'active';
    var s = requestsByFeature && requestsByFeature[featureId];
    if (s === 'Pending' || s === 'Contacted' || s === 'Approved') return 'submitted';
    if (f.is_available === false || f.show_request_button === false) return 'unavailable';
    return 'request';
  }

  var STATE_LABEL = { free: 'Start Lesson', active: 'Continue Lesson', submitted: 'Request Submitted', request: 'Request Access', unavailable: 'Not available yet' };
  function actionLabel(state, isResource) {
    if (isResource && state === 'active') return 'Open Resource';
    return STATE_LABEL[state] || 'Request Access';
  }

  function formatPrice(feature) {
    if (!feature || isFree(feature)) return 'Free';
    if (feature.price_mode === 'priced' && feature.show_price && feature.display_price_kobo != null) {
      return '\u20A6' + (Number(feature.display_price_kobo) / 100).toLocaleString('en-NG');
    }
    return 'Price on request';
  }

  var EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
  function validateRequest(input) {
    var errors = {};
    var name = String((input && input.full_name) || '').trim();
    var email = String((input && input.email) || '').trim();
    var msg = String((input && input.message) || '');
    if (!name) errors.full_name = 'Enter your full name.';
    else if (name.length > 120) errors.full_name = 'Name is too long.';
    if (!EMAIL_RE.test(email) || email.length > 254) errors.email = 'Enter a valid email address.';
    if (!input || !input.feature_id) errors.feature_id = 'Choose what you want access to.';
    if (msg.length > 2000) errors.message = 'Message is too long (2000 characters maximum).';
    return { ok: Object.keys(errors).length === 0, errors: errors };
  }

  var RPC_ERRORS = {
    invalid_name: 'Enter your full name.',
    invalid_email: 'Enter a valid email address.',
    message_too_long: 'Your message is too long.',
    feature_unavailable: 'This is not available to request right now.',
    already_has_access: 'You already have access to this.',
    rate_limited: 'Too many requests. Please try again later.',
    not_authorised: 'You are not authorised to do that.',
    payment_not_confirmed: 'Confirm payment before granting access.',
    request_declined: 'This request was declined.',
    no_account_for_email: 'No account exists for this email yet. Ask the person to sign up with it, then grant access.',
    not_found: 'Request not found.'
  };
  function rpcErrorMessage(err) {
    var m = String((err && (err.message || err)) || '');
    var keys = Object.keys(RPC_ERRORS);
    for (var i = 0; i < keys.length; i++) if (m.indexOf(keys[i]) !== -1) return RPC_ERRORS[keys[i]];
    return 'Something went wrong. Please try again.';
  }

  // Admin dashboard
  function requestStats(rows) {
    var s = { total: 0, pending: 0, awaitingPayment: 0, paymentConfirmed: 0, granted: 0, declined: 0 };
    (rows || []).forEach(function (r) {
      s.total++;
      if (r.request_status === 'Pending') s.pending++;
      if (r.payment_status === 'Awaiting Payment' && r.request_status !== 'Declined') s.awaitingPayment++;
      if (r.payment_status === 'Payment Confirmed') s.paymentConfirmed++;
      if (r.access_status === 'Active') s.granted++;
      if (r.request_status === 'Declined') s.declined++;
    });
    return s;
  }

  function filterRequests(rows, f) {
    f = f || {};
    var q = String(f.search || '').trim().toLowerCase();
    return (rows || []).filter(function (r) {
      if (f.request_status && f.request_status !== 'all' && r.request_status !== f.request_status) return false;
      if (f.payment_status && f.payment_status !== 'all' && r.payment_status !== f.payment_status) return false;
      if (f.access_status && f.access_status !== 'all' && r.access_status !== f.access_status) return false;
      if (f.feature_id && f.feature_id !== 'all' && r.feature_id !== f.feature_id) return false;
      if (q && (String(r.full_name || '') + ' ' + String(r.email || '') + ' ' + String(r.feature_name || '')).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });
  }

  function contactMailto(r) {
    var subject = 'Your NeuralFusion access request: ' + (r.feature_name || 'feature access');
    var body = 'Hello ' + (r.full_name || '') + ',\n\nThank you for requesting access to ' + (r.feature_name || 'this feature') + ' on NeuralFusion.\n\n';
    return 'mailto:' + encodeURIComponent(r.email || '') + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(body);
  }

  var api = {
    FALLBACK_FEATURES: FALLBACK_FEATURES,
    featureIdForLesson: featureIdForLesson,
    isFree: isFree,
    buildAccessSet: buildAccessSet,
    hasFeatureAccess: hasFeatureAccess,
    accessState: accessState,
    actionLabel: actionLabel,
    formatPrice: formatPrice,
    validateRequest: validateRequest,
    rpcErrorMessage: rpcErrorMessage,
    requestStats: requestStats,
    filterRequests: filterRequests,
    contactMailto: contactMailto
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.NFAccess = api;
})(typeof window !== 'undefined' ? window : globalThis);
