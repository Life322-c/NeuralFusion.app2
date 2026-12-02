// Unit tests for the access helpers. Run: node tests/feature_access.test.mjs
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const A = createRequire(import.meta.url)('../feature-access.js');
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };
const ctx = (rows, isAdmin = false) => ({ features: A.FALLBACK_FEATURES, accessSet: A.buildAccessSet(rows), isAdmin });
const grant = (id, extra = {}) => ({ feature_id: id, access_status: 'active', expires_at: null, ...extra });

t('lesson 1 is free with no purchase (TEST 3)', () => assert.equal(A.hasFeatureAccess(ctx([]), 'lesson_1'), true));
t('lessons 2-5 closed with no grant', () => [2,3,4,5].forEach(i => assert.equal(A.hasFeatureAccess(ctx([]), 'lesson_' + i), false)));
t('lesson 2 grant does not unlock 3-5 (TEST 7)', () => {
  const c = ctx([grant('lesson_2')]);
  assert.equal(A.hasFeatureAccess(c, 'lesson_2'), true);
  [3,4,5].forEach(i => assert.equal(A.hasFeatureAccess(c, 'lesson_' + i), false));
  assert.equal(A.hasFeatureAccess(c, 'resource_quick_reference'), false);
});
t('revoked grant closes the feature (TEST 8)', () => assert.equal(A.hasFeatureAccess(ctx([grant('lesson_2', { access_status: 'revoked' })]), 'lesson_2'), false));
t('expired grant closes the feature', () => assert.equal(A.hasFeatureAccess(ctx([grant('lesson_2', { expires_at: '2020-01-01T00:00:00Z' })]), 'lesson_2'), false));
t('future expiry still open', () => assert.equal(A.hasFeatureAccess(ctx([grant('lesson_2', { expires_at: '2999-01-01T00:00:00Z' })]), 'lesson_2'), true));
t('admin has all features', () => ['lesson_2','lesson_5','resource_quick_reference'].forEach(f => assert.equal(A.hasFeatureAccess(ctx([], true), f), true)));
t('unknown feature is closed even for admin flag', () => assert.equal(A.hasFeatureAccess(ctx([], true), 'nope'), false));
t('completing lessons never unlocks anything (progress is not an input)', () => assert.equal(A.hasFeatureAccess(ctx([]), 'lesson_2'), false));
t('resource maps to its own feature', () => { assert.equal(A.featureIdForLesson(6), 'resource_quick_reference'); assert.equal(A.featureIdForLesson(3), 'lesson_3'); });

t('button state: request / submitted / active / free', () => {
  const c = ctx([grant('lesson_4')]);
  assert.equal(A.accessState(c, 'lesson_1', {}), 'free');
  assert.equal(A.accessState(c, 'lesson_2', {}), 'request');
  assert.equal(A.accessState(c, 'lesson_3', { lesson_3: 'Pending' }), 'submitted');
  assert.equal(A.accessState(c, 'lesson_4', { lesson_4: 'Pending' }), 'active'); // active access never shows a request button
  assert.equal(A.accessState(c, 'lesson_5', { lesson_5: 'Declined' }), 'request');
  assert.equal(A.actionLabel('active'), 'Continue Lesson');
  assert.equal(A.actionLabel('submitted'), 'Request Submitted');
  assert.equal(A.actionLabel('request'), 'Request Access');
});
t('request validation', () => {
  assert.equal(A.validateRequest({ full_name: 'A B', email: 'a@b.co', feature_id: 'lesson_2' }).ok, true);
  assert.equal(A.validateRequest({ full_name: '', email: 'bad', feature_id: '' }).ok, false);
  assert.equal(A.validateRequest({ full_name: 'A', email: 'a@b.co', feature_id: 'x', message: 'x'.repeat(2001) }).ok, false);
});
t('price display', () => {
  assert.equal(A.formatPrice({ category: 'free' }), 'Free');
  assert.equal(A.formatPrice({ category: 'individual', price_mode: 'on_request' }), 'Price on request');
  assert.equal(A.formatPrice({ category: 'individual', price_mode: 'priced', show_price: false, display_price_kobo: 500000 }), 'Price on request');
  assert.match(A.formatPrice({ category: 'individual', price_mode: 'priced', show_price: true, display_price_kobo: 500000 }), /5,000/);
});
t('admin stats and filters', () => {
  const rows = [
    { full_name: 'Ada', email: 'ada@x.com', feature_id: 'lesson_2', feature_name: 'Lesson 2', request_status: 'Pending', payment_status: 'Awaiting Payment', access_status: 'Not Granted' },
    { full_name: 'Bayo', email: 'bayo@x.com', feature_id: 'lesson_3', feature_name: 'Lesson 3', request_status: 'Approved', payment_status: 'Payment Confirmed', access_status: 'Active' },
    { full_name: 'Chi', email: 'chi@x.com', feature_id: 'lesson_2', feature_name: 'Lesson 2', request_status: 'Declined', payment_status: 'Awaiting Payment', access_status: 'Not Granted' },
  ];
  assert.deepEqual(A.requestStats(rows), { total: 3, pending: 1, awaitingPayment: 1, paymentConfirmed: 1, granted: 1, declined: 1 });
  assert.equal(A.filterRequests(rows, { search: 'bayo' }).length, 1);
  assert.equal(A.filterRequests(rows, { feature_id: 'lesson_2' }).length, 2);
  assert.equal(A.filterRequests(rows, { request_status: 'Declined' })[0].full_name, 'Chi');
});
t('contact mailto uses recorded email', () => assert.match(A.contactMailto({ email: 'ada@x.com', full_name: 'Ada', feature_name: 'Lesson 2' }), /^mailto:ada%40x\.com\?subject=/));
t('rpc errors map to friendly text', () => {
  assert.match(A.rpcErrorMessage({ message: 'payment_not_confirmed' }), /Confirm payment/);
  assert.match(A.rpcErrorMessage(new Error('boom')), /Something went wrong/);
});
console.log(`\n${n} tests passed`);
