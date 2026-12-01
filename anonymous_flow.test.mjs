// Run: node anonymous_flow.test.mjs   (from the project folder; reads ./app.js and ../app.js.orig if present)
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('./app.js', import.meta.url), 'utf8');
let pass = 0, fail = 0;
const test = async (name, fn) => { try { await fn(); pass++; console.log('PASS', name); } catch (e) { fail++; console.log('FAIL', name, '\n   ', e.message); } };

// ---- load the real nfAnon block out of app.js ----
const a = src.indexOf('const nfAnon = (() => {');
const b = src.indexOf('const upsertLessonProgress', a);
assert.ok(a > 0 && b > a, 'nfAnon block found in app.js');
const block = src.slice(a, b);

function makeEnv(rpcImpl, otpImpl) {
  const store = {}, sess = {};
  const calls = [];
  const sandbox = {
    window: { localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: k => { delete store[k]; } },
              sessionStorage: { getItem: k => (k in sess ? sess[k] : null), setItem: (k, v) => { sess[k] = String(v); } },
              location: { origin: 'https://example.test' }, crypto: globalThis.crypto },
    CFI_VERSION: 'CFI-2.0', setTimeout, console, JSON, Date, Promise, Uint8Array, String, Number, Object,
    sb: { rpc: async (name, args) => { calls.push([name, args]); return rpcImpl(name, args); },
          auth: { signInWithOtp: async (a) => { calls.push(['otp', a]); return otpImpl ? otpImpl(a) : { error: null }; } } },
  };
  sandbox.window.crypto = globalThis.crypto;
  vm.createContext(sandbox);
  vm.runInContext(block.replace('const nfAnon =', 'this.nfAnon ='), sandbox);
  return { nfAnon: sandbox.nfAnon, store, sess, calls };
}
const answers = Object.fromEntries(Array.from({ length: 40 }, (_, i) => ['q' + i, (i % 5) + 1]));
const result = { scores: { A: 50, I: 60, S: 40, R: 70, C: 55 }, flags: { straight_lining: false } };

await test('submit stores id + token on device, never an email', async () => {
  const env = makeEnv(() => ({ data: { ok: true, id: 'id-1', claim_token: 't'.repeat(64), expires_at: 'x' }, error: null }));
  const r = await env.nfAnon.submitAndStore(result, answers, 'cid-1');
  assert.equal(r.ok, true);
  const saved = JSON.parse(env.store['nf_cfi_anon_v1']);
  assert.equal(saved.id, 'id-1'); assert.equal(saved.token.length, 64);
  assert.ok(!JSON.stringify(env.store).includes('@'));
  assert.deepEqual(env.calls[0][1].p_scores, result.scores);
  assert.equal(env.calls[0][1].p_version, 'CFI-2.0');
});

await test('double click makes only one server call', async () => {
  let n = 0;
  const env = makeEnv(async () => { n++; await new Promise(r => setTimeout(r, 20)); return { data: { ok: true, id: 'id-1', claim_token: 't'.repeat(64) }, error: null }; });
  const [x, y] = await Promise.all([env.nfAnon.submitAndStore(result, answers, 'c'), env.nfAnon.submitAndStore(result, answers, 'c')]);
  assert.equal(n, 1); assert.equal(x.ok && y.ok, true);
});

await test('server rejection leaves results usable and nothing stored', async () => {
  const env = makeEnv(() => ({ data: { ok: false, error: 'rate_limited' }, error: null }));
  const r = await env.nfAnon.submitAndStore(result, answers, 'c');
  assert.equal(r.ok, false); assert.equal(env.nfAnon.stored(), null);
});

await test('claim success clears the token (single use on device)', async () => {
  const env = makeEnv((name) => name === 'cfi_anon_submit' ? { data: { ok: true, id: 'id-1', claim_token: 't'.repeat(64) }, error: null } : { data: { ok: true, result_id: 'r1' }, error: null });
  await env.nfAnon.submitAndStore(result, answers, 'c');
  const c = await env.nfAnon.claim();
  assert.equal(c.ok, true); assert.equal(c.resultId, 'r1'); assert.equal(env.nfAnon.stored(), null);
  assert.deepEqual((await env.nfAnon.claim()).none, true);   // second call has nothing to send
});

await test('claim: invalid/expired clears token; unverified/network keeps it for retry', async () => {
  for (const [code, keep] of [['invalid_token', false], ['expired', false], ['email_not_verified', true], ['not_authenticated', true]]) {
    const env = makeEnv((name) => name === 'cfi_anon_submit' ? { data: { ok: true, id: 'i', claim_token: 't'.repeat(64) }, error: null } : { data: { ok: false, error: code }, error: null });
    await env.nfAnon.submitAndStore(result, answers, 'c');
    const c = await env.nfAnon.claim();
    assert.equal(c.ok, false); assert.equal(!!env.nfAnon.stored(), keep, code);
  }
  const env = makeEnv((name) => name === 'cfi_anon_submit' ? { data: { ok: true, id: 'i', claim_token: 't'.repeat(64) }, error: null } : { data: null, error: { message: 'network' } });
  await env.nfAnon.submitAndStore(result, answers, 'c');
  assert.equal((await env.nfAnon.claim()).retry, true); assert.ok(env.nfAnon.stored());
});

await test('load(): returns row, removes token when server says not found or already claimed', async () => {
  const mk = (resp) => makeEnv((name) => name === 'cfi_anon_submit' ? { data: { ok: true, id: 'i', claim_token: 't'.repeat(64) }, error: null } : resp);
  let env = mk({ data: { ok: true, id: 'i', analytical: 1, claimed: false }, error: null });
  await env.nfAnon.submitAndStore(result, answers, 'c'); assert.equal((await env.nfAnon.load()).id, 'i'); assert.ok(env.nfAnon.stored());
  env = mk({ data: { ok: false, error: 'not_found' }, error: null });
  await env.nfAnon.submitAndStore(result, answers, 'c'); assert.equal(await env.nfAnon.load(), null); assert.equal(env.nfAnon.stored(), null);
  env = mk({ data: null, error: { message: 'offline' } });
  await env.nfAnon.submitAndStore(result, answers, 'c'); assert.equal(await env.nfAnon.load(), null); assert.ok(env.nfAnon.stored(), 'offline must not delete the token');
});

await test('sendLink: validates email, requests magic link with shouldCreateUser, no password', async () => {
  const env = makeEnv(() => ({}));
  for (const bad of ['', 'nope', 'a@b', 'a b@c.com', 'x'.repeat(250) + '@a.com']) assert.equal((await env.nfAnon.sendLink(bad)).error, 'invalid_email');
  assert.equal(env.calls.length, 0, 'no network call for invalid emails');
  const ok = await env.nfAnon.sendLink('  Person@Example.COM ');
  assert.equal(ok.ok, true);
  const arg = env.calls[0][1];
  assert.equal(arg.email, 'person@example.com'); assert.equal(arg.options.shouldCreateUser, true);
  assert.equal(arg.options.emailRedirectTo, 'https://example.test/'); assert.ok(!('password' in arg));
  assert.ok(!env.nfAnon.stored(), 'email is not attached to the stored assessment');
});

await test('organisation flow keeps its sign-in requirement', async () => {
  const env = makeEnv(() => ({}));
  assert.equal(env.nfAnon.orgRequiresAuth(), false);
  env.sess['nf_org_assess'] = '{"org":"x","t":1}';
  assert.equal(env.nfAnon.orgRequiresAuth(), true);
});

await test('draft helpers round-trip and clear', async () => {
  const env = makeEnv(() => ({}));
  env.nfAnon.writeDraft({ q0: 3 }, 'cid-9');
  assert.equal(env.nfAnon.readDraft().cid, 'cid-9'); env.nfAnon.clearDraft(); assert.equal(env.nfAnon.readDraft(), null);
});

// ---- CFI-2.0 must be untouched ----
await test('CFI-2.0 questions, scoring and interpretation are byte-identical to the original', async () => {
  const origPath = new URL('../app.js.orig', import.meta.url);
  if (!existsSync(origPath)) { console.log('     (skipped: ../app.js.orig not present)'); return; }
  const orig = readFileSync(origPath, 'utf8');
  const cut = (t) => t.slice(t.indexOf("const CFI_VERSION = 'CFI-2.0';"), t.indexOf('const CFI_FRAGMENTATION_META'));
  assert.ok(cut(src).length > 5000);
  assert.equal(cut(src), cut(orig));
  const cut2 = (t) => t.slice(t.indexOf('function cfiFragmentation'), t.indexOf('function cfiFragmentationText'));
  assert.equal(cut2(src), cut2(orig));
});

await test('no service-role key or secret appears in frontend code', async () => {
  assert.ok(!/service_role|SERVICE_ROLE/.test(src));
});

console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
