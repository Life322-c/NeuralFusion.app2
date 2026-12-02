// Static guards for the individual access change. Run: node tests/access_static.test.mjs
// Proves what is (and is not) shipped in the public bundle and that the SQL seeds match the original lesson text.
import assert from 'node:assert/strict';
import fs from 'node:fs';
const app = fs.readFileSync(new URL('../app.js', import.meta.url), 'utf8');
const idx = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const seed = fs.readFileSync(new URL('../sql/11_seed_lesson_pages.sql', import.meta.url), 'utf8');
const seedJ = fs.readFileSync(new URL('../sql/12_lesson_journeys_and_guards.sql', import.meta.url), 'utf8');
const mig = fs.readFileSync(new URL('../sql/10_feature_access.sql', import.meta.url), 'utf8');
const orig = process.env.ORIG_APP ? fs.readFileSync(process.env.ORIG_APP, 'utf8') : null;
let n = 0; const t = (name, fn) => { fn(); n++; console.log('PASS', name); };

t('no Pro checkout, Paystack or Pro price code left in the client', () => {
  for (const bad of ['PaystackPop', 'js.paystack.co', 'verify-payment', 'handleProPayment', 'proPrice', 'pro_price', 'Upgrade to Pro', 'Pro required', 'PRO LESSON', 'setIsPro', 'isPro', 'togglePro']) {
    assert.ok(!app.includes(bad), 'found: ' + bad);
  }
});
t('is_pro is only the legacy profile upsert, never an access check', () => {
  const hits = app.split('\n').filter(l => l.includes('is_pro') && !l.trim().startsWith('//'));
  assert.equal(hits.length, 1); assert.match(hits[0], /upsert/);
});
t('feature-access.js loads before app.js', () => assert.ok(idx.indexOf('/feature-access.js') > -1 && idx.indexOf('/feature-access.js') < idx.indexOf('/app.js')));

if (orig) {
  const vm = await import('node:vm');
  const lines = orig.split('\n');
  const grab = (a, b, name) => { const g = {}; vm.runInNewContext(lines.slice(a - 1, b).join('\n').replace('const ' + name + ' =', 'globalThis.X ='), { globalThis: g, NF_MODE_LIST: [] }); return g.X; };
  const LC = grab(461, 1217, 'LESSON_CONTENT'); const NJ = grab(5506, 5668, 'NF_JOURNEY');
  t('restricted lesson text is NOT in the public bundle', () => {
    let checked = 0;
    for (const id of [2, 3, 4, 5, 6]) for (const p of LC[id].pages) { const s = p.body.slice(0, 70); assert.ok(!app.includes(s), `lesson ${id} page leaked`); checked++; }
    for (const id of [2, 3, 4, 5]) { assert.ok(!app.includes(NJ[id].why.slice(0, 70)), `journey ${id} leaked`); checked++; }
    assert.ok(checked >= 40);
  });
  t('Lesson 1 (free) is still bundled', () => { assert.ok(app.includes(LC[1].pages[0].body.slice(0, 70))); assert.ok(app.includes(NJ[1].why.slice(0, 70))); });
  t('seed contains every original page unchanged (62 pages)', () => {
    let count = 0;
    for (const [id, v] of Object.entries(LC)) v.pages.forEach(p => { assert.ok(seed.includes('$nf$' + p.title + '$nf$') && seed.includes('$nf$' + p.body + '$nf$'), `missing ${id}`); count++; });
    assert.equal(count, 62);
  });
  t('journey seed round-trips for lessons 2 to 5', () => {
    for (const id of [2, 3, 4, 5]) { const m = seedJ.split('values (' + id + ", 'lesson_" + id + "', $nf$")[1].split('$nf$::jsonb')[0]; assert.deepEqual(JSON.parse(m), JSON.parse(JSON.stringify(NJ[id]))); }
  });
} else console.log('SKIP bundle-leak checks: set ORIG_APP to the original app.js');

t('migration never drops or alters existing data', () => {
  assert.ok(!/drop table(?! if exists public\.(features|user_feature_access|feature_access))/i.test(mig));
  assert.ok(!/alter table public\.profiles/i.test(mig));
  assert.ok(!/delete from/i.test(mig));
  assert.ok(/on conflict \(user_id, feature_id\) do nothing/.test(mig)); // legacy Pro backfill is idempotent
});
t('every table has RLS enabled', () => { for (const tb of ['features', 'user_feature_access', 'feature_access_requests', 'feature_access_audit', 'lesson_pages']) assert.ok(new RegExp('alter table public\\.' + tb + ' enable row level security').test(mig), tb); assert.ok(/alter table public\.lesson_journeys enable row level security/.test(seedJ)); });
t('admin RPCs re-check admin server-side', () => { assert.equal((mig.match(/if not public\.nf_is_admin\(\) then\s+raise exception 'not_authorised'/g) || []).length, 3); });
t('grant never touches other features', () => { const g = mig.slice(mig.indexOf("p_action = 'grant'"), mig.indexOf("p_action = 'revoke'")); assert.equal((g.match(/insert into public\.user_feature_access/g) || []).length, 1); assert.ok(g.includes('r.feature_id') && !g.includes("'lesson_")); });
t('no em dashes in new code or copy', () => { for (const f of ['feature-access.js', 'sql/10_feature_access.sql', 'sql/12_lesson_journeys_and_guards.sql', 'tests/feature_access.test.mjs']) assert.ok(!fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').includes('\u2014'), f); });
console.log(`\n${n} checks passed`);
