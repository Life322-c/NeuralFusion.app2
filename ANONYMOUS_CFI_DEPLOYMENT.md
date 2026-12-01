# Anonymous-first CFI: delivery notes

## Status (read this first)
| Item | Implemented | Tested locally | Tested against Supabase | In production |
|---|---|---|---|---|
| Anonymous CFI flow (no gate), draft + result restore on device | Yes | Syntax + unit tests of the logic (mocked Supabase) | **No** | **No** |
| Save My Results card + magic link request | Yes | Unit-tested request shape | **No** | **No** |
| Claim on sign-in (loadUser), banner, redirect to Analytics | Yes | Syntax only | **No** | **No** |
| SQL tables/functions (01-06) | Yes (written) | **Not run** (no Postgres here) | **No** | **No** |
| Admin "All Assessments" tab (filters, participants, CSV) | Yes | Syntax only | **No** | **No** |
| Privacy Policy (privacy.html + in-app tab) | Yes | n/a | n/a | **No** |
| CFI-2.0 questions/scoring unchanged | Verified byte-identical to original | Yes | n/a | n/a |

Not run: your existing `lead_management.test.mjs` (needs React and a `tests/` path). Not done: browser/mobile visual check, real email delivery.

## Audit findings
- Only gate for the individual CFI: `CFIView` (showGate / justAuthed / sign-out guard). All other entry points just call `setView('cfi')`.
- The ZIP has no backend or migrations. `cfi2_results.sql` is referenced but not included, so I only insert columns your app already inserts. **Run `sql/00_inspect_schema.sql` first and check the output.**
- Scoring, validation and result rebuild are client-side; I reused them unchanged.
- Org flow: JoinPage requires sign-in and sets `nf_org_assess`; while that flag is set the old account gate is kept.
- Found and fixed: the SIGNED_IN handler upserted `is_pro:false` on every sign-in. Magic-link sign-ins would hit it for existing Pro users, so it now uses `ignoreDuplicates` (never overwrites an existing profile). If you rely on that line to reset anything, tell me.

## Files
Modified: `app.js` (14 existing lines changed, ~300 added), `index.html` (cache version v81 to v82), `privacy.html`.
New: `anonymous_flow.test.mjs`, `sql/00` to `sql/06`, `sql/99_rollback.sql`.
Not touched: `sw.js`, `vercel.json`, style files, org module.

## Run order in Supabase (staging first)
Run each file separately in SQL Editor: 00 (read-only check), 01, 02, 03, 04, 05, 06. Undo everything with 99.

## Supabase dashboard settings (manual)
1. Authentication > URL Configuration: Site URL = your production URL; add it to Redirect URLs (the link returns to `https://<your-domain>/`).
2. Authentication > Providers > Email: enabled (magic link/OTP on). Keep existing password sign-in on.
3. Authentication > Email Templates > Magic Link: set your NeuralFusion wording.
4. Set up custom SMTP if you have not: the default sender is heavily rate-limited.
5. Optional: schedule `select public.purge_unclaimed_anonymous_cfi(12);` monthly (pg_cron or a manual reminder). The Privacy Policy promises 12-month deletion, so this must actually run.

## Security design
- No service-role key anywhere in the frontend (test checks this). Trusted logic = `SECURITY DEFINER` SQL functions.
- Anonymous table has RLS on with only an admin SELECT policy; anon/public have no table access.
- Claim token: 244 random bits, only its SHA-256 stored, 30-day expiry, single use, row-locked. Claim requires a signed-in user with a verified email. Same user repeating = same result (no duplicates). Another user = refused.
- Duplicate click: one id per attempt (`client_submission_id` unique) plus an in-flight guard.
- Rate limit: 20 per hour per hashed IP, 3000 per hour global.
- Admin function raises an error unless `profiles.is_admin`.

## Known limits (please read)
1. Scores for anonymous submissions are computed in the browser and validated for shape/range on the server, not recomputed. A technical visitor could submit invented scores. They only affect their own record and admin data. Recomputing in SQL is possible later.
2. The magic link must be opened in the **same browser** where the test was taken (the claim key lives there). Opened elsewhere, they get an account but the assessment is not attached. Retaking is the fallback.
3. Anonymous results on a device last up to 30 days or until browser data is cleared. Retaking replaces the saved reference on that device (older anonymous rows stay for admin until purged).
4. Anonymous assessments are "anonymous" in the sense of no name/email; a hashed IP is kept for abuse limits. The policy says this plainly.
5. Self-serve account deletion does not exist in the app today; the policy says "email us". Building it is a separate task.
6. Research-consent checkbox is shown only to signed-in users (its text says answers stay linked to an account).

## Test plan to run after SQL is applied (staging)
A anonymous in private window; B decline and reopen within 30 days; C magic link end to end (check `cfi2_results` row appears, `cfi2_anonymous.claimed_by` set); D existing user retake; E try `select * from cfi2_anonymous` as anon (must return nothing), call `cfi_anon_claim` twice, call with a wrong token, call `admin_cfi_overview` as non-admin (must error); F team join/assessment; G click through each module. Tell me the results and I will fix what fails.
