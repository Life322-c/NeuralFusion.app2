const { useState, useEffect, useCallback, useRef, useMemo } = React;

    // ── Supabase ──────────────────────────────────────────────────────
    const SUPABASE_URL  = "https://ckrxgbosyohcmjtemrvu.supabase.co";
    const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImNrcnhnYm9zeW9oY21qdGVtcnZ1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzkwMzYwNjgsImV4cCI6MjA5NDYxMjA2OH0.imuN5Z-nq_RE7uGckOnqUQgaNtDWT6eq_k2ibkEfq9c";
    const { createClient } = supabase;
    const sb = createClient(SUPABASE_URL, SUPABASE_ANON);

    // ── Non-blocking notices (replaces alert()) ───────────────────────
    // opts: { type: 'info'|'success'|'error', sticky, actionLabel, onAction }
    function nfNotify(text, opts) {
      opts = opts || {};
      try {
        let host = document.getElementById('nf-notices');
        if (!host) {
          host = document.createElement('div');
          host.id = 'nf-notices';
          host.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:99999;display:flex;flex-direction:column;gap:10px;width:min(440px,calc(100vw - 32px));';
          document.body.appendChild(host);
        }
        const box = document.createElement('div');
        box.setAttribute('role', opts.type === 'error' ? 'alert' : 'status');
        const accent = opts.type === 'error' ? '#F87171' : '#E8B931';
        box.style.cssText = 'background:#123066;color:#FFFFFF;border:1px solid ' + accent + ';border-radius:4px;padding:14px 16px;font:14px/1.5 "DM Sans",sans-serif;box-shadow:0 8px 32px rgba(0,0,0,0.5);';
        const msg = document.createElement('div');
        msg.textContent = text;
        box.appendChild(msg);
        const close = () => { if (box.parentNode) box.parentNode.removeChild(box); };
        const row = document.createElement('div');
        row.style.cssText = 'display:flex;gap:10px;margin-top:10px;justify-content:flex-end;';
        const mkBtn = (label, onClick, primary) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.textContent = label;
          b.style.cssText = 'cursor:pointer;border-radius:3px;padding:6px 14px;font:600 12px "DM Sans",sans-serif;border:1px solid ' + accent + ';' + (primary ? 'background:' + accent + ';color:#081A3D;' : 'background:transparent;color:#FFFFFF;');
          b.addEventListener('click', onClick);
          return b;
        };
        if (opts.actionLabel && typeof opts.onAction === 'function') {
          row.appendChild(mkBtn(opts.actionLabel, () => { close(); opts.onAction(); }, true));
        }
        if (opts.sticky || opts.actionLabel) row.appendChild(mkBtn('Dismiss', close, false));
        if (row.childNodes.length) box.appendChild(row);
        host.appendChild(box);
        if (!opts.sticky) setTimeout(close, 8000);
      } catch (_) {}
    }

    // ── Accessibility: make click-only containers keyboard operable ───
    // Many views attach onClick to div/span/li. This wraps createElement so
    // those elements get role="button", tabIndex=0 and Enter/Space handling.
    // Skipped for: fixed-position backdrops, stopPropagation-only wrappers,
    // and anything with its own role/tabIndex or data-no-a11y.
    (function () {
      const baseCreate = React.createElement;
      React.createElement = function (type, props) {
        if (typeof type === 'string' && (type === 'div' || type === 'span' || type === 'li') &&
            props && typeof props.onClick === 'function' &&
            props.role == null && props.tabIndex == null && !props['data-no-a11y']) {
          const st = props.style || {};
          let skip = st.position === 'fixed';
          if (!skip) {
            const src = Function.prototype.toString.call(props.onClick);
            skip = src.length < 90 && src.indexOf('stopPropagation') !== -1;
          }
          if (!skip) {
            const origKey = props.onKeyDown;
            const origClick = props.onClick;
            const next = Object.assign({}, props, {
              role: 'button',
              tabIndex: 0,
              onKeyDown: function (e) {
                if (typeof origKey === 'function') origKey(e);
                if (e.defaultPrevented || e.target !== e.currentTarget) return;
                if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); origClick(e); }
              },
            });
            const args = Array.prototype.slice.call(arguments);
            args[1] = next;
            return baseCreate.apply(React, args);
          }
        }
        return baseCreate.apply(React, arguments);
      };
    })();

    // ── Design Tokens: Gold × Navy ───────────────────────────────────
    const C = {
      void: '#081A3D', deep: '#0A2048', surface: '#0D2757', panel: '#123066',
      border: 'rgba(232,185,49,0.15)', borderBright: 'rgba(232,185,49,0.35)',
      cyan: '#E8B931', cyanBright: '#FFD76A', cyanDim: 'rgba(232,185,49,0.08)',
      text: '#FFFFFF', muted: '#D3DCF0', dim: '#A9B8D8',
      brains: {
        analytical: { color: '#FFD76A', dim: 'rgba(255,215,106,0.14)',  label: 'Analytical thinking', code: 'A', symbol: '◰' },
        intuitive:  { color: '#7FB2FF', dim: 'rgba(127,178,255,0.14)', label: 'Intuitive thinking',  code: 'I', symbol: '◱' },
        associative:{ color: '#F2A33A', dim: 'rgba(242,163,58,0.14)', label: 'Associative thinking',code: 'S', symbol: '◲' },
        reflective: { color: '#DCE6FF', dim: 'rgba(220,230,255,0.14)', label: 'Reflective thinking', code: 'R', symbol: '◳' },
        // Not a fifth brain: the CFI's pressure/overload item (dim E). Kept visually distinct
        // so it's never mistaken for the Analytical brain it used to silently fall back to.
        integration:{ color: '#8B8FA3', dim: 'rgba(139,143,163,0.12)',  label: 'Integration',     code: 'E', symbol: '◈' },
      }
    };

    // ── Brand Identity: NF Monogram ─────────────────────────────────────
    // Primary brand mark. Geometric N + F sharing a single stem - the
    // visual metaphor for "fusion": multiple thinking systems integrated
    // into one operating mark. Sharp edges, no gradients, no glow.
    const NF_GOLD = '#C8A24D';
    function NFMark({ size = 32, color = NF_GOLD, title = 'NeuralFusion' }) {
      return React.createElement(
        "svg",
        { width: size, height: size, viewBox: "0 0 100 100", role: "img", "aria-label": title, style: { flexShrink: 0, display: 'block' } },
        React.createElement("rect", { x: 13, y: 13, width: 14, height: 74, fill: color }),
        React.createElement("polygon", { points: "27,13 41,13 71,87 57,87", fill: color }),
        React.createElement("rect", { x: 57, y: 13, width: 14, height: 74, fill: color }),
        React.createElement("rect", { x: 57, y: 13, width: 30, height: 14, fill: color }),
        React.createElement("rect", { x: 57, y: 44, width: 24, height: 14, fill: color })
      );
    }
    // Icon on a dark square badge - for contexts needing a self-contained
    // mark (cards, loading states, standalone app-icon-style usage).
    // Horizontal lockup: icon + wordmark, vertically centered, consistent
    // gap. Used in the primary nav. Collapses to icon-only via CSS below
    // a set breakpoint (see .nf-lockup-text in style.css).
    function NFLogoLockup({ iconSize = 30, gap = 12, wordmarkColor = '#FFFFFF', tagline, taglineColor = '#D3DCF0', mono = false }) {
      return React.createElement(
        "div",
        { className: "nf-lockup", style: { display: 'flex', alignItems: 'center', gap } },
        React.createElement(NFMark, { size: iconSize }),
        React.createElement(
          "div",
          { className: "nf-lockup-text", style: { display: 'flex', flexDirection: 'column', justifyContent: 'center', minWidth: 0 } },
          React.createElement("div", { style: mono ? { fontFamily: "'Space Mono', monospace", fontSize: 16, fontWeight: 400, letterSpacing: '0.2em', color: wordmarkColor, lineHeight: 1.15, whiteSpace: 'nowrap' } : { fontFamily: "'Syne', sans-serif", fontSize: 15, fontWeight: 700, letterSpacing: '0.06em', color: wordmarkColor, lineHeight: 1.15, whiteSpace: 'nowrap' } }, 'NEURALFUSION', React.createElement("sup", { style: { fontSize: '0.5em', marginLeft: 1 } }, '')),
          tagline && React.createElement("div", { style: { fontFamily: "'Space Mono', monospace", fontSize: 10.5, letterSpacing: '0.08em', color: taglineColor, marginTop: 2, whiteSpace: 'nowrap' } }, tagline)
        )
      );
    }

    // ── Admin Config ──────────────────────────────────────────────────
    // Admin access is enforced server-side via profiles.is_admin (Supabase RLS).
    // No credentials are stored in the client bundle.


    // ── Currency Reference ────────────────────────────────────────────
    // All prices are charged and settled in Naira via Paystack. This is only
    // an approximate USD reference so international visitors aren't left
    // guessing what a price means, it is NOT used for any actual charge.
    // Update NGN_PER_USD periodically to keep the estimate reasonable.
    const NGN_PER_USD = 1500;
    const usdApprox = (kobo) => `~$${Math.round((kobo/100)/NGN_PER_USD).toLocaleString()} USD`;

    const syne = { fontFamily: "'Syne', sans-serif" };
    const mono = { fontFamily: "'Space Mono', monospace" };
    const inter = { fontFamily: "'DM Sans', sans-serif" };

    // ── Four Brains Data ──────────────────────────────────────────────

    // ── CFI Assessment: CFI-2.0 (40 items) ────────────────────────────────────────────
    // One instrument for everyone (individuals and teams). It replaces the old CFI-1.0 completely:
    // no bands and no total score. A separate derived Fragmentation measure (see cfiFragmentation) is computed
    // from Coordination and mode imbalance. Source of truth: NeuralFusion CFI-2.0 Item Pool.
    // Scale keys: A analytical, I intuitive, S associative, R reflective, C coordination.
    // Four mode scores and one Coordination score, each reported 0-100. They are never added into one total.
    const CFI_VERSION = 'CFI-2.0';
    const CFI_STEM = 'When I work on a problem or decision, how often do I...';
    const CFI_SCALE = [
      { value: 1, label: 'Almost never',  subtitle: 'Hardly ever when I work on a problem' },
      { value: 2, label: 'Rarely',        subtitle: 'Now and then, but not usually' },
      { value: 3, label: 'Sometimes',     subtitle: 'About half the time' },
      { value: 4, label: 'Often',         subtitle: 'More often than not' },
      { value: 5, label: 'Almost always', subtitle: 'Nearly every time' },
    ];
    const CFI_SCALE_ORDER = ['A', 'I', 'S', 'R', 'C'];
    const CFI_MODE_ORDER = ['A', 'I', 'S', 'R']; // the four thinking modes (Coordination is reported separately)

    // Plain-language definition of each scale (what a person does while working on a problem).
    // brain: the matching key used by the lessons. lessonId: the lesson that practises it.
    // practice: a coaching suggestion, not a measured finding.
    const CFI_MODES = {
      A: { name: 'Analytical', brain: 'analytical', lessonId: 2, tag: 'The Analyst',
           cost: 'When Analytical is your lowest, options can win on feel or familiarity without being compared against clear criteria, so a good-sounding choice goes untested.',
           means: 'Breaking problems into parts, checking evidence, comparing options against criteria.',
           practice: 'Before your next decision, write down your options and the one or two criteria that matter most, then compare the options against them.' },
      I: { name: 'Intuitive', brain: 'intuitive', lessonId: 5, tag: 'The Pattern-Reader',
           cost: 'When Intuitive is your lowest, early signals (a sense that something is off, a pattern from experience) can get dismissed because they are hard to defend, and you may over-analyse a call you already half-knew.',
           means: 'Recognising patterns quickly and making fast judgements from experience.',
           practice: 'Next time you get a quick read on a familiar situation, write it down first, then check it against the evidence before you act.' },
      S: { name: 'Associative', brain: 'associative', lessonId: 3, tag: 'The Connector',
           cost: 'When Associative is your lowest, you may stay inside the first framing of a problem and see fewer options than are actually available.',
           means: 'Connecting ideas across fields, using analogy, generating many possibilities.',
           practice: 'Take one current problem and ask what someone in a very different field would do with it. Write three ideas before you choose.' },
      R: { name: 'Reflective', brain: 'reflective', lessonId: 4, tag: 'The Examiner',
           cost: 'When Reflective is your lowest, assumptions can go unchecked and decisions are rarely reviewed afterwards, so the same mistake can repeat without you seeing why.',
           means: 'Reviewing your own reasoning and questioning your own assumptions.',
           practice: 'After your next decision, spend two minutes writing how you reached it and one assumption you would test next time.' },
      C: { name: 'Coordination', brain: 'coordination', lessonId: 2,
           means: 'Switching between modes when one stalls, and checking one mode against another.',
           practice: 'When your approach stalls, name it, then deliberately try a different one, for example by testing a hunch against the evidence.' },
    };

    // Item pool: [id, text, reversed]. Items marked true are reverse-scored.
    const CFI_POOL = {
      A: [
        ['A1', 'Break the problem into smaller parts before deciding anything'],
        ['A2', 'Check whether my conclusion actually follows from the evidence I have'],
        ['A3', 'Compare my options against clear criteria'],
        ['A4', 'Look for missing information before committing to a view'],
        ['A5', 'Write down or map out my reasoning when the problem is complicated'],
        ['A6', 'Test an idea against a counterexample before accepting it'],
        ['A7', 'Reach a conclusion without checking the evidence for it', true],
        ['A8', 'Choose between options without comparing them in any systematic way', true],
      ],
      I: [
        ['I1', 'Sense the right answer before I can explain why'],
        ['I2', 'Recognise a pattern quickly because it resembles something I have seen before'],
        ['I3', 'Size up a situation almost immediately'],
        ['I4', 'Go with a first impression when time is short and the situation is familiar'],
        ['I5', 'Notice that something does not fit before I can say what is wrong'],
        ['I6', 'Make a quick judgement call without a full analysis'],
        ['I7', 'Distrust any conclusion I cannot justify step by step', true],
        ['I8', 'Give quick impressions almost no role in my decisions', true],
      ],
      S: [
        ['S1', 'Borrow ideas from unrelated fields to solve the problem'],
        ['S2', 'Compare the problem to something very different to find new angles'],
        ['S3', 'Link ideas that other people treat as separate'],
        ['S4', 'Use an analogy to work out how something functions'],
        ['S5', 'Generate many possibilities before narrowing down'],
        ['S6', 'Notice unexpected connections between things I learned at different times'],
        ['S7', 'Stay inside the standard way of framing the problem', true],
        ['S8', "Rely only on knowledge from the problem's own field", true],
      ],
      R: [
        ['R1', 'Review how I reached a decision after I have made it'],
        ['R2', 'Question my own assumptions before acting on them'],
        ['R3', 'Ask what I might be overlooking in my own view'],
        ['R4', 'Look back at past decisions to see what my thinking missed'],
        ['R5', 'Notice which beliefs are shaping how I see the problem'],
        ['R6', 'Consider how my own background shapes my conclusions'],
        ['R7', 'Move on after deciding without looking at how I got there', true],
        ['R8', 'Treat my first interpretation as the correct one', true],
      ],
      C: [
        ['C1', 'Deliberately switch to a different way of thinking when one stalls'],
        ['C2', 'Test my gut feeling against the evidence'],
        ['C3', 'Test my analysis against my sense of whether it holds up'],
        ['C4', 'Use more than one way of thinking on purpose for hard problems'],
        ['C5', 'Choose my approach based on what the problem needs'],
        ['C6', 'Check a new idea carefully before I act on it'],
        ['C7', 'Use the same approach for nearly every problem', true],
        ['C8', 'Keep going with my approach even when it is not working', true],
      ],
    };

    // Presentation order: round-robin across the five scales, so no two neighbouring questions come
    // from the same scale and no question reveals which mode it belongs to.
    const CFI_ITEMS = [];
    for (let i = 0; i < 8; i++) {
      CFI_SCALE_ORDER.forEach((s) => {
        const [id, text, reversed] = CFI_POOL[s][i];
        CFI_ITEMS.push({ id, scale: s, text, reversed: !!reversed });
      });
    }
    // 40 items, each answered 1-5. Raw item answers are kept as given; reverse-scored items are inverted (6 - value)
    // only when a scale mean is computed.

    // Defensive validation, mirrored client-side because this app has no server layer of its own.
    // This is the gate a completed attempt must pass before saveCFIResult will submit it.
    function validateCFISubmission(answers) {
      const errors = [];
      if (CFI_ITEMS.length !== 40) errors.push('Item list has ' + CFI_ITEMS.length + ' items, expected 40.');
      CFI_ITEMS.forEach((it) => {
        const v = answers[it.id];
        if (v === undefined || v === null) errors.push('Missing answer for ' + it.id + '.');
        else if (!(Number.isInteger(v) && v >= 1 && v <= 5)) errors.push('Answer for ' + it.id + ' (' + v + ') is not an integer 1-5.');
      });
      return { valid: errors.length === 0, errors };
    }

    const cfiEffective = (it, v) => (it.reversed ? 6 - v : v);
    const cfiMean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
    const cfiTo100 = (m) => Math.round(((m - 1) / 4) * 100); // 1-5 mean -> 0-100 integer

    // Returns { ok, version, means (1-5), scores (0-100 integers, stored), flags (response quality), lowest, lessonId }.
    function scoreCFI(answers) {
      const check = validateCFISubmission(answers);
      if (!check.valid) return { ok: false, errors: check.errors };
      const means = {}, scores = {};
      CFI_SCALE_ORDER.forEach((s) => {
        means[s] = cfiMean(CFI_ITEMS.filter((i) => i.scale === s).map((i) => cfiEffective(i, answers[i.id])));
        scores[s] = cfiTo100(means[s]);
      });
      const raw = CFI_ITEMS.map((i) => answers[i.id]);
      const positive = CFI_ITEMS.filter((i) => !i.reversed).map((i) => answers[i.id]);
      const reversed = CFI_ITEMS.filter((i) => i.reversed).map((i) => answers[i.id]);
      const flags = {
        straight_lining: new Set(raw).size === 1,
        // Agreeing with positive AND reverse-worded items is a sign of yes-saying (acquiescence).
        acquiescence_gap: Math.round((cfiMean(reversed) - 1) * 100) / 100,
        mean_positive_raw: Math.round(cfiMean(positive) * 100) / 100,
        mean_reversed_raw: Math.round(cfiMean(reversed) * 100) / 100,
      };
      flags.possible_yes_saying = flags.mean_reversed_raw >= 3.5 && flags.mean_positive_raw >= 3.5;
      return Object.assign({ ok: true, version: CFI_VERSION, means, scores, flags, fragmentation: cfiFragmentation(scores) }, cfiPractice(scores));
    }

    // Fragmentation (derived, 0-100). Computed from the five stored scores, so no schema change is needed and
    // old saved results get it automatically. It is NOT a sum of the scores. Two parts:
    //   60%  low Coordination (100 - C): the modes are not being switched or checked against each other
    //   40%  imbalance: the gap between the most-used and least-used of the four modes
    // Higher = thinking works more in separate pieces. Early-stage, not validated, not a diagnosis.
    function cfiFragmentation(scores) {
      const modes = CFI_MODE_ORDER.map((s) => scores[s]);
      const imbalance = Math.max.apply(null, modes) - Math.min.apply(null, modes);
      return Math.round(0.6 * (100 - scores.C) + 0.4 * imbalance);
    }
    // Display metadata for the derived measure. Kept out of CFI_MODES so no loop over modes or scales ever treats it as a scored scale.
    const CFI_FRAGMENTATION_META = { name: 'Fragmentation', means: 'How much of your thinking works in separate pieces instead of together. Lower means your ways of thinking are used more evenly and checked against each other.' };
    // Plain-language reading of the number. Descriptive wording only, never a clinical label.
    function cfiFragmentationText(f) {
      if (f < 25) return 'Your four ways of thinking mostly work together.';
      if (f < 50) return 'Some of your thinking works in separate pieces.';
      if (f < 75) return 'A good deal of your thinking works in separate pieces.';
      return 'Most of your thinking works in separate pieces.';
    }

    // The scale this person reported using least often, and the lesson that practises it.
    // This is a place to start practising, never a verdict. Ties go to the first scale in A, I, S, R, C order.
    function cfiPractice(scores) {
      let lowest = CFI_SCALE_ORDER[0];
      CFI_SCALE_ORDER.forEach((s) => { if (scores[s] < scores[lowest]) lowest = s; });
      return { lowest, lessonId: CFI_MODES[lowest].lessonId };
    }


    // Highest of the four modes (ties go to A, I, S, R order). Used only to name the result card.
    function cfiLeadMode(scores) {
      let top = CFI_MODE_ORDER[0];
      CFI_MODE_ORDER.forEach((s) => { if (scores[s] > scores[top]) top = s; });
      return top;
    }
    // Draws the shareable result card to a canvas and returns a PNG Blob (or null if canvas is unavailable).
    // Names and numbers come straight from the result. The wording is descriptive, never a diagnosis.
    function nfBuildShareImage(result) {
      return new Promise((resolve) => {
        try {
          const W = 1080, H = 1350;
          const cv = document.createElement('canvas'); cv.width = W; cv.height = H;
          const g = cv.getContext('2d'); if (!g) { resolve(null); return; }
          const sc = result.scores, lead = CFI_MODES[cfiLeadMode(sc)], low = CFI_MODES[result.lowest];
          const sans = "'Satoshi','DM Sans',Arial,sans-serif", head = "'Syne','Clash Display',Arial,sans-serif";
          g.fillStyle = '#0A1D4A'; g.fillRect(0, 0, W, H);
          g.fillStyle = '#E8B931'; g.fillRect(0, 0, W, 14);
          const wrap = (text, x, y, maxW, lh) => {
            const words = text.split(' '); let line = '';
            words.forEach((w) => {
              const t = line ? line + ' ' + w : w;
              if (g.measureText(t).width > maxW && line) { g.fillText(line, x, y); line = w; y += lh; } else line = t;
            });
            if (line) { g.fillText(line, x, y); y += lh; }
            return y;
          };
          g.textBaseline = 'alphabetic';
          g.fillStyle = '#E8B931'; g.font = '700 30px ' + sans; g.fillText('NEURALFUSION  ·  MY THINKING RESULT', 80, 120);
          g.fillStyle = '#FFFFFF'; g.font = '800 88px ' + head; g.fillText(lead.tag, 80, 250);
          g.fillStyle = 'rgba(255,255,255,0.82)'; g.font = '500 38px ' + sans;
          g.fillText('I lean on ' + lead.name + ' thinking.', 80, 320);
          g.fillStyle = '#FFD76A'; g.font = '700 44px ' + sans;
          let y = wrap('My blind spot: ' + low.name + '.', 80, 400, W - 160, 56);
          g.fillStyle = 'rgba(255,255,255,0.82)'; g.font = '400 34px ' + sans;
          y = wrap(low.cost, 80, y + 6, W - 160, 48);
          // score bars
          const rows = CFI_MODE_ORDER.map((s) => [CFI_MODES[s].name, sc[s]]).concat([['Coordination', sc.C]]);
          let by = Math.max(y + 50, 760);
          rows.forEach((r) => {
            g.fillStyle = 'rgba(255,255,255,0.9)'; g.font = '600 30px ' + sans; g.fillText(r[0], 80, by);
            g.fillStyle = 'rgba(255,255,255,0.14)'; g.fillRect(380, by - 26, 520, 22);
            g.fillStyle = '#E8B931'; g.fillRect(380, by - 26, Math.max(4, 5.2 * r[1]), 22);
            g.fillStyle = '#FFFFFF'; g.font = '700 30px ' + sans; g.fillText(String(r[1]), 930, by);
            by += 64;
          });
          g.fillStyle = 'rgba(255,255,255,0.7)'; g.font = '400 26px ' + sans;
          g.fillText('Self-reported. Not a diagnosis or a measure of intelligence.', 80, by + 20);
          g.fillStyle = '#E8B931'; g.fillRect(0, H - 170, W, 170);
          g.fillStyle = '#0A1D4A'; g.font = '800 44px ' + head; g.fillText('Which mode do you lean on?', 80, H - 94);
          g.font = '600 32px ' + sans; g.fillText('Free 8-minute test: tryneuralfusion.com/cfi', 80, H - 44);
          cv.toBlob((b) => resolve(b || null), 'image/png');
        } catch (e) { resolve(null); }
      });
    }
    // Saves a calendar reminder (all-day .ics, works in Apple, Google and Outlook calendars) for the next CFI.
    function nfDownloadRetestReminder(days) {
      const d = new Date(); d.setDate(d.getDate() + days);
      const e = new Date(d); e.setDate(e.getDate() + 1);
      const f = (x) => x.getFullYear() + String(x.getMonth() + 1).padStart(2, '0') + String(x.getDate()).padStart(2, '0');
      const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//NeuralFusion//CFI Retest//EN', 'BEGIN:VEVENT',
        'UID:nf-retest-' + Date.now() + '@tryneuralfusion.com', 'DTSTAMP:' + new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, ''),
        'DTSTART;VALUE=DATE:' + f(d), 'DTEND;VALUE=DATE:' + f(e),
        'SUMMARY:Retake your NeuralFusion CFI',
        'DESCRIPTION:Retake the CFI to see whether your practice changed how you reported thinking. https://tryneuralfusion.com/cfi',
        'URL:https://tryneuralfusion.com/cfi', 'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Retake your NeuralFusion CFI', 'TRIGGER:PT9H', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
      const url = URL.createObjectURL(new Blob([ics], { type: 'text/calendar' }));
      const a = document.createElement('a'); a.href = url; a.download = 'neuralfusion-retake.ics';
      document.body.appendChild(a); a.click(); document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 2000);
      return d;
    }

    // Rebuild a result object from a saved cfi2_results row (so every reload shows exactly what was saved).
    function cfiResultFromRow(r) {
      if (!r) return null;
      const scores = { A: r.analytical, I: r.intuitive, S: r.associative, R: r.reflective, C: r.coordination };
      if (CFI_SCALE_ORDER.some((s) => !Number.isInteger(scores[s]))) return null;
      return Object.assign({ ok: true, version: r.instrument_version || CFI_VERSION, scores, flags: r.flags || null, fragmentation: cfiFragmentation(scores), id: r.id, created_at: r.created_at }, cfiPractice(scores));
    }

    // Change between two saved attempts: signed points per scale (later minus earlier). Neutral wording:
    // a higher score means the person reported that behaviour more often, not that the result is "better".
    function cfiChange(first, last) {
      if (!first || !last) return null;
      const out = {};
      CFI_SCALE_ORDER.forEach((s) => { out[s] = last.scores[s] - first.scores[s]; });
      out.F = last.fragmentation - first.fragmentation; // derived Fragmentation: lower is more integrated
      return out;
    }
    const cfiPointsText = (d) => d === 0 ? 'no change' : (d > 0 ? 'up ' : 'down ') + Math.abs(d) + (Math.abs(d) === 1 ? ' point' : ' points');


    // ── Lesson Data ───────────────────────────────────────────────────
    // ── Central product specification (single source of truth for lesson architecture) ──
    // NeuralFusion has FIVE instructional lessons. The Quick Reference Guide is a supplementary
    // resource, not a lesson, and is never counted in lesson totals, percentages or sequencing.
    const NF_SPEC = {
      lessonCount: 5,
      programmeWeeks: 7, // institutional programme duration, distinct from lesson count
      lessonTitles: [
        { num: 1, formal: 'Foundation of Integrated Thinking', learner: 'How Your Mind Works' },
        { num: 2, formal: 'Mode Activation & Mental Control', learner: 'Switching How You Think' },
        { num: 3, formal: 'Synthesis & Decision Mastery', learner: 'Making Clearer Decisions' },
        { num: 4, formal: 'Stabilization Under Pressure', learner: 'Staying Clear Under Pressure' },
        { num: 5, formal: 'Automatic Integration & Cognitive Fluency', learner: 'Making It a Habit' },
      ],
      paidLessonRange: 'Lessons 2 to 5',
      resourceListing: ['Quick Reference Guide', 'Glossary', 'Core Loop Reference', 'Integration Protocol Reference', 'Cognitive Anchor Guide', 'Temporal Compression Guide', 'Mode Containment Guide', 'Decision Journal', 'Reflection Journal', 'Progress Tracker', 'Practice Schedule'],
    };
    const LESSONS = [
      { id:1, title:'How your mind works', sub:'Understand your four ways of thinking and how to switch between them.', level:'Foundation', free:true, duration:'25 min', brain:'all' },
      { id:2, title:'Switching how you think', sub:'Move between ways of thinking on purpose.', level:'Intermediate', free:false, duration:'28 min', brain:'analytical' },
      { id:3, title:'Making clearer decisions', sub:'Turn scattered thoughts into one clear decision.', level:'Intermediate', free:false, duration:'32 min', brain:'associative' },
      { id:4, title:'Staying clear under pressure', sub:'Keep a clear head when things get urgent.', level:'Advanced', free:false, duration:'32 min', brain:'reflective' },
      { id:5, title:'Making it a habit', sub:'Turn deliberate effort into something automatic.', level:'Mastery', free:false, duration:'26 min', brain:'intuitive' },
    ];
    // Supplementary Learning Resources. Id 6 is kept ONLY so the existing Quick Reference content and any
    // historical lesson_progress rows stored under lesson_id 6 stay intact. It is not a lesson.
    const RESOURCES = [
      { id:6, title:'Quick Reference Guide', sub:'Glossary, Core Loop and Integration Protocol references, stabilizer guides, journal templates, progress tracker and practice schedule.', level:'Reference', free:false, duration:'30 min', brain:'all' },
    ];
    // Counts only the five instructional lessons. Historical entries (such as old Lesson 6) are ignored here, never deleted.
    const countCompletedLessons = (progress) => LESSONS.filter(l => (progress || {})[l.id] === 100).length;

    const LESSON_CONTENT = {
      1: { pages: [
        { title: `Learning Objectives`, body: `By the end of Lesson One, you will be able to:

1. Explain what NeuralFusion is and the specific problem it is designed to solve.
2. Identify each of the Four Thinking Modes by name and function.
3. Walk through the five stages of the NeuralFusion Core Loop from memory.
4. Complete a first conscious NeuralFusion cycle on a real issue from your own life.
5. Begin noticing, in real time, which mode is currently active.

WHY THIS LESSON MATTERS

Every advanced skill in this curriculum (synthesis, stabilization, automatic fluency) is built on the foundation established here. If you rush Lesson One, later lessons will feel abstract, because you will be trying to switch and integrate modes you have not yet learned to recognize.

Think of this lesson as installing the map before you learn to navigate. Once you can name what is happening in your own mind, "this is Analytical," "this is Intuitive," you gain the first form of control: the ability to observe your thinking instead of simply being carried by it.` },
        { title: `Cognitive Principles`, body: `Two principles anchor this lesson, and both recur throughout the curriculum.

PRINCIPLE 1: FRAGMENTATION IS THE DEFAULT, NOT THE EXCEPTION

Left untrained, the mind moves between logic, emotion, memory, and impulse in an unstructured way. This is not a personal failing. It is simply what happens when thinking has no deliberate structure applied to it. NeuralFusion calls this cognitive fragmentation: the experience of thinking in disconnected pieces rather than as one coordinated process.

PRINCIPLE 2: INTEGRATION IS TRAINABLE

The Four Thinking Modes are not new; every person already uses all four. What NeuralFusion adds is a trainable method for engaging them on purpose, in sequence, so their outputs combine into a single, usable conclusion instead of competing with each other.` },
        { title: `What Is NeuralFusion?`, body: `NeuralFusion is a structured mental skill that trains the brain to combine multiple ways of thinking intentionally, instead of relying on only one at a time.

Most untrained thinking happens in fragments:

· Logic without intuition: decisions that are technically correct but feel wrong, and are later abandoned.
· Creativity without structure: good ideas that never convert into a workable plan.
· Emotion without reflection: reactive choices made under pressure, regretted once the pressure passes.

NeuralFusion teaches you how to fuse these modes into one coordinated thinking loop, so their strengths combine instead of colliding.

KEY TAKEAWAY: NeuralFusion is not intelligence. It is control over intelligence. You already have every raw thinking capacity you need. This system trains you to direct it.` },
        { title: `The Problem NeuralFusion Solves`, body: `The modern mind is exposed to more information, more competing demands, and more emotional pressure than at almost any point in human history. Left unmanaged, this produces five recognizable symptoms:

1. Overthinking: circling the same decision without reaching resolution.
2. Mental confusion: difficulty locating a clear next step, even on familiar problems.
3. Poor decisions: choices driven by whichever mode is loudest in the moment, not the one best suited to the problem.
4. Emotional reactivity: responding to pressure instead of to the actual situation.
5. Inconsistent focus: attention that shifts randomly rather than by intention.

These symptoms share a single root cause: the brain is switching modes randomly, without a structure to organize the switch. NeuralFusion introduces that structure.` },
        { title: `The Four Thinking Modes, Revisited`, body: `NeuralFusion works by consciously activating and integrating four natural ways of thinking that every person already possesses:

▰ ANALYTICAL: Logic, structure, and facts. The mode of breakdown, planning, and precision.

▱ INTUITIVE: Gut feeling, insight, and pattern recognition. The mode of fast judgment and direction.

▲ ASSOCIATIVE: Creativity, connection, and idea generation. The mode of expansion and new options.

△ REFLECTIVE: Self-awareness, evaluation, and meaning. The mode of learning and long-term perspective.

Every human being has access to all four thinking modes. Very few people are ever taught to coordinate them on purpose; most simply default to whichever mode habit, mood, or urgency selects for them.` },
        { title: `The NeuralFusion Core Loop`, body: `NeuralFusion operates through a simple, repeatable five-stage loop:

1. DECOMPOSE: Break the problem or thought into clear, separate parts. This is where Analytical thinking leads.
2. SENSE: Pause and notice your intuitive impressions and possible patterns. This is where Intuitive thinking leads.
3. EXPAND: Explore alternatives and connect different perspectives. This is where Associative thinking leads.
4. REFLECT: Examine your assumptions and evaluate your reasoning. This is where Reflective thinking leads.
5. FUSE: Combine what each stage produced into one unified, considered conclusion, then hold it steady against noise and pressure. Lessons Three and Four train this stage in depth.

With training, this loop can be completed in under a minute. At the beginner stage, expect it to take several minutes. Speed comes later, in Lesson Five.` },
        { title: `Real-World Applications`, body: `BUSINESS: A founder is deciding whether to raise external funding. Analytical reviews the numbers. Intuitive surfaces unease about losing independence. Associative generates a middle option: a smaller raise from aligned investors. Reflective asks what kind of company the founder actually wants to build. Fuse merges these into one direction, and stabilization holds it.

LEADERSHIP: A manager must decide whether to address a team conflict directly or let it resolve on its own. Analytical weighs delivery timelines. Intuitive senses that avoidance will make it worse. Associative considers a facilitated conversation. Reflective asks what kind of leader this decision reflects.

STUDENT: A student is choosing between two elective courses. Analytical compares workload and grading. Intuitive notices genuine excitement about one subject. Associative considers how each connects to future goals. Reflective asks which choice will still feel right in a year.

DAILY LIFE: Someone is deciding how to respond to a frustrating text message. Analytical reviews what was actually said. Intuitive notices the emotional charge. Associative considers alternative interpretations. Reflective asks what response actually serves the relationship.` },
        { title: `Try It Now`, body: `Pick one of the four examples above that most resembles a situation in your own life right now.

Write one sentence for what each mode, Analytical, Intuitive, Associative, Reflective, would say about it.

Notice which mode you would have defaulted to if you had not paused to check the other three.` },
        { title: `First Guided Practice: Conscious Thought Control`, body: `This is your first full pass through the NeuralFusion Core Loop. Use a real issue: something mildly unresolved in your life right now, not a hypothetical.

WORKSHEET

1. Sit comfortably and relax your body for a few breaths.
2. Choose a simple issue you are currently facing.
3. Decompose: write the issue in one sentence.
4. Decompose, Analytical: list facts only, no emotion, no interpretation.
5. Sense, Intuitive: pause, then write your immediate gut response.
6. Expand, Associative: write three ideas or connections related to the issue.
7. Reflect, Reflective: ask, "What does this teach me?" and write the answer.
8. Fuse: write one sentence that brings your four answers together into a single conclusion.
9. Observe how your sense of clarity has changed compared to when you started.

EXPERT TIP: Write your answers down rather than doing this exercise purely in your head. The act of writing forces true mode separation; without it, modes tend to blur together.` },
        { title: `Reflection Questions & Practice Exercises`, body: `REFLECTION QUESTIONS

· Which of the four thinking modes did you notice yourself using most often today, before reading this lesson?
· Which mode do you tend to trust the least, and why?
· Describe a recent decision that might have gone differently if you had consciously used all four thinking modes.
· What does "mental leadership" mean to you after completing the first guided practice?

EXERCISE A: MODE NAMING
Throughout one full day, pause five separate times and silently name which mode is currently active. No action is required beyond naming it; this builds raw awareness, the prerequisite for all later control.

EXERCISE B: THE ONE-SENTENCE DECOMPOSITION
Take any problem that feels overwhelming and force yourself to write it as a single sentence. Notice how much of the overwhelm was actually the problem itself, versus the absence of decomposition.

DECISION DRILL: LOW-STAKES FUSION
Choose a low-stakes decision you would normally make instantly. Deliberately run it through all four thinking modes before deciding. The goal is not a better decision; it is building the habit of consulting all four.` },
        { title: `Common Mistakes & Success Indicators`, body: `COMMON MISTAKES

· Treating this as a one-time exercise rather than a repeatable skill; awareness fades quickly without practice.
· Skipping the writing step and trying to do the loop entirely in your head, which allows modes to blur together.
· Judging your gut response (Intuitive) as "wrong" before giving it a fair hearing alongside the other modes.
· Expecting instant speed; at the beginner stage, a slow, deliberate loop is the goal, not a fast one.

SUCCESS INDICATORS

· You can name, without hesitation, all four thinking modes and their core function.
· You catch yourself mid-thought and can identify which mode you are currently in.
· The one-sentence decomposition step feels clarifying rather than reductive.
· You completed the full guided practice worksheet on a real issue, not a hypothetical one.` },
        { title: `Key Insight, Recap & Assignment`, body: `KEY INSIGHT: You are not your thoughts. You are the conductor of them. NeuralFusion trains mental leadership: the ability to direct thinking rather than be directed by it.

END-OF-LESSON RECAP

· NeuralFusion is a trainable skill that fuses four natural thinking modes into one coordinated process.
· Fragmented thinking produces overthinking, confusion, and poor decisions.
· The Four Thinking Modes are Analytical, Intuitive, Associative, and Reflective.
· The Core Loop, Decompose, Sense, Expand, Reflect, Fuse, is the engine of every later lesson.
· Awareness of your current mode is the first and most essential form of control.

ASSIGNMENT (Next 24 Hours)

1. Observe when your thinking becomes chaotic or overwhelmed.
2. Pause and ask: "Which mode am I stuck in?"
3. Write one short reflection on what you noticed.

No perfection is required at this stage. Awareness itself is progress.` }
      ]},
      2: { pages: [
        { title: `Learning Objectives`, body: `By the end of Lesson Two, you will be able to:

1. Recognize your dominant, default mode without conscious effort.
2. Enter and exit any of the Four Thinking Modes on command, using a specific activation question.
3. Identify the risk of overusing any single mode and correct for it.
4. Apply the Emergency Reset protocol to interrupt mental overload within a minute.

WHY THIS LESSON MATTERS

Lesson One taught you to notice which mode is active. Lesson Two teaches you to choose it. This is the difference between observing your weather and being able to change it. Without this skill, awareness alone can become a passive habit: you notice you are overthinking, but you stay stuck in it. Mode activation gives you the lever to move.` },
        { title: `Cognitive Principles & The Core Truth`, body: `PRINCIPLE 1: REACTION IS THE DEFAULT STATE

Most people do not think; they react. Thoughts appear automatically because the brain defaults to habit, emotion, or urgency rather than deliberate selection. This is efficient for survival, but poorly suited to complex modern decisions.

PRINCIPLE 2: CONTROL BEGINS AT THE POINT OF CHOICE

NeuralFusion replaces reaction with activation. Control does not begin when a decision is made; it begins the moment you choose how to think about the situation in the first place.

KEY TAKEAWAY: Reaction is automatic. Activation is chosen. Every time you pause before a default thought pattern takes over, you are practicing NeuralFusion.` },
        { title: `Each Mode: Best Use & Overuse Risk`, body: `Lesson One introduced the four thinking modes by function. Lesson Two adds a second dimension: what each mode is best used for, and the specific risk that appears when it is overused.

▰ ANALYTICAL (Precision): Best for decisions, planning, and problem breakdown. Overused, it produces rigidity and overthinking.

▱ INTUITIVE (Insight): Best for fast judgment, pattern sensing, and direction. Overused, it produces impulsiveness.

▲ ASSOCIATIVE (Expansion): Best for creativity, new ideas, and connections. Overused, it produces distraction.

△ REFLECTIVE (Meaning): Best for self-awareness, evaluation, and learning. Overused, it produces rumination.

NeuralFusion is not about staying in one mode. It is about moving between all four deliberately, spending only as much time in each as the situation actually requires.` },
        { title: `Mode Activation Signals`, body: `Each mode has a mental entry signal: a specific question that reliably switches your thinking into that mode. Learning these signals is what gives you control.

▰ ANALYTICAL: "What are the facts?"

▱ INTUITIVE: Pause, then ask, "What feels correct?"

▲ ASSOCIATIVE: "What else is this connected to?"

△ REFLECTIVE: "What does this mean for me?"

Questions are switches. Asking the right question is often enough, on its own, to shift which part of your mind is doing the work.` },
        { title: `Real-World Applications`, body: `BUSINESS: A sales lead has gone quiet after weeks of promising conversation. The default reaction is anxious rumination, Reflective overused, spiraling. Applying the Analytical activation question interrupts the spiral: the facts are that the deal is delayed, not dead.

LEADERSHIP: A manager receives a sharply worded email from a senior stakeholder. The default reaction is Intuitive alarm. Deliberately activating Analytical mode reveals the email is blunt in tone but not actually escalatory in content.

STUDENT: A student receives a lower grade than expected and drops into Reflective rumination about their ability. Activating Associative mode surfaces a more useful angle: a fixable skill gap, not a fixed trait.

DAILY LIFE: Someone feels a sudden urge to buy something impulsively while browsing online, Intuitive running unchecked. Activating Reflective mode creates enough of a pause to notice the impulse is about boredom, not need.` },
        { title: `Try It Now`, body: `Recall the last time you felt "stuck" in a thought loop.

Identify which mode you were likely overusing, using the risk list above.

Say the activation question for a different mode out loud, right now, and notice the shift.` },
        { title: `The NeuralFusion Switching Drill`, body: `This drill builds mode awareness by deliberately spending time in each of the four thinking modes, back to back, on the same neutral topic.

WORKSHEET: 7 MINUTES

1. Sit upright and breathe slowly for a few seconds.
2. Choose a neutral topic, for example, your day so far.
3. Spend 60 seconds in Analytical mode: facts only.
4. Spend 60 seconds in Intuitive mode: your gut response.
5. Spend 60 seconds in Associative mode: ideas and connections.
6. Spend 60 seconds in Reflective mode: meaning or lesson.
7. Spend the remaining time noticing the distinct mental "texture" of each mode.

EXPERT TIP: The goal is not the content you produce; it is building a felt sense of what each mode is like from the inside, so you can recognize it instantly in real situations.` },
        { title: `Stopping Mental Overload: The Emergency Reset`, body: `When thoughts feel overwhelming, use this four-step protocol:

1. Pause.
2. Name the mode you are stuck in.
3. Switch deliberately to Reflective mode.
4. Ask: "What is one thing I can control right now?"

This collapses noise into clarity by forcing a single, small, actionable focus, Reflective mode's natural function.

KEY TAKEAWAY: Mental freedom is the ability to switch your thoughts, not escape them. NeuralFusion gives you that freedom through the Emergency Reset.` },
        { title: `Reflection Questions & Practice Exercises`, body: `REFLECTION QUESTIONS

· What is your default mode, and in which situations does it serve you least well?
· Which activation question was hardest for you to use naturally? What made it difficult?
· Describe a moment this week when the Emergency Reset would have helped, in hindsight.
· How did the "texture" of each mode feel different during the Switching Drill?

EXERCISE A: FORCED MODE ENTRY
Three times today, deliberately activate a mode you are not currently in, using its activation question, regardless of the situation.

DECISION DRILL: OVERUSE DETECTION
Look back at a recent decision that did not go well. Identify which mode was likely overused. Name what the opposite, underused mode would have contributed.

MENTAL TRAINING ACTIVITY: THE RESET REHEARSAL
Even when not overwhelmed, rehearse the Emergency Reset once per day so it is already familiar when you actually need it under pressure.` },
        { title: `Common Mistakes & Success Indicators`, body: `COMMON MISTAKES

· Waiting until overload is severe before attempting the Emergency Reset; it works best used early.
· Treating one mode as "better" than the others rather than situational.
· Skipping the naming step in the Emergency Reset; naming the mode is what creates the separation needed to switch out of it.
· Practicing the Switching Drill only once instead of repeating it until transitions feel distinct.

SUCCESS INDICATORS

· You can identify your default mode without needing to think hard about it.
· You have used at least one activation question in a real, unplanned situation this week.
· You can recite the Emergency Reset from memory.
· You notice mode dominance, your own or observed in others, more often in daily life.` },
        { title: `Recap & Assignment`, body: `END-OF-LESSON RECAP

· Mental control begins at the point of choice, not after a thought has already run its course.
· Each mode has a best use and a risk when overused: rigidity, impulsiveness, distraction, or rumination.
· Each mode has a specific activation question that reliably switches you into it.
· The Emergency Reset, Pause, Name, Switch to Reflective, Ask what you can control, interrupts overload in under a minute.

ASSIGNMENT (Next 48 Hours)

1. Identify your default mode in three separate situations.
2. Practice switching mode deliberately at least once per day.
3. Write one sentence on what changed as a result.

Consistency builds mastery. A single successful switch matters less than repeating the practice across multiple days.` }
      ]},
      3: { pages: [
        { title: `Learning Objectives`, body: `By the end of Lesson Three, you will be able to:

1. Explain why most decisions fail, in NeuralFusion terms.
2. Define synthesis as integration rather than compromise.
3. Apply the four-step Synthesis Framework: Extract, Align, Compress, Decide.
4. Use the Commitment Lock to convert a decision into stable action.
5. Respond to post-decision doubt without breaking a completed synthesis.

WHY THIS LESSON MATTERS

Lessons One and Two built awareness and control of individual modes. Lesson Three is where those separate skills become useful: converting multiple, sometimes contradictory, streams of thought into one decision you can actually act on. This is the core power of NeuralFusion: most people are not short on information or ideas; they are short on a reliable method for integrating them.` },
        { title: `Cognitive Principles`, body: `PRINCIPLE 1: FRAGMENTATION, NOT EFFORT, CAUSES DECISION FAILURE

Decisions fail not because of a lack of intelligence but because of internal fragmentation: logic arguing with emotion, intuition contradicting the facts, creativity overwhelming focus. NeuralFusion ends this internal conflict by unifying the outputs of all four thinking modes rather than letting one silence the others.

PRINCIPLE 2: A FUSED MIND DOES NOT HESITATE

Hesitation is frequently a symptom of unresolved fragmentation, not of an inherently difficult decision. Once modes are genuinely synthesized, the felt experience of the decision changes from uncertain to settled.

KEY TAKEAWAY: NeuralFusion ends internal conflict by unifying outputs. A fused mind does not hesitate.` },
        { title: `What Synthesis Really Means`, body: `Synthesis is not compromise. Synthesis is integration. Three conditions define real synthesis:

· Each mode contributes something to the final conclusion.
· No single mode dominates or silences the others.
· One clear conclusion emerges from the combination.

NeuralFusion treats the four thinking modes as advisors, not rulers. Their role is to inform the decision, not to individually control it.` },
        { title: `The NeuralFusion Synthesis Framework`, body: `After activating all four thinking modes on a given decision, synthesis follows a strict, repeatable order:

1. EXTRACT: Identify the single strongest output from each of the four thinking modes.
2. ALIGN: Check the four outputs for overlap and for direct contradiction.
3. COMPRESS: Reduce the aligned outputs into one core insight.
4. DECIDE: Commit mentally to a single direction based on that insight.

KEY TAKEAWAY: Clarity is compression. The Synthesis Framework works because it forces multiple valid inputs down into one usable conclusion.` },
        { title: `Real-World Applications`, body: `BUSINESS: A founder is deciding whether to enter a new market. Extract: Analytical surfaces strong demand data; Intuitive surfaces hesitation about timing; Associative surfaces a phased-entry option; Reflective surfaces a concern about spreading focus too thin. Align: the hesitation and the focus concern point the same direction. Compress: "enter, but only through the phased option." Decide: a limited pilot rather than a full launch.

LEADERSHIP: A manager must decide whether to promote from within or hire externally. The four outputs converge on a hybrid path: promote internally, hire externally into a different open role. Decide: both moves happen together.

STUDENT: A student choosing a thesis topic finds the two candidate topics can be partially combined into one integrated question that serves long-term interests.

DAILY LIFE: Someone deciding whether to move to a new city finds all four thinking modes align. The decision is made, and the Commitment Lock is applied so it is not relitigated every time nerves appear.` },
        { title: `Try It Now`, body: `Think of a decision you are currently sitting on.

Write one line of output for each mode: Analytical, Intuitive, Associative, Reflective.

Underline where they already agree; that overlap is the seed of your synthesis.` },
        { title: `Guided Practice: Full NeuralFusion Cycle`, body: `WORKSHEET: 10 MINUTES, ONE DECISION, ONE DIRECTION

1. Choose a real decision you are currently facing.
2. Write the Analytical output: facts and constraints.
3. Write the Intuitive output: your strongest gut signal.
4. Write the Associative output: your best idea or option.
5. Write the Reflective output: the lesson or value at stake.
6. Underline the common theme across all four.
7. Write your decision as a single sentence.
8. Read that sentence aloud, slowly.

Most people notice a measurable reduction in mental tension once the one-sentence decision is written and read aloud; this is the felt signature of synthesis.` },
        { title: `The Commitment Lock & Handling Doubt`, body: `THE COMMITMENT LOCK

Most people can think clearly but still fail to commit. Once synthesis is complete, re-analysis stops. Action begins immediately, even if only a small first step.

Revisiting a decision without new information breaks fusion. The Commitment Lock exists specifically to prevent this: it trains decisiveness, not stubbornness.

HANDLING DOUBT AFTER A DECISION

Doubt after a completed synthesis usually means a mode is reactivating unnecessarily, not that the decision itself was wrong.

1. Identify which mode has reactivated.
2. Acknowledge it without immediately acting on it.
3. Return deliberately to the fused conclusion you already reached.

EXPERT TIP: Doubt is data about a mode, not necessarily about the decision. Separating the two is what preserves stability after synthesis.` },
        { title: `Reflection Questions & Practice Exercises`, body: `REFLECTION QUESTIONS

· Describe a past decision where one mode clearly dominated the others. What was the outcome?
· What did the moment of "compression" feel like during your guided practice?
· Where in your life do you tend to break the Commitment Lock by re-analyzing after deciding?
· What is one decision currently waiting on you that could benefit from the Synthesis Framework?

EXERCISE A: THE OVERLAP HUNT
For any decision, write all four mode outputs before looking for agreement. Most people jump to compression too early; forcing full extraction first produces a more honest synthesis.

DECISION DRILL: 24-HOUR COMMITMENT
Apply the full Synthesis Framework to a real decision, then commit to taking no further analysis on it for 24 hours, regardless of doubt that surfaces.` },
        { title: `Common Mistakes & Success Indicators`, body: `COMMON MISTAKES

· Compressing before genuinely extracting all four mode outputs.
· Treating disagreement between modes as a problem to eliminate rather than information to align.
· Breaking the Commitment Lock the first time doubt appears, rather than running the doubt-handling protocol.
· Skipping the step of reading the decision sentence aloud, which measurably reinforces the felt sense of closure.

SUCCESS INDICATORS

· You can produce four distinct mode outputs for a real decision without effort.
· You can identify the common theme across those outputs without forcing it.
· You have applied the Commitment Lock at least once and held it despite doubt.
· Your decisions increasingly feel settled rather than merely made.` },
        { title: `Key Insight, Recap & Assignment`, body: `KEY INSIGHT: Clarity is not finding the right answer; it is unifying the mind. NeuralFusion makes clarity repeatable.

END-OF-LESSON RECAP

· Decisions fail from fragmentation, modes arguing with each other, not from a lack of intelligence.
· Synthesis is integration: every mode contributes, none dominates, one conclusion emerges.
· The Synthesis Framework runs Extract → Align → Compress → Decide.
· The Commitment Lock stops re-analysis once synthesis is complete.
· Post-decision doubt is handled by identifying, acknowledging, and returning to the fused conclusion.

ASSIGNMENT (Next 72 Hours)

1. Apply the full Synthesis Framework to one real decision.
2. Act on it.
3. Record what changed, emotionally and mentally, after acting.

Action completes the loop. Synthesis that is never acted on remains theoretical rather than trained.` }
      ]},
      4: { pages: [
        { title: `Learning Objectives`, body: `By the end of Lesson Four, you will be able to:

1. Explain why clarity collapses under pressure, in NeuralFusion terms.
2. Distinguish stabilization from suppression.
3. Apply the three NeuralFusion Stabilizers: Cognitive Anchor, Temporal Compression, and Mode Containment.
4. Complete the Pressure Simulation guided practice.
5. Recognize and interrupt the early signs of mental relapse after a decision.

WHY THIS LESSON MATTERS

Lessons One through Three build clarity under calm conditions: a seated practice, a quiet moment to write, time to think. Real decisions rarely happen that way. Pressure, urgency, and emotion are exactly the conditions under which fused thinking is most needed and most likely to collapse. Lesson Four closes that gap: it trains clarity that survives contact with stress, rather than clarity that only works in ideal conditions.` },
        { title: `Cognitive Principles`, body: `PRINCIPLE 1: PRESSURE IS NOT THE ENEMY, INSTABILITY IS

NeuralFusion does not treat pressure as something to eliminate or avoid. Pressure is a normal feature of meaningful decisions. The actual problem is instability: the tendency for a fused conclusion to collapse back into fragmentation the moment stress rises.

PRINCIPLE 2: STABILIZATION IS CONTAINMENT, NOT SUPPRESSION

Stabilizing a mode does not mean silencing it. It means preventing any one mode, usually emotion or urgency-driven analysis, from seizing full control of the decision. The other modes remain present; they are simply prevented from being overridden.` },
        { title: `Why Clarity Collapses Under Pressure`, body: `Pressure reliably triggers three responses in an untrained mind:

1. Emotional hijacking: feeling takes over before reasoning has a chance to contribute.
2. Narrow attention: the mind fixates on the most urgent-seeming detail and loses the wider picture.
3. Mode dominance: usually emotion or rushed analysis takes over completely, silencing the other modes.

Under real pressure, the brain shifts into survival prioritization rather than deliberate reasoning. This is a normal biological response, not a personal failure, but it is exactly the state NeuralFusion trains you to recognize and work with.

KEY TAKEAWAY: NeuralFusion does not fight pressure. It absorbs and stabilizes it. Pressure is not the enemy; instability is.` },
        { title: `The Stabilization Principle`, body: `Stabilization means holding one fused conclusion while emotion or urgency is present, without letting either take over the decision. This is containment, not suppression.

A stabilized mind under pressure feels distinctly different from either panic or forced calm:

· Calm but alert: not numb, not frozen.
· Focused but flexible: able to hold a direction while still noticing new information.
· Certain without aggression: decisive without needing to force the outcome.` },
        { title: `The Three NeuralFusion Stabilizers`, body: `1. COGNITIVE ANCHOR
A short internal statement that locks in a completed synthesis, preventing re-fragmentation. Examples: "This is my decision" or "I have already fused this." The anchor is a specific, repeatable interruption of the impulse to re-open a decision under stress.

2. TEMPORAL COMPRESSION
Pressure distorts time, making distant consequences feel as urgent as immediate ones. NeuralFusion compresses time deliberately by asking: "What matters in the next 10 minutes?" This narrows the decision space to what is actually actionable right now.

3. MODE CONTAINMENT
When one mode flares up under pressure, most often emotion, the response is not to eliminate it. It is to identify it, reduce its influence on the current decision, and return authority to the already-completed synthesis. No mode is removed; it is simply regulated back to its appropriate role as one advisor among four.` },
        { title: `Real-World Applications`, body: `BUSINESS: A founder receives an unexpectedly aggressive counteroffer minutes before a call. Anchor: "I already know my walk-away terms." Compression: "What matters in the next 10 minutes is staying calm on this call." Containment: the flare of anxious urgency is named and set aside.

LEADERSHIP: A manager is blindsided by a public complaint during a meeting. Anchor: "I lead by listening first, deciding later." Compression: focus only on responding calmly in the room, deferring resolution to a scheduled follow-up.

STUDENT: A student opens an exam and blanks on the first question. Anchor: "I know this material; the block is temporary." Compression: start with a question they do know.

DAILY LIFE: Someone receives a tense text while driving. Anchor: "I don't need to resolve this right now." Compression narrows focus to driving safely.` },
        { title: `Try It Now`, body: `Recall a recent moment of real pressure, not hypothetical, something that actually happened.

Write one Cognitive Anchor statement you could have used in that exact moment.

Write the one thing that genuinely mattered in the next 10 minutes of that situation.` },
        { title: `Guided Practice: Pressure Simulation`, body: `WORKSHEET: 8 MINUTES, STABILIZED THINKING DRILL

1. Recall a recent stressful moment in specific detail.
2. Identify which mode was dominant at the time.
3. Re-run the situation mentally using one Cognitive Anchor.
4. Apply Temporal Compression: name what actually mattered in the next 10 minutes.
5. Notice how the level of tension changes compared to your memory of the original moment.

EXPERT TIP: Rehearsing a stabilizer on a past event trains the same neural pathway as using it live, with none of the real-time cost of getting it wrong. Repeat this drill on different memories to generalize the skill.` },
        { title: `Preventing Mental Relapse`, body: `Relapse is the return of fragmented thinking after a decision has already been stabilized. It typically happens through two mechanisms:

· Decisions are revisited emotionally rather than because of genuinely new information.
· Old habitual patterns of reaction regain control once the pressure of the moment has passed.

Relapse is not a sign that stabilization failed permanently; it is a normal part of the training process, best treated as information rather than as failure.

RELAPSE PREVENTION PROTOCOL

1. Recognize the trigger that caused the relapse.
2. Re-state the fused conclusion you had already reached.
3. Take one action aligned with that conclusion, however small.

Action stabilizes thought. The fastest way out of a relapse is a small aligned action, not further analysis of why the relapse happened.` },
        { title: `Reflection, Mistakes & Success Indicators`, body: `REFLECTION QUESTIONS

· What is your default pressure response: emotional hijacking, narrow attention, or mode dominance?
· Which of the three Stabilizers feels most natural to you? Which feels hardest?
· Describe a recent relapse into fragmented thinking after a decision felt settled.

COMMON MISTAKES

· Trying to eliminate pressure or emotion entirely, rather than stabilizing while it is present.
· Using a Cognitive Anchor as empty positive self-talk rather than a specific reference to a completed synthesis.
· Skipping Temporal Compression and trying to resolve the entire situation at once under pressure.

SUCCESS INDICATORS

· You can name your own default pressure response.
· You have used a Cognitive Anchor in an actual moment of pressure, not just in rehearsal.
· You can apply Temporal Compression to a live situation within a few seconds.` },
        { title: `Key Insight, Recap & Assignment`, body: `KEY INSIGHT: Mental mastery is not calm thinking; it is stable thinking. NeuralFusion creates stability that survives pressure, rather than clarity that only works when conditions are ideal.

END-OF-LESSON RECAP

· Pressure triggers emotional hijacking, narrow attention, and mode dominance in an untrained mind.
· Stabilization is containment, not suppression: no mode is eliminated, only regulated.
· The three Stabilizers are the Cognitive Anchor, Temporal Compression, and Mode Containment.
· Relapse is normal and reversible through recognition, re-statement, and one aligned action.

ASSIGNMENT (Next 72 Hours)

1. Apply stabilization during one real stressful event.
2. Use at least one of the three Stabilizers deliberately.
3. Record the outcome, including what worked and what didn't.

Stability strengthens with use. The first application under real pressure is rarely smooth; that is expected, not a sign of failure.` }
      ]},
      5: { pages: [
        { title: `Learning Objectives`, body: `By the end of Lesson Five, you will be able to:

1. Define cognitive fluency and distinguish it from effortful thinking.
2. Explain the three stages every trained skill passes through, and identify which stage you are in.
3. Use the Automatic Fusion Trigger to initiate the Core Loop instinctively.
4. Recognize the practical signs that NeuralFusion is becoming automatic in daily life.
5. Commit to a lifetime maintenance protocol for the skill.

WHY THIS LESSON MATTERS

Every lesson so far has required deliberate effort: naming a mode, asking an activation question, running the Synthesis Framework step by step, applying a Stabilizer under pressure. This is appropriate for early training, but it is not the end state. Lesson Five completes the arc by training NeuralFusion to operate without conscious effort, the same way an experienced driver no longer thinks through each step of using a clutch.` },
        { title: `Cognitive Principles & Cognitive Fluency`, body: `PRINCIPLE 1: ELITE PERFORMANCE IS INTEGRATED, NOT EFFORTFUL

High performers across disciplines are rarely distinguished by thinking harder than others in the moment of performance. They are distinguished by thinking in a more integrated way, built through extensive prior deliberate practice.

PRINCIPLE 2: MASTERY IS EFFORT DISAPPEARING, NOT EFFORT INCREASING

A common misconception is that mastery means working harder at a skill indefinitely. In NeuralFusion, mastery is marked by the opposite: the loop that once took ten minutes of deliberate writing now runs in seconds, unnoticed.

COGNITIVE FLUENCY has three defining qualities: fast (the Core Loop completes in seconds), stable (clarity holds under pressure without conscious stabilization steps), and adaptive (the loop applies itself automatically to whatever is in front of you).` },
        { title: `From Skill to Instinct`, body: `Every trainable skill, physical or cognitive, passes through the same three stages:

STAGE 1, CONSCIOUS CONTROL: Slow and effortful. Every step of the Core Loop must be deliberately walked through, usually in writing.

STAGE 2, STRUCTURED PRACTICE: Consistent and deliberate. The steps are familiar but still require attention to execute correctly.

STAGE 3, AUTOMATIC EXECUTION: Fast and natural. The Core Loop runs without conscious step-by-step effort.

Lessons One through Four operate primarily in Stages One and Two. Lesson Five initiates Stage Three.` },
        { title: `The Automatic Fusion Trigger`, body: `NeuralFusion automation begins with a single internal cue: the word "Fuse."

This single word, used consistently, signals the brain to run the full loop without conscious step-by-step direction:

1. Decompose the situation automatically.
2. Activate the relevant modes.
3. Synthesize rapidly.
4. Stabilize instantly.

With repetition, this becomes reflexive, the same way a practiced athlete no longer consciously thinks through the individual components of a well-trained movement.` },
        { title: `Living NeuralFusion: Daily Integration`, body: `As automatic integration develops, it shows up as specific, observable changes in daily life rather than as an abstract feeling of "mastery":

· Faster decisions, without a corresponding drop in decision quality.
· Reduced overthinking, particularly on familiar categories of decision.
· Calm confidence that does not depend on external validation.
· Clearer prioritization, especially under competing demands.

The shift in identity is simple but significant: you stop managing your thoughts, and start leading them.

EXAMPLE: An experienced founder is asked a difficult question in an investor meeting with no time to prepare. The word "Fuse" runs silently, and a clear, integrated answer arrives in seconds, the same process from Lesson One, now compressed and unconscious.` },
        { title: `Guided Practice: Fluency Installation`, body: `EXERCISE: ONE-WORD FUSION (6 MINUTES)

1. Sit calmly for a moment.
2. Think of a current, real situation you are facing.
3. Say internally, "Fuse."
4. Allow the mind to organize itself without forcing a specific structure.
5. Notice the clarity that emerges, without straining for it.

EXPERT TIP: Repeat this exercise daily. The word itself is not magic; it works because of the extensive practice from Lessons One through Four that it now triggers automatically.` },
        { title: `Signs of Completion, Mistakes & Success Indicators`, body: `SIGNS OF COMPLETION

· You pause naturally before reacting, without consciously deciding to pause.
· Decisions feel settled rather than merely made.
· Mental noise reduces on its own, without needing to run a formal exercise.
· Confidence feels quiet rather than loud: certain without needing to be forceful.

COMMON MISTAKES

· Expecting fluency to arrive without having genuinely practiced Lessons One through Four.
· Treating the word "Fuse" as a standalone technique rather than a trigger built on prior training.
· Abandoning daily practice once fluency begins to appear, causing the skill to fade.

SUCCESS INDICATORS

· You can run a compressed version of the Core Loop in under a minute on a real decision.
· The word "Fuse" reliably produces a shift toward clarity when used.` },
        { title: `Final Insight & Lifetime Protocol`, body: `FINAL INSIGHT: You do not control the mind by force; you train it by structure. NeuralFusion is now part of you.

END-OF-LESSON RECAP

· Cognitive fluency is fast, stable, and adaptive thinking that requires no deliberate effort.
· Every skill passes through Conscious Control, Structured Practice, and Automatic Execution.
· The word "Fuse" is the trigger that activates the full Core Loop automatically, once trained.
· Daily integration shows up as faster decisions, reduced overthinking, calm confidence, and clearer priorities.

FINAL ASSIGNMENT: LIFETIME PROTOCOL

1. Use NeuralFusion daily, through the automatic trigger and the underlying loop it activates.
2. Teach it through behavior, not words; let others notice the change rather than announcing it.
3. Return to conscious structure whenever clarity fades, rather than assuming fluency is permanent.

This completes the core system of NeuralFusion Level One. "You do not control the mind by force; you train it by structure."` }
      ]},
      6: { pages: [
        { title: `Glossary, Part 1`, body: `NEURALFUSION: The overall trainable cognitive skill system that coordinates the Four Thinking Modes into one controlled process.

COGNITIVE FRAGMENTATION: The default, untrained state of thinking in disconnected pieces (logic without intuition, emotion without reflection) rather than as one coordinated process.

THE FOUR BRAINS: Analytical, Intuitive, Associative, and Reflective, the four natural modes of thought that NeuralFusion trains you to activate and coordinate deliberately.

ANALYTICAL BRAIN: Governs logic, structure, and facts. Best used for decisions, planning, and problem breakdown.

INTUITIVE BRAIN: Governs gut feeling, insight, and pattern recognition. Best used for fast judgment and direction.

ASSOCIATIVE BRAIN: Governs creativity, connection, and idea generation. Best used for expansion and new options.

REFLECTIVE BRAIN: Governs self-awareness, evaluation, and meaning. Best used for learning and long-term perspective.

MODE ACTIVATION SIGNAL: A short internal question used to deliberately switch into a specific mode.` },
        { title: `Glossary, Part 2`, body: `THE CORE LOOP: The five-stage process, Decompose, Sense, Expand, Reflect, Fuse, that structures every application of NeuralFusion.

SYNTHESIS: Combining the outputs of all four thinking modes into one unified insight. Integration, not compromise.

THE SYNTHESIS FRAMEWORK: The four-step method for synthesis, Extract, Align, Compress, Decide.

STABILIZATION: Locking in a fused conclusion and reducing mental noise, especially under pressure.

THE COMMITMENT LOCK: The discipline of stopping re-analysis once synthesis is complete, converting a decision into stable action.

COGNITIVE ANCHOR: A short internal statement used to lock in synthesis and prevent re-fragmentation under pressure.

TEMPORAL COMPRESSION: A stabilizer that narrows focus to what matters in the next short window of time.

MODE CONTAINMENT: A stabilizer that reduces the influence of an overactive mode without eliminating it.

MENTAL RELAPSE: The return of fragmented thinking after a decision has already been stabilized.

COGNITIVE FLUENCY: The advanced state in which the Core Loop runs quickly, stably, and adaptively without deliberate effort.

THE AUTOMATIC FUSION TRIGGER: The single-word cue ("Fuse") used to activate the full Core Loop automatically, once trained.

MENTAL LEADERSHIP: The core identity shift NeuralFusion aims to produce, from being carried by one's thoughts to consciously directing them.` },
        { title: `Quick-Reference: The Core Loop & Synthesis Framework`, body: `THE CORE LOOP

1. Decompose: break it into parts.
2. Sense: notice intuitive impressions and patterns.
3. Expand: explore alternatives and connect perspectives.
4. Reflect: examine assumptions and evaluate your reasoning.
5. Fuse: combine the outputs into one conclusion and hold it steady.

THE SYNTHESIS FRAMEWORK

1. Extract: strongest output from each mode.
2. Align: check overlaps and contradictions.
3. Compress: reduce to one core insight.
4. Decide: commit to a single direction.

THE THREE STABILIZERS

· Cognitive Anchor: a short statement that locks synthesis in place.
· Temporal Compression: "What matters in the next 10 minutes?"
· Mode Containment: identify, reduce influence, return authority to synthesis.

THE EMERGENCY RESET

1. Pause. 2. Name the mode you are stuck in. 3. Switch to Reflective. 4. Ask: "What is one thing I can control right now?"` },
        { title: `Progress Tracker & Practice Schedule`, body: `Use this tracker to record your completion of each lesson's core components: Guided Practice completed, Assignment completed, date, and a personal confidence rating from 1 to 5.

· Lesson 1, Foundation of Integrated Thinking
· Lesson 2, Mode Activation & Mental Control
· Lesson 3, Synthesis & Decision Mastery
· Lesson 4, Stabilization Under Pressure
· Lesson 5, Automatic Integration & Cognitive Fluency

SUGGESTED SELF-PACED PRACTICE SCHEDULE (INDIVIDUAL PROGRAMME)

The individual programme has five instructional lessons, taken at your own pace. The facilitated institutional programme runs on its own seven-week timetable and is separate from this schedule.

LESSON ONE: Daily mode-naming practice. Complete the First Guided Practice and 24-hour assignment.

LESSON TWO: Daily Switching Drill or a single deliberate mode switch. Rehearse the Emergency Reset once per day.

LESSON THREE: Apply the Full NeuralFusion Cycle to one real decision. Practice the Commitment Lock on smaller daily decisions.

LESSON FOUR: Run the Pressure Simulation on a past event. Apply at least one Stabilizer to a real pressure moment.

LESSON FIVE: Begin using the Automatic Fusion Trigger daily. Shift from written exercises to in-the-moment application.

This schedule is a starting structure, not a fixed rule. If a lesson has not yet produced its Success Indicators, it is more effective to repeat that lesson's practice than to advance.` },
        { title: `Decision Journal & Reflection Journal Templates`, body: `DECISION JOURNAL TEMPLATE

Use this each time you apply the Full NeuralFusion Cycle or the Synthesis Framework to a real decision.

· Date
· The Decision (one sentence)
· Analytical Output: facts and constraints
· Intuitive Output: strongest gut signal
· Associative Output: best idea or option
· Reflective Output: lesson or value at stake
· Common Theme
· Final Decision Sentence
· Commitment Lock Applied? Yes / Not yet
· Outcome (add later)

REFLECTION JOURNAL TEMPLATE

Use one entry per lesson, or more frequently if useful.

· Lesson / Date
· What I noticed about my thinking today
· Which mode I relied on most
· Which mode I underused
· One moment I would handle differently now
· What I want to practice next

Short, honest entries written consistently are more valuable than long, polished entries written occasionally. The Reflection Journal is a training log, not a performance.` },
        { title: `Cognitive Performance Scorecard`, body: `Use this scorecard monthly to track your own sense of progress across the five core NeuralFusion capacities. Rate each from 1 (Rarely) to 5 (Consistently). This is a self-assessment tool for personal tracking, not a diagnostic or clinical instrument.

· I can name my current mode on request.
· I can switch deliberately into a specific mode using an activation signal.
· I can complete a full synthesis and produce a one-sentence decision.
· I can apply at least one Stabilizer during a real pressure moment.
· I notice NeuralFusion operating automatically, without deliberate effort.

This scorecard measures your own subjective sense of skill, consistent with how NeuralFusion is designed to be practiced. It is not a psychological assessment and does not diagnose any condition.` },
        { title: `Mastery Checklist: Level One`, body: `Complete this checklist honestly before considering Level One finished. Every item should reflect something you have actually done, not something you understand conceptually.

· I completed all five lessons in order, including every guided practice.
· I can name the Four Thinking Modes and describe the risk of overusing each.
· I can state the five stages of the Core Loop from memory.
· I can state the four steps of the Synthesis Framework from memory.
· I have applied the Commitment Lock to a real decision.
· I can name the three Stabilizers and have used at least one under real pressure.
· I have used the Automatic Fusion Trigger ("Fuse") in a real, unplanned situation.
· I have completed at least one full Decision Journal entry.
· I have completed at least three Reflection Journal entries.
· I can explain, in my own words, why NeuralFusion is described as a trainable skill rather than a personality trait.` },
        { title: `Final Level One Assessment`, body: `This assessment is self-graded and reflective by design: NeuralFusion measures applied skill, not memorized theory.

PART A: CONCEPTUAL UNDERSTANDING
1. In your own words, define cognitive fragmentation and explain how NeuralFusion addresses it.
2. Name the Four Thinking Modes and describe one overuse risk for each.
3. Explain the difference between synthesis and compromise.
4. Explain the difference between stabilization and suppression.
5. Define cognitive fluency and describe what it feels like in practice.

PART B: APPLIED SKILL
1. Walk through a real decision using the full Synthesis Framework, and record the resulting one-sentence decision.
2. Describe a real instance where you used a Stabilizer under genuine pressure, and what happened.
3. Describe a real instance where the Automatic Fusion Trigger produced clarity without deliberate step-by-step effort.

PART C: SELF-EVALUATION
1. Which lesson required the most repetition for you, and why?
2. Which Success Indicators do you meet most confidently? Least confidently?
3. What is your personal plan for continuing to practice NeuralFusion after completing this curriculum?

There is no passing score. Completion of this assessment in full, honest written form is what qualifies you to proceed toward certification.` },
        { title: `Certification, Daily Practice & FAQ`, body: `LEVEL ONE CERTIFICATION REQUIREMENTS

1. Completion of all five lessons, including every guided practice and assignment.
2. A fully completed Mastery Checklist.
3. A fully completed Final Level One Assessment, in writing.
4. At least five completed Decision Journal entries, drawn from real decisions.
5. At least one documented, real-world application of a Stabilizer under genuine pressure.

RECOMMENDED DAILY PRACTICE ROUTINE

· Morning (2–3 min): One deliberate pass through the Core Loop on the day's first meaningful decision.
· Midday (1 min): A single mode check; pause and name whatever mode is currently active.
· As needed: Use the Automatic Fusion Trigger ("Fuse") whenever a decision or reaction arises.
· Under pressure: Apply a Stabilizer as the situation requires.
· Evening (3–5 min): One Reflection Journal entry, focused on what was noticed rather than what was achieved.

IS NEURALFUSION A FORM OF THERAPY?
No. NeuralFusion is a cognitive skill training system. It is not a medical, psychological, psychiatric, or therapeutic treatment, and it does not replace professional care. If you are working through a mental health concern, please consult a licensed professional.

HOW LONG DOES LEVEL ONE TAKE?
Most learners take four to six weeks working through the lessons at the suggested pace. The timeline matters far less than whether each lesson's Success Indicators have genuinely been met before moving on.` }
      ]},
    };

    // ── Supabase Helpers ──────────────────────────────────────────────
    const getProfile = async (id) => { try { const {data} = await sb.from('profiles').select('*').eq('id',id).maybeSingle(); return data; } catch(_){ return null; } };

    // ── My decisions Helpers ──────────────────────────────────────────
    // Backs the Decision Room / My decisions (persisted Integration
    // Protocol sessions). Table: decision_sessions, RLS-scoped to owner.
    const saveDecisionSession = async (userId, payload) => {
      try {
        const { data, error } = await sb.from('decision_sessions').insert({ user_id: userId, ...payload }).select().single();
        if (error) throw error;
        nfjInvalidate('dec:');
        return data;
      } catch (e) { console.error('[DECISION SAVE ERROR]', e); return null; }
    };
    const listDecisionSessions = async (userId) => {
      try {
        const { data, error } = await sb.from('decision_sessions').select('*').eq('user_id', userId).order('created_at', { ascending: false });
        if (error) throw error;
        return data || [];
      } catch (e) { console.error('[DECISION LIST ERROR]', e); return []; }
    };
    const updateDecisionSession = async (id, patch) => {
      try {
        const { data, error } = await sb.from('decision_sessions').update(patch).eq('id', id).select().single();
        if (error) throw error;
        nfjInvalidate('dec:');
        return data;
      } catch (e) { console.error('[DECISION UPDATE ERROR]', e); return null; }
    };

    // ── CFI-2.0 persistence: table cfi2_results (see cfi2_results.sql). The old cfi_results table is never read or written. ──
    // Every call checks .error explicitly: supabase-js does NOT throw on a failed query, it resolves with { data, error }.

    // This user's prior completed attempts (most recent first), so a new submission can be numbered correctly.
    // Per-user numbering only, never global, never reset by logout/refresh/new session.
    const getPriorCFIResults = async (id) => {
      const { data, error } = await sb.from('cfi2_results').select('*')
        .eq('user_id', id).eq('status', 'completed')
        .order('created_at', { ascending: false });
      if (error) { console.error('[CFI SAVE ERROR] loading prior results failed:', error); return []; }
      return data || [];
    };

    // saveCFIResult finalizes a completed assessment. If a draftId (an existing in_progress row created via
    // saveCFIProgress) is passed, it updates that row in place instead of inserting a new one, so a single attempt
    // never produces two rows. `consent` is the person's opt-in for research use (default false; the row stays linked to user_id).
    const saveCFIResultCore = async (id, r, a, draftId, consent) => {
      const check = validateCFISubmission(a);
      if (!check.valid || !r || !r.scores) {
        const msg = 'CFI submission failed validation: ' + check.errors.join('; ');
        console.error('[CFI SAVE ERROR]', msg);
        return { data: null, error: { message: msg } };
      }
      const prior = await getPriorCFIResults(id);
      const payload = {
        user_id: id, instrument_version: CFI_VERSION, status: 'completed', answers: a,
        analytical: r.scores.A, intuitive: r.scores.I, associative: r.scores.S, reflective: r.scores.R, coordination: r.scores.C,
        flags: r.flags || null,
        assessment_number: prior.length + 1,
        consent_research: !!consent,
        completed_at: new Date().toISOString(),
      };
      if (draftId) {
        const { data, error } = await sb.from('cfi2_results').update(payload).eq('id', draftId).eq('user_id', id).select('id');
        if (error) {
          console.error('[CFI SAVE ERROR] update by draftId failed, falling back to insert:', error);
        } else if (data && data.length > 0) {
          return { data, error: null };
        } else {
          console.warn('[CFI SAVE WARNING] update matched 0 rows for draftId', draftId, '- falling back to insert. This usually means an RLS policy blocked it or the row does not exist.');
        }
        // Fall back to a fresh insert so the result is never silently lost.
      }
      const res = await sb.from('cfi2_results').insert(payload).select('id');
      if (res.error) console.error('[CFI SAVE ERROR] insert failed:', res.error);
      return res;
    };
    // Wrapper: persistence is unchanged; afterwards, if the participant started from a team link,
    // the saved result is LINKED (not copied) to their team server-side.
    const saveCFIResult = async (id, r, a, draftId, consent) => {
      const out = await saveCFIResultCore(id, r, a, draftId, consent);
      try { if (!out.error && window.NF_ORG) await window.NF_ORG.afterCfiSaved(out.data && out.data[0] && out.data[0].id); } catch (e) { console.error('[ORG LINK ERROR]', e); }
      return out;
    };
    // Looks up a signed-in user's in-progress attempt, if one exists, so an interrupted assessment
    // (refresh, lost connection, returning later) can resume instead of starting over.
    const getInProgressCFI = async (id) => {
      const { data, error } = await sb.from('cfi2_results').select('*').eq('user_id', id).eq('status', 'in_progress').order('created_at', { ascending: false }).limit(1);
      if (error) { console.error('[CFI SAVE ERROR] loading in-progress attempt failed:', error); return null; }
      return data && data[0] ? data[0] : null;
    };
    // Persists in-progress answers as the user goes. First call creates the draft row (status: in_progress);
    // subsequent calls update that same row by id, so changing an answer never creates a duplicate.
    const saveCFIProgress = async (id, answers, draftId, consent) => {
      if (draftId) {
        const { data, error } = await sb.from('cfi2_results').update({ answers, status: 'in_progress', consent_research: !!consent }).eq('id', draftId).eq('user_id', id).select('id');
        if (error) { console.error('[CFI SAVE ERROR] progress update failed:', error); return draftId; }
        if (!data || data.length === 0) {
          console.warn('[CFI SAVE WARNING] progress update matched 0 rows for draftId', draftId, '- treating draft as lost and starting a new one.');
        } else {
          return draftId;
        }
      }
      const { data, error } = await sb.from('cfi2_results').insert({ user_id: id, answers, status: 'in_progress', consent_research: !!consent }).select('id').maybeSingle();
      if (error) { console.error('[CFI SAVE ERROR] progress insert failed:', error); return draftId || null; }
      return data?.id || null;
    };
    // ── Anonymous-first CFI ───────────────────────────────────────────────────────────────
    // A visitor can take the CFI with no account. The server function cfi_anon_submit stores the completed
    // assessment. This device keeps only the assessment id and a secret claim token (never an email address).
    // After the visitor verifies an email through a magic link, cfi_anon_claim moves it into their account.
    const nfAnon = (() => {
      const K = 'nf_cfi_anon_v1', D = 'nf_cfi_anon_draft_v1';
      const rd = (k) => { try { return JSON.parse(window.localStorage.getItem(k) || 'null'); } catch (_) { return null; } };
      const wr = (k, v) => { try { window.localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
      const rm = (k) => { try { window.localStorage.removeItem(k); } catch (_) {} };
      const uuid = () => (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID()
        : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = window.crypto.getRandomValues(new Uint8Array(1))[0] & 15; return (c === 'x' ? r : (r & 3) | 8).toString(16); });
      let submitting = null, claiming = null;
      return {
        newId: uuid,
        // Organisation assessments keep their existing sign-in requirement (a team link sets this flag).
        orgRequiresAuth() { try { return !!window.sessionStorage.getItem('nf_org_assess'); } catch (_) { return false; } },
        stored() { return rd(K); },
        readDraft() { return rd(D); },
        writeDraft(answers, cid) { wr(D, { cid: cid, answers: answers, t: Date.now() }); },
        clearDraft() { rm(D); },
        // Stores a finished assessment on the server (idempotent per cid, so a double click never makes two rows).
        submitAndStore(result, answers, cid) {
          if (submitting) return submitting;
          submitting = (async () => {
            try {
              const { data, error } = await sb.rpc('cfi_anon_submit', { p_client_id: cid, p_version: CFI_VERSION, p_answers: answers, p_scores: result.scores, p_flags: result.flags || null });
              if (error || !data || !data.ok) return { ok: false, error: (error && error.message) || (data && data.error) || 'failed' };
              if (data.claim_token) wr(K, { id: data.id, token: data.claim_token, expires_at: data.expires_at, t: Date.now() });
              else { const cur = rd(K); if (!cur || cur.id !== data.id) return { ok: false, error: 'no_token' }; }
              rm(D);
              return { ok: true, id: data.id };
            } catch (e) { return { ok: false, error: String(e && e.message || e) }; }
            finally { submitting = null; }
          })();
          return submitting;
        },
        // Reloads this device's saved anonymous result (needs id AND secret token, so nobody can read someone else's).
        async load() {
          const s = rd(K); if (!s || !s.id || !s.token) return null;
          try {
            const { data, error } = await sb.rpc('cfi_anon_get', { p_id: s.id, p_token: s.token });
            if (error) return null;
            if (!data || !data.ok) { rm(K); return null; }
            if (data.claimed) rm(K);
            return data;
          } catch (_) { return null; }
        },
        // Sends the passwordless sign-in link. The email is NOT linked to the assessment here: ownership is only
        // transferred after the link is opened and the address is verified (see claim()).
        async sendLink(email) {
          const e = String(email || '').trim().toLowerCase();
          if (e.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(e)) return { ok: false, error: 'invalid_email' };
          try {
            const { error } = await sb.auth.signInWithOtp({ email: e, options: { emailRedirectTo: window.location.origin + '/', shouldCreateUser: true } });
            return error ? { ok: false, error: error.message } : { ok: true };
          } catch (x) { return { ok: false, error: String(x && x.message || x) }; }
        },
        // Called after sign-in. Safe to call any number of times: the server refuses replays and expired tokens.
        claim() {
          if (claiming) return claiming;
          claiming = (async () => {
            const s = rd(K); if (!s || !s.token) return { ok: false, none: true };
            await new Promise((r) => setTimeout(r, 0));
            try {
              const { data, error } = await sb.rpc('cfi_anon_claim', { p_id: s.id, p_token: s.token });
              if (error) return { ok: false, error: error.message, retry: true };
              if (data && data.ok) { rm(K); return { ok: true, resultId: data.result_id, already: !!data.already_claimed }; }
              const code = data && data.error;
              if (code === 'invalid_token' || code === 'expired') { rm(K); return { ok: false, error: code }; }
              return { ok: false, error: code || 'failed', retry: true };
            } catch (e) { return { ok: false, error: String(e && e.message || e), retry: true }; }
            finally { claiming = null; }
          })();
          return claiming;
        },
      };
    })();
    const upsertLessonProgress = async (id, lid, p) => await sb.from('lesson_progress').upsert({user_id:id, lesson_id:lid, progress:p, completed:p===100},{onConflict:'user_id,lesson_id'});
    const loadLessonProgress = async (id) => {
      const {data} = await sb.from('lesson_progress').select('lesson_id,progress').eq('user_id',id);
      const map = {}; (data||[]).forEach(r=>{map[r.lesson_id]=r.progress;}); return map;
    };
    // Platform settings helpers
    const getPlatformSetting = async (key) => {
      try { const {data} = await sb.from('platform_settings').select('value,text_value').eq('key',key).maybeSingle(); return data?.text_value ?? data?.value ?? null; } catch(_){ return null; }
    };
    // Both writers return { ok, error } so callers can surface failures.
    const setPlatformSetting = async (key, value) => {
      try {
        const { error } = await sb.from('platform_settings').upsert({key, value},{onConflict:'key'});
        if (error) { console.error('[platform_settings write]', key, error); return { ok:false, error }; }
        return { ok:true };
      } catch(e){ console.error('[platform_settings write]', key, e); return { ok:false, error:e }; }
    };
    const setTextSetting = async (key, text_value) => {
      try {
        const { error } = await sb.from('platform_settings').upsert({key, text_value},{onConflict:'key'});
        if (error) { console.error('[platform_settings write]', key, error); return { ok:false, error }; }
        return { ok:true };
      } catch(e){ console.error('[platform_settings write]', key, e); return { ok:false, error:e }; }
    };

    // ── NEURAL VISUAL ─────────────────────────────────────────────────

    // ── SCAN LINE EFFECT ──────────────────────────────────────────────
    function ScanLine() {
      return (
        React.createElement("div", {style: { position:'absolute', inset:0, overflow:'hidden', pointerEvents:'none', borderRadius:'inherit' }}, React.createElement("div", {style: {
            position:'absolute', left:0, right:0, height:1,
            background:'linear-gradient(90deg, transparent, rgba(232,185,49,0.3), transparent)',
            animation:'scanH 4s ease-in-out infinite',
          }}))
      );
    }

    // ── BRAIN MODE CARD ───────────────────────────────────────────────

    // ── PROGRESS RING ─────────────────────────────────────────────────

    // ── AUTH MODAL ────────────────────────────────────────────────────
    function AuthModal({ onClose, onSuccess, initialTab = 'login' }) {
      const [tab, setTab] = useState(initialTab);
      const [email, setEmail] = useState('');
      const [password, setPassword] = useState('');
      const [confirmPassword, setConfirmPassword] = useState('');
      const [name, setName] = useState('');
      const [loading, setLoading] = useState(false);
      const [msg, setMsg] = useState({ text:'', type:'' });

      // Sync if parent changes initialTab (e.g. PASSWORD_RECOVERY fires after mount)
      useEffect(() => { setTab(initialTab); }, [initialTab]);

      const handleLogin = async () => {
        if (!email || !password) { setMsg({text:'Email and password required.',type:'error'}); return; }
        setLoading(true); setMsg({text:'',type:''});
        const { error } = await sb.auth.signInWithPassword({ email, password });
        setLoading(false);
        if (error) setMsg({text:error.message,type:'error'});
        else { onSuccess(); onClose(); }
      };

      const handleSignup = async () => {
        if (!email||!password||!name) { setMsg({text:'All fields required.',type:'error'}); return; }
        if (password.length < 8) { setMsg({text:'Password must be at least 8 characters.',type:'error'}); return; }
        if (confirmPassword && password !== confirmPassword) { setMsg({text:'Passwords do not match.',type:'error'}); return; }
        setLoading(true); setMsg({text:'',type:''});
        try {
          const { data, error } = await sb.auth.signUp({
            email: email.trim().toLowerCase(),
            password,
            options:{ data:{ full_name: name.trim() } }
          });
          if (error) {
            setLoading(false);
            setMsg({text: error.message, type:'error'});
            return;
          }

          nfEvent('signup', {}); // product_events needs a session; signup dates are also derived from auth.users in the metrics view
          // If email confirmation is required, identities will be empty or session null
          const needsConfirm = !data.session || data.user?.identities?.length === 0;
          if (needsConfirm) {
            setLoading(false);
            setMsg({text:'Account created. Check your inbox for a confirmation link.', type:'success'});
            return;
          }

          // Email confirmation disabled; user is already signed in via onAuthStateChange
          // Just upsert the profile as a safety net
          const uid = data.user?.id;
          if (uid) {
            await sb.from('profiles')
              .upsert({ id: uid, full_name: name.trim() }, { onConflict: 'id' });
          }

          setLoading(false);
          onSuccess();
          onClose();
        } catch(err) {
          setLoading(false);
          setMsg({text: err.message || 'Something went wrong. Please try again.', type:'error'});
        }
      };

      const handleForgotPassword = async () => {
        if (!email) { setMsg({text:'Please enter your email address.',type:'error'}); return; }
        setLoading(true); setMsg({text:'',type:''});
        const { error } = await sb.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
          redirectTo: window.location.href,
        });
        setLoading(false);
        if (error) setMsg({text:error.message,type:'error'});
        else setMsg({text:'Reset link sent. Check your inbox.', type:'success'});
      };

      const handleUpdatePassword = async () => {
        if (!password) { setMsg({text:'Please enter a new password.',type:'error'}); return; }
        if (password.length < 8) { setMsg({text:'Password must be at least 8 characters.',type:'error'}); return; }
        if (password !== confirmPassword) { setMsg({text:'Passwords do not match.',type:'error'}); return; }
        setLoading(true); setMsg({text:'',type:''});
        const { error } = await sb.auth.updateUser({ password });
        setLoading(false);
        if (error) setMsg({text:error.message,type:'error'});
        else {
          setMsg({text:'Password updated. You are now signed in.', type:'success'});
          setTimeout(()=>{ onSuccess(); onClose(); }, 1500);
        }
      };

      const tabMeta = {
        login:           { title:'Sign in',      sub:'Welcome back.' },
        signup:          { title:'Create account',       sub:'Start learning to think better.' },
        'forgot-password':{ title:'Reset password',          sub:"We'll send a reset link to your inbox." },
        'update-password':{ title:'New password',        sub:'Choose a strong password (8+ characters).' },
      };

      const { title, sub } = tabMeta[tab] || tabMeta.login;

      return (
        React.createElement("div", {style: {
          position:'fixed', inset:0, background:'rgba(5,12,26,0.95)', zIndex:1000,
          display:'flex', alignItems:'center', justifyContent:'center', padding:20,
          backdropFilter:'blur(8px)',
        }}, React.createElement("div", {className: "card fade-up", style: { maxWidth:420, width:'100%', padding:'36px 32px', position:'relative' }}, React.createElement("button", {onClick: onClose, style: { position:'absolute', top:16, right:16, background:'none', border:'none', color:C.muted, fontSize:14, cursor:'pointer', lineHeight:1 }}, '×'), React.createElement("div", {style: { ...mono, fontSize:11, letterSpacing:1, color:C.cyan, marginBottom:20 }}, 'Authentication'), React.createElement("div", {style: { ...syne, fontSize:15, fontWeight:800, color:C.text, marginBottom:6, overflowWrap:'break-word', minWidth:0}}, title), React.createElement("div", {style: { fontSize:13, color:C.muted, marginBottom:28 }}, sub), (tab==='login'||tab==='signup') && (
              React.createElement("div", {style: { display:'flex', gap:2, marginBottom:24, background:C.deep, padding:4, borderRadius:2 }}, ['login','signup'].map(t=>(
                  React.createElement("button", {key: t, onClick: ()=>{ setTab(t); setMsg({text:'',type:''}); }, style: {
                    flex:1, padding:'10px', background:tab===t?C.cyan:'transparent',
                    color:tab===t?C.void:C.muted, ...syne, fontSize:11, fontWeight:700,
                    letterSpacing:1, borderRadius:2, border:'none', cursor:'pointer', overflowWrap:'break-word', minWidth:0}}, t==='login'?'Sign in':'Register')
                )))
            ), tab==='login' && (React.createElement(React.Fragment, null, React.createElement("div", {style: { marginBottom:14 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Email'), React.createElement("input", {type: "email", value: email, onChange: e=>setEmail(e.target.value), placeholder: "you@example.com"})), React.createElement("div", {style: { marginBottom:8 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Password'), React.createElement("input", {type: "password", value: password, onChange: e=>setPassword(e.target.value), placeholder: "••••••••", onKeyDown: e=>e.key==='Enter'&&handleLogin()})), React.createElement("div", {style: { textAlign:'right', marginBottom:20 }}, React.createElement("button", {onClick: ()=>{ setTab('forgot-password'); setMsg({text:'',type:''}); }, style: {
                  background:'none', border:'none', ...mono, fontSize:9, letterSpacing:1,
                  color:C.muted, cursor:'pointer', textDecoration:'underline',
                }}, 'Forgot password?')))), tab==='signup' && (React.createElement(React.Fragment, null, React.createElement("div", {style: { marginBottom:14 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Full name'), React.createElement("input", {value: name, onChange: e=>setName(e.target.value), placeholder: "Your name"})), React.createElement("div", {style: { marginBottom:14 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Email'), React.createElement("input", {type: "email", value: email, onChange: e=>setEmail(e.target.value), placeholder: "you@example.com"})), React.createElement("div", {style: { marginBottom:14 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Password'), React.createElement("input", {type: "password", value: password, onChange: e=>setPassword(e.target.value), placeholder: "••••••••"})), React.createElement("div", {style: { marginBottom:24 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Confirm password'), React.createElement("input", {type: "password", value: confirmPassword, onChange: e=>setConfirmPassword(e.target.value), placeholder: "••••••••", onKeyDown: e=>e.key==='Enter'&&handleSignup()})))), tab==='forgot-password' && (React.createElement(React.Fragment, null, React.createElement("div", {style: { marginBottom:24 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Email'), React.createElement("input", {type: "email", value: email, onChange: e=>setEmail(e.target.value), placeholder: "you@example.com", onKeyDown: e=>e.key==='Enter'&&handleForgotPassword()})))), tab==='update-password' && (React.createElement(React.Fragment, null, React.createElement("div", {style: { marginBottom:14 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'New password'), React.createElement("input", {type: "password", value: password, onChange: e=>setPassword(e.target.value), placeholder: "••••••••"})), React.createElement("div", {style: { marginBottom:24 }}, React.createElement("div", {style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted, marginBottom:8 }}, 'Confirm password'), React.createElement("input", {type: "password", value: confirmPassword, onChange: e=>setConfirmPassword(e.target.value), placeholder: "••••••••", onKeyDown: e=>e.key==='Enter'&&handleUpdatePassword()})))), msg.text && (
              React.createElement("div", {style: { marginBottom:20, padding:'12px 16px', background:msg.type==='error'?'rgba(248,113,113,0.1)':'rgba(128,203,196,0.1)',
                border:`1px solid ${msg.type==='error'?'#F8717144':'#7AAFCF44'}`, borderRadius:2,
                color:msg.type==='error'?'#F87171':'#FFD76A', fontSize:13 }}, msg.text)
            ), React.createElement("button", {className: "btn-primary", style: { width:'100%', fontSize:12, opacity:loading?0.6:1 }, disabled: loading, onClick: 
                tab==='login'            ? handleLogin :
                tab==='signup'           ? handleSignup :
                tab==='forgot-password'  ? handleForgotPassword :
                                           handleUpdatePassword
              }, loading ? 'Working...' : (
                tab==='login'            ? 'Sign in →' :
                tab==='signup'           ? 'Create account →' :
                tab==='forgot-password'  ? 'Send reset link →' :
                                           'Update password →'
              )), (tab==='forgot-password'||tab==='update-password') && (
              React.createElement("div", {style: { textAlign:'center', marginTop:16 }}, React.createElement("button", {onClick: ()=>{ setTab('login'); setMsg({text:'',type:''}); setPassword(''); setConfirmPassword(''); }, style: {
                  background:'none', border:'none', ...mono, fontSize:9, letterSpacing:1,
                  color:C.muted, cursor:'pointer', textDecoration:'underline',
                }}, '← Back to sign in'))
            )))
      );
    }

    // ── PUBLIC NAV (signed-out visitors) ──────────────────────────────
    // Same markup and classes as the static pages (nf-nav.css), so the SPA and the standalone pages look and behave
    // identically. Behaviour mirrors nf-nav.js: desktop = click-to-open dropdowns (one at a time);
    // mobile = full-screen overlay with three independent accordions. Groups come from NF_LINK_GROUPS.
    const NFX_MQ = '(max-width: 1023.98px)';
    // nf-nav.css treats pages without this class as "no JavaScript" and shows a plain list; the static pages get it from nf-nav.js.
    document.documentElement.classList.add('nfx-js');
    function nfxPlainClick(e) { return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || (e.button && e.button !== 0)); }
    function nfxSetInert(header, on) {
      let el = header;
      while (el && el !== document.body) {
        const parent = el.parentNode;
        Array.prototype.forEach.call(parent.children, (sib) => {
          if (sib === el || /^(SCRIPT|STYLE|LINK|NOSCRIPT|TEMPLATE)$/.test(sib.tagName)) return;
          if (on) { if (!sib.hasAttribute('inert')) { sib.setAttribute('inert', ''); sib.setAttribute('data-nfx-inert', '1'); } }
          else if (sib.getAttribute('data-nfx-inert')) { sib.removeAttribute('inert'); sib.removeAttribute('data-nfx-inert'); }
        });
        el = parent;
      }
    }
    function PublicNav({ view, setView, setShowAuth, authLoading }) {
      const h = React.createElement;
      const [isMobile, setIsMobile] = useState(() => !!(window.matchMedia && window.matchMedia(NFX_MQ).matches));
      const [menuOpen, setMenuOpen] = useState(false);
      const [openIds, setOpenIds] = useState([]);
      const headerRef = useRef(null), toggleRef = useRef(null), brandRef = useRef(null), navRef = useRef(null);
      const trigRefs = useRef({}), panelRefs = useRef({}), pendingFocus = useRef(null);
      const groups = NF_LINK_GROUPS.map(g => ({ id: g.title.toLowerCase(), label: g.title.charAt(0) + g.title.slice(1).toLowerCase(), items: g.items }));

      const closeMenu = (restoreFocus) => {
        setMenuOpen(false); setOpenIds([]);
        if (restoreFocus && toggleRef.current) toggleRef.current.focus();
      };
      const toggleGroup = (id) => setOpenIds(cur => cur.includes(id) ? cur.filter(x => x !== id) : (isMobile ? cur.concat(id) : [id]));
      const linksIn = (id) => Array.prototype.slice.call(panelRefs.current[id] ? panelRefs.current[id].querySelectorAll('a') : []);

      // viewport mode
      useEffect(() => {
        if (!window.matchMedia) return;
        const mq = window.matchMedia(NFX_MQ);
        const onChange = () => { setIsMobile(mq.matches); setMenuOpen(false); setOpenIds([]); };
        if (mq.addEventListener) mq.addEventListener('change', onChange); else mq.addListener(onChange);
        return () => { if (mq.removeEventListener) mq.removeEventListener('change', onChange); else mq.removeListener(onChange); };
      }, []);
      // Escape closes the menu (mobile) or the open dropdown (desktop)
      useEffect(() => {
        const onKey = (e) => {
          if (e.key !== 'Escape') return;
          if (menuOpen) { e.preventDefault(); closeMenu(true); return; }
          if (openIds.length) {
            const id = openIds[0], g = trigRefs.current[id] && trigRefs.current[id].closest('.nfx-group');
            const hadFocus = g && g.contains(document.activeElement);
            setOpenIds([]);
            if (hadFocus && trigRefs.current[id]) trigRefs.current[id].focus();
          }
        };
        document.addEventListener('keydown', onKey);
        return () => document.removeEventListener('keydown', onKey);
      }, [menuOpen, openIds]);
      // tap/click outside closes desktop dropdowns (pointerdown so iOS taps on blank areas count)
      useEffect(() => {
        if (isMobile || !openIds.length) return;
        const onDown = (e) => { if (headerRef.current && !headerRef.current.contains(e.target)) setOpenIds([]); };
        document.addEventListener('pointerdown', onDown);
        return () => document.removeEventListener('pointerdown', onDown);
      }, [isMobile, openIds]);
      // overlay open: lock background scroll, make the page behind inert, move focus inside
      useEffect(() => {
        if (!menuOpen) return;
        document.documentElement.classList.add('nfx-lock');
        if (headerRef.current) nfxSetInert(headerRef.current, true);
        const first = trigRefs.current[groups[0].id];
        if (first) first.focus();
        return () => { document.documentElement.classList.remove('nfx-lock'); if (headerRef.current) nfxSetInert(headerRef.current, false); };
      }, [menuOpen]);
      // keyboard open (ArrowDown/ArrowUp on a trigger): focus a link once the panel is visible
      useEffect(() => {
        const pf = pendingFocus.current;
        if (pf && openIds.includes(pf.id)) {
          pendingFocus.current = null;
          const items = linksIn(pf.id);
          if (items.length) (pf.which === 'last' ? items[items.length - 1] : items[0]).focus();
        }
      }, [openIds]);
      // keep desktop panels inside the viewport
      useEffect(() => {
        if (isMobile) return;
        Object.keys(panelRefs.current).forEach((id) => {
          const el = panelRefs.current[id];
          if (!el) return;
          el.style.left = '';
          if (openIds.includes(id)) {
            const over = el.getBoundingClientRect().right - (window.innerWidth - 12);
            if (over > 0) el.style.left = (-over) + 'px';
          }
        });
      }, [openIds, isMobile]);
      // back/forward cache: never restore with a panel open
      useEffect(() => {
        const onShow = (e) => { if (e.persisted) { setMenuOpen(false); setOpenIds([]); } };
        window.addEventListener('pageshow', onShow);
        return () => window.removeEventListener('pageshow', onShow);
      }, []);

      const trap = (e) => {
        if (e.key !== 'Tab' || !menuOpen) return;
        const list = [brandRef.current, toggleRef.current].concat(Array.prototype.slice.call(navRef.current.querySelectorAll('a[href], button:not([disabled])')))
          .filter(el => el && getComputedStyle(el).visibility !== 'hidden');
        if (!list.length) return;
        const first = list[0], last = list[list.length - 1], a = document.activeElement;
        if (e.shiftKey && (a === first || list.indexOf(a) === -1)) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (a === last || list.indexOf(a) === -1)) { e.preventDefault(); first.focus(); }
      };
      const trigKey = (e, id, idx) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          pendingFocus.current = { id, which: e.key === 'ArrowUp' ? 'last' : 'first' };
          if (openIds.includes(id)) { const items = linksIn(id); pendingFocus.current = null; if (items.length) (e.key === 'ArrowUp' ? items[items.length - 1] : items[0]).focus(); }
          else setOpenIds(cur => isMobile ? cur.concat(id) : [id]);
        } else if (!isMobile && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
          e.preventDefault();
          const next = groups[(idx + (e.key === 'ArrowRight' ? 1 : groups.length - 1)) % groups.length];
          if (openIds.includes(id)) setOpenIds([next.id]);
          if (trigRefs.current[next.id]) trigRefs.current[next.id].focus();
        }
      };
      const panelKey = (e, id) => {
        const items = linksIn(id), i = items.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); items[(i + 1) % items.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); items[(i - 1 + items.length) % items.length].focus(); }
        else if (e.key === 'Home') { e.preventDefault(); items[0].focus(); }
        else if (e.key === 'End') { e.preventDefault(); items[items.length - 1].focus(); }
      };
      const goCfi = (e) => { if (nfxPlainClick(e)) { e.preventDefault(); setView('cfi'); } closeMenu(false); };

      const logo = h('svg', { width: 18, height: 18, viewBox: '0 0 100 100', 'aria-hidden': 'true', focusable: 'false' },
        h('rect', { x: 13, y: 13, width: 14, height: 74, fill: 'currentColor' }),
        h('polygon', { points: '27,13 41,13 71,87 57,87', fill: 'currentColor' }),
        h('rect', { x: 57, y: 13, width: 14, height: 74, fill: 'currentColor' }),
        h('rect', { x: 57, y: 13, width: 30, height: 14, fill: 'currentColor' }),
        h('rect', { x: 57, y: 44, width: 24, height: 14, fill: 'currentColor' }));
      const chev = h('svg', { className: 'nfx-chev', viewBox: '0 0 12 12', 'aria-hidden': 'true', focusable: 'false' }, h('path', { d: 'M2.5 4.5 6 8l3.5-3.5' }));

      return h('header', { className: 'nfx-header nfx-fixed' + (menuOpen ? ' nfx-open' : ''), ref: headerRef, onKeyDown: trap },
        h('div', { className: 'nfx-bar' },
          h('a', { className: 'nfx-brand', href: '/', ref: brandRef, 'aria-label': 'NeuralFusion home', onClick: (e) => { if (nfxPlainClick(e)) { e.preventDefault(); setView('home'); } closeMenu(false); } }, logo, h('span', null, 'NeuralFusion')),
          h('button', { className: 'nfx-toggle', type: 'button', ref: toggleRef, 'aria-expanded': menuOpen ? 'true' : 'false', 'aria-controls': 'nfx-nav', 'aria-label': menuOpen ? 'Close menu' : 'Open menu', onClick: () => { if (menuOpen) closeMenu(true); else setMenuOpen(true); } },
            h('span', { className: 'nfx-bars', 'aria-hidden': 'true' })),
          h('nav', { className: 'nfx-nav', id: 'nfx-nav', 'aria-label': 'Primary', ref: navRef },
            h('ul', { className: 'nfx-groups' }, groups.map((g, idx) => {
              const open = openIds.includes(g.id);
              const hasCurrent = g.items.some(it => it.v && it.v === view);
              return h('li', {
                key: g.id, className: 'nfx-group' + (open ? ' is-open' : '') + (hasCurrent ? ' has-current' : ''),
                onBlur: (e) => { if (!isMobile && open && e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpenIds(cur => cur.filter(x => x !== g.id)); },
              },
                h('button', { className: 'nfx-trigger', type: 'button', id: 'nfx-t-' + g.id, 'aria-expanded': open ? 'true' : 'false', 'aria-controls': 'nfx-p-' + g.id, ref: (el) => { trigRefs.current[g.id] = el; }, onClick: () => toggleGroup(g.id), onKeyDown: (e) => trigKey(e, g.id, idx) }, g.label, chev),
                h('div', { className: 'nfx-panel', id: 'nfx-p-' + g.id, ref: (el) => { panelRefs.current[g.id] = el; }, onKeyDown: (e) => panelKey(e, g.id) },
                  h('ul', null, g.items.map(it => h('li', { key: it.label },
                    h('a', {
                      href: it.href || ('/?view=' + it.v),
                      'aria-current': (it.v && it.v === view) ? 'page' : undefined,
                      onClick: (e) => { if (it.v && nfxPlainClick(e)) { e.preventDefault(); setView(it.v); } closeMenu(false); },
                    }, it.label)))))
              );
            })),
            h('div', { className: 'nfx-actions' }, authLoading
              ? h('div', { className: 'nfx-spinner', 'aria-hidden': 'true' })
              : [
                  h('button', { key: 'si', type: 'button', className: 'nfx-signin', onClick: () => { closeMenu(false); setShowAuth(true); } }, 'Sign in'),
                  h('a', { key: 'cta', className: 'nfx-cta', href: '/?view=cfi', onClick: goCfi }, 'Get started'),
                ]))));
    }

    // Signed-in mobile menu: the public extras (About, Blog) collapse under one "More" section.
    function NFMoreSection({ items, delay }) {
      const [open, setOpen] = useState(false);
      return React.createElement("div", { style: { borderBottom: `1px solid ${C.border}`, animation: `fadeUp 0.3s ease ${delay}s both` } },
        React.createElement("button", { type: 'button', 'aria-expanded': open ? 'true' : 'false', 'aria-controls': 'nf-more-panel', onClick: () => setOpen(!open),
          style: { display: 'flex', alignItems: 'center', width: '100%', minHeight: 56, textAlign: 'left', background: 'none', border: 'none', padding: '18px 0', cursor: 'pointer' } },
          React.createElement("span", { style: { flex: 1, ...syne, fontSize: 14, fontWeight: 700, color: C.text } }, 'More'),
          React.createElement("svg", { viewBox: '0 0 12 12', width: 14, height: 14, 'aria-hidden': 'true', style: { fill: 'none', stroke: C.muted, strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', transition: 'transform 0.22s ease', transform: open ? 'rotate(180deg)' : 'none' } }, React.createElement("path", { d: 'M2.5 4.5 6 8l3.5-3.5' }))),
        React.createElement("div", { id: 'nf-more-panel', style: { display: 'grid', gridTemplateRows: open ? '1fr' : '0fr', visibility: open ? 'visible' : 'hidden', transition: 'grid-template-rows 0.28s ease' } },
          React.createElement("div", { style: { minHeight: 0, overflow: 'hidden' } }, items.map(it => React.createElement("a", { key: it.label, href: it.href, target: it.newTab ? '_blank' : undefined, rel: it.newTab ? 'noopener noreferrer' : undefined,
            style: { display: 'flex', alignItems: 'center', minHeight: 52, padding: '12px 0 12px 12px', textDecoration: 'none', ...syne, fontSize: 14, fontWeight: 700, color: C.muted } }, it.label, it.newTab ? React.createElement("span", { style: { ...mono, fontSize: 10, marginLeft: 8 } }, '\u2197') : null)))));
    }

    // ── NAVBAR ────────────────────────────────────────────────────────
    function Navbar({ view, setView, user, profile, setShowAuth, onSignOut, authLoading , hasOrg }) {
      const [menuOpen, setMenuOpen] = useState(false);
      // Awaiting-review indicator: a quiet dot next to "Decisions" when a
      // saved decision's review date has arrived. No push, no popups;
      // just visible where the person already looks.
      const [awaitingReview, setAwaitingReview] = useState(0);
      useEffect(() => {
        if (!user) { setAwaitingReview(0); return; }
        listDecisionSessions(user.id).then(rows => {
          setAwaitingReview(rows.filter(d => d.status === 'open' && d.review_date && new Date(d.review_date) <= new Date()).length);
        });
      }, [user]);
      // Signed-in mobile menu: Escape closes it and the page behind does not scroll.
      useEffect(() => {
        if (!(menuOpen && user)) return;
        const onKey = (e) => { if (e.key === 'Escape') setMenuOpen(false); };
        document.addEventListener('keydown', onKey);
        document.documentElement.classList.add('nfx-lock');
        return () => { document.removeEventListener('keydown', onKey); document.documentElement.classList.remove('nfx-lock'); };
      }, [menuOpen, user]);
      // Signed-out visitors get the grouped public navigation (Pathways / Understand / Company).
      if (!user) return React.createElement(PublicNav, { view, setView, setShowAuth, authLoading });
      // First-time and anonymous visitors get a short, plain-language nav.
      // Signed-in users get the full functional app nav (all routes below
      // remain unchanged and reachable, only the anonymous label set differs).
      const navItems = user ? [
        { v:'home', label:'Home' },
        { v:'protocol', label: awaitingReview > 0 ? 'Decision Room ●' : 'Decision Room' },
        { v:'feed', label:'Thinking Feed' },
        { v:'record', label:'Thinking Mirror' },
        { v:'lessons', label:'Development' },
        { v:'analytics', label:'My Profile' },
        hasOrg ? { v:'org', label:'My Team' } : { v:'teams', label:'For Teams' },
        ...(profile?.is_admin === true ? [{ v:'admin', label:'⚙ Admin' }] : []),
      ] : [
        { v:'home', label:'Home' },
        { v:'cfi', label:'Take the CFI' },
        { v:'lessons', label:'Lessons' },
      ];
      // Public commercial pages (signed-out visitors only; signed-in users keep the app nav unchanged).
      const commercialLinks = user ? [] : [
        { href:'/organisations', label:'For Organisations' },
        { href:'/academic-partnerships', label:'Academic Partnerships' },
        { href:'/executive', label:'Executive Programme' },
        { href:'/research', label:'Research' },
      ];
      const blogHref = '/blog';
      const aboutHref = '/about';
      const navView = user ? (NF_NAV_ALIAS[view] || view) : view;

      return (
        React.createElement(React.Fragment, null, React.createElement("nav", {style: {
            position:'fixed', top:0, left:0, right:0, zIndex:100,
            background:'rgba(5,12,26,0.85)', backdropFilter:'blur(20px)',
            borderBottom:`1px solid ${C.border}`,
          }}, React.createElement("div", {style: { maxWidth:1280, margin:'0 auto', padding:'0 24px', height:60, display:'flex', alignItems:'center', justifyContent:'space-between' }}, React.createElement("button", {className: "nf-logo-btn", onClick: ()=>setView('home'), style: { background:'none', border:'none', display:'flex', alignItems:'center', cursor:'pointer' }}, React.createElement(NFLogoLockup, user ? {iconSize: 30, gap: 12, wordmarkColor: C.text, tagline: 'Cognitive OS', taglineColor: C.muted} : {iconSize: 26, gap: 12, mono: true, wordmarkColor: C.cyan})), React.createElement("div", {className: "desktop-nav" + (user ? "" : " nf-anon")}, navItems.filter(item => user || item.v === 'home').map(item => (
                  React.createElement("button", {key: item.v, onClick: ()=>setView(item.v), style: {
                    background:'none', border:'none', padding:'8px 12px',
                    color: navView===item.v ? C.cyan : C.muted,
                    ...inter, fontSize:12, fontWeight:navView===item.v?600:400,
                    cursor:'pointer', transition:'color 0.2s',
                    borderBottom: navView===item.v ? `1px solid ${C.cyan}` : '1px solid transparent',
                  }}, item.label)
                )), commercialLinks.map(l => React.createElement("a", {key: l.href, href: l.href, style: {
                  background:'none', border:'none', padding:'8px 12px',
                  color: C.muted, ...inter, fontSize:12, fontWeight:400,
                  cursor:'pointer', transition:'color 0.2s',
                  borderBottom: '1px solid transparent',
                  textDecoration:'none', display:'inline-block',
                }}, l.label)), React.createElement("a", {href: aboutHref, style: {
                  background:'none', border:'none', padding:'8px 12px',
                  color: C.muted,
                  ...inter, fontSize:12, fontWeight:400,
                  cursor:'pointer', transition:'color 0.2s',
                  borderBottom: '1px solid transparent',
                  textDecoration:'none',
                  display:'inline-block',
                }}, 'About'), React.createElement("a", {href: blogHref, target: "_blank", rel: "noopener noreferrer", style: {
                  background:'none', border:'none', padding:'8px 12px',
                  color: C.muted,
                  ...inter, fontSize:12, fontWeight:400,
                  cursor:'pointer', transition:'color 0.2s',
                  borderBottom: '1px solid transparent',
                  textDecoration:'none',
                  display:'inline-block',
                }}, 'Blog')), React.createElement("div", {style: { display:'flex', alignItems:'center', gap:12 }}, React.createElement("div", {className: "nav-user-label", style: { ...mono, fontSize:9, letterSpacing:1, color:C.muted }}, user ? user.email?.split('@')[0].toUpperCase() : ''), authLoading ? (
                  React.createElement("div", {className: "desktop-only", style: { width:16, height:16, border:'2px solid rgba(232,185,49,0.3)', borderTopColor:'#E8B931', borderRadius:'50%', animation:'nf-spin 0.8s linear infinite' }})
                ) : user ? (
                  React.createElement("button", {className: "btn-outline desktop-only", style: { fontSize:10, padding:'8px 16px' }, onClick: onSignOut}, 'Sign out')
                ) : (
                  React.createElement(React.Fragment, null,
                    React.createElement("button", {className: "desktop-only", onClick: ()=>setShowAuth(true), style: { background:'none', border:'none', color:C.muted, ...inter, fontSize:11, cursor:'pointer' }}, 'Sign in'),
                    React.createElement("button", {className: "btn-primary desktop-only", style: { fontSize:10, padding:'10px 20px' }, onClick: ()=>setView('cfi')}, 'Take the CFI →')
                  )
                ), React.createElement("button", {className: "hamburger-btn" + (user ? "" : " nf-anon"), "aria-label": menuOpen ? "Close menu" : "Open menu", "aria-expanded": menuOpen ? "true" : "false", "aria-controls": "nf-app-menu", onClick: ()=>setMenuOpen(!menuOpen), style: user ? {
                  background:'none', border:`1px solid ${C.border}`, borderRadius:2,
                  color:C.muted, width:44, height:44, flexDirection:'column',
                  alignItems:'center', justifyContent:'center', gap:5, cursor:'pointer',
                } : {
                  background:'none', border:'1px solid rgba(232,185,49,0.25)', borderRadius:12,
                  width:44, height:44, flexDirection:'column',
                  alignItems:'center', justifyContent:'center', gap:5, cursor:'pointer',
                }}, user ? (menuOpen
                  ? [React.createElement("div", {key:'x1', style: { width:20, height:1.5, background:C.text, transform:'translateY(3.25px) rotate(45deg)' }}), React.createElement("div", {key:'x2', style: { width:20, height:1.5, background:C.text, transform:'translateY(-3.25px) rotate(-45deg)' }})]
                  : [React.createElement("div", {key:'a', style: { width:18, height:1, background:C.muted }}), React.createElement("div", {key:'b', style: { width:14, height:1, background:C.muted }}), React.createElement("div", {key:'c', style: { width:10, height:1, background:C.muted }})])
                  : [0,1,2].map(i => React.createElement("div", {key:i, style: { width:20, height:2, borderRadius:1, background:'#FFD76A' }})))))), menuOpen && user && (
            React.createElement("div", {id: "nf-app-menu", role: "dialog", "aria-label": "Menu", style: {
              position:'fixed', inset:0, zIndex:99, background:'rgba(5,12,26,0.97)',
              backdropFilter:'blur(20px)', paddingTop:70, display:'flex', flexDirection:'column',
            }}, React.createElement("div", {style: { padding:'32px 24px', flex:1, overflowY:'auto' }}, navItems.map((item,i) => (
                  React.createElement("button", {key: item.v, onClick: ()=>{ setView(item.v); setMenuOpen(false); }, style: {
                    display:'flex', alignItems:'center', width:'100%', textAlign:'left',
                    background:'none', border:'none', borderBottom:`1px solid ${C.border}`,
                    padding:'18px 0', cursor:'pointer',
                    animation:`fadeUp 0.3s ease ${i*0.05}s both`,
                  }}, React.createElement("div", {style: { flex:1, ...syne, fontSize:14, fontWeight:700, color: navView===item.v ? C.cyan : C.text, overflowWrap:'break-word', minWidth:0}}, item.label), navView===item.v && (
                      React.createElement("div", {style: { ...mono, fontSize:10, color:C.cyan }}, '◈')
                    ))
                )), commercialLinks.map((l, ci) => React.createElement("a", {key: l.href, href: l.href, style: {
                  display:'flex', alignItems:'center', width:'100%', textAlign:'left',
                  borderBottom:`1px solid ${C.border}`,
                  padding:'18px 0', cursor:'pointer', textDecoration:'none',
                  animation:`fadeUp 0.3s ease ${(navItems.length+ci)*0.05}s both`,
                }}, React.createElement("div", {style: { flex:1, ...syne, fontSize:14, fontWeight:700, color:C.text, overflowWrap:'break-word', minWidth:0}}, l.label))), React.createElement(NFMoreSection, {delay: navItems.length*0.05, items: [{label:'About', href:aboutHref}, {label:'Blog', href:blogHref, newTab:true}]})), React.createElement("div", {style: {
                padding:'24px', borderTop:`1px solid ${C.border}`,
                animation:'fadeUp 0.35s ease 0.35s both',
              }}, user ? (
                  React.createElement("div", {style: { display:'flex', flexDirection:'column', gap:12 }}, React.createElement("div", {style: { ...mono, fontSize:11, letterSpacing:1, color:C.muted }}, 'Signed in as', user.email?.toUpperCase()), React.createElement("button", {className: "btn-outline", style: { width:'100%', fontSize:11, textAlign:'center' }, onClick: ()=>{ onSignOut(); setMenuOpen(false); }}, 'Sign out'))
                ) : (
                  React.createElement("div", {style: { display:'flex', flexDirection:'column', gap:10 }},
                    React.createElement("div", {style: { ...mono, fontSize:11, letterSpacing:1, color:C.muted, marginBottom:4 }}, 'Think more clearly'),
                    React.createElement("button", {className: "btn-primary", style: { width:'100%', fontSize:12, textAlign:'center' }, onClick: ()=>{ setView('cfi'); setMenuOpen(false); }}, 'Take the CFI →'),
                    React.createElement("button", {className: "btn-outline", style: { width:'100%', fontSize:11, textAlign:'center' }, onClick: ()=>{ setShowAuth(true); setMenuOpen(false); }}, 'Sign in')
                  )
                )))
          ))
      );
    }

    // ── BOTTOM NAV ────────────────────────────────────────────────────
    // Inactive nav colour: same slate family as C.dim, lifted to pass 4.5:1 on the navy bar.
    const NAV_INACTIVE = '#C5CFE6';
    function BottomNav({ view, setView, user, hasOrg }) {
      const items = user ? [
        { v:'home', symbol:'\u2302', label:'Home' },
        { v:'protocol', symbol:'\u25C8', label:'Decide' },
        { v:'feed', symbol:'\u25CE', label:'Feed' },
        { v:'record', symbol:'\u25D0', label:'Mirror' },
        { v:'lessons', symbol:'\u25B2', label:'Develop' },
        { v:'analytics', symbol:'\u25CB', label:'Profile' },
      ] : [
        { v:'home', symbol:'\u2302', label:'Home' },
        { v:'cfi', symbol:'\u25CE', label:'Test' },
        { v:'lessons', symbol:'\u25B2', label:'Lessons' },
        { v:'teams', symbol:'\u2B21', label:'Teams' },
      ];
      const [awaitingReview, setAwaitingReview] = useState(0);
      // Lets the footer reserve room for the fixed bar so it never covers content.
      useEffect(() => {
        document.body.classList.add('has-bottom-nav');
        return () => document.body.classList.remove('has-bottom-nav');
      }, []);
      useEffect(() => {
        if (!user) { setAwaitingReview(0); return; }
        listDecisionSessions(user.id).then(rows => {
          setAwaitingReview(rows.filter(d => d.status === 'open' && d.review_date && new Date(d.review_date) <= new Date()).length);
        });
      }, [user]);
      return (
        React.createElement("nav", {className: "bottom-nav", "aria-label": "Primary", style: {
          position:'fixed', bottom:0, left:0, right:0, zIndex:90,
          background:'rgba(5,12,26,0.95)', backdropFilter:'blur(20px)',
          borderTop:`1px solid ${C.border}`,
        }}, items.map(item => {
            const active = (user ? (NF_NAV_ALIAS[view] || view) : view) === item.v;
            return React.createElement("button", {
              key: item.v,
              type: "button",
              className: "bottom-nav-item" + (active ? " is-active" : ""),
              "aria-current": active ? "page" : undefined,
              onClick: ()=>setView(item.v),
            },
              React.createElement("span", {className: "bottom-nav-icon", style: { ...mono, color: active ? C.cyan : NAV_INACTIVE }}, item.symbol,
                item.v==='protocol' && awaitingReview>0 && React.createElement("span", {className: "bottom-nav-dot"})),
              React.createElement("span", {className: "bottom-nav-label", style: { ...inter, color: active ? C.cyan : NAV_INACTIVE, fontWeight: active ? 600 : 400 }}, item.label)
            );
          }))
      );
    }


// ─────────────────────────────────────────────────────────────
//  BENTO HELPER COMPONENTS
// ─────────────────────────────────────────────────────────────

/** Animated neural orb: shown in hero card */

/** Mini live-looking waveform strip */

/** A single stat chip for the metrics row */

/** CFI Progress bars card content */

/** Brain mode quad card: 2x2 grid */

/** Step timeline for "How it works" card */

// ═══════════════════════════════════════════════════════════════════
//  HOME VIEW: "You Are the Intelligence."
//  Cognitive Performance OS homepage. White / gold editorial system,
//  visually aligned with the CFI assessment (AC tokens in CFIView).
//  Scoped styles live under .nf-home so the rest of the app (which
//  uses the dark navy/gold "bento" system via the C token object)
//  is completely unaffected.
// ═══════════════════════════════════════════════════════════════════

// ── Homepage design tokens: now mapped onto the same dark navy/gold
// "bento" system (C) used by the Four Brains section, so the two feel
// like one continuous product instead of two different skins. ──────
const H = {
  bg: C.void, bgAlt: C.deep, ink: C.text, text: C.text,
  muted: C.muted, faint: C.dim, border: C.border,
  borderStrong: C.borderBright,
  gold: C.cyan, goldBright: C.cyanBright, goldDeep: C.cyanBright,
  goldTint: C.cyanDim, goldLine: C.borderBright,
  charcoal: C.surface, charcoalText: C.text, charcoalMuted: C.muted,
};
const hDisplay = { fontFamily: "'Clash Display','Syne',sans-serif" };
const hBody    = { fontFamily: "'Satoshi','DM Sans',sans-serif" };
const hMono    = { fontFamily: "'Space Mono',monospace" };


/** Shared radial diagram: four cognitive nodes around a center. Used in
 * the hero and in the "four ways of thinking" section at different sizes. */

/** Small uppercase mono label used as a recurring section marker. */

/** Renders the same note text, split into no-wrap phrases (each ending in the
 * existing " ·" separator) so a wrap can never strand a dot at the start of a line. */

// Logged-in recurring-use panel: "What are you trying to figure out?"
// Shown only to signed-in users on Home, right under the hero. Not part
// of the anonymous marketing funnel (which still leads with the CFI).

// ── Light caching so Home, Analytics and Academy never duplicate the same request ──
const nfjCache = {};
function nfjCached(key, ttl, loader) {
  const c = nfjCache[key];
  if (c && Date.now() - c.t < ttl) return c.p;
  const p = loader().catch(e => { delete nfjCache[key]; throw e; });
  nfjCache[key] = { t: Date.now(), p };
  return p;
}
function nfjInvalidate(prefix) { Object.keys(nfjCache).forEach(k => { if (k.indexOf(prefix) === 0) delete nfjCache[k]; }); }

const nfjLoadDecisions = (uid) => nfjCached('dec:' + uid, 15000, async () => {
  const { data, error } = await sb.from('decision_sessions')
    .select('id,title,decision,status,confidence,outcome,lesson_learned,review_date,reviewed_at,created_at')
    .eq('user_id', uid).order('created_at', { ascending: false });
  if (error) throw error;
  return data || [];
});

// ── UI kit ───────────────────────────────────────────────────────────────────
function nfjTheme(light) {
  return light
    ? { light: true, ink: CP.ink, text: CP.text, muted: CP.muted, border: CP.border, strong: CP.borderStrong, card: CP.card, tint: CP.goldTint, accent: '#7A5F18', btn: CP.goldDeep, onAccent: '#FFFFFF', done: '#2F7D4F' }
    : { light: false, ink: C.text, text: C.text, muted: C.muted, border: C.border, strong: C.borderBright, card: C.surface, tint: C.cyanDim, accent: C.cyan, btn: C.cyan, onAccent: '#081A3D', done: '#FFD76A' };
}
function nfjEnsureStyles() {
  if (typeof document === 'undefined' || document.getElementById('nfj-styles')) return;
  const s = document.createElement('style');
  s.id = 'nfj-styles';
  s.textContent = '.nfj-btn{min-height:48px;padding:12px 22px;border-radius:8px;font-weight:700;font-size:15px;cursor:pointer;border:1px solid transparent;font-family:"DM Sans",sans-serif;max-width:100%;text-align:center}'
    + '.nfj-btn:focus-visible,.nfj-link:focus-visible{outline:2px solid #FFD76A;outline-offset:3px}'
    + '.nfj-light .nfj-btn:focus-visible,.nfj-light .nfj-link:focus-visible{outline-color:#0A2A6B}'
    + '.nfj-btn[disabled]{opacity:.6;cursor:not-allowed}.nfj-wrap{overflow-wrap:anywhere;min-width:0}'
    + '.nfj-sum{list-style:none;justify-content:space-between;gap:12px}.nfj-sum::-webkit-details-marker{display:none}.nfj-sum::after{content:"+";font-size:22px;line-height:1;flex-shrink:0}details[open]>.nfj-sum::after{content:"\\2212"}.nfj-sum:focus-visible{outline:2px solid #FFD76A;outline-offset:2px}'
    + '@media (min-width:720px){.nfj-two{display:grid;grid-template-columns:1fr 1fr;gap:20px}}';
  document.head.appendChild(s);
}
function useNFJStyles() { useEffect(nfjEnsureStyles, []); }

function NFJButton({ T, onClick, children, variant, disabled }) {
  const outline = variant === 'outline';
  return React.createElement('button', { className: 'nfj-btn', onClick, disabled,
    style: { background: outline ? 'transparent' : T.btn, color: outline ? T.accent : T.onAccent, borderColor: T.btn } }, children);
}
function NFJEyebrow({ T, children }) {
  return React.createElement('div', { style: { fontFamily: "'Space Mono',monospace", fontSize: 12, letterSpacing: '0.14em', color: T.accent, marginBottom: 10, textTransform: 'uppercase' } }, children);
}
// ── Opt-in sharing of a retest with the member's organisation (team before/after) ──
// Server: migration_team_progress.sql. Consent is per retest and per organisation; nothing is shared unless the
// person presses "Share". Renders nothing when the person isn't eligible OR when the migration isn't applied yet.
const nfjRetestRpc = async (name, args) => {
  const { data, error } = await sb.rpc(name, args);
  if (error) { console.error('[RETEST ' + name + ']', error); return { ok: false, error: 'request_failed' }; }
  return data;
};
function NFRetestShareView({ T, state, busy, error, onShare, onUnshare }) {
  if (!state || state.status !== 'ready' || !state.orgs || !state.orgs.length) return null;
  const thr = state.threshold || 5;
  return React.createElement('div', { className: 'nfj-light nfj-wrap', role: 'region', 'aria-label': 'Share your retest with your organisation' },
    state.orgs.map(o => React.createElement('div', { key: o.id, style: { background: T.card, border: '1px solid ' + T.border, borderRadius: 12, padding: '18px 18px', marginBottom: 20 } },
      React.createElement(NFJEyebrow, { T }, o.shared ? 'Shared with ' + o.name : 'Share this retest?'),
      React.createElement('div', { style: { fontSize: 14.5, color: T.text, lineHeight: 1.7, marginBottom: 14 } },
        o.shared
          ? 'This retest is included in ' + o.name + "'s team averages. " + o.name + ' only ever sees team averages, never your individual result. The first retest you share is the one counted. You can stop sharing at any time.'
          : 'You can include this retest in ' + o.name + "'s team averages, so the team can see how its thinking patterns develop. " + o.name + ' only ever sees team averages, never your individual result, and only once at least ' + thr + ' people have shared a retest. It is your choice: if you do nothing, nothing is shared. You can stop sharing at any time.'),
      o.shared
        ? React.createElement(NFJButton, { T, variant: 'outline', disabled: busy === o.id, onClick: () => onUnshare(o.id) }, busy === o.id ? 'Working…' : 'Stop sharing')
        : React.createElement(NFJButton, { T, disabled: busy === o.id, onClick: () => onShare(o.id) }, busy === o.id ? 'Working…' : 'Share my retest'))),
    error && React.createElement('div', { role: 'alert', style: { fontSize: 13.5, color: T.text, marginBottom: 16 } }, error));
}
function NFRetestShare({ user, resultId }) {
  useNFJStyles();
  const [state, setState] = useState({ status: 'loading', orgs: [], threshold: null });
  const [busy, setBusy] = useState(null);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!user || !resultId) return;
    let live = true;
    nfjRetestRpc('retest_share_options_cfi2', { p_result_id: resultId }).then(r => {
      if (!live) return;
      if (r && r.ok) setState({ status: 'ready', orgs: r.orgs || [], threshold: r.threshold });
      else setState({ status: 'error', orgs: [], threshold: null });
    });
    return () => { live = false; };
  }, [user && user.id, resultId]);
  const act = async (fn, orgId, shared) => {
    setError(''); setBusy(orgId);
    const r = await nfjRetestRpc(fn, { p_result_id: resultId, p_org: orgId });
    setBusy(null);
    if (r && r.ok) setState(st => ({ ...st, orgs: st.orgs.map(o => o.id === orgId ? { ...o, shared } : o) }));
    else setError("We couldn't update that. Please try again.");
  };
  return React.createElement(NFRetestShareView, { T: nfjTheme(true), state, busy, error,
    onShare: (id) => act('link_cfi2_retest_to_org', id, true), onUnshare: (id) => act('unlink_cfi2_retest_from_org', id, false) });
}



// Home: one simple page. Signed out = what it is + one button. Signed in = your next step.
// ═══════════════════════════════════════════════════════════════════
//  THINKING FEED: signed-in Home. One place for: ask, continue, today's
//  challenge, follow-ups and the Thinking Mirror. Built on the existing
//  Integration Protocol (ProtocolView) and My decisions (decision_sessions).
//  Server pieces: migration_thinking_feed.sql (drafts, challenge responses,
//  product_events, review RPC). Nothing here fakes a successful write.
// ═══════════════════════════════════════════════════════════════════
const NF_FEED_ANCHOR = '2026-10-01';
const NF_EXAMPLES = [
  "I'm struggling with an important decision.",
  'I have a business idea I want to evaluate.',
  "I'm trying to understand something difficult.",
  "I have too many options and don't know which to choose.",
  'I need to prepare for a difficult conversation.',
  'I want to challenge an assumption.',
  "I'm stuck on a problem and need another perspective.",
];

// Starting points for a thinking session. Used only to suggest wording and to label analytics events.
// The context is not stored with the decision (no schema change); the person's own words are what is saved.
const NF_CONTEXTS = [
  { id: 'business', label: 'Business decision', examples: ['I have a business opportunity and need to decide whether to pursue it.', 'I need to decide where to put limited money, time or people.', 'I have a business idea I want to evaluate.'] },
  { id: 'leadership', label: 'Leadership challenge', examples: ['I need to make a call my team will not all agree with.', 'I am not sure which of several priorities should come first.', 'I need to decide how to respond to a stakeholder who disagrees with me.'] },
  { id: 'people', label: 'People management', examples: ['I need to prepare for a difficult conversation with someone on my team.', 'I am deciding how to handle a performance problem.', 'I am not sure what to delegate and what to keep.'] },
  { id: 'strategy', label: 'Strategic planning', examples: ['I need to choose a direction for the next year.', 'I have too many options and do not know which to choose.', 'I need to plan under uncertainty and cannot get all the facts.'] },
  { id: 'conflict', label: 'Workplace conflict', examples: ['Two people I work with disagree and I need to decide how to step in.', 'I have a conflict with a colleague that is not going away.', 'A team disagreement is slowing a decision down.'] },
  { id: 'problem', label: 'Complex problem', examples: ["I'm stuck on a problem and need another perspective.", "I'm trying to understand something difficult.", 'I have a lot of information and cannot see the pattern.'] },
  { id: 'personal', label: 'Personal decision', examples: ["I'm struggling with an important personal decision.", 'I am weighing a career move.', 'I want to challenge an assumption I have been making.'] },
  { id: 'other', label: 'Other', examples: NF_EXAMPLES },
];
// Signed-in navigation: routes that live inside a section highlight that section.
const NF_NAV_ALIAS = { decisions: 'protocol', pressure: 'protocol', cfi: 'analytics' };

// Curated challenge library. To add one: append an object (unique id, 3 options).
// The daily pick rotates through this list by calendar date, so it never changes on refresh.
const NF_CHALLENGES = [
  { id: 'decision-trap', title: 'THE DECISION TRAP', mode: 'analytical', minutes: 3, difficulty: 'Easy',
    scenario: 'You have spent two weeks researching a decision. Every new piece of information creates another question. At what point does more research stop improving your decision?',
    options: [
      { key: 'a', label: 'Set a deadline and decide with what I have by then.', feedback: 'A deadline protects you from endless research and forces a choice. The risk is deciding before you have learned the one thing that matters.' },
      { key: 'b', label: 'Keep researching until the main uncertainty is gone.', feedback: 'This feels safe, but some uncertainty never goes away. Without a stopping rule, research can become a way of avoiding the choice.' },
      { key: 'c', label: 'Ask what single piece of information would change my choice, then look only for that.', feedback: 'This turns open-ended research into a targeted question. It needs honesty: if nothing could change your mind, more research will not help.' }],
    explanation: 'Research has diminishing returns. The useful question is not "do I know enough?" but "what would change my decision?"',
    application: 'Is there a decision where you are still collecting information?',
    seed: 'I keep researching a decision and I am not sure when to stop.' },
  { id: 'first-reaction', title: 'THE FIRST REACTION', mode: 'intuitive', minutes: 3, difficulty: 'Easy',
    scenario: 'You are offered a role that looks good on paper. Your first reaction is a quick "no", but you cannot say why.',
    options: [
      { key: 'a', label: 'Trust the reaction and decline.', feedback: 'Quick reactions can carry real information from past experience. They can also come from fear or habit, so declining without a check may close a good door.' },
      { key: 'b', label: 'Ignore it and decide on the facts only.', feedback: 'Facts give you structure. But a signal you dismiss does not go away, and it may point at something the facts do not show.' },
      { key: 'c', label: 'Treat it as a question: name what it might be reacting to, then check that.', feedback: 'This keeps the signal without obeying it blindly. It takes a few minutes, and it often turns a vague feeling into something you can test.' }],
    explanation: 'Intuition is a signal to examine, not a verdict. It becomes useful when you turn it into something you can check.',
    application: 'Is there a decision where your gut and your reasoning disagree?',
    seed: 'My gut and my reasoning disagree about a decision and I want to understand why.' },
  { id: 'third-option', title: 'THE THIRD OPTION', mode: 'associative', minutes: 4, difficulty: 'Medium',
    scenario: 'You are choosing between two suppliers. One is cheap and unreliable. The other is reliable and expensive. The deadline is in a week.',
    options: [
      { key: 'a', label: 'Pick the one that fails less badly in the worst case.', feedback: 'Judging by the worst case is sensible when mistakes are costly. It can hide options that fit the situation better than either choice.' },
      { key: 'b', label: 'Ask what a third arrangement could look like: split the order, negotiate, or use one as backup.', feedback: 'Two options are often a sign that the framing is too narrow. The trade-off is time: exploring takes effort you may not have this week.' },
      { key: 'c', label: 'Choose on price, since the difference is measurable.', feedback: 'Measurable things are easy to compare, which is their appeal. The risk is letting what is easy to count outweigh what matters.' }],
    explanation: 'When you face two imperfect options, widening the frame is often cheaper than choosing between them.',
    application: 'Is there a choice in your life that feels like "A or B" and may have a third way?',
    seed: 'I feel stuck choosing between two options and want to look for a third.' },
  { id: 'long-view', title: 'THE LONG VIEW', mode: 'reflective', minutes: 4, difficulty: 'Medium',
    scenario: 'A promotion would double your income and halve your free time. Everyone around you says to take it.',
    options: [
      { key: 'a', label: 'Take it. The opportunity may not come again.', feedback: 'Opportunities do have timing. The question is whether this one serves what you want, or only what others expect.' },
      { key: 'b', label: 'Decline. Time matters more to me than money.', feedback: 'Knowing your priority is valuable. Check that it is a considered priority and not a reaction to feeling pressured.' },
      { key: 'c', label: 'Ask what I would want to be true in five years, then see which option moves me there.', feedback: 'This ties the choice to your own values instead of the crowd. It takes honesty about what you actually want.' }],
    explanation: 'Reflection asks what matters to you and what each option costs over time, not only which option looks best today.',
    application: 'Is there a decision where other people\'s opinions are louder than your own?',
    seed: 'Other people have strong opinions about a decision I face and I want to clarify what I actually want.' },
  { id: 'ai-answer', title: 'THE CONFIDENT ANSWER', mode: 'analytical', minutes: 3, difficulty: 'Medium',
    scenario: 'An AI tool gives you a confident, well-written summary of a market you plan to enter. It cites no sources.',
    options: [
      { key: 'a', label: 'Use it as a starting point, then verify the claims that my plan depends on.', feedback: 'This uses the speed of the tool and keeps responsibility with you. It costs time, but only for the claims that matter.' },
      { key: 'b', label: 'Trust it. It reads as accurate and consistent.', feedback: 'Fluent writing is not evidence. A wrong claim can sound exactly as sure as a right one.' },
      { key: 'c', label: 'Ignore it and do all the research myself.', feedback: 'You avoid the risk of errors, but you also give up a useful map. The balance is knowing which parts to check.' }],
    explanation: 'Confidence is not evidence. The skill is separating what you have checked from what you have only read.',
    application: 'Is there something an AI or another source told you recently that you have not verified?',
    seed: 'I received information from an AI tool and I need to evaluate whether to rely on it.' },
  { id: 'loud-option', title: 'THE LOUD OPTION', mode: 'reflective', minutes: 4, difficulty: 'Medium',
    scenario: 'In a meeting, the most senior person strongly favours Plan A. You have doubts, and nobody else has spoken.',
    options: [
      { key: 'a', label: 'Stay quiet. They probably know more than I do.', feedback: 'They may. But your doubts could be the information the group is missing, and silence removes it.' },
      { key: 'b', label: 'Ask a question that exposes the assumption I doubt.', feedback: 'A question invites thinking instead of opposing the person. It works best when it is specific and honest.' },
      { key: 'c', label: 'Say plainly that I disagree and explain why.', feedback: 'Clear and direct, and it gives the group something to weigh. It may cost goodwill if delivered as opposition.' }],
    explanation: 'The strength of an opinion is not the strength of its evidence. Useful disagreement is specific about what it doubts.',
    application: 'Is there a discussion where you have held back a concern?',
    seed: 'I have a concern I have not voiced in a discussion and I want to work out how to raise it.' },
  { id: 'small-experiment', title: 'THE SMALL EXPERIMENT', mode: 'associative', minutes: 3, difficulty: 'Easy',
    scenario: 'You are unsure whether customers would pay for a new feature. Building it would take two months.',
    options: [
      { key: 'a', label: 'Build it. Real usage will tell me more than guessing.', feedback: 'Real evidence is the best kind, but two months is a large bet to learn one answer.' },
      { key: 'b', label: 'Design a one-week test, such as asking ten customers or a simple sign-up page.', feedback: 'A small test buys information cheaply. It will not settle everything, but it can tell you whether to go further.' },
      { key: 'c', label: 'Decide by discussion and experience, and skip the test.', feedback: 'Experience counts, and testing has a cost. The risk is mistaking a confident discussion for evidence.' }],
    explanation: 'When a decision is expensive to reverse, look for a smaller version of it that you can learn from first.',
    application: 'Is there a big commitment you could test in a smaller way first?',
    seed: 'I am about to commit to something big and want to find a small experiment to learn from first.' },
  { id: 'sunk-cost', title: 'THE SUNK COST', mode: 'analytical', minutes: 3, difficulty: 'Medium',
    scenario: 'You have spent six months on a project that is not working. Stopping would mean admitting the time was wasted.',
    options: [
      { key: 'a', label: 'Continue. I have already invested too much to stop now.', feedback: 'The time is spent either way. What matters is what the next six months would produce, not what the last six cost.' },
      { key: 'b', label: 'Ask: if I were starting today with what I know, would I begin this?', feedback: 'This removes the past from the question. It is uncomfortable, which is why it is useful.' },
      { key: 'c', label: 'Change the project\'s direction and keep the parts that work.', feedback: 'Often the best outcome. Be honest about whether you are adapting or just avoiding the decision to stop.' }],
    explanation: 'Past cost is not a reason to continue. The useful comparison is between future paths, not between the future and the past.',
    application: 'Is there something you are continuing mainly because of what you have already put in?',
    seed: 'I have invested a lot in something that may not be working and I need to decide whether to continue.' },
  { id: 'gut-check', title: 'THE GUT CHECK', mode: 'intuitive', minutes: 3, difficulty: 'Easy',
    scenario: 'A candidate looks perfect on paper and interviews well, but something feels slightly off.',
    options: [
      { key: 'a', label: 'Hire them. The evidence is strong and the feeling is vague.', feedback: 'Evidence deserves weight. A vague feeling can also be the first sign of something you have not named yet.' },
      { key: 'b', label: 'Pass. I trust my sense for people.', feedback: 'Your experience may be real. First impressions also carry bias, and rejecting someone on a feeling alone is hard to defend.' },
      { key: 'c', label: 'Try to name the feeling, then design one question or reference check that tests it.', feedback: 'This respects the signal and the evidence. It takes extra effort, but it can settle the doubt either way.' }],
    explanation: 'A feeling you cannot name is hard to use. Naming it is the first step toward knowing whether to trust it.',
    application: 'Is there a situation where something feels off but you have not looked at why?',
    seed: 'Something feels off about a situation but I cannot name it and I want to examine it.' },
  { id: 'hard-conversation', title: 'THE HARD CONVERSATION', mode: 'reflective', minutes: 4, difficulty: 'Medium',
    scenario: 'You need to tell a colleague their work is not meeting the standard. You like them and the timing is awkward.',
    options: [
      { key: 'a', label: 'Wait for a better moment.', feedback: 'Timing matters, but a better moment often does not arrive, and the problem can grow while you wait.' },
      { key: 'b', label: 'Prepare: decide what I want to be true after the conversation, then give specific examples.', feedback: 'Clarity on your purpose and on specifics makes the conversation fairer and easier to act on.' },
      { key: 'c', label: 'Hint at it and hope they notice.', feedback: 'Hinting feels kind in the moment. It often leaves the person without the information they need to improve.' }],
    explanation: 'Difficult conversations go better when you know what you want from them and what you can observe, not only what you feel.',
    application: 'Is there a conversation you have been putting off?',
    seed: 'I need to prepare for a difficult conversation I have been putting off.' },
  { id: 'overload', title: 'THE OVERLOAD', mode: 'analytical', minutes: 3, difficulty: 'Easy',
    scenario: 'You have twelve priorities and time for three. Each one feels important to somebody.',
    options: [
      { key: 'a', label: 'Rank them by urgency.', feedback: 'Urgency is easy to see. It tends to push out important work that has no deadline yet.' },
      { key: 'b', label: 'Ask which three would make the others easier or unnecessary.', feedback: 'This looks for leverage instead of order. It needs you to understand how the priorities connect.' },
      { key: 'c', label: 'Ask each stakeholder and pick the most common answers.', feedback: 'You learn what people want and share the load of the decision. It can replace your own judgement with a vote.' }],
    explanation: 'Prioritising is about trade-offs, not ranking. Knowing what you will not do is part of the answer.',
    application: 'Is there a list in your life that is longer than your time?',
    seed: 'I have too many priorities and need to decide what to focus on.' },
  { id: 'unrelated-patterns', title: 'THE REPEATING PATTERN', mode: 'associative', minutes: 3, difficulty: 'Medium',
    scenario: 'Two unrelated problems at work keep showing up in the same weeks. Nobody has linked them.',
    options: [
      { key: 'a', label: 'Treat them as separate and fix each one.', feedback: 'Simple and clear. If they share a cause, you may keep fixing symptoms.' },
      { key: 'b', label: 'Look for what is common: people, timing, a process, or a decision.', feedback: 'This can reveal a hidden cause. It may also find a pattern that is only a coincidence, so test it before acting.' },
      { key: 'c', label: 'Ask someone from outside the team what they notice.', feedback: 'A fresh view often sees what insiders cannot. It depends on choosing someone who will be honest.' }],
    explanation: 'Connections are guesses until tested. They are valuable because they give you something specific to check.',
    application: 'Is there something that keeps recurring that you have not examined?',
    seed: 'Something keeps happening repeatedly and I want to understand what connects it.' },
  { id: 'hidden-assumption', title: 'THE HIDDEN ASSUMPTION', mode: 'analytical', minutes: 3, difficulty: 'Medium',
    scenario: 'Your plan works well only if customers renew every year. You have never checked how many do.',
    options: [
      { key: 'a', label: 'Find the renewal rate before going further.', feedback: 'Checking the assumption the plan stands on is cheap compared with building on it.' },
      { key: 'b', label: 'Assume renewals will be fine and focus on growth.', feedback: 'Growth feels productive. If the assumption is wrong, growth makes the problem bigger.' },
      { key: 'c', label: 'List every assumption, then check the one that would hurt most if wrong.', feedback: 'This keeps the work proportionate. It takes discipline to rank assumptions honestly.' }],
    explanation: 'Every plan stands on assumptions. The risky ones are the ones you have never stated.',
    application: 'What does one of your current plans assume that you have not checked?',
    seed: 'I want to find and check the assumptions behind a plan I am working on.' },
  { id: 'opposite-view', title: 'THE OPPOSITE VIEW', mode: 'reflective', minutes: 4, difficulty: 'Hard',
    scenario: 'A colleague proposes something you strongly disagree with. You are certain they are wrong.',
    options: [
      { key: 'a', label: 'Make my case as strongly as I can.', feedback: 'Clear and fast. It works best when you have also understood their position.' },
      { key: 'b', label: 'Write down the best version of their argument first.', feedback: 'This tests your own view and may change it. It is harder than arguing, which is why it teaches more.' },
      { key: 'c', label: 'Ask what they know or want that I might be missing.', feedback: 'Curiosity can uncover a real reason or a misunderstanding. It takes patience and a real willingness to be wrong.' }],
    explanation: 'Certainty is a feeling, not a measure of being right. Stating the other view well protects you from your own blind spots.',
    application: 'Is there a disagreement where you may not have fully heard the other side?',
    seed: 'I strongly disagree with someone and want to make sure I understand their view.' },,
  { id: 'fuse-job-offer', title: 'FUSE: THE OFFER', mode: 'integrated', minutes: 6, difficulty: 'Medium',
    scenario: 'You are offered a role with higher pay at a company you know little about. Your spreadsheet favours the move. Something feels uneasy, though you cannot say what. A colleague suggests asking to negotiate the start date. How do you reach a decision?',
    options: [
      { key: 'a', label: 'Go with the spreadsheet. The numbers are the objective part.', feedback: 'Numbers give structure, but they only hold what you put in them. The unease and the option to negotiate never entered the spreadsheet, so it may be answering a narrower question than the one you face.' },
      { key: 'b', label: 'Split the decision into parts, name what the unease might be reacting to, list other options such as negotiating, check my assumptions, then write one position with a review date.', feedback: 'This uses each way of thinking on the part it suits, then brings them together into something you can act on and revisit. It takes longer than the other answers, which is the cost of a considered decision.' },
      { key: 'c', label: 'Wait until the uneasy feeling goes away before deciding.', feedback: 'A feeling can fade for reasons that have nothing to do with the offer. Waiting can be reasonable if there is time, but without naming what the feeling points to, you may simply decide later with the same gap.' }],
    explanation: 'Integrating is different from picking the strongest voice. Each way of thinking sees part of the problem, and the work is putting those parts into one position you can defend.',
    application: 'Is there a decision where your analysis, your gut and your options point different ways?',
    seed: 'My analysis, my gut and my options point in different directions on a decision and I want to bring them together.' },
  { id: 'fuse-two-advisers', title: 'FUSE: TWO ADVISERS', mode: 'integrated', minutes: 6, difficulty: 'Medium',
    scenario: 'Two people you trust give you opposite advice on a project. One says to push ahead now. The other says to wait three months. Both have good reasons and neither will move.',
    options: [
      { key: 'a', label: 'Follow the more experienced person.', feedback: 'Experience is evidence, not a tie-breaker. It does not tell you whether their assumptions match your situation.' },
      { key: 'b', label: 'Find where their assumptions differ, test the one that matters most, then decide and say what would change my mind.', feedback: 'Disagreements often sit in an unstated assumption, such as how fast a rival will move. Testing that assumption turns two opinions into one question you can check.' },
      { key: 'c', label: 'Compromise and start a smaller version in six weeks.', feedback: 'A middle path can be wise, but a compromise chosen only to end the disagreement may satisfy neither reason. Check that it answers the real difference between them.' }],
    explanation: 'When good advisers disagree, the useful move is usually to find the assumption underneath, then fuse what you learn into a decision with a review point.',
    application: 'Is there a decision where people you trust disagree?',
    seed: 'People I trust disagree about a decision and I want to find what the disagreement is really about.' },
  { id: 'fuse-behind-schedule', title: 'FUSE: BEHIND SCHEDULE', mode: 'integrated', minutes: 7, difficulty: 'Medium',
    scenario: 'Your project is three weeks behind. Your team wants to cut scope. You feel the pull to push through with longer hours. A newer member suggests changing the approach entirely. You have one meeting to settle the plan.',
    options: [
      { key: 'a', label: 'Cut scope. It is the standard fix and the team is asking for it.', feedback: 'It may be right, but it answers how to do less, not why you are behind. If the cause is unclear, cutting scope may only delay the same problem.' },
      { key: 'b', label: 'Push through. We have solved harder problems before.', feedback: 'Your instinct may carry real experience. But pushing through without checking the cause tends to spend people instead of solving the issue.' },
      { key: 'c', label: 'Spend the first part of the meeting breaking the delay into causes, hear the unusual idea as a real option, check what I am assuming about the deadline, then agree one plan and when we will review it.', feedback: 'This gives each view a hearing and ends in one plan with a review date. It costs meeting time, but it makes the final choice one the team can explain.' }],
    explanation: 'Under pressure, people lean on their usual way of thinking. Integrating means deliberately using the others before you commit.',
    application: 'Is there a plan where you are leaning on one familiar way of thinking?',
    seed: 'A project is behind and I want to think through the options before committing to a plan.' }
];
NF_CHALLENGES.forEach((c, i) => { c.published = nfAddDays(NF_FEED_ANCHOR, i); });

function nfPad2(n) { return String(n).padStart(2, '0'); }
// Local calendar date (the device's timezone) as YYYY-MM-DD. This is the "configured timezone" for the daily pick.
function nfLocalDate(d) { const x = d || new Date(); return x.getFullYear() + '-' + nfPad2(x.getMonth() + 1) + '-' + nfPad2(x.getDate()); }
function nfDayNumber(s) { const p = s.split('-').map(Number); return Math.floor(Date.UTC(p[0], p[1] - 1, p[2]) / 86400000); }
function nfAddDays(s, n) { const p = s.split('-').map(Number); const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n)); return d.getUTCFullYear() + '-' + nfPad2(d.getUTCMonth() + 1) + '-' + nfPad2(d.getUTCDate()); }
function nfChallengeForDate(dateStr) {
  const len = NF_CHALLENGES.length;
  const n = nfDayNumber(dateStr) - nfDayNumber(NF_FEED_ANCHOR);
  return NF_CHALLENGES[((n % len) + len) % len];
}
// Library: Supabase table thinking_challenges (auto-published by date). Falls back to the built-in set if it cannot load.
let NF_LIB_CACHE = null;
const nfLoadLibrary = async () => {
  if (NF_LIB_CACHE) return NF_LIB_CACHE;
  try {
    const { data, error } = await sb.from('thinking_challenges').select('*').eq('active', true).order('sort_order', { ascending: true }).limit(1000);
    if (error) throw error;
    const ok = (data || []).filter(c => c && Array.isArray(c.options) && c.options.length >= 3 && c.options.length <= 4);
    if (ok.length >= 7) { NF_LIB_CACHE = ok.concat(NF_CHALLENGES.filter(c => c.mode === 'integrated' && !ok.some(x => x.id === c.id))); return NF_LIB_CACHE; }
  } catch (e) { console.warn('[CHALLENGE LIBRARY] using built-in set:', e && e.message); }
  return NF_CHALLENGES;
};
function nfRotate(lib, dateStr) {
  const n = nfDayNumber(dateStr) - nfDayNumber(NF_FEED_ANCHOR);
  return lib[((n % lib.length) + lib.length) % lib.length];
}
// The mode where the person's own saved sessions have the shortest answers (past days only, so the pick is stable all day).
function nfWeakestMode(decisions, today) {
  const past = decisions.filter(d => d.created_at && nfLocalDate(new Date(d.created_at)) < today && d.decompose_response !== undefined);
  if (past.length < 2) return null;
  const keys = { analytical: 'decompose_response', intuitive: 'sense_response', associative: 'expand_response', reflective: 'reflect_response' };
  const avg = {};
  Object.keys(keys).forEach(m => { avg[m] = past.reduce((t, d) => t + String(d[keys[m]] || '').trim().split(/\s+/).filter(Boolean).length, 0) / past.length; });
  const sorted = Object.keys(avg).sort((a, b) => avg[a] - avg[b]);
  return avg[sorted[0]] < avg[sorted[1]] ? sorted[0] : null;
}
// Daily Thinking Practice: Monday analytical, Tuesday intuitive, Wednesday associative, Thursday reflective,
// Friday an integrated challenge. Weekends fall back to the general rotation. The choice depends only on the date,
// so it is stable all day and earlier days always show the same exercise.
const NF_WEEKDAY_MODE = { 1: 'analytical', 2: 'intuitive', 3: 'associative', 4: 'reflective', 5: 'integrated' };
const NF_WEEKDAY_NAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
function nfWeekday(dateStr) { const p = String(dateStr).split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]).getDay(); }
function nfScheduled(lib, dateStr) {
  const wm = NF_WEEKDAY_MODE[nfWeekday(dateStr)];
  const pool = wm ? lib.filter(c => c.mode === wm) : [];
  if (!pool.length) return nfRotate(lib, dateStr);
  const week = Math.floor((nfDayNumber(dateStr) - nfDayNumber(NF_FEED_ANCHOR)) / 7);
  return pool[((week % pool.length) + pool.length) % pool.length];
}
function nfPickChallenge(today, lib, decisions, rows) {
  const done = rows.find(r => r.challenge_date === today);
  if (done) { const c = lib.find(x => x.id === done.challenge_id); if (c) return { ch: c, why: null }; }
  if (NF_WEEKDAY_MODE[nfWeekday(today)] && lib.some(c => c.mode === NF_WEEKDAY_MODE[nfWeekday(today)])) return { ch: nfScheduled(lib, today), why: null };
  const plain = nfRotate(lib, today);
  const weak = nfWeakestMode(decisions, today);
  if (!weak) return { ch: plain, why: null };
  const answered = new Set(rows.map(r => r.challenge_id));
  const pool = lib.filter(c => c.mode === weak && !answered.has(c.id));
  if (!pool.length) return { ch: plain, why: null };
  return { ch: pool[nfDayNumber(today) % pool.length], why: weak };
}
function nfEarlierDates(today, count) {
  const out = [];
  for (let i = 1; i <= count; i++) { const d = nfAddDays(today, -i); if (nfDayNumber(d) >= nfDayNumber(NF_FEED_ANCHOR)) out.push(d); }
  return out;
}

// Follow-ups come only from real saved records. Nothing is invented.
function nfFollowUps(decisions, today) {
  const out = [];
  decisions.forEach(d => {
    if (d.status !== 'open') return;
    if (d.review_date && d.review_date <= today) out.push({ key: 'due:' + d.id, kind: d.next_action && !d.action_completed_at ? 'action' : 'review', d });
    else if (!d.review_date && d.created_at && (nfDayNumber(today) - nfDayNumber(nfLocalDate(new Date(d.created_at)))) >= 14) out.push({ key: 'stale:' + d.id, kind: 'stale', d });
  });
  return out.slice(0, 2);
}

// Thinking Mirror: observations only from saved records, always phrased as questions, never as traits.
function nfMirrorObservations(decisions) {
  const out = [];
  if (decisions.length < 2) return out;
  const tens = decisions.filter(d => d.key_uncertainty);
  if (tens.length >= 2) out.push({ key: 'tension:' + tens.length + '/' + decisions.length, basis: tens.length + ' of ' + decisions.length + ' saved sessions',
    text: 'In ' + tens.length + ' of your ' + decisions.length + ' saved sessions, your reasoning and your instincts pulled toward different ideas. Would you like to reopen one and look at the gap?' });
  const open = decisions.filter(d => d.status === 'open');
  if (open.length >= 2) out.push({ key: 'open:' + open.length, basis: open.length + ' open decisions',
    text: 'You have ' + open.length + ' open decisions. Has anything changed on any of them since you saved them?' });
  const lessons = decisions.filter(d => d.lesson_learned && d.lesson_learned.trim());
  if (lessons.length >= 2) out.push({ key: 'lessons:' + lessons.length, basis: lessons.length + ' written lessons',
    text: 'You wrote a lesson on ' + lessons.length + ' reviewed decisions. Would it help to reread them before your next one?' });
  return out.slice(0, 2);
}

// ── Home: practice stats and the ONE recommended next action (pure; built only from records already loaded) ──
const NF_RETEST_DAYS = 28; // a retest is suggested this many days after the latest verified CFI result
function nfDaysBetween(fromDate, toDate) { return nfDayNumber(toDate) - nfDayNumber(fromDate); }
// Practice days = distinct local dates with a completed challenge, a saved decision or a recorded review.
function nfPracticeStats(decisions, rows, today) {
  const days = new Set();
  rows.forEach(r => { if (r.challenge_date) days.add(r.challenge_date); });
  decisions.forEach(d => {
    if (d.created_at) days.add(nfLocalDate(new Date(d.created_at)));
    if (d.reviewed_at) days.add(nfLocalDate(new Date(d.reviewed_at)));
  });
  const since = nfAddDays(today, -6);
  let week = 0; days.forEach(x => { if (x >= since && x <= today) week++; });
  return { total: days.size, week, challenges: rows.length, saved: decisions.length, reviewed: decisions.filter(d => d.status === 'reviewed').length };
}
// One primary recommendation, in this order. Parts whose data failed to load are skipped, never guessed.
function nfNextAction({ hasCfi, cfiHistory, completedLessons, decisions, rows, today, errors, dueReview }) {
  const e = errors || {};
  if (!hasCfi) return { key: 'cfi', title: 'Take your ' + Math.ceil(CFI_ITEMS.length * 12 / 60) + '-minute Cognitive Fragmentation Index', text: CFI_ITEMS.length + ' questions about how you work through problems and decisions. It gives you a starting point to practise from.', cta: 'Start the CFI', go: 'cfi' };
  if (dueReview && !e.decisions) return { key: 'review', title: 'Review your decision', text: dueReview.text, cta: 'Review it', go: 'decisions' };
  if (!e.rows && !rows.some(r => r.challenge_date === today)) return { key: 'challenge', title: "Complete today's Thinking Challenge", text: 'A short scenario. Choose an answer or write your own reasoning. About 3 minutes.', cta: 'Start the challenge', act: 'challenge' };
  const verified = (cfiHistory || []).filter(r => r && r.created_at);
  const last = verified.length ? nfLocalDate(new Date(verified[verified.length - 1].created_at)) : null;
  if (last && nfDaysBetween(last, today) >= NF_RETEST_DAYS) return { key: 'retest', title: 'Check what changed', text: 'It has been ' + nfDaysBetween(last, today) + ' days since your last CFI. Retake the CFI to compare with your earlier result.', cta: 'Retake the CFI', go: 'cfi' };
  if (completedLessons < 1) return { key: 'lesson', title: 'Start your first lesson', text: 'Short lessons that build deliberate thinking habits. The first one is free.', cta: 'Open lessons', go: 'lessons' };
  if (!e.decisions && decisions.length < 1) return { key: 'decision', title: 'Apply the method to a real decision', text: 'Bring something you are actually deciding and work through it step by step.', cta: 'Start a decision', act: 'decision' };
  return { key: 'rest', title: "Today's practice is done", text: 'Your work is saved. Come back tomorrow for a new challenge, or work through a decision now.', cta: 'Work through a decision', act: 'decision' };
}

// ── NeuralFusion Thinking Passport (Step 6). Levels are computed and issued ON THE SERVER (passport_sync, see
// migration_passport.sql); the browser only displays what the server returns. Until the migration is applied this
// returns null and every Passport surface simply renders nothing. It shows practice, never intelligence.
let NF_PP = { uid: null, at: 0, p: null };
const nfPassportInvalidate = () => { NF_PP = { uid: null, at: 0, p: null }; };
const nfPassportSync = (uid) => {
  if (NF_PP.p && NF_PP.uid === uid && Date.now() - NF_PP.at < 20000) return NF_PP.p;
  NF_PP = { uid, at: Date.now(), p: null };
  NF_PP.p = (async () => {
    try {
      const { data, error } = await sb.rpc('passport_sync');
      if (error || !data || !data.ok) { if (error) console.warn('[PASSPORT]', error.message); return null; }
      (data.new_levels || []).forEach(l => {
        const lv = (data.levels || []).find(x => x.level === l);
        nfEvent('passport_level_reached', { level: l });
        nfNotify('You reached Level ' + l + (lv ? ' \u2014 ' + lv.name : '') + '.');
      });
      return data;
    } catch (e) { console.warn('[PASSPORT]', e && e.message); return null; }
  })();
  return NF_PP.p;
};
function NFPassportPanel({ pp, t, mode, setView, lessonsDone, lessonsTotal }) {
  const E = React.createElement;
  if (!pp || !pp.levels) return null;
  const cur = pp.levels.find(x => x.level === pp.current_level) || null;
  const nxt = pp.levels.find(x => x.level === pp.next_level) || null;
  const metN = nxt ? nxt.requirements.filter(r => r.met).length : 0;
  const c = pp.counts || {};
  const box = { border: '1px solid ' + t.border, borderLeft: '3px solid ' + t.accent, borderRadius: 8, padding: '20px 18px', background: t.bg };
  const eyebrow = { fontFamily: "'Space Mono',monospace", fontSize: 12, letterSpacing: '0.14em', color: t.muted, margin: '0 0 10px' };
  const title = { fontFamily: "'Clash Display','Syne',sans-serif", fontWeight: 600, fontSize: 'clamp(20px,4.5vw,26px)', lineHeight: 1.2, color: t.ink, margin: '0 0 6px' };
  const small = { fontSize: 14, lineHeight: 1.6, color: t.muted, margin: '0 0 12px' };
  const heading = cur ? 'Level ' + cur.level + ' \u2014 ' + cur.name : 'Not started';
  const nextLine = nxt ? 'Next: Level ' + nxt.level + ' \u2014 ' + nxt.name + '. ' + metN + ' of ' + nxt.requirements.length + ' requirements met.' : 'You have reached every level.';
  if (mode === 'compact') {
    return E("div", { style: box, role: 'region', 'aria-label': 'Thinking Passport' },
      E("p", { style: eyebrow }, 'YOUR THINKING PASSPORT'),
      E("h2", { style: title }, heading),
      E("p", { style: small }, nextLine),
      E("button", { className: "nf-home-cta-outline", onClick: () => { nfEvent('thinking_record_opened', { source: 'passport' }); setView('record'); } }, 'View Thinking Record'));
  }
  const stat = (k, v) => E("div", { key: k, style: { padding: '8px 0', borderTop: '1px solid ' + t.border, display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 15, color: t.ink } }, E("span", { style: { color: t.muted } }, k), E("span", { style: { fontWeight: 600, textAlign: 'right' } }, v));
  const fmt = (r) => r.need === 1 ? (r.met ? 'Done' : 'Not yet') : r.have + ' of ' + r.need;
  return E("div", { style: box, role: 'region', 'aria-label': 'Thinking Passport' },
    E("p", { style: eyebrow }, 'NEURALFUSION THINKING PASSPORT'),
    E("h2", { style: title }, heading),
    E("p", { style: small }, 'This shows practice you have done in NeuralFusion. It is not an intelligence score and it is not an external accreditation.'),
    stat('CFI baseline', c.cfi_completed ? 'Completed' : 'Not yet'),
    stat('Thinking Challenges', c.challenges || 0),
    stat('Decision Rooms', c.decisions || 0),
    stat('Decision reviews', c.reviews || 0),
    stat('Training', (lessonsDone || 0) + ' of ' + (lessonsTotal || 0) + ' lessons'),
    stat('Latest retest', c.retest ? 'Completed' : 'Not yet'),
    stat('Practice days', c.practice_days || 0),
    nxt && E("div", { style: { marginTop: 18 } },
      E("p", { style: { ...eyebrow, marginBottom: 6 } }, 'TO REACH LEVEL ' + nxt.level + ' \u2014 ' + nxt.name.toUpperCase()),
      nxt.level > 1 && E("p", { style: small }, 'Includes everything in Level ' + (nxt.level - 1) + '.'),
      E("ul", { style: { margin: 0, padding: 0 } }, nxt.requirements.map(r => E("li", { key: r.key, style: { listStyle: 'none', padding: '8px 0', borderTop: '1px solid ' + t.border, fontSize: 15, color: t.ink, display: 'flex', justifyContent: 'space-between', gap: 12 } },
        E("span", null, (r.met ? '\u2713 ' : '\u25cb ') + r.label), E("span", { style: { color: t.muted, whiteSpace: 'nowrap' } }, E("span", { style: { position: 'absolute', left: -9999 } }, r.met ? 'Met. ' : 'Not met. '), fmt(r)))))),
    cur && cur.verification_id && E(NFPassportShare, { key: cur.verification_id, cred: cur, t }),
    pp.levels.filter(x => x.earned).length > 0 && E("p", { style: { ...small, marginTop: 16, marginBottom: 0 } }, pp.levels.filter(x => x.earned).map(x => 'Level ' + x.level + ' earned ' + new Date(x.issued_at).toLocaleDateString()).join(' \u00b7 ')));
}

// ── Public credential verification (Step 7). /verify/<id> is readable without signing in. The server returns only status,
// level, issue date, verification ID and requirement names, nothing about the person (see migration_passport_verify.sql).
// Deep links from the static commercial pages: /?view=cfi, /?view=teams, /?view=lessons, /?view=protocol.
// Allowlisted so a crafted URL can never open an arbitrary or admin view.
const nfDeepLinkView = () => { try { const v = new URLSearchParams(window.location.search).get('view'); return ['cfi', 'teams', 'lessons', 'protocol'].indexOf(v) !== -1 ? v : null; } catch (_) { return null; } };
const nfVerifyIdFromPath = () => { try { const m = window.location.pathname.match(/^\/verify\/(NF-[0-9A-Fa-f]{16})\/?$/); return m ? m[1].toUpperCase() : null; } catch (_) { return null; } };
function NFPassportShare({ cred, t }) {
  const E = React.createElement;
  const [shared, setShared] = useState(!!cred.shared);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const url = window.location.origin + '/verify/' + cred.verification_id;
  const toggle = async (on) => {
    setBusy(true); setErr('');
    try {
      const { data, error } = await sb.rpc('passport_set_sharing', { p_level: cred.level, p_shared: on });
      if (error || !data || !data.ok) throw error || new Error('not ok');
      setShared(on); nfPassportInvalidate();
    } catch (e) { setErr('Could not update sharing. Check your connection and try again.'); }
    setBusy(false);
  };
  const copy = async () => {
    try { await navigator.clipboard.writeText(url); nfNotify('Link copied.'); nfEvent('passport_shared', { method: 'copy', level: cred.level }); }
    catch (_) { setErr('Copying failed. Select the link and copy it.'); }
  };
  const share = async () => {
    if (navigator.share) { try { await navigator.share({ title: 'Verify my NeuralFusion Thinking Passport', url }); nfEvent('passport_shared', { method: 'share', level: cred.level }); } catch (_) {} }
    else copy();
  };
  const p = { fontSize: 14, lineHeight: 1.6, color: t.muted, margin: '0 0 12px' };
  return E("div", { style: { marginTop: 18, paddingTop: 16, borderTop: '1px solid ' + t.border } },
    E("p", { style: { fontFamily: "'Space Mono',monospace", fontSize: 12, letterSpacing: '0.14em', color: t.muted, margin: '0 0 8px' } }, 'SHARE LEVEL ' + cred.level + ' \u2014 ' + cred.name.toUpperCase()),
    !shared
      ? E("div", null,
          E("p", { style: p }, 'Sharing is off. If you turn it on, anyone with the link can see your level, the date you earned it and the requirements met. Nothing else: no answers, decisions, test results or name.'),
          E("button", { className: "btn-primary", disabled: busy, onClick: () => toggle(true), style: { minHeight: 48 } }, busy ? 'Working…' : 'Turn on sharing'))
      : E("div", null,
          E("p", { style: p }, 'Anyone with this link can verify your level. Turn sharing off any time and the link stops working.'),
          E("input", { readOnly: true, value: url, 'aria-label': 'Verification link', onFocus: e => e.target.select(), style: { width: '100%', boxSizing: 'border-box', padding: '12px', fontSize: 16, background: 'transparent', color: t.ink, border: '1px solid ' + t.border, borderRadius: 4, marginBottom: 12 } }),
          E("div", { style: { display: 'flex', flexWrap: 'wrap', gap: 10 } },
            E("button", { className: "btn-primary", onClick: share, style: { minHeight: 48 } }, 'Share passport'),
            E("button", { className: "btn-outline", onClick: copy, style: { minHeight: 48 } }, 'Copy link'),
            E("a", { className: "btn-outline", href: '/verify/' + cred.verification_id, target: '_blank', rel: 'noopener noreferrer', style: { minHeight: 48, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' } }, 'Verify credential'),
            E("button", { className: "btn-outline", disabled: busy, onClick: () => toggle(false), style: { minHeight: 48 } }, 'Stop sharing'))),
    err && E("p", { role: 'alert', style: { fontSize: 14, color: '#E5484D', margin: '10px 0 0' } }, err));
}
function VerifyCredentialView() {
  const E = React.createElement;
  const id = nfVerifyIdFromPath();
  const [res, setRes] = useState({ status: 'loading' });
  useEffect(() => {
    const prevTitle = document.title; document.title = 'NeuralFusion credential verification';
    const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex,nofollow'; document.head.appendChild(m);
    let on = true;
    (async () => {
      if (!id) { setRes({ status: 'done', valid: false }); return; }
      try {
        const { data, error } = await sb.rpc('verify_credential', { p_id: id });
        if (!on) return;
        if (error) setRes({ status: 'error' }); else setRes({ status: 'done', valid: !!(data && data.valid), d: data });
      } catch (_) { if (on) setRes({ status: 'error' }); }
    })();
    return () => { on = false; document.title = prevTitle; if (m.parentNode) m.parentNode.removeChild(m); };
  }, []);
  const box = { maxWidth: 560, margin: '0 auto', padding: '40px 24px' };
  const eyebrow = { fontFamily: "'Space Mono',monospace", fontSize: 12, letterSpacing: '0.14em', color: C.cyan, margin: '0 0 14px' };
  const d = res.d;
  let body;
  if (res.status === 'loading') body = E("p", { role: 'status', style: { fontSize: 16, color: C.muted } }, 'Checking this credential...');
  else if (res.status === 'error') body = E("div", null, E("h1", { style: { fontSize: 22, color: C.text, margin: '0 0 10px' } }, "We couldn't check this credential"), E("p", { style: { fontSize: 16, lineHeight: 1.6, color: C.muted } }, 'Check your connection and reload the page.'));
  else if (!res.valid) body = E("div", null,
    E("h1", { style: { fontSize: 22, color: C.text, margin: '0 0 10px' } }, 'Credential not available'),
    E("p", { style: { fontSize: 16, lineHeight: 1.6, color: C.muted } }, 'This link is not valid, or its owner is not sharing it. A credential is only visible while its owner has sharing turned on.'));
  else body = E("div", null,
    E("h1", { style: { fontSize: 24, color: C.text, margin: '0 0 6px', overflowWrap: 'break-word' } }, 'Verified: Level ' + d.level + ' \u2014 ' + d.level_name),
    E("p", { style: { fontSize: 16, lineHeight: 1.6, color: C.muted, margin: '0 0 20px' } }, 'NeuralFusion Thinking Passport'),
    [['Status', 'Valid'], ['Level', 'Level ' + d.level + ' \u2014 ' + d.level_name], ['Issued', new Date(d.issued_on + 'T00:00:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })], ['Verification ID', d.verification_id]].map(([k, v]) =>
      E("div", { key: k, style: { display: 'flex', justifyContent: 'space-between', gap: 16, padding: '10px 0', borderTop: '1px solid ' + C.border, fontSize: 16 } }, E("span", { style: { color: C.muted } }, k), E("span", { style: { color: C.text, fontWeight: 600, textAlign: 'right', overflowWrap: 'anywhere' } }, v))),
    E("p", { style: { ...eyebrow, margin: '24px 0 8px', color: C.muted } }, 'REQUIREMENTS DEMONSTRATED'),
    E("ul", { style: { margin: 0, padding: 0 } }, (d.requirements || []).map(r => E("li", { key: r.label, style: { listStyle: 'none', padding: '8px 0', borderTop: '1px solid ' + C.border, fontSize: 15, color: C.text } }, '\u2713 ' + (r.need > 1 ? r.label + ': ' + r.need + ' or more' : r.label)))));
  return E("div", { style: { paddingTop: 80, paddingBottom: 100 } },
    E("div", { style: box },
      E("p", { style: eyebrow }, 'NEURALFUSION CREDENTIAL VERIFICATION'),
      body,
      E("p", { style: { fontSize: 14, lineHeight: 1.7, color: C.muted, margin: '28px 0 20px' } }, 'This confirms that a person completed these NeuralFusion practice requirements. It is not an intelligence score, a clinical assessment or an externally accredited qualification. It does not show anyone\u2019s answers, decisions or test results.'),
      E("a", { className: "btn-outline", href: '/', style: { minHeight: 48, display: 'inline-flex', alignItems: 'center', textDecoration: 'none' } }, 'About NeuralFusion')));
}

// ── Storage helpers (all errors surface to the caller; nothing pretends to save) ──
function nfSetSeed(o) { try { window.sessionStorage.setItem('nf_seed', JSON.stringify(o)); } catch (_) {} }
function nfConsumeSeed() { try { const r = window.sessionStorage.getItem('nf_seed'); if (!r) return null; window.sessionStorage.removeItem('nf_seed'); return JSON.parse(r); } catch (_) { return null; } }
// Home -> Vault hand-off: open the decision that is due, ready for its review.
function nfSetReviewFocus(id) { try { window.sessionStorage.setItem('nf_review_focus', String(id)); } catch (_) {} }
function nfConsumeReviewFocus() { try { const r = window.sessionStorage.getItem('nf_review_focus'); if (r) window.sessionStorage.removeItem('nf_review_focus'); return r || null; } catch (_) { return null; } }
const NF_REVIEW_RESULTS = [
  { v: 'worked', label: 'Worked' }, { v: 'partly', label: 'Partly worked' },
  { v: 'didnt', label: "Didn't work" }, { v: 'unfolding', label: 'Still unfolding' },
];
const nfReviewLabel = (d) => { const r = NF_REVIEW_RESULTS.find(x => x.v === d.review_result); return r ? r.label : (d.outcome || ''); };
// Saves a review. New columns come from migration_decision_review.sql. The legacy outcome text is written too so older
// screens keep working; if an old check constraint rejects the new wording we retry with the new columns only.
const nfSaveReview = async (id, patch, legacy) => {
  const run = (p) => sb.from('decision_sessions').update(p).eq('id', id).select().single();
  try {
    let res = await run(Object.assign({}, patch, legacy));
    if (res.error && /23514|check constraint/i.test((res.error.code || '') + ' ' + (res.error.message || ''))) res = await run(patch);
    if (res.error) { console.error('[DECISION REVIEW]', res.error); return { row: null, needsMigration: /PGRST204|42703|column/i.test((res.error.code || '') + ' ' + (res.error.message || '')) }; }
    nfjInvalidate('dec:'); nfPassportInvalidate(); return { row: res.data };
  } catch (e) { console.error('[DECISION REVIEW]', e); return { row: null }; }
};
function nfReadDismissed(uid) { try { const v = JSON.parse(window.localStorage.getItem('nf_dismissed:' + uid) || '[]'); return Array.isArray(v) ? v : []; } catch (_) { return []; } }
function nfWriteDismissed(uid, list) { try { window.localStorage.setItem('nf_dismissed:' + uid, JSON.stringify(list.slice(-200))); } catch (_) {} }

// Anonymous (signed-out) events go to public_events. Privacy rules: allowlisted names only, a random per-tab
// session id (sessionStorage, never a cookie, never linked to an account), path without query string, a coarse
// traffic source, and nothing sent at all when the browser says Do Not Track or Global Privacy Control.
const NF_PUBLIC_EVENTS = ['landing_viewed', 'primary_cta_clicked', 'secondary_cta_clicked', 'pathway_clicked', 'core_loop_stage_viewed'];
function nfTrackingBlocked() {
  try { return navigator.doNotTrack === '1' || window.doNotTrack === '1' || navigator.globalPrivacyControl === true; } catch (_) { return false; }
}
function nfSessionId() {
  try {
    let s = window.sessionStorage.getItem('nf_sid');
    if (!s) { s = (window.crypto && window.crypto.randomUUID) ? window.crypto.randomUUID() : (Date.now().toString(36) + Math.random().toString(36).slice(2, 12)); window.sessionStorage.setItem('nf_sid', s); }
    return s;
  } catch (_) { return null; }
}
function nfTrafficSource() {
  try {
    const tok = (v) => (typeof v === 'string' && /^[a-z0-9_.\-]{1,40}$/i.test(v)) ? v.toLowerCase() : null;
    const u = tok(new URLSearchParams(window.location.search).get('utm_source'));
    if (u) return u;
    if (document.referrer) { const h = new URL(document.referrer).hostname.replace(/^www\./, ''); if (h && h !== window.location.hostname.replace(/^www\./, '')) return h.slice(0, 40); }
  } catch (_) {}
  return 'direct';
}
function nfOncePerSession(key, fn) {
  try { if (window.sessionStorage.getItem(key)) return; window.sessionStorage.setItem(key, '1'); } catch (_) {}
  fn();
}
function nfPublicEvent(name, clean) {
  if (NF_PUBLIC_EVENTS.indexOf(name) === -1 || nfTrackingBlocked()) return;
  const sid = nfSessionId(); if (!sid) return;
  try {
    sb.from('public_events').insert({ session_id: sid, event_name: name, page: window.location.pathname.slice(0, 80), source: name === 'landing_viewed' ? nfTrafficSource() : null, props: clean })
      .then(x => { if (x && x.error) console.warn('[NF PUBLIC EVENT]', x.error.message); });
  } catch (_) {}
}

// Privacy-conscious events: names plus small numeric/short-string props only. Never session text.
function nfEvent(name, props) {
  const clean = {};
  Object.keys(props || {}).forEach(k => { const v = props[k]; if (typeof v === 'number' || typeof v === 'boolean' || (typeof v === 'string' && v.length <= 40)) clean[k] = v; });
  try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: 'nf_' + name }, clean)); } catch (_) {}
  try {
    sb.auth.getSession().then(r => {
      const s = r && r.data && r.data.session;
      if (!s) { nfPublicEvent(name, clean); return null; }
      return sb.from('product_events').insert({ user_id: s.user.id, event_name: name, props: clean }).then(x => { if (x.error) console.warn('[NF EVENT]', x.error.message); });
    }).catch(() => {});
  } catch (_) {}
}

const nfSaveDraft = async (uid, d) => {
  try {
    const { error } = await sb.from('thinking_drafts').upsert({ user_id: uid, problem: String(d.problem || '').slice(0, 2000), answers: d.answers, step_index: d.stepIndex, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
    if (error) throw error; return true;
  } catch (e) { console.error('[DRAFT SAVE]', e); return false; }
};
const nfLoadDraft = async (uid) => {
  const { data, error } = await sb.from('thinking_drafts').select('problem,answers,step_index,updated_at').eq('user_id', uid).maybeSingle();
  if (error) throw error; return data || null;
};
const nfClearDraft = async (uid) => {
  try { const { error } = await sb.from('thinking_drafts').delete().eq('user_id', uid); if (error) throw error; return true; }
  catch (e) { console.error('[DRAFT CLEAR]', e); return false; }
};
const nfLoadFeedDecisions = async (uid) => {
  const { data, error } = await sb.from('decision_sessions')
    .select('id,title,status,next_action,review_date,reviewed_at,outcome,lesson_learned,key_uncertainty,confidence,created_at,action_completed_at,decompose_response,sense_response,expand_response,reflect_response')
    .eq('user_id', uid).order('created_at', { ascending: false }).limit(100);
  if (error) throw error; return data || [];
};
const nfLoadChallengeRows = async (uid) => {
  const { data, error } = await sb.from('thinking_challenge_responses')
    .select('challenge_id,challenge_date,choice_key,reasoning,applies').eq('user_id', uid).order('challenge_date', { ascending: false }).limit(90);
  if (error) throw error; return data || [];
};
const NF_ROW_COLS = 'challenge_id,challenge_date,choice_key,reasoning,applies';
const nfSaveChallengeRow = async (uid, r) => {
  const base = {
    user_id: uid, challenge_id: r.challenge_id, challenge_date: r.date, choice_key: r.choice,
    reasoning: r.reasoning ? String(r.reasoning).slice(0, 1000) : null, applies: typeof r.applies === 'boolean' ? r.applies : null,
  };
  // Timing is only written on first completion (r.started_at present), so the "apply" step never overwrites it.
  const extra = {};
  if (r.started_at) {
    extra.started_at = r.started_at; extra.completed_at = new Date().toISOString();
    if (typeof r.time_spent_seconds === 'number') extra.time_spent_seconds = Math.max(0, Math.min(3600, Math.round(r.time_spent_seconds)));
  }
  const run = async (payload) => sb.from('thinking_challenge_responses').upsert(payload, { onConflict: 'user_id,challenge_date' }).select(NF_ROW_COLS).single();
  try {
    let res = await run(Object.assign({}, base, extra));
    // Columns missing (migration_challenge_attempts.sql not run yet): save the answer without timing rather than lose it.
    if (res.error && Object.keys(extra).length && /PGRST204|42703|column/i.test((res.error.code || '') + ' ' + (res.error.message || ''))) res = await run(base);
    if (res.error) throw res.error; nfPassportInvalidate(); return res.data;
  } catch (e) { console.error('[CHALLENGE SAVE]', e); return null; }
};
const nfDeleteDecision = async (id) => {
  try { const { error } = await sb.from('decision_sessions').delete().eq('id', id); if (error) throw error; nfjInvalidate('dec:'); return true; }
  catch (e) { console.error('[DECISION DELETE]', e); return false; }
};

// ── Today's challenge (also used for earlier days) ──────────────────
function NFChallenge({ user, date, ch, why: whyPick, latestOpen, row, setView, onSaved, defaultOpen, openSignal }) {
  const E = React.createElement;
  const [open, setOpen] = useState(!!defaultOpen);
  const [choice, setChoice] = useState('');
  const [why, setWhy] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const t0 = useRef(defaultOpen ? Date.now() : null); // when the person actually began (for time spent)
  const done = !!row;
  const picked = done ? ch.options.find(o => o.key === row.choice_key) : null;
  const modeName = ch.mode.charAt(0).toUpperCase() + ch.mode.slice(1);

  const canSubmit = !!choice || why.trim().length > 0;
  const submit = async () => {
    if (!canSubmit || busy) return;
    setBusy(true); setErr('');
    // If the person only wrote their reasoning and did not tap a block, save it as a written answer.
    const began = t0.current || Date.now();
    const saved = await nfSaveChallengeRow(user.id, { challenge_id: ch.id, date, choice: choice || 'written', reasoning: why.trim(), started_at: new Date(began).toISOString(), time_spent_seconds: (Date.now() - began) / 1000 });
    setBusy(false);
    if (saved) { nfEvent('daily_challenge_completed', { challenge: ch.id, mode: ch.mode }); onSaved(saved); }
    else setErr("Couldn't save your answer right now. Check your connection and try again.");
  };
  const applyToDecision = () => { nfEvent('primary_cta_clicked', { where: 'challenge_decision' }); nfSetSeed({ problem: String(latestOpen.title || '').slice(0, 300), source: 'challenge' }); setView('protocol'); };
  const apply = async (yes) => {
    if (busy) return;
    setBusy(true);
    const saved = await nfSaveChallengeRow(user.id, { challenge_id: ch.id, date, choice: row.choice_key, reasoning: row.reasoning, applies: yes });
    setBusy(false);
    if (saved) onSaved(saved);
    if (yes) { nfEvent('primary_cta_clicked', { where: 'challenge' }); nfSetSeed({ problem: ch.seed, source: 'challenge' }); setView('protocol'); }
  };
  const open_ = () => { if (!open) t0.current = Date.now(); if (!open) nfEvent('daily_challenge_started', { challenge: ch.id, mode: ch.mode }); setOpen(true); };

  useEffect(() => { if (openSignal && !done) open_(); }, [openSignal]);

  return E("div", { className: "nf-feed-block" },
    E("h3", { className: "nf-feed-title" }, ch.title),
    E("div", { className: "nf-feed-meta" }, NF_WEEKDAY_MODE[nfWeekday(date)] === ch.mode ? NF_WEEKDAY_NAME[nfWeekday(date)] + ' practice \u00b7 ' : '', modeName, ' \u00b7 ', ch.minutes, ' min', done ? ' \u00b7 Done' : ''),
    whyPick && !done && E("p", { className: "nf-feed-note" }, 'Chosen because your answers in the ' + whyPick + ' stage have been the shortest in your saved sessions. That is about how much you wrote, not how well you think.'),
    E("p", { className: "nf-feed-scenario" }, ch.scenario),
    !open && !done && E("button", { className: "nf-home-cta-outline", onClick: open_ }, 'Try this challenge'),
    open && !done && E("div", null,
      E("fieldset", { style: { border: 'none', padding: 0, margin: '0 0 14px' } },
        E("legend", { className: "nf-feed-why-label", style: { marginTop: 0, marginBottom: 12, padding: 0 } }, 'What would you do? Tap one answer:'),
        ch.options.map(o => E("label", { key: o.key, className: "nf-feed-opt" + (choice === o.key ? ' nf-feed-opt-on' : '') },
          E("input", { type: 'radio', name: 'nfc-' + date, value: o.key, checked: choice === o.key, onChange: () => setChoice(o.key) }),
          E("span", { className: "nf-feed-opt-dot", 'aria-hidden': 'true' }),
          E("span", { className: "nf-feed-opt-text" }, o.label)))),
      E("label", { className: "nf-feed-why-label", htmlFor: 'nfc-why-' + date }, 'Or share your reasoning'),
      E("p", { className: "nf-feed-why-help" }, 'Prefer not to tap an answer? Write what you would do and why, then submit.'),
      E("textarea", { id: 'nfc-why-' + date, className: "nf-feed-ta", rows: 4, maxLength: 1000, value: why, onChange: e => setWhy(e.target.value), placeholder: 'Write your thinking here, in your own words...' }),
      err && E("div", { role: 'alert', className: "nf-feed-err" }, err),
      E("button", { className: "nf-home-cta-primary", onClick: submit, disabled: !canSubmit || busy, style: { marginTop: 14, opacity: !canSubmit || busy ? 0.5 : 1 } }, busy ? 'Saving...' : 'See the trade-offs')),
    done && E("div", null,
      picked && E("p", { className: "nf-feed-body" }, E("strong", null, 'You chose: '), picked.label),
      row.reasoning && E("p", { className: "nf-feed-body" }, E("strong", null, picked ? 'Your reasoning: ' : 'You wrote: '), row.reasoning),
      picked && E("p", { className: "nf-feed-body" }, picked.feedback),
      !picked && ch.options.length > 0 && E("p", { className: "nf-feed-body" }, E("strong", null, 'The trade-offs: '), ch.options.map(o => o.label + ' ' + o.feedback).join(' ')),
      E("p", { className: "nf-feed-body" }, ch.explanation),
      E("p", { className: "nf-feed-body", style: { fontWeight: 600 } }, ch.application),
      E("div", { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
        latestOpen && latestOpen.title && E("button", { className: "nf-home-cta-primary", onClick: applyToDecision }, 'Apply it to: ' + String(latestOpen.title).slice(0, 40)),
        E("button", { className: latestOpen && latestOpen.title ? "nf-home-cta-outline" : "nf-home-cta-primary", onClick: () => apply(true), disabled: busy }, latestOpen && latestOpen.title ? 'A different situation' : 'Yes, think it through'),
        row.applies === null || row.applies === undefined ? E("button", { className: "nf-home-cta-outline", onClick: () => apply(false), disabled: busy }, 'Not right now') : null)));
}

// ── The Thinking Feed ───────────────────────────────────────────────
function ThinkingFeed({ user, setView, cfiHistory, completedLessons, hasCfi, mode, firstName }) {
  const E = React.createElement;
  const today = nfLocalDate();
  const reduced = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const [q, setQ] = useState('');
  const [hint, setHint] = useState(false);
  const [rot, setRot] = useState(0);
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine !== false);
  const [data, setData] = useState({ status: 'loading', decisions: [], rows: [], draft: null, errors: {} });
  const [dismissed, setDismissed] = useState(() => nfReadDismissed(user.id));
  const [busyId, setBusyId] = useState(null);
  const [lib, setLib] = useState(NF_CHALLENGES);
  const taRef = useRef(null);
  const isFeed = mode === 'feed';
  const [ctxId, setCtxId] = useState('');
  const [pp, setPp] = useState(null);
  const [openSignal, setOpenSignal] = useState(0); // bumped by the next-step button to open today's challenge
  useEffect(() => { let on = true; nfLoadLibrary().then(l => { if (on) setLib(l); }); return () => { on = false; }; }, []);

  const load = useCallback(async () => {
    const errors = {};
    const [decisions, rows, draft] = await Promise.all([
      nfLoadFeedDecisions(user.id).catch(() => { errors.decisions = true; return []; }),
      nfLoadChallengeRows(user.id).catch(() => { errors.rows = true; return []; }),
      nfLoadDraft(user.id).catch(() => { errors.draft = true; return null; }),
    ]);
    setData({ status: 'ready', decisions, rows, draft, errors });
  }, [user.id]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);
  useEffect(() => {
    if (reduced || q) return undefined;
    const t = setInterval(() => setRot(r => r + 1), 9000);
    return () => clearInterval(t);
  }, [reduced, q]);

  const offset = reduced ? (nfDayNumber(today) % NF_EXAMPLES.length) : (rot + (nfDayNumber(today) % NF_EXAMPLES.length));
  const ctxObj = NF_CONTEXTS.find(c => c.id === ctxId) || null;
  const chips = ctxObj ? ctxObj.examples : [0, 1, 2].map(i => NF_EXAMPLES[(offset + i) % NF_EXAMPLES.length]);

  const start = () => {
    const t = q.trim().replace(/\s+/g, ' ');
    if (t.length < 4) { setHint(true); if (taRef.current) taRef.current.focus(); return; }
    nfEvent('primary_cta_clicked', { where: 'feed', context: ctxId || 'none' });
    nfSetSeed({ problem: t.slice(0, 1500), source: 'feed', context: ctxId || '' });
    setView('protocol');
  };
  const dismiss = (key, kind) => {
    const next = dismissed.concat(key); setDismissed(next); nfWriteDismissed(user.id, next);
    nfEvent(kind || 'prompt_dismissed', {});
  };
  const snooze = async (d, days) => {
    setBusyId(d.id);
    const row = await updateDecisionSession(d.id, { review_date: nfAddDays(today, days) });
    setBusyId(null);
    if (row) load(); else nfNotify("Couldn't update that right now. Please try again.", { type: 'error' });
  };
  const markDone = async (d) => {
    setBusyId(d.id);
    const row = await updateDecisionSession(d.id, { action_completed_at: new Date().toISOString() });
    setBusyId(null);
    if (row) { nfEvent('follow_up_completed', { source: 'feed' }); load(); } else nfNotify("Couldn't update that right now. Please try again.", { type: 'error' });
  };
  const resume = () => { nfEvent('saved_session_revisited', { kind: 'draft' }); nfSetSeed({ resume: true, source: 'resume' }); setView('protocol'); };
  const discard = async () => { const ok = await nfClearDraft(user.id); if (ok) load(); else nfNotify("Couldn't remove that right now.", { type: 'error' }); };

  const ready = data.status === 'ready';
  const rowFor = (date) => data.rows.find(r => r.challenge_date === date) || null;
  const onChallengeSaved = (saved) => setData(prev => ({ ...prev, rows: [saved].concat(prev.rows.filter(r => r.challenge_date !== saved.challenge_date)) }));
  const followUps = ready ? nfFollowUps(data.decisions, today).filter(f => dismissed.indexOf(f.key) < 0) : [];
  const mirror = ready ? nfMirrorObservations(data.decisions).filter(m => dismissed.indexOf(m.key) < 0) : [];
  const reviewed = data.decisions.filter(d => d.status === 'reviewed').length;
  const hasProgress = data.decisions.length > 0 || data.rows.length > 0;
  const earlier = nfEarlierDates(today, 6);
  const pick = ready ? nfPickChallenge(today, lib, data.decisions, data.rows) : null;
  const stats = nfPracticeStats(data.decisions, data.rows, today);
  useEffect(() => { if (data.status !== 'ready' || !isFeed) return undefined; let on = true; nfPassportSync(user.id).then(p => { if (on) setPp(p); }); return () => { on = false; }; }, [user.id, data.status, data.rows.length, data.decisions.length, stats.reviewed]);
  const reviewItem = followUps.find(f => f.kind !== 'stale') || null;
  const dueReview = reviewItem ? { d: reviewItem.d, key: reviewItem.key, text: 'You saved \u201c' + String(reviewItem.d.title || 'a decision').slice(0, 80) + '\u201d '
    + (() => { const n = reviewItem.d.created_at ? nfDaysBetween(nfLocalDate(new Date(reviewItem.d.created_at)), today) : 0; return n < 1 ? 'today' : n + (n === 1 ? ' day ago' : ' days ago'); })() + '. What happened?' } : null;
  const next = ready ? nfNextAction({ hasCfi: !!hasCfi, cfiHistory, completedLessons: completedLessons || 0, decisions: data.decisions, rows: data.rows, today, errors: data.errors, dueReview }) : null;
  const dueKey = dueReview ? dueReview.key + '@' + today : '';
  useEffect(() => { if (!dueKey) return; try { if (window.sessionStorage.getItem('nf_due:' + dueKey)) return; window.sessionStorage.setItem('nf_due:' + dueKey, '1'); } catch (_) {} nfEvent('decision_review_due', {}); }, [dueKey]);
  const goTo = (el) => { if (el && el.scrollIntoView) el.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' }); };
  const runNext = () => {
    nfEvent('next_action_clicked', { action: next.key });
    if (next.key === 'review' && dueReview) nfSetReviewFocus(dueReview.d.id);
    if (next.go) { setView(next.go); return; }
    if (next.act === 'challenge') { setOpenSignal(n => n + 1); goTo(document.getElementById('nf-today-challenge')); return; }
    if (next.act === 'decision') { if (isFeed) { setView('home'); return; } goTo(document.getElementById('nf-ask')); if (taRef.current) taRef.current.focus({ preventScroll: true }); }
  };
  const stageLabel = data.draft ? 'Stage ' + (Math.min(Math.max(Number(data.draft.step_index) || 0, 0), 3) + 1) + ' of 4' : '';

  const css = `
    .nf-feed-eyebrow { font-family:'Space Mono',monospace; font-size:12px; letter-spacing:0.14em; color:${H.faint}; margin:0 0 14px; }
    .nf-feed-ta { width:100%; box-sizing:border-box; font:inherit; font-size:17px; line-height:1.5; padding:14px 16px; min-height:96px; background:${C.surface}; color:${H.ink}; border:1px solid ${H.borderStrong}; border-radius:6px; resize:vertical; }
    .nf-feed-ta:focus-visible { outline:2px solid ${H.gold}; outline-offset:2px; }
    .nf-feed-chip { font:inherit; font-size:14px; line-height:1.4; text-align:left; padding:10px 14px; min-height:44px; background:transparent; color:${H.muted}; border:1px solid ${H.border}; border-radius:6px; cursor:pointer; }
    .nf-feed-chip:hover { border-color:${H.goldDeep}; color:${H.ink}; }
    .nf-feed-chip:focus-visible, .nf-feed-link:focus-visible { outline:2px solid ${H.gold}; outline-offset:2px; }
    .nf-feed-sec { border-top:1px solid ${H.border}; padding:28px 0 4px; margin-top:32px; }
    .nf-feed-meta { font-family:'Space Mono',monospace; font-size:12px; letter-spacing:0.08em; color:${H.faint}; text-transform:uppercase; margin:0 0 10px; }
    .nf-feed-scenario { font-size:18px; line-height:1.6; color:${H.ink}; margin:0 0 16px; }
    .nf-feed-body { font-size:16px; line-height:1.7; color:${H.muted}; margin:0 0 12px; }
    .nf-feed-opt { position:relative; display:flex; gap:14px; align-items:center; width:100%; box-sizing:border-box; min-height:64px; padding:16px 18px; margin:0 0 12px; border:1.5px solid ${H.borderStrong}; border-radius:8px; cursor:pointer; font-size:17px; line-height:1.55; color:${H.ink}; background:${C.surface}; transition:border-color .15s, background .15s; }
    .nf-feed-opt:hover { border-color:${H.goldDeep}; }
    .nf-feed-opt-on { border-color:${H.gold}; box-shadow:0 0 0 1px ${H.gold}; }
    .nf-feed-opt input { position:absolute; opacity:0; width:1px; height:1px; margin:0; padding:0; pointer-events:none; }
    .nf-feed-opt:focus-within { outline:2px solid ${H.gold}; outline-offset:2px; }
    .nf-feed-opt-dot { flex:0 0 24px; width:24px; height:24px; border-radius:50%; border:2px solid ${H.borderStrong}; box-sizing:border-box; display:flex; align-items:center; justify-content:center; }
    .nf-feed-opt-on .nf-feed-opt-dot { border-color:${H.gold}; background:${H.gold}; }
    .nf-feed-opt-on .nf-feed-opt-dot::after { content:''; width:8px; height:8px; border-radius:50%; background:#151513; }
    .nf-feed-opt-text { flex:1 1 auto; min-width:0; font-size:17px; line-height:1.55; color:${H.ink}; }
    .nf-feed-title { font-family:'Clash Display','Syne',sans-serif; font-weight:600; font-size:20px; letter-spacing:0.02em; color:${H.ink}; margin:0 0 4px; }
    .nf-feed-why-label { display:block; font-size:17px; font-weight:600; color:${H.ink}; margin:20px 0 4px; }
    .nf-feed-why-help { font-size:15px; line-height:1.5; color:${H.muted}; margin:0 0 10px; }
    .nf-feed-ta::placeholder { color:${H.muted}; opacity:0.85; font-size:16px; }
    .nf-feed-err { font-size:14px; color:#E5484D; margin-top:10px; }
    .nf-feed-link { background:none; border:none; padding:0; font:inherit; color:${H.goldDeep}; text-decoration:underline; cursor:pointer; min-height:44px; }
    .nf-feed-row { display:flex; gap:12px; flex-wrap:wrap; align-items:center; }
    .nf-feed-note { font-size:14px; line-height:1.6; color:${H.faint}; margin:0 0 12px; }
    .nf-feed-card { border:1px solid ${H.border}; border-left:3px solid ${H.gold}; border-radius:8px; padding:22px 20px; background:${C.surface}; margin:0 0 8px; }
    .nf-feed-stats { display:grid; grid-template-columns:repeat(3, 1fr); gap:12px; margin:0 0 10px; }
    .nf-feed-stat b { display:block; font-family:'Clash Display','Syne',sans-serif; font-weight:600; font-size:26px; color:${H.ink}; line-height:1.2; }
    .nf-feed-stat span { font-size:14px; line-height:1.4; color:${H.muted}; }
    @media (max-width:560px) { .nf-feed-scenario { font-size:17px; } }
  `;

  return E("div", null, E("style", null, css),
    !online && E("div", { role: 'status', className: "nf-feed-note", style: { marginBottom: 16 } }, 'You are offline. You can start thinking now, but saving needs a connection.'),
    // Your next step: ONE recommendation (Thinking Feed page)
    isFeed && E("div", { className: "nf-feed-card" },
      E("p", { className: "nf-feed-eyebrow" }, 'TODAY \u00b7 YOUR NEXT STEP'),
      next ? E("div", null,
        E("h1", { style: { ...hDisplay, fontWeight: 600, fontSize: 'clamp(24px,5.5vw,34px)', lineHeight: 1.2, color: H.ink, margin: '0 0 10px' } }, next.title),
        E("p", { className: "nf-feed-body", style: { marginBottom: 16 } }, next.text),
        E("div", { className: "nf-feed-row" },
          E("button", { className: "nf-home-cta-primary", onClick: runNext }, next.cta),
          next.key === 'review' && dueReview && E("button", { className: "nf-feed-link", disabled: busyId === dueReview.d.id, onClick: () => snooze(dueReview.d, 7) }, 'Ask me in a week'),
          next.key === 'review' && dueReview && E("button", { className: "nf-feed-link", onClick: () => dismiss(dueReview.key, 'followup_dismissed') }, 'Dismiss')))
      : E("p", { className: "nf-feed-body", role: 'status' }, 'Loading your next step...')),

    // Today's challenge
    isFeed && E("div", { id: 'nf-today-challenge', className: "nf-feed-sec", style: { marginTop: 24 } },
      E("p", { className: "nf-feed-eyebrow" }, "TODAY'S THINKING CHALLENGE"),
      ready && pick && pick.ch ? E(NFChallenge, { key: today + (rowFor(today) ? ':done' : ':open') + pick.ch.id, user, date: today, ch: pick.ch, why: pick.why, latestOpen: data.decisions.find(d => d.status === 'open') || null, row: rowFor(today), setView, onSaved: onChallengeSaved, openSignal }) : E("p", { className: "nf-feed-note" }, 'Loading today\'s challenge...'),
      data.errors.rows && E("p", { className: "nf-feed-note" }, "Your saved challenge answers couldn't be loaded right now. You can still read today's challenge."),
      earlier.length > 0 && E("details", { style: { marginTop: 18 } },
        E("summary", { className: "nf-feed-meta", style: { cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center' } }, 'Earlier challenges'),
        E("p", { className: "nf-feed-note" }, 'Open any of these whenever you like. Missing a day costs nothing.'),
        earlier.map(d => { const r = rowFor(d); const c = (r && lib.find(x => x.id === r.challenge_id)) || nfScheduled(lib, d);
          return E("details", { key: d, style: { borderTop: `1px solid ${H.border}`, padding: '4px 0' } },
            E("summary", { style: { cursor: 'pointer', minHeight: 48, display: 'flex', alignItems: 'center', color: H.ink, fontSize: 16 } }, c.title, r ? '  \u00b7 Done' : ''),
            E("div", { style: { padding: '8px 0 16px' } }, E(NFChallenge, { user, date: d, ch: c, row: r, setView, onSaved: onChallengeSaved, defaultOpen: true })));
        }))),

    // One decision to review
    !isFeed && ready && dueReview && E("div", { className: "nf-feed-sec" },
      E("p", { className: "nf-feed-eyebrow" }, 'ONE DECISION TO REVIEW'),
      E("p", { className: "nf-feed-scenario", style: { marginBottom: 12 } }, dueReview.text),
      E("div", { className: "nf-feed-row" },
        E("button", { className: "nf-home-cta-primary", onClick: () => { nfEvent('decision_review_opened', { source: 'home' }); nfSetReviewFocus(dueReview.d.id); setView('decisions'); } }, 'Review today'),
        E("button", { className: "nf-feed-link", disabled: busyId === dueReview.d.id, onClick: () => snooze(dueReview.d, 7) }, 'Ask me in a week'),
        E("button", { className: "nf-feed-link", onClick: () => dismiss(dueReview.key, 'followup_dismissed') }, 'Dismiss'))),

    // Your current practice (real counts only)
    isFeed && ready && E("div", { className: "nf-feed-sec" },
      E("p", { className: "nf-feed-eyebrow" }, 'YOUR CURRENT PRACTICE'),
      E("div", { className: "nf-feed-stats" },
        E("div", { className: "nf-feed-stat" }, E("b", null, stats.total), E("span", null, stats.total === 1 ? 'day practiced' : 'days practiced')),
        E("div", { className: "nf-feed-stat" }, E("b", null, stats.challenges), E("span", null, stats.challenges === 1 ? 'challenge' : 'challenges')),
        E("div", { className: "nf-feed-stat" }, E("b", null, stats.reviewed), E("span", null, stats.reviewed === 1 ? 'decision reviewed' : 'decisions reviewed'))),
      E("p", { className: "nf-feed-note" }, stats.week + (stats.week === 1 ? ' day' : ' days') + ' this week \u00b7 ' + stats.saved + (stats.saved === 1 ? ' decision saved' : ' decisions saved') + (data.rows.length >= 90 || data.decisions.length >= 100 ? ' \u00b7 counts cover your most recent records' : '')),
      data.decisions.length > 0 && E("button", { className: "nf-feed-link", onClick: () => setView('decisions') }, 'Open my decisions')),

    // Your Thinking Record / Passport (server-computed; hidden until the migration is applied)
    isFeed && ready && pp && E("div", { className: "nf-feed-sec" }, E(NFPassportPanel, { pp, mode: 'compact', setView, t: { ink: H.ink, muted: H.muted, border: H.border, accent: H.goldDeep, bg: C.surface } })),
    isFeed && ready && !pp && E("div", { className: "nf-feed-sec" }, E("button", { className: "nf-feed-link", onClick: () => { nfEvent('thinking_record_opened', { source: 'home' }); setView('record'); } }, 'View my Thinking Record')),

    !isFeed && E("div", { id: 'nf-ask', className: "nf-feed-sec", style: { borderTop: 'none', marginTop: 0, paddingTop: 0 } },
    E("p", { className: "nf-feed-eyebrow" }, firstName ? 'Hello, ' + firstName : 'Hello'),
    E("h1", { style: { ...hDisplay, fontWeight: 600, fontSize: 'clamp(26px,5.5vw,36px)', lineHeight: 1.2, color: H.ink, margin: '0 0 10px' } }, "What are you working through today?"),
    E("p", { className: "nf-feed-body", style: { marginBottom: 18 } }, "Bring a decision, challenge or problem. Work through it using four different thinking perspectives."),
    E("div", { role: 'group', 'aria-label': 'Type of problem', style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 } },
      NF_CONTEXTS.map(c => E("button", { key: c.id, type: 'button', 'aria-pressed': ctxId === c.id, className: "nf-feed-chip", style: ctxId === c.id ? { borderColor: H.gold, color: H.ink, boxShadow: `0 0 0 1px ${H.gold}` } : null, onClick: () => setCtxId(ctxId === c.id ? '' : c.id) }, c.label))),
    E("label", { htmlFor: 'nf-feed-q', style: { position: 'absolute', left: -9999 } }, 'What are you trying to figure out?'),
    E("textarea", { id: 'nf-feed-q', ref: taRef, className: "nf-feed-ta", rows: 3, maxLength: 1500, value: q, onChange: e => { setQ(e.target.value); if (hint) setHint(false); }, placeholder: 'What are you trying to figure out?' }),
    hint && E("div", { role: 'alert', className: "nf-feed-err" }, 'Write a few words about what you are working through, then start.'),
    E("div", { style: { margin: '14px 0 0' } }, E("button", { className: "nf-home-cta-primary", onClick: start }, 'Start a thinking session')),
    E("div", { style: { display: 'flex', flexDirection: 'column', gap: 8, marginTop: 16, alignItems: 'flex-start' } },
      chips.map(c => E("button", { key: c, className: "nf-feed-chip", onClick: () => { setQ(c); if (taRef.current) taRef.current.focus(); } }, c)))),

    // Continue a saved, unfinished session
    !isFeed && ready && data.draft && E("div", { className: "nf-feed-sec" },
      E("p", { className: "nf-feed-eyebrow" }, 'CONTINUE YOUR LAST THINKING SESSION'),
      E("p", { className: "nf-feed-scenario", style: { marginBottom: 6 } }, String(data.draft.problem || 'Untitled question').slice(0, 160)),
      E("p", { className: "nf-feed-note" }, stageLabel, ' \u00b7 not saved to My decisions yet'),
      E("div", { className: "nf-feed-row" },
        E("button", { className: "nf-home-cta-primary", onClick: resume }, 'Continue'),
        E("button", { className: "nf-feed-link", onClick: discard }, 'Discard this draft'))),

    // Return-to-context prompts
    !isFeed && followUps.filter(f => !dueReview || f.key !== dueReview.key).length > 0 && E("div", { className: "nf-feed-sec" },
      E("p", { className: "nf-feed-eyebrow" }, 'PICK UP WHERE YOU LEFT OFF'),
      followUps.filter(f => !dueReview || f.key !== dueReview.key).map(f => { const d = f.d; const title = d.title || 'a decision'; const busy = busyId === d.id;
        return E("div", { key: f.key, style: { marginBottom: 22 } },
          E("p", { className: "nf-feed-scenario", style: { marginBottom: 12 } },
            f.kind === 'action' ? 'You planned this next action for "' + title + '": ' + d.next_action + '. Have you had a chance to take it?'
            : f.kind === 'review' ? 'The review date for "' + title + '" has arrived. Do you want to record what happened?'
            : 'You saved "' + title + '" a while ago. Is it still relevant?'),
          E("div", { className: "nf-feed-row" },
            f.kind === 'action' && E("button", { className: "nf-home-cta-primary", disabled: busy, onClick: () => markDone(d) }, 'I did it'),
            f.kind !== 'stale' && E("button", { className: f.kind === 'action' ? "nf-home-cta-outline" : "nf-home-cta-primary", onClick: () => { nfEvent('saved_session_revisited', { kind: 'followup' }); setView('decisions'); } }, 'Record what happened'),
            f.kind === 'stale' && E("button", { className: "nf-home-cta-outline", disabled: busy, onClick: () => snooze(d, 14) }, 'Still relevant'),
            f.kind !== 'stale' && E("button", { className: "nf-feed-link", disabled: busy, onClick: () => snooze(d, 7) }, 'Ask me in a week'),
            E("button", { className: "nf-feed-link", onClick: () => dismiss(f.key, 'followup_dismissed') }, 'Dismiss')));
      })),

    // Where to go next (Home only): plain links, no extra cards
    !isFeed && E("div", { className: "nf-feed-sec" },
      E("p", { className: "nf-feed-eyebrow" }, 'ALSO TODAY'),
      E("div", { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start', gap: 2 } },
        !hasCfi && E("button", { className: "nf-feed-link", onClick: () => setView('cfi') }, 'Take the CFI to see your thinking profile'),
        E("button", { className: "nf-feed-link", onClick: () => setView('feed') }, "Today's thinking challenge"),
        E("button", { className: "nf-feed-link", onClick: () => setView('lessons') }, 'Thinking development'),
        ready && data.decisions.length > 0 && E("button", { className: "nf-feed-link", onClick: () => setView('decisions') }, 'My decisions'))),

    // Thinking Mirror
    isFeed && ready && (mirror.length > 0 || (data.decisions.length < 2 && !data.errors.decisions)) && E("div", { className: "nf-feed-sec" },
      E("p", { className: "nf-feed-eyebrow" }, 'THE THINKING MIRROR'),
      mirror.length === 0
        ? E("p", { className: "nf-feed-body" }, 'Save a couple of thinking sessions and the Mirror can point out patterns in your own work. It has nothing to show yet.')
        : mirror.map(m => E("div", { key: m.key, style: { marginBottom: 20 } },
            E("p", { className: "nf-feed-scenario", style: { marginBottom: 6 } }, m.text),
            E("p", { className: "nf-feed-note" }, 'An observation from ', m.basis, ' of your own records. It is a question, not a conclusion about you.'),
            E("div", { className: "nf-feed-row" },
              E("button", { className: "nf-feed-link", onClick: () => dismiss(m.key, 'mirror_corrected') }, 'Not quite right'),
              E("button", { className: "nf-feed-link", onClick: () => dismiss(m.key, 'mirror_dismissed') }, 'Dismiss'))))),
    ready && data.errors.decisions && E("p", { className: "nf-feed-note", style: { marginTop: 24 } }, "Your saved decisions couldn't be loaded right now. ", E("button", { className: "nf-feed-link", onClick: load }, 'Try again'))
  );
}

// ═══════════════════════════════════════════════════════════════════
//  PUBLIC LANDING PAGE (signed out)
//  Navy / electric blue / controlled violet. Self-contained: all styles scoped under .nfl.
//  Core Loop here follows the implemented sequence: Decompose → Sense → Expand → Reflect → Fuse.
// ═══════════════════════════════════════════════════════════════════
function LandingView({ setView, setShowAuth }) {
  const E = React.createElement;
  const [stage, setStage] = useState(0);
  const tabRefs = useRef([]);
  // Deep links such as /#core-loop: the sections only exist after React renders, so scroll once they do.
  useEffect(() => {
    const id = (window.location.hash || '').slice(1);
    if (!id) return;
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ block: 'start' });
  }, []);
  useEffect(() => { nfOncePerSession('nf_lv', () => nfEvent('landing_viewed', {})); }, []);
  const goCfi = (where) => { nfEvent('primary_cta_clicked', { where }); setView('cfi'); };
  const scrollTo = (id) => {
    nfEvent('secondary_cta_clicked', { where: 'hero', target: id });
    const el = document.getElementById(id);
    if (!el) return;
    const calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollIntoView({ behavior: calm ? 'auto' : 'smooth', block: 'start' });
  };
  const pathway = (which) => nfEvent('pathway_clicked', { pathway: which });

  const loop = [
    ['Decompose', 'Break a complex issue into understandable components.',
      'Split the decision into parts you can look at one at a time: income and runway, what you would learn, who you would work with, what you would give up. Write each as its own question.'],
    ['Sense', 'Examine intuitive impressions and possible patterns.',
      'Notice your first reaction before you analyse it. Excited? Uneasy? Ask what it might be picking up on, such as the founder, the pace or the risk, and treat it as a hypothesis to test, not a verdict.'],
    ['Expand', 'Explore alternatives and connect different perspectives.',
      'Widen the options. Could you start part-time, take the offer in a year, or learn the same skill where you are? Ask how someone who chose the opposite would see it.'],
    ['Reflect', 'Examine assumptions and evaluate your reasoning.',
      'Check what you are taking for granted. Are you assuming the startup funds you for eighteen months? Are you moving toward something or away from something? What would change your mind?'],
    ['Fuse', 'Bring the thinking process together into a considered conclusion.',
      'State one position you can defend: what you decide, the main reason, the risk you accept and the date you will review it.'],
  ];
  const onTabKey = (e, i) => {
    let n = null;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = (i + 1) % loop.length;
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = (i + loop.length - 1) % loop.length;
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = loop.length - 1;
    if (n === null) return;
    e.preventDefault(); setStage(n); nfEvent('core_loop_stage_viewed', { stage: loop[n][0] });
    if (tabRefs.current[n]) tabRefs.current[n].focus();
  };

  const modes = [
    { k: 'a', name: 'Analytical', what: 'Examine information, evidence, logic and structure.', glyph: E('rect', { x: 10, y: 10, width: 28, height: 28, rx: 2, fill: 'none', stroke: 'currentColor', strokeWidth: 2.5 }) },
    { k: 'i', name: 'Intuitive', what: 'Recognise patterns and explore rapid judgments.', glyph: E('path', { d: 'M24 6 L27.5 20.5 L42 24 L27.5 27.5 L24 42 L20.5 27.5 L6 24 L20.5 20.5 Z', fill: 'none', stroke: 'currentColor', strokeWidth: 2.5, strokeLinejoin: 'round' }) },
    { k: 's', name: 'Associative', what: 'Connect ideas and generate alternative possibilities.', glyph: E('g', { fill: 'none', stroke: 'currentColor', strokeWidth: 2.5 }, E('circle', { cx: 10, cy: 12, r: 4.5 }), E('circle', { cx: 38, cy: 14, r: 4.5 }), E('circle', { cx: 24, cy: 38, r: 4.5 }), E('path', { d: 'M14 14 L34 15 M12 16 L22 34 M36 18 L26 34' })) },
    { k: 'r', name: 'Reflective', what: 'Examine assumptions, experiences and the reasoning behind decisions.', glyph: E('g', { fill: 'none', stroke: 'currentColor', strokeWidth: 2.5 }, E('circle', { cx: 24, cy: 24, r: 15 }), E('circle', { cx: 24, cy: 24, r: 6 })) },
  ];

  const frag = [
    ['Disconnected thinking', 'Ideas, evidence and instincts sit side by side without forming one view.'],
    ['Mental overload', 'Too much information and too many open questions at the same time.'],
    ['Difficulty organising information', 'You know a lot, but not how the pieces fit together.'],
    ['Conflicting perspectives', 'Analysis points one way, instinct another, and nothing resolves them.'],
    ['Overthinking', 'Circling the same considerations without moving forward.'],
    ['Poorly structured decisions', 'Choices made without clear criteria, stated assumptions or a point to review them.'],
    ['Trouble moving from ideas to conclusions', 'Plenty of options, but no position you can state and defend.'],
  ];

  const uses = [
    ['Academic research', 'Before you accept a literature summary, decide what the question really is and what evidence would change your view.'],
    ['Complex problem-solving', 'A failing project has six possible causes. Separate them before you chase the loudest one.'],
    ['Business decisions', 'A pricing change looks obvious in the spreadsheet. Check what the numbers assume about your customers.'],
    ['Leadership', 'Two trusted people give you opposite advice. Find where their assumptions differ.'],
    ['Professional development', 'You are offered a promotion into management. Work out what you would gain, lose and be assuming.'],
    ['Innovation', 'Take a product that works and ask what it would look like built for the opposite customer.'],
    ['Personal decisions', 'Whether to move cities, go back to study or end a long commitment, with your reasons written down.'],
  ];

  const faq = [
    ['Is this a medical test or a personality test?', 'No. The CFI is not a diagnosis, a personality label or an intelligence test. It describes how you report working through problems and decisions today.'],
    ['How long does the CFI take?', '40 questions, about 8 minutes.'],
    ['What is NeuralFusion?', 'A Cognitive Performance Operating System: a structured way to understand how you think, recognise cognitive fragmentation and practise integrating the Four Thinking Modes. It develops your own reasoning, problem-solving and decision-making.'],
    ['Is it free?', 'The CFI and the first lesson are free. Lessons 2 to 5 and the Supplementary Learning Resources are a one-time payment. Teams can share one link and take the CFI and lessons together.'],
    ['What happens to my data?', null],
  ];

  const styles = E('style', null, `
    .nfl { --nv:#0A1D4A; --nv2:#0D2757; --nv3:#17397A; --bl:#E8B931; --blh:#E8B931; --vi:#E8B931; --pa:#F5F7FC; --pa2:#EAEEF8; --ink:#061431; --mu:#2B3654; --ln:#E3EAFB; --ca:#FFD76A; --cr:#FFE9A8;
      font-family:'Satoshi','DM Sans',sans-serif; color:var(--ink); background:var(--pa); padding-top:60px; line-height:1.6; }
    .nfl *, .nfl *::before, .nfl *::after { box-sizing:border-box; }
    .nfl h1,.nfl h2,.nfl h3 { font-family:'Clash Display','Syne',sans-serif; font-weight:600; letter-spacing:-0.015em; margin:0; overflow-wrap:break-word; text-wrap:balance; }
    .nfl p { margin:0; overflow-wrap:break-word; }
    .nfl h1, .nfl h2, .nfl h3, .nfl h4, .nfl p, .nfl li, .nfl summary { color:inherit; }
    .nfl h1 { font-size:clamp(34px,4.6vw,58px) !important; line-height:1.08 !important; font-weight:800 !important; letter-spacing:-0.02em; }
    .nfl h2 { font-size:clamp(28px,3.6vw,44px) !important; line-height:1.15 !important; font-weight:800 !important; }
    .nfl h3 { font-size:clamp(18px,1.6vw,21px) !important; line-height:1.25 !important; font-weight:700 !important; }
    .nfl .lede { font-size:19px; }
    .nfl .founder p { font-size:18px !important; line-height:1.7; color:var(--ink); } .nfl .founder p:last-child { color:var(--mu); font-size:16px !important; }
    .nfl a { color:inherit; }
    .nfl .w { max-width:1120px; margin:0 auto; padding:0 24px; }
    .nfl .sec { padding:88px 0; }
    .nfl .sec.alt { background:var(--pa2); }
    .nfl .sec.dark { background:var(--nv); color:#fff; }
    .nfl h2 { font-size:clamp(28px,3.8vw,42px); line-height:1.15; max-width:760px; }
    .nfl .lede { font-size:18px; color:var(--mu); max-width:640px; margin-top:16px; }
    .nfl .dark .lede { color:#E3EAFB; }
    .nfl .btn { display:inline-flex; align-items:center; justify-content:center; min-height:52px; padding:0 28px; border-radius:6px; font:600 15px 'Clash Display','Syne',sans-serif; letter-spacing:0.01em; cursor:pointer; text-decoration:none; border:1.5px solid transparent; transition:background .15s,border-color .15s; }
    .nfl .btn.pri { background:var(--bl); color:#0A1D4A; font-weight:800; }
    .nfl .btn.pri:hover { background:var(--blh); }
    .nfl .btn.ghost { background:transparent; color:#fff; border-color:#E8B931; }
    .nfl .btn.ghost:hover { border-color:var(--ca); }
    .nfl .btn.line { background:transparent; color:var(--ink); border-color:#D3DCF0; }
    .nfl .btn.line:hover { border-color:var(--bl); color:#0A1D4A; background:#FFF6DB; }
    .nfl a:focus-visible, .nfl button:focus-visible, .nfl summary:focus-visible { outline:3px solid var(--blh); outline-offset:3px; }
    .nfl .dark a:focus-visible, .nfl .dark button:focus-visible, .nfl .hero a:focus-visible, .nfl .hero button:focus-visible { outline-color:#fff; }

    .nfl .hero { background:var(--nv); color:#fff; padding:72px 0 80px; }
    .nfl .hero-grid { display:grid; grid-template-columns:1.05fr 0.95fr; gap:48px; align-items:center; }
    .nfl .eyebrow { font:700 13px 'Space Mono',monospace; letter-spacing:0.12em; text-transform:uppercase; color:#FFD76A; margin:0 0 18px; }
    .nfl .hero h1 { font-size:clamp(34px,5vw,58px); line-height:1.07; }
    .nfl .hero .sub { font-size:18px; color:#E3EAFB; margin-top:22px; max-width:540px; }
    .nfl .hero .cta { display:flex; flex-wrap:wrap; gap:14px; margin-top:34px; }
    .nfl .hero .note { font-size:14px; color:#D3DCF0; margin-top:18px; }
    .nfl .hero svg { width:100%; height:auto; max-width:480px; display:block; margin:0 auto; }
    .nfl .draw { stroke-dasharray:1; stroke-dashoffset:1; animation:nflDraw 1.8s .2s ease-out forwards; }
    @keyframes nflDraw { to { stroke-dashoffset:0; } }
    @media (prefers-reduced-motion: reduce) { .nfl .draw { animation:none; stroke-dashoffset:0; } }

    .nfl .frag { list-style:none; margin:44px 0 0; padding:0; display:grid; grid-template-columns:repeat(auto-fit,minmax(230px,1fr)); border-top:2px solid var(--ink); }
    .nfl .frag li { padding:20px 18px 18px 0; border-bottom:1px solid var(--ln); }
    .nfl .frag h3 { font-size:17px; line-height:1.3; hyphens:manual; -webkit-hyphens:manual; overflow-wrap:normal; }
    .nfl .frag p { font-size:14.5px; color:var(--mu); margin-top:8px; }
    .nfl .balance { font-size:17px; margin-top:34px; max-width:700px; border-left:3px solid var(--bl); padding-left:18px; }

    .nfl .three { display:grid; grid-template-columns:repeat(3,1fr); gap:28px; margin-top:44px; counter-reset:st; }
    .nfl .three > div { border-top:2px solid var(--bl); padding-top:18px; }
    .nfl .three h3 { font-size:22px; }
    .nfl .three p { color:var(--mu); margin-top:10px; font-size:16px; }
    .nfl .five { list-style:none; margin:44px 0 0; padding:0; display:grid; grid-template-columns:repeat(5,1fr); gap:22px; }
    .nfl .five > li { border-top:2px solid var(--bl); padding-top:18px; }
    .nfl .five h3 { font-size:19px; }
    .nfl .five p { color:var(--mu); margin-top:10px; font-size:15px; }
    .nfl .five .st { font:700 13px 'Space Mono',monospace; color:#7A5800; margin-bottom:6px; display:block; }
    .nfl .hero .aud { display:flex; flex-wrap:wrap; gap:10px 22px; margin-top:22px; font-size:15px; }
    .nfl .hero .aud a { color:#FFD76A; text-decoration:underline; min-height:44px; display:inline-flex; align-items:center; }
    @media (max-width: 1000px) { .nfl .five { grid-template-columns:repeat(2,1fr); } }
    .nfl .three .st { font:700 13px 'Space Mono',monospace; color:#7A5800; margin-bottom:6px; display:block; }

    .nfl .modes { display:grid; grid-template-columns:repeat(4,1fr); gap:0; margin-top:44px; border:1px solid #3A5CA8; }
    .nfl .mode { padding:26px 22px 28px; }
    .nfl .mode + .mode { border-left:1px solid #3A5CA8; }
    .nfl .mode svg { width:44px; height:44px; display:block; margin-bottom:18px; }
    .nfl .mode h3 { font-size:21px; }
    .nfl .mode p { font-size:15px; color:#E3EAFB; margin-top:8px; }
    .nfl .mode.a { color:#FFD76A; } .nfl .mode.i { color:#7FB2FF; } .nfl .mode.s { color:#F2A33A; } .nfl .mode.r { color:#DCE6FF; }
    .nfl .mode h3, .nfl .mode p { color:#fff; } .nfl .mode p { color:#E3EAFB; }
    .nfl .together { margin-top:30px; max-width:720px; font-size:17px; color:#E3EAFB; }

    .nfl .loop { display:grid; grid-template-columns:260px 1fr; gap:0; margin-top:44px; border:1px solid var(--ln); background:#fff; }
    .nfl .tabs { display:flex; flex-direction:column; border-right:1px solid var(--ln); background:var(--pa); }
    .nfl .tab { text-align:left; background:none; border:0; border-bottom:1px solid var(--ln); padding:18px 20px; min-height:60px; font:600 17px 'Clash Display','Syne',sans-serif; color:var(--mu); cursor:pointer; display:flex; align-items:center; gap:12px; }
    .nfl .tab:last-child { border-bottom:0; }
    .nfl .tab .n { font:700 12px 'Space Mono',monospace; color:#4A5A7A; }
    .nfl .tab[aria-selected="true"] { background:#fff; color:var(--ink); box-shadow:inset 4px 0 0 var(--bl); }
    .nfl .tab[aria-selected="true"] .n { color:#7A5800; }
    .nfl .panel { padding:34px 36px; }
    .nfl .panel h3 { font-size:26px; }
    .nfl .panel .def { color:var(--mu); margin-top:8px; font-size:16px; }
    .nfl .panel .ex { margin-top:22px; padding-top:20px; border-top:1px solid var(--ln); }
    .nfl .panel .ex small { display:block; font-size:13.5px; color:var(--mu); margin-bottom:8px; }
    .nfl .panel .ex p { font-size:17px; max-width:600px; }
    .nfl .seq { display:flex; flex-wrap:wrap; gap:8px 6px; margin-top:26px; font:600 13px 'Space Mono',monospace; color:var(--mu); }
    .nfl .seq b { color:#7A5800; }

    .nfl .cfi { display:grid; grid-template-columns:1fr 1fr; gap:56px; align-items:start; }
    .nfl .chips { list-style:none; margin:26px 0 0; padding:0; display:flex; flex-wrap:wrap; gap:10px; }
    .nfl .chips li { padding:9px 16px; border:1px solid #D3DCF0; border-radius:999px; font-size:15px; background:#fff; }
    .nfl .chips li.co { border-style:dashed; }
    .nfl .facts { margin-top:22px; color:var(--mu); font-size:16px; }
    .nfl .status { border:1.5px solid var(--ink); background:#fff; padding:26px 26px 24px; }
    .nfl .status h3 { font-size:19px; }
    .nfl .status ul { margin:14px 0 0; padding-left:20px; color:var(--mu); font-size:15.5px; }
    .nfl .status li { margin-top:8px; }
    .nfl .status a { color:#0A1D4A; font-weight:700; text-decoration:underline; }

    .nfl .uses { list-style:none; margin:40px 0 0; padding:0; display:grid; grid-template-columns:repeat(2,1fr); gap:0 48px; }
    .nfl .uses li { padding:20px 0; border-top:1px solid var(--ln); }
    .nfl .uses h3 { font-size:18px; }
    .nfl .uses p { font-size:15.5px; color:var(--mu); margin-top:6px; }

    .nfl .paths { display:grid; grid-template-columns:repeat(3,1fr); gap:24px; margin-top:44px; }
    .nfl .path { background:#fff; border:1px solid var(--ln); padding:30px 26px 28px; display:flex; flex-direction:column; }
    .nfl .path.first { border-top:4px solid var(--bl); }
    .nfl .path.second { border-top:4px solid var(--vi); }
    .nfl .path.third { border-top:4px solid var(--nv3); }
    .nfl .path h3 { font-size:22px; }
    .nfl .path p { color:var(--mu); margin:10px 0 24px; font-size:16px; flex:1; }
    .nfl .path .btn { align-self:flex-start; }

    .nfl .links { list-style:none; margin:36px 0 0; padding:0; display:grid; grid-template-columns:repeat(3,1fr); gap:14px; }
    .nfl .links a { display:block; padding:16px 18px; border:1px solid #3A5CA8; text-decoration:none; font-weight:600; min-height:56px; }
    .nfl .links a:hover { border-color:var(--ca); }
    .nfl .links span { display:block; font-weight:400; font-size:14px; color:#D3DCF0; margin-top:2px; }
    .nfl .fine { margin-top:26px; font-size:15px; color:#E3EAFB; max-width:700px; }

    .nfl .founder { max-width:680px; border-left:3px solid var(--vi); padding-left:22px; }
    .nfl .founder p + p { margin-top:12px; }
    .nfl details { border-top:1px solid var(--ln); }
    .nfl details:last-of-type { border-bottom:1px solid var(--ln); }
    .nfl summary { cursor:pointer; min-height:56px; display:flex; align-items:center; font-weight:600; font-size:17px; }
    .nfl details p { color:var(--mu); padding:0 0 18px; max-width:640px; }
    .nfl .final { background:var(--nv); color:#fff; text-align:center; padding:96px 0; }
    .nfl .final h2 { margin:0 auto; font-size:clamp(28px,4.2vw,46px); max-width:820px; }
    .nfl .final p { color:#E3EAFB; font-size:18px; margin:18px auto 32px; }

    @media (max-width: 960px) {
      .nfl .hero-grid, .nfl .cfi { grid-template-columns:1fr; gap:40px; }
      .nfl .three, .nfl .five, .nfl .paths, .nfl .links { grid-template-columns:1fr; }
      .nfl .modes { grid-template-columns:repeat(2,1fr); }
      .nfl .mode + .mode { border-left:0; } .nfl .mode:nth-child(even) { border-left:1px solid #3A5CA8; } .nfl .mode:nth-child(n+3) { border-top:1px solid #3A5CA8; }
      .nfl .loop { grid-template-columns:1fr; }
      .nfl .tabs { flex-direction:row; overflow-x:auto; border-right:0; border-bottom:1px solid var(--ln); }
      .nfl .tab { border-bottom:0; border-right:1px solid var(--ln); white-space:nowrap; flex:0 0 auto; }
      .nfl .tab[aria-selected="true"] { box-shadow:inset 0 -4px 0 var(--bl); }
      .nfl .uses { grid-template-columns:1fr; }
    }
    @media (max-width: 560px) {
      .nfl .sec { padding:64px 0; } .nfl .hero { padding:48px 0 56px; }
      .nfl .modes { grid-template-columns:1fr; } .nfl .mode:nth-child(even) { border-left:0; } .nfl .mode + .mode { border-top:1px solid #3A5CA8; }
      .nfl .panel { padding:26px 22px; } .nfl .btn { width:100%; }
    }
  `);

  const section = (id, cls, children) => E('section', { id, className: 'sec ' + (cls || ''), 'aria-labelledby': id ? id + '-h' : undefined }, E('div', { className: 'w' }, children));
  const h2 = (id, t) => E('h2', { key: 'h2', id: id + '-h' }, t);

  // Hero figure: four modes converge into one judgment.
  const node = (x, y, c, label, dy) => E('g', { key: label },
    E('circle', { cx: x, cy: y, r: 30, fill: '#0D2757', stroke: c, strokeWidth: 2.5 }),
    E('circle', { cx: x, cy: y, r: 9, fill: c }),
    E('text', { x, y: y + dy, textAnchor: 'middle', fill: '#DCE3F8', fontSize: 14, fontFamily: 'Satoshi,sans-serif' }, label));
  const curve = (d, c, k) => E('path', { key: k, d, pathLength: 1, className: 'draw', fill: 'none', stroke: c, strokeWidth: 2.5, strokeLinecap: 'round' });
  const figure = E('svg', { viewBox: '0 0 480 460', role: 'img', 'aria-label': 'Four thinking modes, Analytical, Intuitive, Associative and Reflective, converging into one integrated judgment.' },
    E('circle', { cx: 240, cy: 230, r: 214, fill: 'none', stroke: '#33427F', strokeWidth: 1.5, strokeDasharray: '3 7' }),
    E('text', { x: 240, y: 28, textAnchor: 'middle', fill: '#D3DCF0', fontSize: 13, fontFamily: 'Satoshi,sans-serif' }, 'Four modes, one coordinated process'),
    curve('M96 98 C 150 120 190 170 214 206', '#FFD76A', 'a'),
    curve('M384 98 C 330 120 290 170 266 206', '#7FB2FF', 'i'),
    curve('M96 362 C 150 340 190 290 214 254', '#F2A33A', 's'),
    curve('M384 362 C 330 340 290 290 266 254', '#DCE6FF', 'r'),
    E('circle', { cx: 240, cy: 230, r: 44, fill: '#17397A', stroke: '#fff', strokeWidth: 2 }),
    E('text', { x: 240, y: 226, textAnchor: 'middle', fill: '#fff', fontSize: 14, fontWeight: 700, fontFamily: 'Clash Display,sans-serif' }, 'Your'),
    E('text', { x: 240, y: 244, textAnchor: 'middle', fill: '#fff', fontSize: 14, fontWeight: 700, fontFamily: 'Clash Display,sans-serif' }, 'judgment'),
    node(80, 84, '#FFD76A', 'Analytical', 52), node(400, 84, '#7FB2FF', 'Intuitive', 52),
    node(80, 376, '#F2A33A', 'Associative', -42), node(400, 376, '#DCE6FF', 'Reflective', -42));

  const sel = loop[stage];

  return E('div', { className: 'nfl' }, styles,

    // 1. Hero
    E('header', { className: 'hero' }, E('div', { className: 'w hero-grid' },
      E('div', null,
        E('p', { className: 'eyebrow' }, 'Cognitive Performance Operating System'),
        E('h1', null, 'Train How You Think.'),
        E('p', { className: 'sub' }, 'When analysis, instinct and reflection pull in different directions, decisions slow down and vary from one day to the next. NeuralFusion shows you how you think, then trains you to coordinate four thinking modes into one clear, defensible position.'),
        E('div', { className: 'cta' },
          E('button', { className: 'btn pri', onClick: () => goCfi('hero') }, 'Take the Free 8-Minute Assessment'),
          E('button', { className: 'btn ghost', onClick: () => scrollTo('how') }, 'See How It Works')),
        E('p', { className: 'note' }, 'The Cognitive Fragmentation Index (CFI-2.0): 40 questions, about 8 minutes. Free account, so your result is saved and you can retake and compare. Method and limits are published.'),
        E('p', { className: 'aud' }, E('a', { href: '#paths', onClick: (e) => { e.preventDefault(); pathway('hero_individual'); scrollTo('paths'); } }, 'Individuals'), E('a', { href: '/academic-partnerships', onClick: () => pathway('hero_academic') }, 'Universities'), E('a', { href: '/organisations', onClick: () => pathway('hero_enterprise') }, 'Organisations'))),
      E('div', null, figure))),

    // 2. The problem
    section('problem', 'alt', [
      h2('problem', 'When Your Thinking Runs Apart, Decisions Get Harder.'),
      E('p', { key: 'l', className: 'lede' }, 'Cognitive fragmentation is thinking that runs in separate directions: different ways of working on a problem that are not coordinated. People often notice it as:'),
      E('ul', { key: 'o', className: 'frag' }, frag.map(([t, x]) => E('li', { key: t }, E('h3', null, t), E('p', null, x)))),
      E('p', { key: 'b', className: 'balance' }, 'These are descriptions of how thinking can feel and function, not medical diagnoses. NeuralFusion treats them as patterns you can understand and practise working on, by integrating how you think into one coherent process.')
    ]),

    // 3. What NeuralFusion is
    section('how', '', [
      h2('how', 'A Structured Approach to Developing Human Cognitive Capabilities.'),
      E('p', { key: 'l', className: 'lede' }, 'NeuralFusion is a Cognitive Performance Operating System. It trains people to integrate four thinking modes through a structured five-lesson programme, starting from an assessment of your current thinking patterns and moving into practice with the Core Loop.'),
      E('p', { key: 'pr', className: 'lede' }, 'The problem it addresses is cognitive fragmentation: thinking processes that run apart, difficulty coordinating different approaches to a complex problem, and decisions that vary from one occasion to the next.'),
      E('ol', { key: 't', className: 'five' },
        [['1', 'Assess', 'Complete the 40-item CFI-2.0.'],
         ['2', 'Understand', 'Examine your four thinking-mode scores and your Coordination score.'],
         ['3', 'Train', 'Complete the five instructional lessons.'],
         ['4', 'Apply', 'Practise the five-stage Core Loop in real situations.'],
         ['5', 'Review', 'Retake the CFI and examine changes in your reported Coordination and Fragmentation.']
        ].map(([n, t, x]) => E('li', { key: t }, E('span', { className: 'st' }, n), E('h3', null, t), E('p', null, x)))),
      E('p', { key: 'n', className: 'balance' }, 'These steps describe a method, not a guaranteed result. The CFI is early-stage and not independently validated, and changes in your scores are self-reported.')
    ]),

    // 4. Four modes
    section('modes', 'dark', [
      h2('modes', 'Four Ways of Thinking, Working as One System'),
      E('p', { key: 'l', className: 'lede' }, 'The Four Thinking Modes Framework describes how people work through problems. Each mode sees something the others miss.'),
      E('div', { key: 'm', className: 'modes' }, modes.map(m => E('div', { key: m.k, className: 'mode ' + m.k },
        E('svg', { viewBox: '0 0 48 48', 'aria-hidden': 'true' }, m.glyph), E('h3', null, m.name), E('p', null, m.what)))),
      E('p', { key: 't', className: 'together' }, 'These are not four separate minds. They are four ways of working on the same problem. Good judgment comes from how well they are coordinated, which is why the CFI also reports a Coordination score.'),
      E('p', { key: 'a', style: { marginTop: 22 } }, E('a', { href: '/thinking', style: { fontWeight: 600 } }, 'Read about the four modes'))
    ]),

    // 5. Core Loop
    section('core-loop', '', [
      h2('core-loop', 'Thinking Should Have Structure.'),
      E('p', { key: 'l', className: 'lede' }, 'The Core Loop takes one problem through five stages. Choose a stage to see it applied to a real decision.'),
      E('div', { key: 'x', className: 'loop' },
        E('div', { className: 'tabs', role: 'tablist', 'aria-label': 'Core Loop stages', 'aria-orientation': 'vertical' },
          loop.map((s, i) => E('button', {
            key: s[0], role: 'tab', id: 'nfl-tab-' + i, 'aria-selected': i === stage ? 'true' : 'false', 'aria-controls': 'nfl-panel',
            tabIndex: i === stage ? 0 : -1, className: 'tab', ref: (el) => { tabRefs.current[i] = el; },
            onClick: () => { setStage(i); nfEvent('core_loop_stage_viewed', { stage: s[0] }); }, onKeyDown: (e) => onTabKey(e, i)
          }, E('span', { className: 'n', 'aria-hidden': 'true' }, i + 1), s[0]))),
        E('div', { className: 'panel', role: 'tabpanel', id: 'nfl-panel', 'aria-labelledby': 'nfl-tab-' + stage, tabIndex: 0 },
          E('h3', null, sel[0]), E('p', { className: 'def' }, sel[1]),
          E('div', { className: 'ex' }, E('small', null, 'Example: should I leave a stable job to join an early-stage startup?'), E('p', null, sel[2])),
          E('div', { className: 'seq', 'aria-hidden': 'true' }, loop.map((s, i) => E('span', { key: s[0] }, i === stage ? E('b', null, s[0].toUpperCase()) : s[0].toUpperCase(), i < loop.length - 1 ? ' \u2192' : ''))))),
      E('p', { key: 'p', className: 'lede', style: { marginTop: 24 } }, 'Inside the app you work your own decision through these stages and save the result in your Decision Room.')
    ]),

    // 6. CFI
    section('cfi', 'alt', E('div', { className: 'cfi' },
      E('div', null,
        h2('cfi', 'Understand Your Thinking Patterns.'),
        E('p', { className: 'lede' }, 'The Cognitive Fragmentation Index describes how often you use each mode and how well you coordinate them, so you know where to practise.'),
        E('ul', { className: 'chips' }, ['Analytical', 'Intuitive', 'Associative', 'Reflective'].map(t => E('li', { key: t }, t)), E('li', { className: 'co' }, 'Coordination')),
        E('p', { className: 'facts' }, '40 questions, about 8 minutes. You need a free account so your result is saved and you can compare it when you retake it.'),
        E('div', { style: { marginTop: 26 } }, E('button', { className: 'btn pri', onClick: () => goCfi('cfi_section') }, 'Take the Free CFI Assessment'))),
      E('div', { className: 'status' },
        E('h3', null, 'What the CFI is, and is not'),
        E('ul', null,
          E('li', null, 'CFI-2.0 is an early-stage instrument. It has not yet been validated, and we say so on the methodology page.'),
          E('li', null, 'It is not a clinical or diagnostic test, an intelligence test or a personality label. It gives no IQ-style score.'),
          E('li', null, 'It describes how you report thinking today. Treat it as a starting point for practice, not a verdict.')),
        E('p', { style: { marginTop: 16 } }, E('a', { href: '/methodology' }, 'Read the full methodology and its limits'))))),

    // 7. Applications
    section('use', '', [
      h2('use', 'Bring Better Thinking Into the Decisions That Matter.'),
      E('ul', { key: 'u', className: 'uses' }, uses.map(([t, x]) => E('li', { key: t }, E('h3', null, t), E('p', null, x))))
    ]),

    // 8. Pathways
    section('paths', 'alt', [
      h2('paths', 'Choose Where to Begin'),
      E('div', { key: 'p', className: 'paths' },
        E('div', { className: 'path first' }, E('h3', null, 'For individuals'), E('p', null, 'Understand your thinking patterns. Practise structured cognitive development. Monitor your progress.'),
          E('button', { className: 'btn pri', onClick: () => goCfi('pathway_individual') }, 'Start Your Development')),
        E('div', { className: 'path second' }, E('h3', null, 'For universities and research institutions'), E('p', null, 'Explore structured cognitive development programmes, academic collaboration and research partnerships.'),
          E('a', { className: 'btn line', href: '/academic-partnerships', onClick: () => pathway('academic') }, 'Explore Academic Partnerships')),
        E('div', { className: 'path third' }, E('h3', null, 'For organisations'), E('p', null, 'Explore team-based cognitive development, structured decision-making practice and organisational programmes.'),
          E('a', { className: 'btn line', href: '/organisations', onClick: () => pathway('enterprise') }, 'Explore Enterprise')))
    ]),

    // 9. Scientific transparency
    section('science', 'dark', [
      h2('science', 'Open About What We Know, and What We Don\u2019t'),
      E('p', { key: 'l', className: 'lede' }, 'You can read how the CFI is built and scored, the framework behind it and its limitations before you take it.'),
      E('ul', { key: 'k', className: 'links' },
        [['CFI methodology', 'How the instrument is built and scored', '/methodology'],
         ['Research documentation', 'What exists and what is still to do', '/research'],
         ['Four Thinking Modes Framework', 'The framework behind the product', '/thinking'],
         ['Cognitive fragmentation', 'The idea the CFI is named for', '/cognitive-fragmentation'],
         ['Research limitations', 'Where the current evidence stops', '/methodology'],
         ['Academic collaboration', 'For researchers and institutions', '/academic-partnerships']
        ].map(([t, x, u]) => E('li', { key: t }, E('a', { href: u }, t, E('span', null, x))))),
      E('p', { key: 'f', className: 'fine' }, 'NeuralFusion lists no university partnerships, peer-reviewed publications or institutional endorsements on this page, because none are claimed here.')
    ]),

    // Founder + FAQ
    section('about', '', [
      h2('about', 'Why NeuralFusion Exists'),
      E('div', { key: 'q', className: 'founder', style: { marginTop: 26 } },
        E('p', null, 'I built NeuralFusion because smart people around me, and I too, kept making poor decisions and feeling mentally tired for no clear reason. I could not find a tool that trained thinking itself.'),
        E('p', null, 'Take the CFI. If it helps, stay. If it doesn\u2019t, tell me why.'),
        E('p', { style: { color: '#47506B', fontSize: 15 } }, 'Life Edet, Founder'))
    ]),
    section('faq', 'alt', [
      h2('faq', 'Common Questions'),
      E('div', { key: 'f', style: { marginTop: 28, maxWidth: 760 } }, faq.map(([q, a]) => E('details', { key: q }, E('summary', null, q),
        a ? E('p', null, a) : E('p', null, 'How your data is handled is explained in the ', E('a', { href: '/privacy', style: { color: '#0A2A6B', textDecoration: 'underline' } }, 'privacy policy'), '.'))))
    ]),

    // 10. Final conversion
    E('section', { className: 'final', 'aria-labelledby': 'final-h' }, E('div', { className: 'w' },
      E('h2', { id: 'final-h' }, 'Develop Clearer, More Integrated Thinking.'),
      E('p', null, 'Start by understanding how you think today, then practise it deliberately.'),
      E('button', { className: 'btn pri', onClick: () => goCfi('final') }, 'Begin with NeuralFusion'))));
}

// ═══════════════════════════════════════════════════════════════════
//  FIRST-TIME ONBOARDING (signed in, new account, no CFI result yet)
//  Five short steps: what NeuralFusion is, the four modes, the CFI, what the CFI can and cannot tell you, begin.
//  Skippable at any point and shown once per account. Existing accounts (older than 14 days) never see it.
// ═══════════════════════════════════════════════════════════════════
function NFOnboarding({ user, setView, hasCfi }) {
  const E = React.createElement;
  const key = 'nf_onboarded:' + (user && user.id);
  const isNew = (() => { try { const t = Date.parse(user && user.created_at); return !isNaN(t) && (Date.now() - t) < 14 * 86400000; } catch (_) { return false; } })();
  const [open, setOpen] = useState(() => { try { return !!user && isNew && !hasCfi && !window.localStorage.getItem(key); } catch (_) { return false; } });
  const [step, setStep] = useState(0);
  const boxRef = useRef(null), headRef = useRef(null);
  const mins = Math.ceil(CFI_ITEMS.length * 12 / 60);
  const modes = [
    ['Analytical', 'Examine information, evidence, logic and structure.'],
    ['Intuitive', 'Recognise patterns and explore rapid judgments.'],
    ['Associative', 'Connect ideas and generate alternative possibilities.'],
    ['Reflective', 'Examine assumptions, experiences and the reasoning behind decisions.'],
  ];
  const finish = (how) => {
    try { window.localStorage.setItem(key, how); } catch (_) {}
    setOpen(false);
  };
  useEffect(() => { if (open) nfEvent('onboarding_started', {}); }, [open]);
  useEffect(() => { if (open && headRef.current) headRef.current.focus(); }, [open, step]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { nfEvent('onboarding_skipped', { step: step + 1 }); finish('skipped'); return; }
      if (e.key !== 'Tab' || !boxRef.current) return;
      const f = boxRef.current.querySelectorAll('button, a[href]'); if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, step]);
  if (!open) return null;

  const titles = ['Welcome to NeuralFusion', 'Four ways of thinking, working as one', 'The Cognitive Fragmentation Index', 'What the CFI can and cannot tell you', 'Ready when you are'];
  const last = step === titles.length - 1;
  const body = [
    E('div', { key: 0 },
      E('p', null, 'NeuralFusion is a Cognitive Performance Operating System designed to develop clearer reasoning, structured problem-solving and integrated thinking through a systematic approach to cognitive training.'),
      E('p', null, 'You start by understanding how you think today, then practise coordinating four thinking modes so your own judgment stays clear and independent.')),
    E('div', { key: 1 },
      E('ul', { className: 'nfo-modes' }, modes.map(m => E('li', { key: m[0] }, E('strong', null, m[0]), ' ', m[1]))),
      E('p', null, 'These are not four separate minds. They work together on the same problem, and good judgment depends on how well you coordinate them.')),
    E('div', { key: 2 },
      E('p', null, 'The CFI asks ' + CFI_ITEMS.length + ' questions and takes about ' + mins + ' minutes. It shows how often you report using each of the four modes and how well you coordinate them.'),
      E('p', null, 'You get a result you can read in plain language, plus areas to practise. You can retake it later and compare.')),
    E('div', { key: 3 },
      E('p', { className: 'nfo-sub' }, 'It can:'),
      E('ul', null, E('li', null, 'Describe your thinking habits today, as you report them.'), E('li', null, 'Give you a starting point and something to compare against later.')),
      E('p', { className: 'nfo-sub' }, 'It cannot:'),
      E('ul', null, E('li', null, 'Diagnose anything, measure intelligence, or label your personality.'), E('li', null, 'Predict how well you will perform or decide.')),
      E('p', null, 'CFI-2.0 is early-stage and has not yet been validated. ', E('a', { href: '/methodology', style: { color: C.cyan } }, 'Read the methodology and its limits'), '.')),
    E('div', { key: 4 },
      E('p', null, 'Take the CFI now, or look around first. Your account and progress will be here either way.')),
  ][step];

  return E('div', { className: 'nfo-back' },
    E('style', null, `
      .nfo-back { position:fixed; inset:0; z-index:1000; background:rgba(3,7,15,0.82); display:flex; align-items:center; justify-content:center; padding:16px; }
      .nfo-box { width:100%; max-width:520px; max-height:calc(100vh - 32px); overflow-y:auto; background:${C.surface}; border:1px solid ${C.borderBright}; border-radius:12px; padding:28px 26px 22px; color:${C.text}; font-family:'Satoshi','DM Sans',sans-serif; text-align:left; }
      .nfo-box h2 { font-family:'Clash Display','Syne',sans-serif; font-weight:600; font-size:24px; line-height:1.25; margin:0 0 14px; color:#fff; outline:none; }
      .nfo-box p { font-size:16px; line-height:1.65; margin:0 0 12px; color:${C.text}; }
      .nfo-box ul { margin:0 0 12px; padding-left:20px; font-size:16px; line-height:1.6; }
      .nfo-box li { margin:0 0 6px; }
      .nfo-modes { list-style:none; padding:0 !important; } .nfo-modes li { padding:10px 14px; border-left:2px solid ${C.cyan}; background:${C.deep}; margin-bottom:8px; }
      .nfo-sub { font-weight:700; margin-bottom:4px !important; }
      .nfo-count { font-family:'Space Mono',monospace; font-size:12px; letter-spacing:0.12em; color:${C.muted}; margin:0 0 14px !important; text-transform:uppercase; }
      .nfo-row { display:flex; flex-wrap:wrap; gap:10px; justify-content:space-between; align-items:center; margin-top:20px; }
      .nfo-btn { font:inherit; font-weight:600; font-size:15px; min-height:46px; padding:0 22px; border-radius:6px; cursor:pointer; border:1.5px solid ${C.borderBright}; background:transparent; color:${C.text}; }
      .nfo-btn.pri { background:${C.cyan}; border-color:${C.cyan}; color:#081A3D; }
      .nfo-link { font:inherit; font-size:14px; background:none; border:none; color:${C.muted}; text-decoration:underline; cursor:pointer; min-height:44px; padding:0 4px; }
      .nfo-box button:focus-visible, .nfo-box a:focus-visible { outline:2px solid #fff; outline-offset:2px; }
    `),
    E('div', { className: 'nfo-box', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'nfo-h', ref: boxRef },
      E('p', { className: 'nfo-count' }, 'Step ' + (step + 1) + ' of ' + titles.length),
      E('h2', { id: 'nfo-h', tabIndex: -1, ref: headRef }, titles[step]),
      body,
      E('div', { className: 'nfo-row' },
        step > 0 ? E('button', { type: 'button', className: 'nfo-btn', onClick: () => setStep(s => s - 1) }, 'Back') : E('button', { type: 'button', className: 'nfo-link', onClick: () => { nfEvent('onboarding_skipped', { step: step + 1 }); finish('skipped'); } }, 'Skip'),
        last
          ? E('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
              E('button', { type: 'button', className: 'nfo-btn', onClick: () => { nfEvent('onboarding_completed', { choice: 'explore' }); finish('explored'); } }, 'Look around first'),
              E('button', { type: 'button', className: 'nfo-btn pri', onClick: () => { nfEvent('onboarding_completed', { choice: 'cfi' }); finish('completed'); setView('cfi'); } }, 'Start the CFI'))
          : E('button', { type: 'button', className: 'nfo-btn pri', onClick: () => setStep(s => s + 1) }, 'Next'))));
}

function HomeView({ setView, user, setShowAuth, cfiResult, cfiHistory, lessonProgress, authLoading, mode }) {
  const E = React.createElement;
  useEffect(() => { if (authLoading) return; nfEvent(user ? (mode === 'feed' ? 'thinking_feed_opened' : 'feed_viewed') : 'homepage_viewed', {}); }, [!!user, !!authLoading, mode]);
  const completedLessons = countCompletedLessons(lessonProgress);
  const wrap = { maxWidth: 760, margin: '0 auto', padding: '0 24px' };
  const h2 = { ...hDisplay, fontWeight: 600, fontSize: 'clamp(24px,3vw,32px)', lineHeight: 1.25, color: H.ink, margin: '0 0 12px' };
  const para = { ...hBody, fontSize: 16, lineHeight: 1.7, color: H.muted, margin: 0 };
  const tile = { background: C.surface, border: `1px solid ${H.border}`, borderRadius: 8, padding: '24px 22px', textAlign: 'left' };
  const tileTitle = { ...hDisplay, fontWeight: 600, fontSize: 17, color: H.ink, marginBottom: 6 };
  const section = (children, alt) => E("section", { style: { background: alt ? H.bgAlt : 'transparent', borderTop: `1px solid ${H.border}`, padding: '64px 0' } }, E("div", { style: wrap }, children));
  const styles = E("style", null, `
    .nf-home *, .nf-home *::before, .nf-home *::after { box-sizing:border-box; }
    .nf-home h1, .nf-home h2, .nf-home h3, .nf-home p { overflow-wrap:break-word; text-wrap:balance; }
    .nf-home .nf-home-cta-primary { background:${H.gold}; color:#151513; font-family:'Clash Display','Syne',sans-serif; font-weight:600; font-size:15px; letter-spacing:0.02em; padding:16px 30px; min-height:52px; border-radius:4px; border:none; cursor:pointer; display:inline-flex; align-items:center; justify-content:center; box-shadow:0 6px 24px rgba(232,185,49,0.28); }
    .nf-home .nf-home-cta-outline { background:transparent; color:${H.ink}; font-family:'Satoshi','DM Sans',sans-serif; font-weight:500; font-size:15px; padding:15px 26px; min-height:52px; border-radius:4px; border:1px solid ${H.borderStrong}; cursor:pointer; }
    .nf-home .nf-home-cta-outline:hover { border-color:${H.goldDeep}; }
    .nf-home button:focus-visible, .nf-home summary:focus-visible { outline:2px solid ${H.gold}; outline-offset:2px; }
    .nf-home .nf-home-grid { display:grid; grid-template-columns:repeat(3, 1fr); gap:16px; }
    .nf-home .nf-home-grid-4 { display:grid; grid-template-columns:repeat(2, 1fr); gap:16px; }
    @media (max-width: 700px) { .nf-home .nf-home-grid { grid-template-columns:1fr; } .nf-home .nf-home-grid-4 { grid-template-columns:1fr; } }
    .nf-home details { border-top:1px solid ${H.border}; padding:4px 0; }
    .nf-home summary { cursor:pointer; min-height:52px; display:flex; align-items:center; font-weight:600; font-size:16px; color:${H.ink}; }
    .nf-home details p { margin:0 0 16px; }
    .nf-home .nf-home-tile-btn { cursor:pointer; font:inherit; color:inherit; width:100%; }
    .nf-home .nf-home-tile-btn:hover { border-color:${H.goldDeep}; }
    .nf-home .nf-home-list { list-style:none; margin:0; padding:0; display:grid; gap:12px; }
    .nf-home .nf-home-list li { font-family:'Satoshi','DM Sans',sans-serif; font-size:16px; line-height:1.6; color:${H.text}; padding:14px 18px; border-left:2px solid ${H.goldLine}; background:${C.surface}; border-radius:0 6px 6px 0; }
    .nf-home .nf-home-steps { display:grid; grid-template-columns:repeat(4, 1fr); gap:16px; }
    @media (max-width: 900px) { .nf-home .nf-home-steps { grid-template-columns:repeat(2, 1fr); } }
    @media (max-width: 560px) { .nf-home .nf-home-steps { grid-template-columns:1fr; } }
    .nf-home .nf-home-quote { border-left:2px solid ${H.goldLine}; padding:4px 0 4px 20px; }
    .nf-home a.nf-home-link { color:${H.goldDeep}; text-decoration:underline; }
  `);
  const steps = [
    ['01', 'Take the CFI', '40 questions about how you work through problems and decisions.'],
    ['02', 'See your result', 'See how often you use each of your four ways of thinking, and how well you switch between them.'],
    ['03', 'Learn and practise', 'Use short lessons and exercises to build stronger thinking habits.'],
  ];
  const ways = [
    ['Logic & facts', 'Analytical'],
    ['Gut feeling', 'Intuitive'],
    ['Connecting ideas', 'Associative'],
    ['Stepping back', 'Reflective'],
  ];
  const faq = [
    ['Is this a medical test or a personality test?', 'No. It is not a diagnosis, a personality label or an intelligence test. It shows your thinking habits today, so you can improve them.'],
    ['Is it free?', 'Yes. The test and the first lesson are free. Lessons 2 to 5 and the Supplementary Learning Resources are a one-time payment. Teams can create a team, share one link, and take the CFI and lessons together.'],
    ['Do I need an account?', 'Yes, a free one. It keeps your result safe so you can come back, take the CFI again and see how you have improved.'],
  ];

  // ---------- Signed in: your next step ----------
  if (user) {
    const hasResult = !!cfiResult;
    const firstName = (() => { const m = (user && user.user_metadata) || {}; const n = String(m.full_name || m.name || m.first_name || '').trim().split(/\s+/)[0]; return n && n.length <= 30 ? n : ''; })();
    return E("div", { className: "nf-home", style: { background: H.bg, color: H.text, paddingTop: 60, minHeight: '100vh' } }, styles,
      E("div", { style: { ...wrap, padding: '32px 24px 80px' } },
        E(NFOnboarding, { user, setView, hasCfi: hasResult || ((cfiHistory || []).length > 0) }),
        E(ThinkingFeed, { user, setView, cfiHistory, completedLessons, hasCfi: hasResult, mode: mode === 'feed' ? 'feed' : 'home', firstName }),
        mode === 'feed' ? null : E("div", { className: "nf-feed-sec", style: { marginTop: 36 } },
          hasResult ? E("p", { style: { ...para, marginBottom: 0 } }, cfiResult.created_at ? 'Your last CFI was on ' + new Date(cfiResult.created_at).toLocaleDateString() + '. ' : 'Your result is saved. ',
            E("button", { onClick: () => setView('analytics'), style: { background: 'none', border: 'none', padding: 0, font: 'inherit', color: H.goldDeep, textDecoration: 'underline', cursor: 'pointer', minHeight: 44 } }, 'See my progress'),
            ' \u00b7 ',
            E("button", { onClick: () => setView('lessons'), style: { background: 'none', border: 'none', padding: 0, font: 'inherit', color: H.goldDeep, textDecoration: 'underline', cursor: 'pointer', minHeight: 44 } }, 'Lessons')) : null)));
  }

  // ---------- Signed out: the public landing page ----------
  return E(LandingView, { setView, setShowAuth });
}

    // ═══════════════════════════════════════════════════════════════════
    //  FOUR BRAINS VIEW
    // ═══════════════════════════════════════════════════════════════════

    // ═══════════════════════════════════════════════════════════════════
    //  INTEGRATION PROTOCOL: interactive experience
    //  Decompose → Sense → Expand → Reflect → Fuse
    //
    //  Philosophy: NeuralFusion does not think for the visitor. It
    //  organizes and reflects the visitor's own thinking back to them.
    //  Every line of "synthesis" below is derived from words the visitor
    //  typed themselves, never a generated recommendation or decision.
    // ═══════════════════════════════════════════════════════════════════

    const PROTOCOL_STOPWORDS = new Set(['this','that','these','those','with','from','have','will','been','were','they','them','their','what','when','where','which','while','about','because','would','could','should','there','here','than','then','also','just','into','over','under','some','more','most','very','really','feel','feels','feeling','think','thinking','know','like','want','need','sure','maybe','things','thing','something','someone','anything','everything','being','doing','going','still','right','wrong']);

    function protocolTokenize(text) {
      if (!text) return [];
      return (text.toLowerCase().match(/[a-z']+/g) || [])
        .filter(w => w.length > 3 && !PROTOCOL_STOPWORDS.has(w));
    }

    function protocolWordFreq(words) {
      const freq = {};
      words.forEach(w => { freq[w] = (freq[w] || 0) + 1; });
      return freq;
    }

    function protocolTopWords(freq, exclude, n = 3) {
      return Object.entries(freq)
        .filter(([w]) => !exclude.has(w))
        .sort((a, b) => b[1] - a[1])
        .slice(0, n)
        .map(([w]) => w);
    }

    const PROTOCOL_UNCERTAINTY_RE = /\b(not sure|don'?t know|unsure|unclear|maybe|confused|torn|conflicted|undecided|can'?t tell|no idea)\b/i;

    // Reads the visitor's own four answers and reflects patterns back to
    // them in their own language. Hedged, non-directive phrasing throughout,
    // NeuralFusion never tells the visitor what to decide.
    function synthesizeProtocol(answers) {
      const logicalWords = [...protocolTokenize(answers.decompose), ...protocolTokenize(answers.expand)];
      const signalWords  = [...protocolTokenize(answers.sense), ...protocolTokenize(answers.reflect)];
      const logicalFreq = protocolWordFreq(logicalWords);
      const signalFreq  = protocolWordFreq(signalWords);
      const logicalSet = new Set(Object.keys(logicalFreq));
      const signalSet  = new Set(Object.keys(signalFreq));

      const convergence = [...logicalSet].filter(w => signalSet.has(w))
        .sort((a, b) => (logicalFreq[b] + signalFreq[b]) - (logicalFreq[a] + signalFreq[a]))
        .slice(0, 5);

      const divergentLogical = protocolTopWords(logicalFreq, signalSet, 3);
      const divergentSignal  = protocolTopWords(signalFreq, logicalSet, 3);
      const hasTension = divergentLogical.length > 0 && divergentSignal.length > 0;
      const uncertain = [answers.decompose, answers.sense, answers.expand, answers.reflect]
        .some(a => PROTOCOL_UNCERTAINTY_RE.test(a || ''));

      const topLogical = divergentLogical[0];
      const topSignal = divergentSignal[0];

      let insight;
      if (hasTension) {
        insight = `Your reasoning keeps returning to "${topLogical}," while your instincts and values keep raising "${topSignal}." That gap between what you can argue and what you're sensing may be worth investigating before you decide.`;
      } else if (convergence.length >= 2) {
        insight = `"${convergence[0]}" and "${convergence[1]}" show up in both your reasoning and your instincts. When your logic and your gut are naming the same thing, that convergence is usually worth paying attention to.`;
      } else if (convergence.length === 1) {
        insight = `"${convergence[0]}" is the one thread running through both your reasoning and your instincts. Everything else may still be unsettled, and that's useful to know before you decide.`;
      } else {
        insight = "Your four responses don't share much common language yet. That isn't a failure, it may simply mean this decision needs more time, more information, or a different question before it comes into focus.";
      }

      const gapQuestions = [
        topSignal ? `What evidence would explain why "${topSignal}" keeps coming up for you?` : "What evidence would explain what your intuition is picking up on?",
        topLogical ? `What might your intuition be detecting that "${topLogical}" doesn't fully capture?` : "What might your intuition be detecting that your analysis doesn't fully capture?",
        "What information would make the gap between your reasoning and your instincts clearer?",
      ];

      return { convergence, divergentLogical, divergentSignal, hasTension, uncertain, insight, gapQuestions };
    }

    const PROTOCOL_STEPS = [
      {
        key: 'decompose', num: '01', title: 'BREAK IT DOWN', brain: 'analytical',
        subtitle: 'Separate the problem from the noise.',
        intro: 'No interpretation, no emotion, no judgment yet, just the verifiable structure of what is actually happening.',
        questions: ['What do you know for certain?', 'What are you assuming?', 'What constraints are you dealing with?', 'What remains unclear?'],
        placeholder: 'What do you know for certain? What are you assuming? What constraints are you working with? What remains unclear?',
        cta: 'Next: check your gut',
      },
      {
        key: 'sense', num: '02', title: 'CHECK YOUR GUT', brain: 'intuitive',
        subtitle: 'What is your intuition noticing?',
        intro: "Not every useful signal arrives as a fully formed argument. Examine what your instincts and internal signals are telling you.",
        questions: ['What is your gut telling you?', 'What feels right?', 'What feels wrong or concerning?', "Is there something you're noticing that you can't fully explain yet?"],
        placeholder: "What does your gut tell you? What feels right, what feels off, what can't you quite explain?",
        cta: 'Next: look wider',
      },
      {
        key: 'expand', num: '03', title: 'LOOK WIDER', brain: 'associative',
        subtitle: 'Open the problem before narrowing it.',
        intro: 'Before choosing an answer, explore what else might be possible.',
        questions: ['What other options exist?', "What are you not considering?", 'What would you do if the obvious option disappeared?', 'Can the problem be reframed?'],
        placeholder: 'What other options exist? What are you not considering? How else could this be framed?',
        cta: 'Next: step back',
      },
      {
        key: 'reflect', num: '04', title: 'STEP BACK', brain: 'reflective',
        subtitle: 'Step back and examine the decision itself.',
        intro: 'Examine what actually matters here, beneath the pressure of the moment.',
        questions: ['What matters most to you here?', 'What are you trying to protect or achieve?', 'What might you regret?', 'Are fear, pressure, ego, or expectations influencing your thinking?'],
        placeholder: 'What matters most here? What are you protecting or trying to achieve? What might you regret? Would your answer change without outside expectations?',
        cta: 'See my summary',
      },
    ];

    // ── Accessible design tokens (WCAG AA, dyslexia-friendly) ──────────
    // Shared with the CFI assessment (CFIView) so the Decision helper
    // reads as one continuous experience with the CFI, not a separate style.
    const PROTOCOL_AC = {
      bg: '#FFFFFF', surface: '#FFFFFF', surfaceAlt: '#F9FAFB',
      text: '#111827', muted: '#4B5563', border: '#D1D5DB',
      gold: '#E8B931', goldDark: '#0A2A6B', goldTint: '#FFF6DB',
      focus: '#0A2A6B',
      font: "'Atkinson Hyperlegible', 'Inter', -apple-system, sans-serif",
    };

    // Injects the same dyslexia-friendly font + focus-visible styles CFIView
    // uses. Guarded by id so it's a no-op if CFIView already added them.
    function useProtocolA11yStyles() {
      useEffect(() => {
        if (!document.getElementById('nf-a11y-font')) {
          const link = document.createElement('link');
          link.id = 'nf-a11y-font';
          link.rel = 'stylesheet';
          link.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Inter:wght@400;600;700;800&display=swap';
          document.head.appendChild(link);
        }
        if (!document.getElementById('nf-a11y-styles')) {
          const style = document.createElement('style');
          style.id = 'nf-a11y-styles';
          style.textContent = `
            .nf-a11y-scale-btn:focus-visible,
            .nf-a11y-btn:focus-visible {
              outline: 3px solid ${PROTOCOL_AC.focus};
              outline-offset: 3px;
            }
            .nf-a11y-scale-btn:hover { border-color: ${PROTOCOL_AC.gold} !important; background: ${PROTOCOL_AC.goldTint} !important; }
            .nf-a11y-textarea:focus { border-color: ${PROTOCOL_AC.goldDark} !important; box-shadow: 0 0 0 3px rgba(138,109,47,0.12) !important; }
            @media (prefers-reduced-motion: reduce) {
              .nf-a11y-fade { animation: none !important; }
            }
          `;
          document.head.appendChild(style);
        }
      }, []);
    }

    function ProtocolTextarea({ value, onChange, placeholder, minHeight = 130 }) {
      return React.createElement("textarea", {
        className: "nf-a11y-textarea",
        value, onChange, placeholder, rows: 5,
        style: {
          width:'100%', minHeight, resize:'vertical',
          background:'#FFFFFF', border:`2px solid ${PROTOCOL_AC.border}`, borderRadius:16,
          color:PROTOCOL_AC.text, fontFamily:PROTOCOL_AC.font, fontSize:17, lineHeight:1.6,
          padding:'16px 18px', outline:'none', transition:'border-color 0.2s, box-shadow 0.2s',
        },
      });
    }

    function ProtocolProgress({ percent, label }) {
      return (
        React.createElement("div", null,
          React.createElement("div", {style: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14, flexWrap:'wrap', gap:8 }},
            React.createElement("div", {style: { fontFamily:PROTOCOL_AC.font, fontSize:15, fontWeight:700, color:PROTOCOL_AC.text }}, label),
            React.createElement("div", {style: { fontFamily:PROTOCOL_AC.font, fontSize:15, fontWeight:600, color:PROTOCOL_AC.goldDark }}, percent, '% done')
          ),
          React.createElement("div", {role:'progressbar', 'aria-valuenow':percent, 'aria-valuemin':0, 'aria-valuemax':100, style: { height:10, background:PROTOCOL_AC.surfaceAlt, border:`1px solid ${PROTOCOL_AC.border}`, borderRadius:6, marginBottom:14, overflow:'hidden' }},
            React.createElement("div", {style: { width:`${percent}%`, height:'100%', background:PROTOCOL_AC.gold, borderRadius:6, transition:'width 0.4s ease' }})
          )
        )
      );
    }

    // ── Save This Decision (persists the Fuse output to the My decisions) ──
    function DecisionSavePanel({ problem, answers, synthesis, user, setShowAuth, setView }) {
      const AC = PROTOCOL_AC;
      const [title, setTitle] = useState('');
      const [confidence, setConfidence] = useState(60);
      const [nextAction, setNextAction] = useState('');
      const [reviewDate, setReviewDate] = useState(() => {
        const d = new Date(); d.setDate(d.getDate() + 30); return d.toISOString().slice(0, 10);
      });
      const [saving, setSaving] = useState(false);
      const [saved, setSaved] = useState(null);
      const teamCtx = (window.NF_ORG && window.NF_ORG.getDecisionContext && window.NF_ORG.getDecisionContext()) || null;
      const [toTeam, setToTeam] = useState(!!teamCtx);
      const [responsible, setResponsible] = useState('');
      const [error, setError] = useState('');

      const handleSave = async () => {
        if (!user) { setShowAuth(true); return; }
        if (!title.trim()) { setError('Give this decision a short title.'); return; }
        setSaving(true); setError('');
        const teamFields = (teamCtx && toTeam) ? { org_id: teamCtx.org, shared_with_org: true, responsible: responsible.trim() || null } : {};
        const row = await saveDecisionSession(user.id, {
          ...teamFields,
          title: title.trim(),
          problem,
          decompose_response: answers.decompose,
          sense_response: answers.sense,
          expand_response: answers.expand,
          reflect_response: answers.reflect,
          fuse_response: synthesis.insight,
          decision: title.trim(),
          confidence,
          key_uncertainty: synthesis.hasTension ? `${synthesis.divergentLogical.join(', ')} vs ${synthesis.divergentSignal.join(', ')}` : null,
          next_action: nextAction.trim() || null,
          review_date: reviewDate || null,
          status: 'open',
        });
        setSaving(false);
        if (row) { if (teamFields.org_id && window.NF_ORG) { window.NF_ORG.clearDecisionContext(); nfEvent('team_decision_created', {}); } nfClearDraft(user.id); nfEvent('thinking_session_saved', { confidence: confidence, hasAction: !!nextAction.trim() }); setSaved(row); } else setError("Couldn't save right now. Check your connection and try again.");
      };

      if (saved) {
        return (
          React.createElement("div", { role: 'status', style: { padding: '24px', background: AC.goldTint, border: `1px solid ${AC.gold}`, borderRadius: 16, marginBottom: 24, textAlign: 'center' } },
            React.createElement("div", { style: { fontFamily: AC.font, fontSize: 16, fontWeight: 700, color: AC.text, marginBottom: 6 } }, 'Saved to My decisions'),
            React.createElement("div", { style: { fontSize: 14, color: AC.muted, marginBottom: 16 } }, saved.review_date ? `You'll be prompted to review this on ${saved.review_date}.` : 'You can reopen this any time.'),
            React.createElement("button", { className: "nf-a11y-btn", onClick: () => setView('decisions'), style: { fontFamily: AC.font, fontSize: 15, fontWeight: 700, padding: '14px 24px', minHeight: 48, background: AC.goldDark, color: '#FFFFFF', border: 'none', borderRadius: 14, cursor: 'pointer' } }, 'Open My decisions →')
          )
        );
      }

      return (
        React.createElement("div", { style: { padding: '26px 24px', background: AC.surface, border: `2px solid ${AC.goldDark}`, borderRadius: 16, marginBottom: 24 } },
          React.createElement("div", { style: { fontFamily: AC.font, fontSize: 14, fontWeight: 700, letterSpacing: '0.04em', color: AC.goldDark, marginBottom: 6, textTransform: 'uppercase' } }, 'Decide: save this decision'),
          React.createElement("p", { style: { fontSize: 13.5, color: AC.muted, lineHeight: 1.6, marginBottom: 18 } }, 'Turn this session into a decision record you can revisit, review, and learn from.'),
          React.createElement("label", { style: { display: 'block', fontSize: 13, fontWeight: 700, color: AC.text, marginBottom: 6 } }, 'Decision, in one line'),
          React.createElement("input", { type: 'text', value: title, onChange: e => setTitle(e.target.value), placeholder: 'e.g. Leave my job to build my company', className: "nf-a11y-textarea", style: { width: '100%', padding: '12px 14px', fontSize: 15, border: `2px solid ${AC.border}`, borderRadius: 12, marginBottom: 16, fontFamily: AC.font, color: AC.text } }),
          React.createElement("label", { style: { display: 'block', fontSize: 13, fontWeight: 700, color: AC.text, marginBottom: 6 } }, `Confidence: ${confidence}%`),
          React.createElement("input", { type: 'range', min: 0, max: 100, value: confidence, onChange: e => setConfidence(parseInt(e.target.value, 10)), style: { width: '100%', marginBottom: 16, accentColor: AC.goldDark } }),
          React.createElement("label", { style: { display: 'block', fontSize: 13, fontWeight: 700, color: AC.text, marginBottom: 6 } }, 'Next action'),
          React.createElement("input", { type: 'text', value: nextAction, onChange: e => setNextAction(e.target.value), placeholder: 'What happens next?', className: "nf-a11y-textarea", style: { width: '100%', padding: '12px 14px', fontSize: 15, border: `2px solid ${AC.border}`, borderRadius: 12, marginBottom: 16, fontFamily: AC.font, color: AC.text } }),
          React.createElement("label", { style: { display: 'block', fontSize: 13, fontWeight: 700, color: AC.text, marginBottom: 6 } }, 'Review this on'),
          React.createElement("input", { type: 'date', value: reviewDate, onChange: e => setReviewDate(e.target.value), className: "nf-a11y-textarea", style: { padding: '12px 14px', fontSize: 15, border: `2px solid ${AC.border}`, borderRadius: 12, marginBottom: 16, fontFamily: AC.font, color: AC.text } }),
          teamCtx && React.createElement("div", { style: { marginBottom: 16, padding: '12px 14px', border: `2px solid ${AC.border}`, borderRadius: 12 } },
            React.createElement("label", { style: { display: 'flex', gap: 10, alignItems: 'flex-start', fontSize: 14, fontWeight: 700, color: AC.text, cursor: 'pointer' } },
              React.createElement("input", { type: 'checkbox', checked: toTeam, onChange: e => setToTeam(e.target.checked), style: { marginTop: 3 } }),
              React.createElement("span", null, `Save to my team${teamCtx.name ? ' (' + teamCtx.name + ')' : ''}. Teammates can read this decision, including your answers above.`)),
            toTeam && React.createElement("div", { style: { marginTop: 12 } },
              React.createElement("label", { style: { display: 'block', fontSize: 13, fontWeight: 700, color: AC.text, marginBottom: 6 } }, 'Who is responsible for the next action?'),
              React.createElement("input", { type: 'text', maxLength: 120, value: responsible, onChange: e => setResponsible(e.target.value), placeholder: 'A name or role', className: "nf-a11y-textarea", style: { width: '100%', padding: '12px 14px', fontSize: 15, border: `2px solid ${AC.border}`, borderRadius: 12, fontFamily: AC.font, color: AC.text } }))),
          error && React.createElement("div", { role: 'alert', style: { fontSize: 13, color: '#B42318', marginBottom: 12 } }, error),
          React.createElement("button", { className: "nf-a11y-btn", onClick: handleSave, disabled: saving, style: { fontFamily: AC.font, fontSize: 16, fontWeight: 700, padding: '16px 28px', minHeight: 52, background: AC.goldDark, color: '#FFFFFF', border: 'none', borderRadius: 16, cursor: saving ? 'wait' : 'pointer', opacity: saving ? 0.7 : 1 } }, saving ? 'Saving…' : (user ? 'Save this decision' : 'Sign in to Save →'))
        )
      );
    }

    // ── Fuse / Result screen ────────────────────────────────────────────
    function ProtocolResult({ problem, answers, setView, user, setShowAuth, onRestart, cfiResult }) {
      useProtocolA11yStyles();
      const synthesis = useMemo(() => synthesizeProtocol(answers), [answers]);
      const AC = PROTOCOL_AC;
      const modes = [
        { key:'decompose', brain:'analytical', title:'Analytical', tag:'Facts · Logic · Evidence' },
        { key:'sense', brain:'intuitive', title:'Intuitive', tag:'Signals · Instinct · Patterns' },
        { key:'expand', brain:'associative', title:'Associative', tag:'Connections · Possibilities · Creativity' },
        { key:'reflect', brain:'reflective', title:'Reflective', tag:'Perspective · Meaning · Self-awareness' },
      ];

      return (
        React.createElement("div", {style: { paddingTop:80, paddingBottom:60, background:AC.bg, minHeight:'100vh', fontFamily:AC.font }},
          React.createElement("div", {style: { maxWidth:920, margin:'0 auto', padding:'24px 20px' }},

            React.createElement("div", {style: { fontFamily:AC.font, fontSize:14, fontWeight:700, letterSpacing:'0.06em', color:AC.goldDark, marginBottom:8, textTransform:'uppercase' }}, 'Decision helper · Your summary'),
            React.createElement("div", {style: { fontSize:14, color:AC.muted, lineHeight:1.6, marginBottom:20, maxWidth:640 }},
              'NeuralFusion does not think for you. It helps you see how you are thinking. Everything below is drawn from your own words, not a decision, diagnosis, or recommendation.'
            ),

            React.createElement("h1", {style: { fontFamily:AC.font, fontSize:'clamp(24px,4.5vw,30px)', fontWeight:800, color:AC.text, marginBottom:20, lineHeight:1.3 }}, 'Your thinking, pulled together.'),

            // Your Problem
            React.createElement("div", {style: { padding:'20px 22px', background:AC.surface, border:`1px solid ${AC.border}`, borderRadius:16, boxShadow:'0 1px 3px rgba(17,24,39,0.06)', marginBottom:28 }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:13, fontWeight:700, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:10, textTransform:'uppercase' }}, 'Your Problem'),
              React.createElement("div", {style: { fontSize:16, color:AC.text, lineHeight:1.7 }}, problem || 'No problem entered.')
            ),

            // Four ways of thinking
            React.createElement("div", {style: { fontFamily:AC.font, fontSize:14, fontWeight:700, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:14, textTransform:'uppercase' }}, 'Your Four Ways of Thinking'),
            React.createElement("div", {style: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(240px,100%),1fr))', gap:16, marginBottom:32 }},
              modes.map(m => {
                const b = C.brains[m.brain];
                return (
                  React.createElement("div", {key: m.key, style: {
                    padding:'20px 22px', background:AC.surface, border:`1px solid ${AC.border}`, borderLeft:`4px solid ${b.color}`,
                    borderRadius:16, boxShadow:'0 1px 3px rgba(17,24,39,0.06)',
                  }},
                    React.createElement("div", {style: { display:'flex', alignItems:'center', gap:10, marginBottom:10 }},
                      React.createElement("span", {style: { fontSize:17, color:b.color }}, b.symbol),
                      React.createElement("div", null,
                        React.createElement("div", {style: { fontFamily:AC.font, fontSize:15, fontWeight:700, color:AC.text }}, m.title),
                        React.createElement("div", {style: { fontSize:11.5, letterSpacing:'0.03em', color:b.color, fontWeight:600 }}, m.tag)
                      )
                    ),
                    React.createElement("div", {style: { fontSize:14, color:AC.muted, lineHeight:1.7, whiteSpace:'pre-wrap' }}, answers[m.key] || 'No response given.')
                  )
                );
              })
            ),

            // Convergence
            React.createElement("div", {style: { padding:'22px', background:AC.surfaceAlt, border:`1px solid ${AC.border}`, borderRadius:16, marginBottom:16 }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:13, fontWeight:700, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:10, textTransform:'uppercase' }}, 'Where Your Thinking Converged'),
              React.createElement("div", {style: { fontSize:14, color:AC.text, lineHeight:1.8 }},
                synthesis.convergence.length
                  ? React.createElement("span", null, 'Across your reasoning and your instincts, these ideas kept resurfacing: ',
                      synthesis.convergence.map((w,i) => React.createElement("span", {key: w}, i>0 ? ', ' : '', React.createElement("strong", {style:{color:AC.goldDark}}, w))),
                      '. Your responses appear to converge around these themes.'
                    )
                  : "Your reasoning and your instincts didn't share much common language this time. That's fine, it may simply mean this is early-stage thinking."
              )
            ),

            // Divergence
            React.createElement("div", {style: { padding:'22px', background:AC.goldTint, border:`1px solid ${AC.gold}`, borderRadius:16, marginBottom:32 }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:13, fontWeight:700, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:10, textTransform:'uppercase' }}, 'Where Your Thinking Diverged'),
              React.createElement("div", {style: { fontSize:14, color:AC.text, lineHeight:1.8, marginBottom: synthesis.hasTension ? 14 : 0 }},
                synthesis.hasTension
                  ? React.createElement("span", null,
                      'Your “break it down” and “look wider” answers lean toward ', React.createElement("strong", {style:{color:AC.goldDark}}, synthesis.divergentLogical.join(', ')),
                      ', while your Sense and Reflect answers keep raising ', React.createElement("strong", {style:{color:AC.goldDark}}, synthesis.divergentSignal.join(', ')), ". A tension appears between what you can argue and what you're sensing."
                    )
                  : "No strong tension surfaced between your reasoning and your instincts this time."
              ),
              React.createElement("div", {style: { fontSize:13, color:AC.muted, lineHeight:1.7, fontStyle:'italic' }}, 'Disagreement is information. A conflict between ways of thinking can reveal uncertainty, missing information, hidden assumptions, competing priorities, or an unresolved value, not failure.')
            ),

            // Integrated picture / fusion insight
            React.createElement("div", {style: { padding:'28px 24px', background:AC.surface, border:`2px solid ${AC.goldDark}`, borderRadius:16, boxShadow:'0 2px 8px rgba(138,109,47,0.12)', marginBottom:24 }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:13, fontWeight:700, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:16, textTransform:'uppercase' }}, 'The full picture'),
              React.createElement("div", {style: { fontSize:17, color:AC.text, lineHeight:1.8, marginBottom:20, padding:'18px 20px', background:AC.surfaceAlt, borderRadius:12, border:`1px solid ${AC.border}` }}, synthesis.insight),
              synthesis.uncertain && React.createElement("div", {style: { fontSize:13.5, color:AC.muted, lineHeight:1.7, marginBottom:8 }}, "This may be worth investigating further: parts of your own answers suggest you're still uncertain, and that uncertainty is worth sitting with rather than rushing past."),
              React.createElement("div", {style: { fontSize:13, color:AC.muted, lineHeight:1.6, marginTop:12 }}, "You make the decision. This is your own thinking, organized and reflected back to you.")
            ),

            // Investigate the gap
            React.createElement("div", {style: { padding:'22px', background:AC.surface, border:`1px solid ${AC.border}`, borderRadius:16, boxShadow:'0 1px 3px rgba(17,24,39,0.06)', marginBottom:40 }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:13, fontWeight:700, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:14, textTransform:'uppercase' }}, 'Investigate the Gap'),
              synthesis.gapQuestions.map((q,i) => (
                React.createElement("div", {key: i, style: { display:'flex', gap:10, marginBottom:10 }},
                  React.createElement("span", {style: { fontFamily:AC.font, fontSize:13, fontWeight:700, color:AC.goldDark, flexShrink:0 }}, `0${i+1}`),
                  React.createElement("span", {style: { fontSize:14, color:AC.text, lineHeight:1.7 }}, q)
                )
              ))
            ),


            // Save this decision to the persistent My decisions
            React.createElement(DecisionSavePanel, { problem, answers, synthesis, user, setShowAuth, setView }),

            // CTA after experience
            React.createElement("div", {style: { padding:'32px 24px', background:AC.goldTint, border:`1px solid ${AC.gold}`, borderRadius:16, marginBottom:24, textAlign:'center' }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:18, fontWeight:800, color:AC.text, marginBottom:10, lineHeight:1.3 }}, 'Want to strengthen how you think, not just solve one problem?'),
              React.createElement("p", {style: { fontSize:14, color:AC.muted, lineHeight:1.7, maxWidth:480, margin:'0 auto 22px' }}, 'The decision helper gives you a simple way to think one problem through. The more you use it, the easier it gets.'),
              React.createElement("div", {style: { display:'flex', gap:12, flexWrap:'wrap', justifyContent:'center' }},
                React.createElement("button", {className: "nf-a11y-btn", onClick: () => user ? setView('protocol') : setShowAuth(true), style: {
                  fontFamily:AC.font, fontSize:16, fontWeight:700, padding:'16px 32px', minHeight:52,
                  background:AC.goldDark, color:'#FFFFFF', border:'none', borderRadius:16, cursor:'pointer',
                  boxShadow:'0 2px 8px rgba(138,109,47,0.35)',
                }}, 'Back to home'),
              )
            ),

            // Optional lead capture: reuses existing account creation, never forced
            !user && React.createElement("div", {style: { textAlign:'center', marginBottom:20 }},
              React.createElement("button", {className: "nf-a11y-btn", onClick: () => setShowAuth(true), style: {
                fontFamily:AC.font, fontSize:15, fontWeight:600, padding:'10px 16px', minHeight:44,
                background:'transparent', color:AC.muted, border:'none', cursor:'pointer', borderRadius:12,
              }}, 'Save your thinking map →')
            ),

            React.createElement("div", {style: { textAlign:'center' }},
              React.createElement("button", {className: "nf-a11y-btn", onClick: onRestart, style: {
                fontFamily:AC.font, fontSize:15, fontWeight:600, padding:'10px 16px', minHeight:44,
                background:'transparent', color:AC.muted, border:'none', cursor:'pointer', borderRadius:12,
              }}, 'Do it again')
            )
          )
        )
      );
    }

    function ProtocolView({ setView, user, setShowAuth, cfiResult }) {
      useProtocolA11yStyles();
      const AC = PROTOCOL_AC;
      const [seed] = useState(nfConsumeSeed); // set by the Thinking Feed (new question) or by Continue (resume)
      const [ctx, setCtx] = useState(seed && seed.context ? String(seed.context) : '');
      const ctxObj = NF_CONTEXTS.find(c => c.id === ctx) || null;
      const [phase, setPhase] = useState(seed && seed.resume && user ? 'loading' : (seed && seed.problem ? 'steps' : 'intro')); // loading | intro | steps | result
      const [stepIndex, setStepIndex] = useState(0);
      const [problem, setProblem] = useState(seed && seed.problem ? String(seed.problem) : '');
      const [answers, setAnswers] = useState({ decompose:'', sense:'', expand:'', reflect:'' });
      const [draftNote, setDraftNote] = useState('');
      const startedRef = useRef(false);
      const markStarted = (source) => { if (startedRef.current) return; startedRef.current = true; nfEvent('thinking_session_started', { source: source || 'protocol', context: ctx || 'none' }); };

      useEffect(() => { window.scrollTo(0, 0); }, [phase, stepIndex]);
      useEffect(() => {
        if (seed && seed.problem && !seed.resume) markStarted(seed.source || 'feed');
        if (seed && seed.resume) {
          if (!user) { return; }
          nfLoadDraft(user.id).then(d => {
            if (d && d.problem) {
              const a = d.answers && typeof d.answers === 'object' ? d.answers : {};
              setProblem(String(d.problem)); setAnswers({ decompose: String(a.decompose || ''), sense: String(a.sense || ''), expand: String(a.expand || ''), reflect: String(a.reflect || '') });
              setStepIndex(Math.min(Math.max(Number(d.step_index) || 0, 0), PROTOCOL_STEPS.length - 1));
              startedRef.current = true; setPhase('steps');
            } else setPhase('intro');
          }).catch(() => { setDraftNote("Your saved draft couldn't be loaded. You can start again below."); setPhase('intro'); });
        }
      }, []);

      const restart = () => {
        if (user) nfClearDraft(user.id);
        setPhase('intro'); setStepIndex(0); setProblem(''); setAnswers({ decompose:'', sense:'', expand:'', reflect:'' }); startedRef.current = false;
      };

      if (phase === 'loading') {
        return React.createElement("div", { role: 'status', style: { paddingTop: 120, textAlign: 'center', fontFamily: AC.font, color: AC.muted, background: AC.bg, minHeight: '100vh' } }, 'Opening your session...');
      }

      // ── Intro (mirrors the CFI intro screen) ───────────────────────
      if (phase === 'intro') {
        return (
          React.createElement("div", {style: { paddingTop:80, paddingBottom:60, background:AC.bg, minHeight:'100vh', fontFamily:AC.font }},
            React.createElement("div", {style: { maxWidth:720, margin:'0 auto', padding:'32px 20px', textAlign:'center' }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:14, fontWeight:700, letterSpacing:'0.06em', color:AC.goldDark, marginBottom:20, textTransform:'uppercase' }}, 'The Decision helper'),
              React.createElement("h1", {style: { fontFamily:AC.font, fontSize:'clamp(26px,5vw,34px)', fontWeight:800, color:AC.text, marginBottom:20, lineHeight:1.3 }},
                'Think Through the Problem.', React.createElement("br", null), React.createElement("span", {style: {color:AC.goldDark}}, "Don't just think about it.")
              ),
              React.createElement("p", {style: { fontSize:19, color:AC.text, lineHeight:1.7, marginBottom:20, maxWidth:560, margin:'0 auto 20px' }},
                'Bring a real decision, challenge, or situation. Five short stages, about five minutes.'
              ),
              React.createElement("div", {role:'note', style: { fontSize:18, color:AC.text, lineHeight:1.7, marginBottom:20, maxWidth:560, margin:'0 auto 20px', padding:'20px 22px', background:AC.goldTint, border:`1px solid ${AC.gold}`, borderRadius:16, textAlign:'left' }},
                "NeuralFusion does not think for you. It helps you see how you are thinking. There are no wrong answers, and you'll see your own responses reflected back to you at the end, not a decision made for you."
              ),
              React.createElement("div", {style: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(200px, 100%), 1fr))', gap:12, marginBottom:36, textAlign:'left' }},
                [
                  { brain:'analytical', label:'Decompose', text:'Separate the problem from the noise' },
                  { brain:'intuitive', label:'Sense', text:'Notice what your instincts are telling you' },
                  { brain:'associative', label:'Expand', text:'Open the problem before narrowing it' },
                  { brain:'reflective', label:'Reflect', text:'Examine what actually matters here' },
                ].map((s,i) => {
                  const b = C.brains[s.brain];
                  return (
                    React.createElement("div", {key: i, style: { padding:'16px 18px', display:'flex', alignItems:'flex-start', gap:12, background:AC.surface, border:`1px solid ${AC.border}`, borderRadius:16, boxShadow:'0 1px 3px rgba(17,24,39,0.06)' }},
                      React.createElement("div", {style: { fontSize:18, color:b.color, flexShrink:0 }}, b.symbol),
                      React.createElement("div", null,
                        React.createElement("div", {style: { fontSize:15, fontWeight:700, color:AC.text }}, s.label),
                        React.createElement("div", {style: { fontSize:13, color:AC.muted, lineHeight:1.5 }}, s.text)
                      )
                    )
                  );
                })
              ),
              draftNote && React.createElement("div", { role: 'alert', style: { fontSize: 15, color: '#B42318', marginBottom: 16 } }, draftNote),
              React.createElement("button", {className: "nf-a11y-btn", onClick: ()=>{ markStarted('protocol'); setPhase('steps'); }, style: {
                fontFamily:AC.font, fontSize:18, fontWeight:700, padding:'18px 40px', minHeight:56,
                background:AC.goldDark, color:'#FFFFFF', border:'none', borderRadius:16, cursor:'pointer',
                boxShadow:'0 2px 8px rgba(138,109,47,0.35)', marginBottom:16,
              }}, 'Start →'),
              React.createElement("div", null,
                React.createElement("button", {className: "nf-a11y-btn", onClick: ()=>setView('decisions'), style: {
                  fontFamily:AC.font, fontSize:16, fontWeight:600, padding:'12px 20px', minHeight:48,
                  background:'transparent', color:AC.muted, border:'none', cursor:'pointer', borderRadius:12,
                }}, 'My decisions')
              )
            )
          )
        );
      }

      // ── Result / Fuse ──────────────────────────────────────────────
      if (phase === 'result') {
        return React.createElement(ProtocolResult, { problem, answers, setView, user, setShowAuth, cfiResult, onRestart: restart });
      }

      // ── Steps 1–4 (mirrors the CFI question screen) ────────────────
      const step = PROTOCOL_STEPS[stepIndex];
      const b = C.brains[step.brain];
      const isDecompose = step.key === 'decompose';
      const answerValue = answers[step.key];
      const canContinue = isDecompose
        ? problem.trim().length > 3 && answerValue.trim().length > 3
        : answerValue.trim().length > 3;
      const percent = Math.round(((stepIndex) / PROTOCOL_STEPS.length) * 100);

      const goNext = () => {
        nfEvent('thinking_stage_completed', { stage: step.key, index: stepIndex + 1 });
        const nextIndex = Math.min(stepIndex + 1, PROTOCOL_STEPS.length - 1);
        if (user) nfSaveDraft(user.id, { problem, answers, stepIndex: nextIndex }).then(ok => { if (!ok) nfNotify("Couldn't save your draft. Your answers are still here, but check your connection.", { type: 'error' }); });
        if (stepIndex < PROTOCOL_STEPS.length - 1) setStepIndex(i => i + 1);
        else { nfEvent('thinking_session_completed', {}); setPhase('result'); }
      };
      const goBack = () => {
        if (stepIndex > 0) setStepIndex(i => i - 1);
        else setPhase('intro');
      };

      return (
        React.createElement("div", {style: { paddingTop:80, paddingBottom:60, background:AC.bg, minHeight:'100vh', fontFamily:AC.font }},
          React.createElement("div", {style: { maxWidth:680, margin:'0 auto', padding:'32px 20px', width:'100%' }},
            React.createElement(ProtocolProgress, {percent, label: `Stage ${stepIndex+1} of ${PROTOCOL_STEPS.length}`}),

            React.createElement("div", {key: step.key, className: "nf-a11y-fade"},
              React.createElement("div", {style: { display:'flex', alignItems:'center', gap:10, marginBottom:16 }},
                React.createElement("div", {style: { fontSize:20, color:b.color }}, b.symbol),
                React.createElement("div", {style: { fontFamily:AC.font, fontSize:14, fontWeight:700, letterSpacing:'0.04em', color:AC.goldDark, textTransform:'uppercase' }}, step.title)
              ),
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:'clamp(20px,4.5vw,26px)', fontWeight:700, color:AC.text, lineHeight:1.5, marginBottom:14 }}, step.subtitle),
              React.createElement("p", {style: { fontSize:16, color:AC.muted, lineHeight:1.7, marginBottom:24 }}, step.intro),

              isDecompose && React.createElement("div", {style: { marginBottom:22 }},
                React.createElement("label", {style: { display:'block', fontFamily:AC.font, fontSize:14, fontWeight:700, color:AC.text, marginBottom:8 }}, 'What are you trying to figure out?'),
                React.createElement("div", {role:'group', 'aria-label':'Type of problem', style: { display:'flex', flexWrap:'wrap', gap:8, marginBottom:12 }},
                  NF_CONTEXTS.map(c => React.createElement("button", { key:c.id, type:'button', 'aria-pressed': ctx === c.id, className:'nf-a11y-btn', onClick: ()=>setCtx(ctx === c.id ? '' : c.id), style: {
                    fontFamily:AC.font, fontSize:14, fontWeight:600, minHeight:44, padding:'8px 14px', borderRadius:999, cursor:'pointer', color:AC.text,
                    border: `1px solid ${ctx === c.id ? AC.goldDark : AC.border}`, background: ctx === c.id ? AC.goldTint : AC.surface,
                  }}, c.label))),
                React.createElement(ProtocolTextarea, {
                  value: problem, onChange: e => setProblem(e.target.value),
                  placeholder: ctxObj ? ctxObj.examples[0] : 'Describe the situation in your own words...', minHeight: 100,
                })
              ),

              React.createElement("div", {role:'note', style: { display:'flex', flexDirection:'column', gap:8, marginBottom:16, padding:'18px 20px', background:AC.goldTint, border:`1px solid ${AC.gold}`, borderRadius:16 }},
                step.questions.map((q,i) => (
                  React.createElement("div", {key: i, style: { fontSize:15, color:AC.text, lineHeight:1.6, display:'flex', gap:10 }},
                    React.createElement("span", {style:{color:AC.goldDark, fontWeight:700}}, '·'), q
                  )
                ))
              ),

              React.createElement("div", {style: { marginBottom:28 }},
                React.createElement(ProtocolTextarea, {
                  value: answerValue, onChange: e => setAnswers(prev => ({ ...prev, [step.key]: e.target.value })),
                  placeholder: step.placeholder, minHeight: 140,
                })
              ),

              React.createElement("div", {style: { display:'flex', gap:12, flexWrap:'wrap', alignItems:'center' }},
                React.createElement("button", {className: "nf-a11y-btn", onClick: goBack, style: {
                  fontFamily:AC.font, fontSize:16, fontWeight:600, padding:'12px 18px', minHeight:48,
                  background:'transparent', color:AC.muted, border:`1px solid ${AC.border}`, cursor:'pointer', borderRadius:12,
                }}, '← Back'),
                React.createElement("button", {
                  className: "nf-a11y-btn", onClick: goNext, disabled: !canContinue,
                  style: {
                    fontFamily:AC.font, fontSize:17, fontWeight:700, padding:'16px 32px', minHeight:52,
                    background:AC.goldDark, color:'#FFFFFF', border:'none', borderRadius:16,
                    opacity: canContinue ? 1 : 0.4, cursor: canContinue ? 'pointer' : 'not-allowed',
                    boxShadow: canContinue ? '0 2px 8px rgba(138,109,47,0.35)' : 'none', marginLeft:'auto',
                  },
                }, step.cta, ' →')
              )
            )
          )
        )
      );
    }


    // ═══════════════════════════════════════════════════════════════════
    //  UNDER PRESSURE: a fast (60-90s) cognitive stabilization protocol.
    //  Not therapy, not mental-health treatment: a compressed pass through
    //  the same Decompose/Sense/Expand/Reflect logic, for when there isn't
    //  time for the full Decision Room. Saves into the same My decisions.
    // ═══════════════════════════════════════════════════════════════════
    function PressureModeView({ user, setShowAuth, setView }) {
      const STEPS = [
        { key: 'facts', q: 'What are the facts?' },
        { key: 'sense', q: 'What are you sensing?' },
        { key: 'possibility', q: 'What else could be true?' },
        { key: 'matters', q: 'What matters most?' },
        { key: 'next', q: 'What needs to happen next?' },
      ];
      const [i, setI] = useState(0);
      const [answers, setAnswers] = useState({});
      const [saving, setSaving] = useState(false);
      const [saved, setSaved] = useState(null);
      const step = STEPS[i];
      const val = answers[step.key] || '';

      const finish = async () => {
        if (!user) { setShowAuth(true); return; }
        setSaving(true);
        const row = await saveDecisionSession(user.id, {
          title: (answers.matters || 'Under Pressure').slice(0, 120),
          problem: answers.matters || null,
          decompose_response: answers.facts || null,
          sense_response: answers.sense || null,
          expand_response: answers.possibility || null,
          reflect_response: answers.matters || null,
          decision: answers.matters || null,
          next_action: answers.next || null,
          status: 'open',
        });
        setSaving(false);
        if (row) setSaved(row);
      };
      const goNext = () => { if (i < STEPS.length - 1) setI(i + 1); else finish(); };

      if (saved) {
        return (
          React.createElement("div", { style: { maxWidth: 480, margin: '0 auto', padding: '120px 24px 60px', textAlign: 'center' } },
            React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1.5, color: C.cyan, marginBottom: 16 } }, 'Your next step'),
            React.createElement("div", { style: { ...syne, fontSize: 20, fontWeight: 800, color: C.text, lineHeight: 1.5, marginBottom: 32 } }, saved.next_action || 'Take the next small, concrete action.'),
            React.createElement("div", { style: { display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap' } },
              React.createElement("button", { className: "btn-primary", onClick: () => setView('decisions') }, 'Open My decisions →'),
              React.createElement("button", { onClick: () => { setSaved(null); setAnswers({}); setI(0); }, style: { padding: '12px 20px', fontSize: 13, background: 'transparent', border: `1px solid ${C.border}`, borderRadius: 4, color: C.muted, cursor: 'pointer' } }, 'Run it again')
            )
          )
        );
      }

      return (
        React.createElement("div", { style: { maxWidth: 520, margin: '0 auto', padding: '100px 24px 60px' } },
          React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1.5, color: C.cyan, marginBottom: 8 } }, `UNDER PRESSURE · ${i + 1}/${STEPS.length}`),
          React.createElement("div", { style: { height: 3, background: C.panel, borderRadius: 2, marginBottom: 32, overflow: 'hidden' } },
            React.createElement("div", { style: { width: `${((i + 1) / STEPS.length) * 100}%`, height: '100%', background: C.cyan, transition: 'width 0.3s ease' } })
          ),
          React.createElement("h1", { style: { ...syne, fontSize: 22, fontWeight: 800, color: C.text, marginBottom: 20, overflowWrap: 'break-word' } }, step.q),
          React.createElement("textarea", {
            autoFocus: true, value: val, rows: 4, placeholder: 'A few words is enough.',
            onChange: e => setAnswers({ ...answers, [step.key]: e.target.value }),
            style: { width: '100%', boxSizing: 'border-box', padding: '14px', fontSize: 16, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 2, color: C.text, marginBottom: 24, fontFamily: 'inherit' }
          }),
          React.createElement("button", { className: "btn-primary", onClick: goNext, disabled: saving }, saving ? 'Saving…' : (i < STEPS.length - 1 ? 'Next →' : 'Get My Next Step →'))
        )
      );
    }

    // ═══════════════════════════════════════════════════════════════════
    //  DECISION VAULT
    // ═══════════════════════════════════════════════════════════════════
    function DecisionStatusBadge({ status }) {
      const map = {
        open: { label: 'Open', color: '#FFD76A' },
        awaiting_review: { label: 'Awaiting Review', color: '#FFD76A' },
        reviewed: { label: 'Reviewed', color: '#FFD76A' },
      };
      const s = map[status] || map.open;
      return React.createElement("span", { style: { ...mono, fontSize: 9, letterSpacing: 1, color: s.color, border: `1px solid ${s.color}`, borderRadius: 20, padding: '3px 10px', textTransform: 'uppercase', flexShrink: 0 } }, s.label);
    }

    function DecisionOutcomeForm({ decision, onSaved }) {
      const [result, setResult] = useState('');
      const [changed, setChanged] = useState('');
      const [learned, setLearned] = useState('');
      const [different, setDifferent] = useState('');
      const [saving, setSaving] = useState(false);
      const [err, setErr] = useState('');
      const ta = { width: '100%', boxSizing: 'border-box', padding: '12px', fontSize: 16, lineHeight: 1.5, background: C.panel, border: `1px solid ${C.border}`, borderRadius: 4, color: C.text, marginBottom: 16, fontFamily: 'inherit', minHeight: 84 };
      const lab = { display: 'block', fontSize: 15, fontWeight: 600, color: C.text, marginBottom: 6 };
      const submit = async () => {
        if (!result || saving) return;
        setSaving(true); setErr('');
        const unfolding = result === 'unfolding';
        const label = (NF_REVIEW_RESULTS.find(x => x.v === result) || {}).label;
        const patch = {
          review_result: result, review_changed: changed.trim() || null, review_different: different.trim() || null,
          lesson_learned: learned.trim() || null, status: unfolding ? decision.status : 'reviewed', reviewed_at: new Date().toISOString(),
        };
        if (unfolding) patch.review_date = nfAddDays(nfLocalDate(), 14); // it comes back in two weeks instead of staying "due"
        const res = await nfSaveReview(decision.id, patch, { outcome: label, outcome_rating: label });
        setSaving(false);
        if (res.row) {
          nfEvent('review_recorded', { outcome: result }); nfEvent('decision_reviewed', { result }); if (decision.shared_with_org) nfEvent('team_decision_reviewed', { result });
          if (decision.next_action) nfEvent('follow_up_completed', { source: 'review' });
          onSaved(res.row);
        } else setErr(res.needsMigration ? 'Reviews need the latest database update (migration_decision_review.sql). Nothing was saved.' : "Couldn't save your review. Check your connection and try again.");
      };
      return (
        React.createElement("div", { style: { padding: '20px', background: C.deep, borderRadius: 4, border: `1px solid ${C.border}`, marginTop: 16 } },
          React.createElement("div", { style: { ...mono, fontSize: 12, letterSpacing: 1, color: C.cyan, marginBottom: 6 } }, 'REVIEW: WHAT HAPPENED?'),
          React.createElement("div", { style: { fontSize: 14, color: C.muted, lineHeight: 1.6, marginBottom: 14 } }, 'A review is a record of what you saw. It does not prove the decision caused the result.'),
          React.createElement("div", { role: 'group', 'aria-label': 'Outcome', style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 18 } },
            NF_REVIEW_RESULTS.map(o => React.createElement("button", {
              key: o.v, type: 'button', 'aria-pressed': result === o.v, onClick: () => setResult(o.v), style: {
                padding: '12px 16px', minHeight: 48, fontSize: 15, borderRadius: 24, cursor: 'pointer',
                border: `1px solid ${result === o.v ? C.cyan : C.border}`, background: result === o.v ? C.cyanDim : 'transparent', color: result === o.v ? C.cyan : C.muted,
              }
            }, o.label))
          ),
          React.createElement("label", { htmlFor: 'rv-changed-' + decision.id, style: lab }, 'What changed? (optional)'),
          React.createElement("textarea", { id: 'rv-changed-' + decision.id, value: changed, onChange: e => setChanged(e.target.value), rows: 2, maxLength: 1500, style: ta }),
          React.createElement("label", { htmlFor: 'rv-learned-' + decision.id, style: lab }, 'What did you learn?'),
          React.createElement("textarea", { id: 'rv-learned-' + decision.id, value: learned, onChange: e => setLearned(e.target.value), rows: 3, maxLength: 1500, style: ta }),
          React.createElement("label", { htmlFor: 'rv-diff-' + decision.id, style: lab }, 'What would you do differently?'),
          React.createElement("textarea", { id: 'rv-diff-' + decision.id, value: different, onChange: e => setDifferent(e.target.value), rows: 3, maxLength: 1500, style: ta }),
          result === 'unfolding' && React.createElement("div", { style: { fontSize: 14, color: C.muted, marginBottom: 14 } }, "We'll ask again in two weeks."),
          err && React.createElement("div", { role: 'alert', style: { fontSize: 14, color: '#E5484D', marginBottom: 12 } }, err),
          React.createElement("button", { className: "btn-primary", disabled: !result || saving, onClick: submit, style: { opacity: (!result || saving) ? 0.5 : 1, minHeight: 48 } }, saving ? 'Saving…' : 'Save review')
        )
      );
    }

    function DecisionCard({ d, expanded, onToggle, onOutcomeSaved, onDeleted }) {
      const [confirmDel, setConfirmDel] = useState(false);
      const [busy, setBusy] = useState(false);
      const markDone = async () => {
        setBusy(true);
        const row = await updateDecisionSession(d.id, { action_completed_at: new Date().toISOString() });
        setBusy(false);
        if (row) { nfEvent('follow_up_completed', { source: 'vault' }); onOutcomeSaved(row); } else nfNotify("Couldn't update that right now. Please try again.", { type: 'error' });
      };
      const del = async () => {
        setBusy(true);
        const ok = await nfDeleteDecision(d.id);
        setBusy(false);
        if (ok) onDeleted(d.id); else nfNotify("Couldn't delete that right now. Please try again.", { type: 'error' });
      };
      return (
        React.createElement("div", { id: 'nf-dec-' + d.id, className: "card", style: { padding: '22px 24px', marginBottom: 16 } },
          React.createElement("div", { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, cursor: 'pointer' }, onClick: onToggle },
            React.createElement("div", { style: { flex: 1, minWidth: 0 } },
              React.createElement("div", { style: { ...syne, fontSize: 15, fontWeight: 700, color: C.text, marginBottom: 6, overflowWrap: 'break-word' } }, d.title || d.decision || 'Untitled decision'),
              React.createElement("div", { style: { ...mono, fontSize: 10, color: C.dim } }, new Date(d.created_at).toLocaleDateString(), d.review_date ? ` · review ${d.review_date}` : '')
            ),
            React.createElement(DecisionStatusBadge, { status: d.status })
          ),
          typeof d.confidence === 'number' && React.createElement("div", { style: { ...mono, fontSize: 11, color: C.muted, marginTop: 8 } }, 'Confidence: ', d.confidence, '%'),
          d.next_action && React.createElement("div", { style: { fontSize: 13, color: C.muted, marginTop: 6 } }, 'Next: ', d.next_action),
          expanded && React.createElement("div", { style: { marginTop: 18, paddingTop: 18, borderTop: `1px solid ${C.border}` } },
            [
              ['Decompose', d.decompose_response], ['Sense', d.sense_response],
              ['Expand', d.expand_response], ['Reflect', d.reflect_response],
            ].map(([label, text]) => text && React.createElement("div", { key: label, style: { marginBottom: 14 } },
              React.createElement("div", { style: { ...mono, fontSize: 10, letterSpacing: 1, color: C.cyan, marginBottom: 4 } }, label.toUpperCase()),
              React.createElement("div", { style: { fontSize: 13, color: C.muted, lineHeight: 1.7, whiteSpace: 'pre-wrap' } }, text)
            )),
            d.fuse_response && React.createElement("div", { style: { marginBottom: 14 } },
              React.createElement("div", { style: { ...mono, fontSize: 10, letterSpacing: 1, color: C.cyan, marginBottom: 4 } }, 'FUSE'),
              React.createElement("div", { style: { fontSize: 13, color: C.text, lineHeight: 1.7 } }, d.fuse_response)
            ),
            (d.review_result || d.outcome) && React.createElement("div", { style: { padding: '14px', background: C.deep, borderRadius: 4, border: `1px solid ${C.border}`, marginBottom: 8 } },
              React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1, color: C.cyan, marginBottom: 6 } }, 'REVIEW' + (d.reviewed_at ? ' \u00b7 ' + new Date(d.reviewed_at).toLocaleDateString() : '')),
              React.createElement("div", { style: { fontSize: 15, color: C.text, marginBottom: 8 } }, nfReviewLabel(d)),
              [['What changed', d.review_changed], ['What you learned', d.lesson_learned], ['What you would do differently', d.review_different]].map(([k, v]) => v && React.createElement("div", { key: k, style: { marginBottom: 8 } },
                React.createElement("div", { style: { fontSize: 12, color: C.dim, marginBottom: 2 } }, k),
                React.createElement("div", { style: { fontSize: 14, color: C.muted, lineHeight: 1.6, whiteSpace: 'pre-wrap' } }, v)))
            ),
            (d.status !== 'reviewed') && React.createElement(DecisionOutcomeForm, { decision: d, onSaved: onOutcomeSaved }),
            d.next_action && !d.action_completed_at && React.createElement("button", { className: "btn-outline", disabled: busy, onClick: markDone, style: { marginTop: 14, marginRight: 10, minHeight: 44 } }, 'Mark next action done'),
            d.action_completed_at && React.createElement("div", { style: { fontSize: 13, color: C.muted, marginTop: 14 } }, 'Next action done on ', new Date(d.action_completed_at).toLocaleDateString()),
            !confirmDel
              ? React.createElement("button", { className: "btn-ghost", disabled: busy, onClick: () => setConfirmDel(true), style: { marginTop: 14, minHeight: 44 } }, 'Delete this decision')
              : React.createElement("div", { role: 'alert', style: { marginTop: 14, fontSize: 13, color: C.muted } }, 'Delete this decision and everything you wrote in it? This cannot be undone. ',
                  React.createElement("button", { className: "btn-outline", disabled: busy, onClick: del, style: { marginRight: 8 } }, 'Yes, delete'),
                  React.createElement("button", { className: "btn-ghost", onClick: () => setConfirmDel(false) }, 'Cancel'))
          )
        )
      );
    }

    // ═══════════════════════════════════════════════════════════════════
    //  MY THINKING RECORD (Step 5). A plain, chronological record of what the person has actually done.
    //  Built only from data that already exists: cfi2_results (CFI-2.0), thinking_challenge_responses,
    //  decision_sessions, lesson_progress. No new table, no new score, nothing inferred.
    // ═══════════════════════════════════════════════════════════════════
    function NFRecordSection({ title, count, entries, empty, actionLabel, onAction, note }) {
      const E = React.createElement;
      const head = entries.slice(0, 5), more = entries.slice(5);
      const row = (e) => E("li", { key: e.key, style: { padding: '12px 0', borderTop: `1px solid ${C.border}`, listStyle: 'none' } },
        E("div", { style: { fontSize: 16, color: C.text, lineHeight: 1.5, overflowWrap: 'break-word' } }, e.text),
        (e.sub || e.when) && E("div", { style: { fontSize: 14, color: C.muted, lineHeight: 1.5, marginTop: 2 } }, [e.when, e.sub].filter(Boolean).join(' \u00b7 ')));
      return E("section", { style: { marginBottom: 32 }, 'aria-label': title },
        E("div", { style: { display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 12, marginBottom: 6 } },
          E("h2", { style: { ...syne, fontSize: 17, fontWeight: 700, color: C.text, margin: 0 } }, title),
          count != null && E("span", { style: { ...mono, fontSize: 13, color: C.cyan } }, count)),
        note && E("p", { style: { fontSize: 14, color: C.muted, lineHeight: 1.6, margin: '0 0 6px' } }, note),
        entries.length === 0
          ? E("div", { style: { padding: '12px 0', borderTop: `1px solid ${C.border}` } },
              E("p", { style: { fontSize: 15, color: C.muted, lineHeight: 1.6, margin: '0 0 12px' } }, empty),
              actionLabel && E("button", { className: "btn-outline", onClick: onAction, style: { minHeight: 48 } }, actionLabel))
          : E("ul", { style: { margin: 0, padding: 0 } }, head.map(row),
              more.length > 0 && E("li", { style: { listStyle: 'none', borderTop: `1px solid ${C.border}` } },
                E("details", null,
                  E("summary", { style: { cursor: 'pointer', minHeight: 48, display: 'flex', alignItems: 'center', fontSize: 15, color: C.cyan } }, 'Show ' + more.length + ' more'),
                  E("ul", { style: { margin: 0, padding: 0 } }, more.map(row))))));
    }

    function ThinkingRecordView({ user, setShowAuth, setView, cfiHistory, lessonProgress }) {
      const E = React.createElement;
      const [data, setData] = useState({ status: 'loading' });
      useEffect(() => {
        if (!user) return undefined;
        let on = true;
        (async () => {
          const [lib, rows, decs, pp] = await Promise.all([
            nfLoadLibrary().catch(() => NF_CHALLENGES),
            nfLoadChallengeRows(user.id).catch(() => null),
            listDecisionSessions(user.id),
            nfPassportSync(user.id),
          ]);
          if (on) { setData({ status: 'ready', lib, rows, decs, pp }); nfEvent('thinking_record_viewed', {}); }
        })();
        return () => { on = false; };
      }, [user && user.id]);

      if (!user) {
        return E("div", { style: { paddingTop: 100, paddingBottom: 100, textAlign: 'center' } },
          E("div", { className: "card", style: { maxWidth: 440, margin: '0 auto', padding: '48px 32px' } },
            E("div", { style: { ...syne, fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 12 } }, 'My Thinking Record'),
            E("div", { style: { fontSize: 15, color: C.muted, marginBottom: 28, lineHeight: 1.7 } }, 'Sign in to see a record of what you have practised.'),
            E("button", { className: "btn-primary", onClick: () => setShowAuth(true) }, 'Sign in \u2192')));
      }

      const date = (v) => { if (!v) return ''; const d = /^\d{4}-\d{2}-\d{2}$/.test(v) ? new Date(v + 'T00:00:00') : new Date(v); return isNaN(d) ? '' : d.toLocaleDateString(); };
      const ready = data.status === 'ready';
      const lib = (ready && data.lib) || NF_CHALLENGES;
      const challengeTitle = (id) => { const c = lib.find(x => x.id === id); return c ? c.title.charAt(0) + c.title.slice(1).toLowerCase() : 'Thinking challenge'; };
      const rows = (ready && data.rows) || [];
      const decs = (ready && data.decs) || [];

      // CFI-2.0 only: every row in cfi2_results is the current instrument. Change is shown per scale against the baseline.
      const hist2 = (cfiHistory || []).map(cfiResultFromRow).filter(r => r && r.created_at);
      const base = hist2[0] || null;
      const scoresLine = (r) => CFI_SCALE_ORDER.map(s => CFI_MODES[s].name + ' ' + r.scores[s]).concat('Fragmentation ' + r.fragmentation).join(' \u00b7 ');
      const baseline = base ? [{ key: 'b' + base.id, text: 'Cognitive Fragmentation Index (' + CFI_VERSION + ')', sub: scoresLine(base), when: date(base.created_at) }] : [];
      const change = hist2.slice(1).map((r, i) => ({ key: 'c' + r.id, text: 'Retest ' + (i + 1) + ': Coordination ' + cfiPointsText(r.scores.C - base.scores.C) + ' and Fragmentation ' + cfiPointsText(r.fragmentation - base.fragmentation) + ' from your baseline', sub: scoresLine(r), when: date(r.created_at) })).reverse();

      const practice = rows.map(r => ({ key: 'p' + r.challenge_date, text: challengeTitle(r.challenge_id), sub: r.choice_key === 'written' ? 'Written answer' : (r.reasoning ? 'Choice and reasoning' : 'Choice'), when: date(r.challenge_date) }));
      const made = decs.map(d => ({ key: 'd' + d.id, text: d.title || d.decision || 'Untitled decision', sub: d.status === 'reviewed' ? 'Reviewed' : 'Open', when: date(d.created_at) }));
      const reviewed = decs.filter(d => d.reviewed_at).sort((a, b) => new Date(b.reviewed_at) - new Date(a.reviewed_at))
        .map(d => ({ key: 'r' + d.id, text: d.title || d.decision || 'Untitled decision', sub: nfReviewLabel(d), when: date(d.reviewed_at) }));
      const doneLessons = LESSONS.filter(l => (lessonProgress || {})[l.id] === 100).map(l => ({ key: 'l' + l.id, text: l.title, sub: l.level }));
      const fullyReviewed = decs.filter(d => d.status === 'reviewed').length;

      return E("div", { style: { paddingTop: 80, paddingBottom: 100 } },
        E("div", { style: { maxWidth: 820, margin: '0 auto', padding: '40px 24px' } },
          E("div", { style: { ...mono, fontSize: 12, letterSpacing: 1.5, color: C.cyan, marginBottom: 16 } }, 'MY THINKING RECORD'),
          E("h1", { style: { ...syne, fontSize: 22, fontWeight: 800, color: C.text, margin: '0 0 8px', overflowWrap: 'break-word' } }, 'What you have actually practised.'),
          E("p", { style: { fontSize: 15, color: C.muted, lineHeight: 1.7, margin: '0 0 28px' } }, 'A plain record of your CFI, challenges, decisions, reviews and lessons. It is not a score of intelligence or ability.'),
          !ready ? E("p", { role: 'status', style: { fontSize: 15, color: C.muted } }, 'Loading your record...') : E("div", null,
            data.pp && E("div", { style: { marginBottom: 32 } }, E(NFPassportPanel, { pp: data.pp, mode: 'full', setView, lessonsDone: doneLessons.length, lessonsTotal: LESSONS.length, t: { ink: C.text, muted: C.muted, border: C.border, accent: C.cyan, bg: C.deep } })),
            E(NFRecordSection, { title: 'Baseline', entries: baseline, empty: 'Your first CFI is your starting point. It takes about ' + Math.ceil(CFI_ITEMS.length * 12 / 60) + ' minutes.', actionLabel: 'Take the CFI', onAction: () => setView('cfi') }),
            E(NFRecordSection, { title: 'Practice', count: data.rows ? rows.length : null, entries: practice, empty: data.rows ? 'No Thinking Challenges completed yet. Today\u2019s takes about 3 minutes.' : 'Your challenges couldn\u2019t be loaded right now.', actionLabel: data.rows ? 'Open today\u2019s challenge' : null, onAction: () => setView('home'),
              note: rows.length >= 90 ? 'Showing your most recent 90.' : null }),
            E(NFRecordSection, { title: 'Decisions', count: decs.length, entries: made, empty: 'No decisions worked through yet. Bring a real one.', actionLabel: 'Work through a decision', onAction: () => setView('protocol') }),
            E(NFRecordSection, { title: 'Reviews', count: fullyReviewed, entries: reviewed, empty: 'No decisions reviewed yet. A review records what happened and what you learned.', actionLabel: decs.length ? 'Open my decisions' : null, onAction: () => setView('decisions') }),
            E(NFRecordSection, { title: 'Training', count: doneLessons.length + ' of ' + LESSONS.length, entries: doneLessons, empty: 'No lessons completed yet. The first one is free.', actionLabel: 'Open lessons', onAction: () => setView('lessons'),
              note: doneLessons.length ? 'Lessons are not dated in your record.' : null }),
            E(NFRecordSection, { title: 'Change', count: change.length ? change.length + (change.length === 1 ? ' retest' : ' retests') : null, entries: change, empty: base ? 'Retake the CFI to see what changed.' : 'Change appears here once you have taken the CFI twice.', actionLabel: base ? 'Retake the CFI' : null, onAction: () => setView('cfi'),
              note: change.length ? 'Changes are measured against your baseline. This is a NeuralFusion measure, not a clinical one.' : null }))));
    }

    function DecisionVaultView({ user, setShowAuth, setView, cfiResult, cfiHistory, lessonProgress }) {
      const [decisions, setDecisions] = useState([]);
      const [loading, setLoading] = useState(true);
      const [filter, setFilter] = useState('all');
      const [expandedId, setExpandedId] = useState(null);

      const load = useCallback(async () => {
        if (!user) { setLoading(false); return; }
        setLoading(true);
        const rows = await listDecisionSessions(user.id);
        setDecisions(rows);
        const focus = nfConsumeReviewFocus();
        if (focus && rows.some(x => String(x.id) === focus)) {
          setFilter('all'); setExpandedId(rows.find(x => String(x.id) === focus).id);
          setTimeout(() => { const el = document.getElementById('nf-dec-' + focus); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'start' }); }, 60);
        }
        setLoading(false);
      }, [user]);

      useEffect(() => { load(); }, [load]);

      if (!user) {
        return (
          React.createElement("div", { style: { paddingTop: 100, paddingBottom: 100, textAlign: 'center' } },
            React.createElement("div", { className: "card", style: { maxWidth: 440, margin: '0 auto', padding: '48px 32px' } },
              React.createElement("div", { style: { ...mono, fontSize: 14, color: C.dim, marginBottom: 20 } }, '◈'),
              React.createElement("div", { style: { ...syne, fontSize: 18, fontWeight: 700, color: C.text, marginBottom: 12 } }, 'My decisions'),
              React.createElement("div", { style: { fontSize: 14, color: C.muted, marginBottom: 28, lineHeight: 1.7 } }, 'Sign in to save and revisit decisions you think through.'),
              React.createElement("button", { className: "btn-primary", onClick: () => setShowAuth(true) }, 'Sign in →')
            )
          )
        );
      }

      const isAwaitingReview = d => d.status === 'open' && d.review_date && new Date(d.review_date) <= new Date();
      const filtered = decisions.filter(d => {
        if (filter === 'all') return true;
        if (filter === 'awaiting_review') return isAwaitingReview(d);
        return d.status === filter;
      });
      const filters = [
        { v: 'all', label: 'All' }, { v: 'open', label: 'Open' },
        { v: 'awaiting_review', label: 'Awaiting Review' }, { v: 'reviewed', label: 'Reviewed' },
      ];

      return (
        React.createElement("div", { style: { paddingTop: 80, paddingBottom: 100 } },
          React.createElement("div", { style: { maxWidth: 820, margin: '0 auto', padding: '40px 24px' } },
            React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1.5, color: C.cyan, marginBottom: 16 } }, 'My decisions'),
            React.createElement("h1", { style: { ...syne, fontSize: 20, fontWeight: 800, color: C.text, marginBottom: 16, overflowWrap: 'break-word' } }, 'Your real decisions, thought through and remembered.'),
            React.createElement("div", { style: { marginBottom: 28 } },
              React.createElement("button", { className: "btn-primary", onClick: () => setView('protocol'), style: { minHeight: 48 } }, 'Think Through a Decision')
            ),
            React.createElement("div", { style: { display: 'flex', gap: 8, marginBottom: 28, flexWrap: 'wrap' } },
              filters.map(f => React.createElement("button", {
                key: f.v, onClick: () => setFilter(f.v), style: {
                  padding: '8px 16px', minHeight: 44, fontSize: 14, borderRadius: 24, cursor: 'pointer',
                  border: `1px solid ${filter === f.v ? C.cyan : C.border}`, background: filter === f.v ? C.cyanDim : 'transparent', color: filter === f.v ? C.cyan : C.muted,
                }
              }, f.label))
            ),
            loading ? React.createElement("div", { style: { color: C.muted, fontSize: 14 } }, 'Loading…') :
            filtered.length === 0 ? (
              React.createElement("div", { className: "card", style: { padding: '48px', textAlign: 'center' } },
                React.createElement("div", { style: { fontSize: 14, color: C.muted, marginBottom: 20 } }, decisions.length === 0 ? "You haven't saved a decision yet." : 'Nothing in this filter yet.'),
                decisions.length === 0 && React.createElement("button", { className: "btn-primary", onClick: () => setView('protocol') }, 'Think Through Your First Decision →')
              )
            ) : filtered.map(d => React.createElement(DecisionCard, {
              key: d.id, d, expanded: expandedId === d.id,
              onToggle: () => { if (expandedId !== d.id) nfEvent('saved_session_revisited', { kind: 'vault' }); setExpandedId(expandedId === d.id ? null : d.id); },
              onDeleted: (id) => { setDecisions(prev => prev.filter(x => x.id !== id)); setExpandedId(null); },
              onOutcomeSaved: (row) => { setDecisions(prev => prev.map(x => x.id === row.id ? row : x)); },
            }))
          )
        )
      );
    }

    // ═══════════════════════════════════════════════════════════════════
    //  CFI ASSESSMENT VIEW
    // ═══════════════════════════════════════════════════════════════════
    //  CFI ASSESSMENT VIEW
    // ═══════════════════════════════════════════════════════════════════

    // Legacy radar chart. No longer used on the CFI results page (a four-way polygon
    // visually reads as "four scores competing" rather than "one coordinated system"),
    // but left in place in case anything else references it.

    // ── Coordination Wheel ──────────────────────────────────────────────
    // Replaces the four-way radar. Visual language: ONE coordinated system (a central
    // Decision Hub) with FOUR ways of thinking feeding into it, not four bars racing
    // each other to 100. Node size/glow reflects how often that mode currently
    // contributes, never "how good" the mode is. The hub always sits at full strength:
    // coordination, not any single mode, is the thing being measured.


    // ═══════════════════════════════════════════════════════════════════
    //  COGNITIVE PROFILE: white-first results experience
    //  Scoped light theme, distinct from the app's global dark navy/gold
    //  theme (same pattern as the accessible assessment screens above).
    //  Every number and sentence below is pulled from the real CFI
    //  CFI-2.0 scoring pipeline (scoreCFI): nothing on
    //  this page is hard-coded per user.
    // ═══════════════════════════════════════════════════════════════════
    const CP = {
      bg: '#FFFFFF', card: '#FFFFFF', surface: '#FAF9F5',
      ink: '#161616', text: '#2B2C31', muted: '#6B6E76', faint: '#9A9DA6',
      border: '#ECE7DA', borderStrong: '#DED2AE',
      gold: NF_GOLD, goldDeep: '#0A2A6B', goldTint: '#FBF4E3', goldTintStrong: '#F5E7C4',
    };
    const CP_JOURNEY = [
      { step: '01', title: 'Measure',    desc: 'Take the CFI.',            view: 'cfi' },
      { step: '02', title: 'Understand', desc: 'See your result.',          view: 'cfi' },
      { step: '03', title: 'Train',      desc: 'Learn with short lessons.', view: 'lessons' },
      { step: '04', title: 'Integrate',  desc: 'Think decisions through.',  view: 'protocol' },
      { step: '05', title: 'Improve',    desc: 'Track your progress.',      view: 'analytics' },
    ];

    function CPCard({ children, style }) {
      return React.createElement("div", { style: { background: CP.card, border: `1px solid ${CP.border}`, borderRadius: 18, ...style } }, children);
    }

    function CPEyebrow({ children, color = CP.goldDeep }) {
      return React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1.5, color, marginBottom: 12, textTransform: 'uppercase' } }, children);
    }

    // One continuous bar for one scale (0-100). Never a type label, never a band.
    function CPScaleBar({ scale, score }) {
      const meta = scale === 'F' ? CFI_FRAGMENTATION_META : CFI_MODES[scale];
      return (
        React.createElement("div", { style: { padding: '18px 0', borderBottom: `1px solid ${CP.border}` } },
          React.createElement("div", { style: { display: 'flex', alignItems: 'baseline', gap: 10, marginBottom: 10 } },
            React.createElement("div", { style: { ...syne, fontSize: 15, fontWeight: 800, color: CP.ink, flex: 1 } }, meta.name),
            React.createElement("div", { style: { ...syne, fontSize: 22, fontWeight: 800, color: CP.goldDeep } }, score, React.createElement("span", { style: { fontSize: 11, color: CP.faint, fontWeight: 500 } }, ' / 100'))
          ),
          React.createElement("div", { role: 'img', 'aria-label': `${meta.name}: ${score} out of 100`, style: { height: 8, background: CP.goldTint, borderRadius: 4, overflow: 'hidden', marginBottom: 10 } },
            React.createElement("div", { style: { width: `${score}%`, height: '100%', background: CP.gold, borderRadius: 4, transition: 'width 0.6s ease' } })
          ),
          React.createElement("div", { style: { fontSize: 13, color: CP.muted, lineHeight: 1.6 } }, meta.means)
        )
      );
    }

    function CPButton({ children, onClick, variant = 'primary', style }) {
      const base = { ...syne, fontSize: 13.5, fontWeight: 700, padding: '14px 24px', borderRadius: 999, cursor: 'pointer', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, minHeight: 48, transition: 'opacity 0.15s ease', border: '1px solid transparent' };
      const variants = {
        primary: { background: CP.gold, color: '#1A1204', border: `1px solid ${CP.gold}` },
        outline: { background: '#FFFFFF', color: CP.ink, border: `1px solid ${CP.borderStrong}` },
        ghost: { background: 'none', color: CP.muted, border: '1px solid transparent' },
      };
      return React.createElement("button", { className: "nf-cp-btn", onClick, style: { ...base, ...variants[variant], ...style } }, children);
    }

    // ═══════════════════════════════════════════════════════════════════
    //  RESULTS (CFI-2.0): four mode bars plus Coordination.
    //  No bands, no total score, no type or dominant-mode label, no "high/low" wording.
    //  Fragmentation is a separate derived measure (cfiFragmentation), shown on its own card.
    //  Until there are enough responses for real norms, only raw 0-100 scores are shown.
    // ═══════════════════════════════════════════════════════════════════
    // Optional "save my results" card for visitors without an account. Passwordless: a secure sign-in link is emailed.
    // Nothing here is required to read the results, and the email is not tied to the assessment until it is verified.
    function CFISaveCard({ ensureStored }) {
      const [email, setEmail] = useState('');
      const [phase, setPhase] = useState('idle'); // idle | sending | sent | error
      const [msg, setMsg] = useState('');
      const submit = async (e) => {
        if (e && e.preventDefault) e.preventDefault();
        if (phase === 'sending') return;
        setPhase('sending'); setMsg('');
        const st = await ensureStored();
        if (!st || !st.ok) { setPhase('error'); setMsg('We could not store your result just now. Your results above are still here to read. Please try again in a moment.'); return; }
        const out = await nfAnon.sendLink(email);
        if (!out.ok) { setPhase('error'); setMsg(out.error === 'invalid_email' ? 'Please enter a valid email address.' : 'We could not send the link. Please check the address and try again.'); return; }
        nfEvent('save_results_link_sent', {});
        setPhase('sent');
      };
      const inputStyle = { width: '100%', boxSizing: 'border-box', fontSize: 16, minHeight: 48, padding: '12px 16px', borderRadius: 12, border: `1px solid ${CP.borderStrong}`, background: '#FFFFFF', color: CP.ink };
      const btnStyle = { ...syne, fontSize: 13.5, fontWeight: 700, padding: '14px 24px', borderRadius: 999, cursor: phase === 'sending' ? 'wait' : 'pointer', minHeight: 48, background: CP.gold, color: '#1A1204', border: `1px solid ${CP.gold}`, opacity: phase === 'sending' ? 0.7 : 1 };
      return React.createElement("div", { className: "nf-cp-noprint", style: { padding: '28px 24px', marginBottom: 24, textAlign: 'center', background: CP.goldTint, border: `1px solid ${CP.borderStrong}`, borderRadius: 18 } },
        React.createElement("div", { style: { ...syne, fontSize: 18, fontWeight: 800, color: CP.ink, marginBottom: 8 } }, 'Your cognitive profile is ready.'),
        phase === 'sent'
          ? React.createElement("div", { role: 'status', style: { fontSize: 14, color: CP.text, lineHeight: 1.7, maxWidth: 460, margin: '0 auto' } },
              'Check your inbox. We sent a secure link to ', React.createElement("strong", null, email.trim()), '. Open it on this device to confirm your email and save your results. Your results above stay available meanwhile.',
              React.createElement("div", { style: { marginTop: 14 } }, React.createElement("button", { type: 'button', onClick: () => { setPhase('idle'); setMsg(''); }, style: { background: 'none', border: 'none', color: CP.goldDeep, textDecoration: 'underline', cursor: 'pointer', fontSize: 14 } }, 'Use a different email')))
          : React.createElement(React.Fragment, null,
              React.createElement("div", { style: { fontSize: 14, color: CP.text, lineHeight: 1.7, maxWidth: 460, margin: '0 auto 18px' } }, 'You can explore your results without creating an account. Would you like to save your cognitive profile so you can return to it, review your assessment history and track your progress?'),
              React.createElement("form", { onSubmit: submit, style: { maxWidth: 400, margin: '0 auto' } },
                React.createElement("label", { htmlFor: 'nf-save-email', style: { display: 'block', textAlign: 'left', fontSize: 13, fontWeight: 700, color: CP.ink, marginBottom: 6 } }, 'Enter your email address'),
                React.createElement("input", { id: 'nf-save-email', type: 'email', inputMode: 'email', autoComplete: 'email', required: true, value: email, onChange: (e) => setEmail(e.target.value), placeholder: 'you@example.com', style: inputStyle }),
                React.createElement("div", { style: { marginTop: 12 } }, React.createElement("button", { type: 'submit', disabled: phase === 'sending', style: btnStyle }, phase === 'sending' ? 'Sending…' : 'Save my results'))),
              msg && React.createElement("div", { role: 'alert', style: { marginTop: 12, fontSize: 13, color: '#991B1B' } }, msg),
              React.createElement("div", { style: { fontSize: 12.5, color: CP.muted, lineHeight: 1.7, maxWidth: 440, margin: '16px auto 0' } }, 'No password required. We will send you a secure verification link to confirm your email address. Not now? You can leave without saving: your results stay on this device for up to 30 days. Your anonymous answers are stored without your name or email. ',
                React.createElement("a", { href: '/privacy.html', style: { color: CP.goldDeep } }, 'How we handle this'))));
    }

    function CFIResults({ cfiResult, setView, user, setShowAuth, onRetake, saveState, shareResultId, cfiHistory, anonSave }) {
      const scores = cfiResult.scores;
      const lowestMode = CFI_MODES[cfiResult.lowest];
      const topLesson = LESSONS.find(l => l.id === cfiResult.lessonId) || LESSONS[0];
      const flags = cfiResult.flags || {};
      const answeredAlike = !!(flags.straight_lining || flags.possible_yes_saying);
      // Second practice area: the next-lowest reported score (ties go to A, I, S, R, C order). Same practice text as the first.
      const secondScale = CFI_SCALE_ORDER.filter(s => s !== cfiResult.lowest).reduce((m, s) => (m === null || scores[s] < scores[m]) ? s : m, null);
      const secondMode = secondScale ? CFI_MODES[secondScale] : null;
      // Previous saved result (not this one), for an honest side-by-side. Saved history only, nothing estimated.
      const previous = (() => {
        const hist = (cfiHistory || []).map(cfiResultFromRow).filter(Boolean).filter(r => !cfiResult.id || r.id !== cfiResult.id);
        return hist.length ? hist[hist.length - 1] : null;
      })();
      const sinceLast = previous ? cfiChange(previous, cfiResult) : null;

      const [shareState, setShareState] = useState('idle');

      // Inject scoped hover/focus styles once. Kept separate from the app's
      // global dark-theme CSS since this page is intentionally a light theme.
      useEffect(() => {
        if (!document.getElementById('nf-cp-styles')) {
          const style = document.createElement('style');
          style.id = 'nf-cp-styles';
          style.textContent = `
            .nf-cp-row:hover { background: ${CP.surface}; }
            .nf-cp-btn:hover { opacity: 0.88; }
            .nf-cp-btn:focus-visible, .nf-cp-row:focus-visible { outline: 2px solid ${CP.goldDeep}; outline-offset: 2px; }
            @media print { .nf-cp-noprint { display: none !important; } }
          `;
          document.head.appendChild(style);
        }
      }, []);

      const shareUrl = 'https://tryneuralfusion.com/cfi';
      const leadMode = CFI_MODES[cfiLeadMode(scores)];
      const shareText = `I'm "${leadMode.tag}". My least-used thinking mode is ${lowestMode.name}. Which mode do you lean on? Take the free 8-minute test:`;
      const [reminderDate, setReminderDate] = useState(null);
      const saveImage = (blob) => {
        const url = URL.createObjectURL(blob); const a = document.createElement('a');
        a.href = url; a.download = 'my-thinking-result.png'; document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      };
      const handleShare = async () => {
        nfEvent('result_share_clicked', {});
        const blob = await nfBuildShareImage(cfiResult);
        const file = blob ? new File([blob], 'my-thinking-result.png', { type: 'image/png' }) : null;
        if (file && navigator.canShare && navigator.canShare({ files: [file] })) {
          try { await navigator.share({ files: [file], title: 'My thinking result', text: shareText + ' ' + shareUrl }); return; } catch (e) { return; /* user cancelled */ }
        }
        if (navigator.share) {
          try { await navigator.share({ title: 'My thinking result', text: shareText, url: shareUrl }); return; } catch (e) { return; }
        }
        if (blob) saveImage(blob);
        if (navigator.clipboard) {
          try { await navigator.clipboard.writeText(`${shareText} ${shareUrl}`); setShareState('copied'); setTimeout(() => setShareState('idle'), 2600); } catch (e) { /* clipboard unavailable */ }
        }
      };
      const handleDownloadImage = async () => {
        const blob = await nfBuildShareImage(cfiResult);
        if (blob) saveImage(blob);
      };
      const handleReminder = () => { nfEvent('retest_reminder_saved', {}); setReminderDate(nfDownloadRetestReminder(NF_RETEST_DAYS)); };

      return (
        React.createElement("div", { style: { background: CP.bg, paddingTop: 72, paddingBottom: 90 }, id: 'cfi-report' },
          React.createElement("div", { style: { maxWidth: 760, margin: '0 auto', padding: '24px 20px' } },

            // ── Header ──
            React.createElement("div", { style: { textAlign: 'center', marginBottom: 36 } },
              React.createElement(CPEyebrow, null, "Your cognitive development report"),
              React.createElement("h1", { style: { ...syne, fontSize: 'clamp(24px,5.5vw,34px)', fontWeight: 800, color: CP.ink, marginBottom: 14, lineHeight: 1.15 } }, "How you reported working through problems"),
              React.createElement("div", { style: { fontSize: 13.5, color: CP.muted, lineHeight: 1.7, maxWidth: 520, margin: '0 auto' } }, `Each score shows how often you said you do that kind of thinking, from 0 to 100. A higher score is not automatically better. This is ${CFI_VERSION}, a new, early-stage instrument. It is not a personality test, a mental health screening, a medical evaluation or a measure of intelligence.`)
            ),

            user && shareResultId && React.createElement(NFRetestShare, { user, resultId: shareResultId }),

            // ── Your pattern (headline) ──
            React.createElement(CPCard, { style: { padding: '28px 26px', marginBottom: 20, background: CP.ink, borderColor: CP.ink } },
              React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1.5, color: CP.gold, marginBottom: 10, textTransform: 'uppercase' } }, 'Your thinking pattern'),
              React.createElement("h2", { style: { ...syne, fontSize: 'clamp(24px,6vw,32px)', fontWeight: 800, color: '#FFFFFF', marginBottom: 12, lineHeight: 1.15 } }, leadMode.tag),
              React.createElement("div", { style: { fontSize: 14.5, color: 'rgba(255,255,255,0.85)', lineHeight: 1.75 } }, `You reported leaning on ${leadMode.name} thinking (${scores[cfiLeadMode(scores)]} / 100). Your blind spot is ${lowestMode.name} (${scores[cfiResult.lowest]} / 100): ${lowestMode.cost.replace(/^When \w+ is your lowest, /, '').replace(/^./, c => c.toUpperCase())}`)
            ),

            // ── Four ways of thinking ──
            React.createElement(CPCard, { style: { padding: '28px 26px', marginBottom: 20 } },
              React.createElement(CPEyebrow, null, 'Your four ways of thinking'),
              CFI_MODE_ORDER.map(s => React.createElement(CPScaleBar, { key: s, scale: s, score: scores[s] }))
            ),

            // ── Coordination ──
            React.createElement(CPCard, { style: { padding: '28px 26px', marginBottom: 20 } },
              React.createElement(CPEyebrow, null, 'How you coordinate them'),
              React.createElement(CPScaleBar, { scale: 'C', score: scores.C }),
              React.createElement("div", { style: { fontSize: 12.5, color: CP.faint, lineHeight: 1.6, marginTop: 14 } }, 'Coordination is reported on its own. It is not added to the four modes.')
            ),

            // ── Fragmentation (derived) ──
            React.createElement(CPCard, { style: { padding: '28px 26px', marginBottom: 20 } },
              React.createElement(CPEyebrow, null, 'Your fragmentation'),
              React.createElement(CPScaleBar, { scale: 'F', score: cfiResult.fragmentation }),
              React.createElement("div", { style: { fontSize: 14, color: CP.text, lineHeight: 1.8, marginTop: 14 } }, cfiFragmentationText(cfiResult.fragmentation)),
              React.createElement("div", { style: { fontSize: 12.5, color: CP.faint, lineHeight: 1.6, marginTop: 10 } }, 'Worked out from two things: how low your Coordination score is, and how far apart your most-used and least-used ways of thinking are. The sentence above is plain-language, provisional wording, not an established norm or band, because the CFI has no normative bands. It is not a total of the other scores, it is early-stage and not independently validated, and it is not a diagnosis. Retake the CFI after some practice to see if it moves.')
            ),

            answeredAlike && React.createElement("div", { role: 'note', style: { padding: '16px 18px', marginBottom: 20, background: CP.goldTint, border: `1px solid ${CP.borderStrong}`, borderRadius: 12, fontSize: 13.5, color: CP.text, lineHeight: 1.7 } },
              'Your answers were very similar across all 40 questions, including questions worded in opposite directions. That can make a result less informative. If you answered quickly, you may want to retake it.'),

            // ── Where to start practising ──
            React.createElement(CPCard, { style: { padding: '30px 26px', marginBottom: 20, borderColor: CP.borderStrong } },
              React.createElement(CPEyebrow, null, 'What this may be costing you'),
              React.createElement("h2", { style: { ...syne, fontSize: 18, fontWeight: 800, color: CP.ink, marginBottom: 10 } }, `Your blind spot: ${lowestMode.name} thinking`),
              React.createElement("div", { style: { fontSize: 14, color: CP.text, lineHeight: 1.8, marginBottom: 10 } }, lowestMode.cost),
              React.createElement("div", { style: { fontSize: 12.5, color: CP.faint, lineHeight: 1.6, marginBottom: 14 } }, 'This is based on how you reported thinking. It is a pattern to test, not a verdict, and you may use this mode less on purpose. Practising it is how you find out.'),
              React.createElement("div", { style: { padding: '14px 16px', background: CP.surface, borderRadius: 12, border: `1px solid ${CP.border}`, marginBottom: 18 } },
                React.createElement("div", { style: { ...mono, fontSize: 9, letterSpacing: 1, color: CP.faint, marginBottom: 6 } }, 'TRY THIS (A SUGGESTION, NOT A MEASURED FINDING)'),
                React.createElement("div", { style: { fontSize: 13.5, color: CP.text, lineHeight: 1.7 } }, lowestMode.practice)
              ),
              secondMode && React.createElement("div", { style: { padding: '14px 16px', background: CP.surface, borderRadius: 12, border: `1px solid ${CP.border}`, marginBottom: 18 } },
                React.createElement("div", { style: { ...mono, fontSize: 9, letterSpacing: 1, color: CP.faint, marginBottom: 6 } }, 'ALSO WORTH PRACTISING: ' + secondMode.name.toUpperCase() + ' (' + scores[secondScale] + ' / 100, YOUR NEXT-LOWEST)'),
                React.createElement("div", { style: { fontSize: 13.5, color: CP.text, lineHeight: 1.7 } }, secondMode.practice)
              ),
              React.createElement("div", { style: { padding: '18px', background: CP.surface, borderRadius: 14, border: `1px solid ${CP.border}` } },
                React.createElement("div", { style: { ...mono, fontSize: 9.5, letterSpacing: 1, color: CP.goldDeep, marginBottom: 10 } }, 'RECOMMENDED LESSON'),
                React.createElement("div", { style: { ...syne, fontSize: 16, fontWeight: 800, color: CP.ink, marginBottom: 8 } }, topLesson.title),
                React.createElement("div", { style: { fontSize: 13, color: CP.muted, lineHeight: 1.6, marginBottom: 16 } }, topLesson.sub),
                React.createElement("div", { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
                  React.createElement(CPButton, { onClick: () => setView('lessons') }, 'Start this lesson →'),
                  React.createElement(CPButton, { variant: 'outline', onClick: () => setView('lessons') }, 'See all lessons →')
                )
              )
            ),

            // ── Integration session ──
            React.createElement(CPCard, { style: { padding: '36px 26px', marginBottom: 20, background: CP.ink } },
              React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1.5, color: CP.gold, marginBottom: 12, textTransform: 'uppercase' } }, "Your First Integration Session"),
              React.createElement("h2", { style: { ...syne, fontSize: 19, fontWeight: 800, color: '#FFFFFF', marginBottom: 10 } }, "Let's Put Your Thinking to Work."),
              React.createElement("div", { style: { fontSize: 13.5, color: 'rgba(255,255,255,0.68)', lineHeight: 1.7, marginBottom: 24, maxWidth: 480 } }, "Choose a real decision, problem, or idea you're currently working through. The Decision helper walks your four ways of thinking through it, one at a time."),
              React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(190px,100%),1fr))', gap: 14, marginBottom: 26 } },
                [...PROTOCOL_STEPS.map(s => ({ num: s.num, title: s.title, subtitle: s.subtitle })),
                 { num: '05', title: 'FUSE', subtitle: 'See where your reasoning and instincts agree, and where they don\u2019t.' }
                ].map((s, i) => (
                  React.createElement("div", { key: i, style: { padding: '14px 4px' } },
                    React.createElement("div", { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.gold, marginBottom: 6 } }, s.num),
                    React.createElement("div", { style: { ...syne, fontSize: 13, fontWeight: 800, color: '#FFFFFF', marginBottom: 4 } }, s.title),
                    React.createElement("div", { style: { fontSize: 12, color: 'rgba(255,255,255,0.85)', lineHeight: 1.5 } }, s.subtitle)
                  )
                ))
              ),
              React.createElement(CPButton, { onClick: () => setView('protocol'), style: { width: '100%', justifyContent: 'center' } }, 'Think through a decision →')
            ),

            // ── Training path ──
            React.createElement("div", { style: { marginBottom: 20 } },
              React.createElement(CPEyebrow, null, 'Your next steps'),
              React.createElement("div", { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(130px,100%),1fr))', gap: 12 } },
                CP_JOURNEY.map((s, i) => (
                  React.createElement("button", { key: i, onClick: () => setView(s.view), className: "nf-cp-row", style: { textAlign: 'left', cursor: 'pointer', padding: '16px 14px', background: CP.card, border: `1px solid ${CP.border}`, borderRadius: 12 } },
                    React.createElement("div", { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.gold, marginBottom: 8 } }, s.step),
                    React.createElement("div", { style: { ...syne, fontSize: 13, fontWeight: 800, color: CP.ink, marginBottom: 4 } }, s.title),
                    React.createElement("div", { style: { fontSize: 11.5, color: CP.muted, lineHeight: 1.5 } }, s.desc)
                  )
                ))
              )
            ),

            // ── Change over time ──
            React.createElement(CPCard, { style: { padding: '28px 26px', marginBottom: 20 } },
              React.createElement(CPEyebrow, null, 'Track Your Progress'),
              React.createElement("div", { style: { ...syne, fontSize: 15, fontWeight: 800, color: CP.ink, marginBottom: 8 } }, 'Your starting point'),
              React.createElement("div", { style: { fontSize: 13.5, color: CP.muted, lineHeight: 1.7, marginBottom: 16, maxWidth: 480 } }, "Your first result is your baseline. Complete some training and retake the CFI, and My progress will show how each score moved, up or down."),
              sinceLast && React.createElement("div", { style: { marginBottom: 18 } },
                React.createElement("div", { style: { fontSize: 13.5, color: CP.text, lineHeight: 1.7, marginBottom: 8 } }, 'Compared with your previous CFI' + (previous.created_at ? ' on ' + new Date(previous.created_at).toLocaleDateString() : '') + ':'),
                [
                  ['Baseline Coordination', previous.scores.C + ' / 100'],
                  ['Current Coordination', cfiResult.scores.C + ' / 100'],
                  ['Clarity Delta (Coordination change)', (sinceLast.C > 0 ? '+' : '') + sinceLast.C],
                  ['Baseline Fragmentation', previous.fragmentation + ' / 100'],
                  ['Current Fragmentation', cfiResult.fragmentation + ' / 100'],
                  ['Fragmentation change', (sinceLast.F > 0 ? '+' : '') + sinceLast.F],
                ].map(r => React.createElement("div", { key: r[0], style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: `1px solid ${CP.border}`, fontSize: 13.5, color: CP.text } },
                  React.createElement("span", null, r[0]), React.createElement("span", { style: { color: CP.muted } }, r[1]))),
                CFI_MODE_ORDER.map(s => React.createElement("div", { key: s, style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '7px 0', borderBottom: `1px solid ${CP.border}`, fontSize: 13.5, color: CP.text } },
                  React.createElement("span", null, CFI_MODES[s].name), React.createElement("span", { style: { color: CP.muted } }, cfiPointsText(sinceLast[s])))),
                React.createElement("div", { style: { fontSize: 12.5, color: CP.faint, lineHeight: 1.6, marginTop: 10 } }, 'A higher mode score means you reported that kind of thinking more often, not that the result is better. For Fragmentation, lower means your thinking is working together more. Clarity Delta is the change in your reported Coordination score, and Fragmentation change is shown separately. These are self-reported differences. Scores move for many reasons, including how you felt on the day, so treat one change as a prompt for reflection, not proof of progress or a cause.')
              ),
              React.createElement("div", { style: { padding: '14px 16px', background: CP.surface, borderRadius: 12, border: `1px solid ${CP.border}`, marginBottom: 16 } },
                React.createElement("div", { style: { ...mono, fontSize: 9, letterSpacing: 1, color: CP.faint, marginBottom: 6 } }, `RETAKE IN ${NF_RETEST_DAYS} DAYS`),
                React.createElement("div", { style: { fontSize: 13.5, color: CP.text, lineHeight: 1.7, marginBottom: 12 } }, reminderDate ? `Reminder saved for ${reminderDate.toLocaleDateString()}.` : 'Without a second reading you cannot tell whether your practice changed how you reported thinking. Put the retake in your calendar now.'),
                !reminderDate && React.createElement(CPButton, { variant: 'outline', onClick: handleReminder }, 'Add retake reminder to my calendar')
              ),
              React.createElement(CPButton, { variant: 'outline', onClick: () => setView('analytics') }, 'Open my progress →')
            ),

            // ── Shareable result ──
            React.createElement(CPCard, { style: { padding: '28px 26px', marginBottom: 20, textAlign: 'center' } },
              React.createElement(CPEyebrow, null, 'Share your result'),
              React.createElement("div", { style: { fontSize: 13.5, color: CP.muted, lineHeight: 1.7, marginBottom: 18, maxWidth: 440, margin: '0 auto 18px' } }, "You discovered how you think. Now invite someone else to discover theirs."),
              React.createElement("div", { style: { display: 'inline-block', textAlign: 'left', padding: '20px 24px', background: CP.ink, borderRadius: 14, marginBottom: 20 } },
                React.createElement("div", { style: { ...syne, fontSize: 12, fontWeight: 800, color: CP.gold, letterSpacing: 1, marginBottom: 10 } }, 'NEURALFUSION · My thinking result'),
                React.createElement("div", { style: { ...syne, fontSize: 20, fontWeight: 800, color: '#FFFFFF', marginBottom: 4 } }, leadMode.tag),
                React.createElement("div", { style: { fontSize: 12.5, color: CP.gold, marginBottom: 10 } }, 'Blind spot: ' + lowestMode.name),
                CFI_SCALE_ORDER.map(s => (
                  React.createElement("div", { key: s, style: { display: 'flex', justifyContent: 'space-between', gap: 24, fontSize: 12.5, color: 'rgba(255,255,255,0.85)', padding: '3px 0' } },
                    React.createElement("span", null, CFI_MODES[s].name), React.createElement("span", { style: { color: CP.gold, fontWeight: 700 } }, scores[s])
                  )
                )),
                React.createElement("div", { style: { display: 'flex', justifyContent: 'space-between', gap: 24, fontSize: 12.5, color: 'rgba(255,255,255,0.85)', padding: '3px 0' } },
                  React.createElement("span", null, 'Fragmentation'), React.createElement("span", { style: { color: CP.gold, fontWeight: 700 } }, cfiResult.fragmentation)
                ),
                React.createElement("div", { style: { fontSize: 10.5, color: 'rgba(255,255,255,0.8)', marginTop: 10 } }, 'Which mode do you lean on? tryneuralfusion.com/cfi')
              ),
              React.createElement("div", null,
                React.createElement("div", { style: { display: 'flex', gap: 10, flexWrap: 'wrap', justifyContent: 'center' } },
                  React.createElement(CPButton, { onClick: handleShare }, shareState === 'copied' ? 'Image saved, link copied ✓' : 'Share my result card'),
                  React.createElement(CPButton, { variant: 'outline', onClick: handleDownloadImage }, 'Download image')
                )
              )
            ),

            // ── Save / account ──
            !user && anonSave && React.createElement(CFISaveCard, { ensureStored: anonSave.ensureStored }),
            user && React.createElement("div", { className: "nf-cp-noprint", style: { padding: '28px 24px', marginBottom: 24, textAlign: 'center' } },
              React.createElement("div", { style: { ...syne, fontSize: 14, fontWeight: 800, color: CP.ink, marginBottom: 8 } },
                !user ? 'Save your results and track your growth'
                  : saveState === 'saving' ? 'Saving your results…'
                  : saveState === 'failed' ? 'Your result could not be saved'
                  : 'Your progress is saved.'
              ),
              React.createElement("div", { style: { fontSize: 13, color: CP.muted, marginBottom: 20, maxWidth: 440, margin: '0 auto 20px', lineHeight: 1.7 } },
                !user ? 'Create a free account to save this report, track your progress over time, and unlock your personalized learning path.'
                  : saveState === 'failed' ? 'See the notice above: retry the save, or it will be lost when you leave this page.'
                  : 'Retake the CFI after some practice to see how your scores change.'
              ),
              !user && React.createElement(CPButton, { onClick: () => setShowAuth(true) }, 'Create free account')
            ),

            // ── Final CTA ──
            React.createElement("div", { style: { textAlign: 'center', marginBottom: 32 } },
              React.createElement("h2", { style: { ...syne, fontSize: 20, fontWeight: 800, color: CP.ink, marginBottom: 8 } }, 'Think Better. Deliberately.'),
              React.createElement("div", { style: { fontSize: 13.5, color: CP.muted, marginBottom: 22 } }, 'Your result is only the beginning.'),
              React.createElement("div", { className: "nf-cp-noprint", style: { display: 'flex', gap: 12, flexWrap: 'wrap', justifyContent: 'center' } },
                React.createElement(CPButton, { onClick: () => setView('lessons') }, 'Keep going →'),
                React.createElement(CPButton, { variant: 'outline', onClick: () => window.print() }, 'Download PDF report'),
                React.createElement(CPButton, { variant: 'ghost', onClick: onRetake }, 'Retake assessment')
              )
            )
          )
        )
      );
    }
    function CFIView({ setView, user, setShowAuth, openAuth, cfiResult, setCfiResult, refreshCfiHistory, cfiHistory }) {
      const [started, setStarted] = useState(false);
      const [step, setStep] = useState(0);
      const [answers, setAnswers] = useState({});
      const [showResult, setShowResult] = useState(!!cfiResult);

      // ── Account-first gate state ────────────────────────────────────
      // showGate: the account-creation screen shown when a signed-out visitor
      //   tries to begin the assessment (instead of starting it directly).
      // awaitingAuth: true once they've tapped "Create Free Account" / "Sign In"
      //   from the gate, so we know to continue them into the assessment the
      //   moment auth succeeds, rather than dumping them back on the intro.
      // justAuthed: the brief "your account is ready" screen shown once, right
      //   after that succeeds.
      // draftId: id of this attempt's in-progress cfi2_results row, once one
      //   exists, so subsequent saves update it instead of creating new rows.
      const [showGate, setShowGate] = useState(false);
      const [awaitingAuth, setAwaitingAuth] = useState(false);
      const [justAuthed, setJustAuthed] = useState(false);
      const [draftId, setDraftId] = useState(null);
      const [savedResultId, setSavedResultId] = useState(null);
      const [saveFailed, setSaveFailed] = useState(false);
      const [saveErrorMsg, setSaveErrorMsg] = useState('');
      const [scoreError, setScoreError] = useState('');
      // Anonymous visitors: 'idle' | 'stored' | 'unsaved'. anonCid is one id per attempt so a double click never stores two copies.
      const [anonStatus, setAnonStatus] = useState('idle');
      const anonCid = useRef(null);
      // Optional, unticked by default: the person's opt-in for research use of their answers (stored linked to the account, not anonymous).
      const [consentResearch, setConsentResearch] = useState(false);
      // saveState drives the "Your progress is saved" message so it reflects
      // what actually happened in the database, not just whether someone is
      // logged in. 'idle' -> 'saving' -> 'saved' | 'failed'.
      const [saveState, setSaveState] = useState(cfiResult ? 'saved' : 'idle');
      // Instrumentation: start / retest / completion. A retest = the person already has a completed result.
      const retestRef = useRef(false); const startFired = useRef(false);
      useEffect(() => {
        if (!started) { startFired.current = false; return; }
        if (startFired.current) return;
        startFired.current = true;
        retestRef.current = (cfiHistory || []).length > 0;
        nfEvent('cfi_started', { retest: retestRef.current });
        if (retestRef.current) nfEvent('retest_started', {});
      }, [started]);
      const openAuthTab = (tab) => { setAwaitingAuth(true); if (openAuth) openAuth(tab); else setShowAuth(true); };

      // Once the user becomes authenticated after being sent through the gate,
      // close the gate and show the short "ready" transition rather than
      // silently dropping them back on the un-started intro screen.
      useEffect(() => {
        if (user && showGate) {
          // Came through the gate: show the short "ready" screen after fresh auth.
          // If the session simply finished restoring (no auth modal used), go straight in.
          setShowGate(false);
          if (awaitingAuth) { setAwaitingAuth(false); setJustAuthed(true); }
          else { setStarted(true); }
        }
      }, [user, awaitingAuth, showGate]);

      // Hard guard: the questions must never be reachable without a signed-in user.
      // If the session ends mid-assessment (sign out, expired token), drop back to the
      // intro and clear in-memory answers so nothing carries over to the next person.
      useEffect(() => {
        if (!user && (started || justAuthed) && nfAnon.orgRequiresAuth()) {
          setStarted(false); setJustAuthed(false); setStep(0); setAnswers({});
          setDraftId(null); setShowResult(false); setSaveState('idle');
        }
      }, [user]);

      // Resume an interrupted attempt: if a signed-in user has an in-progress
      // CFI row (refresh, dropped connection, closed browser, came back later),
      // load its answers and continue from the first unanswered question
      // instead of making them start over.
      useEffect(() => {
        if (!user || started || showResult) return;
        let cancelled = false;
        getInProgressCFI(user.id).then(draft => {
          if (cancelled || !draft) return;
          const savedAnswers = draft.answers || {};
          if (Object.keys(savedAnswers).length === 0) return;
          setAnswers(savedAnswers);
          setDraftId(draft.id);
          setConsentResearch(!!draft.consent_research);
          const firstUnansweredIdx = CFI_ITEMS.findIndex(it => !(it.id in savedAnswers));
          setStep(firstUnansweredIdx === -1 ? 0 : firstUnansweredIdx);
          setStarted(true);
        });
        return () => { cancelled = true; };
        // eslint-disable-next-line
      }, [user]);

      // Anonymous visitors: resume an unfinished attempt kept on this device.
      useEffect(() => {
        if (user || started || showResult) return;
        const d = nfAnon.readDraft();
        if (!d || !d.answers || Object.keys(d.answers).length === 0) return;
        const idx = CFI_ITEMS.findIndex(it => !(it.id in d.answers));
        if (idx === -1) return;
        setAnswers(d.answers); anonCid.current = d.cid || null; setStep(idx); setStarted(true);
        // eslint-disable-next-line
      }, []);
      // Anonymous visitors: reopen the result saved on this device (survives closing the browser).
      useEffect(() => {
        if (user || cfiResult || started) return;
        let off = false;
        nfAnon.load().then(row => {
          if (off || !row) return;
          const r = cfiResultFromRow(row);
          if (!r) return;
          setCfiResult(r); setShowResult(true); setAnonStatus('stored');
        });
        return () => { off = true; };
        // eslint-disable-next-line
      }, []);
      // Used by the Save card: makes sure this attempt is stored on the server before the sign-in link is sent.
      const ensureStored = async () => {
        if (anonStatus === 'stored') return { ok: true };
        if (!cfiResult || Object.keys(answers).length !== CFI_ITEMS.length) return { ok: false, error: 'nothing_to_store' };
        if (!anonCid.current) anonCid.current = nfAnon.newId();
        const r = await nfAnon.submitAndStore(cfiResult, answers, anonCid.current);
        setAnonStatus(r.ok ? 'stored' : 'unsaved');
        return r;
      };

      // ── Accessible response scale: each option carries a short, concrete subtitle so the label isn't the
      // only cue (helps with ambiguity that trips up literal/ADHD/autistic readers), and equal visual weight
      // across all five so no option "looks" like the right answer. Frequency labels come from CFI_SCALE.
      const SCALE_OPTIONS = CFI_SCALE;

      // ── Accessible design tokens (WCAG AA, dyslexia-friendly) ──────────
      // Scoped to the assessment screens only, distinct from the app's
      // global dark navy/gold theme used elsewhere.
      const AC = {
        bg: '#FFFFFF', surface: '#FFFFFF', surfaceAlt: '#F9FAFB',
        text: '#111827', muted: '#4B5563', border: '#D1D5DB',
        gold: '#E8B931', goldDark: '#0A2A6B', goldTint: '#FFF6DB',
        focus: '#0A2A6B',
        font: "'Atkinson Hyperlegible', 'Inter', -apple-system, sans-serif",
      };

      // Inject the dyslexia-friendly font + visible keyboard focus states once.
      useEffect(() => {
        if (!document.getElementById('nf-a11y-font')) {
          const link = document.createElement('link');
          link.id = 'nf-a11y-font';
          link.rel = 'stylesheet';
          link.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Inter:wght@400;600;700;800&display=swap';
          document.head.appendChild(link);
        }
        if (!document.getElementById('nf-a11y-styles')) {
          const style = document.createElement('style');
          style.id = 'nf-a11y-styles';
          style.textContent = `
            .nf-a11y-scale-btn:focus-visible,
            .nf-a11y-btn:focus-visible {
              outline: 3px solid ${AC.focus};
              outline-offset: 3px;
            }
            .nf-a11y-scale-btn:hover { border-color: ${AC.gold} !important; background: ${AC.goldTint} !important; }
            @media (prefers-reduced-motion: reduce) {
              .nf-a11y-fade { animation: none !important; }
            }
          `;
          document.head.appendChild(style);
        }
      }, []);

      const answeredCount = Object.keys(answers).length;
      const percent = Math.round((answeredCount / CFI_ITEMS.length) * 100);
      const remainingQ = CFI_ITEMS.length - answeredCount;
      const estMinutes = Math.max(1, Math.ceil((remainingQ * 12) / 60));
      const motivation = () => {
        if (answeredCount === 0) return "There are no wrong answers. Answer for how you usually work, not how you think you should.";
        if (percent < 50) return "Good start. You're building an accurate picture.";
        if (percent < 100) return "Over halfway there. Keep going.";
        return "Nice work.";
      };

      const finalize = (finalAnswers) => {
        // Scoring lives in scoreCFI (CFI-2.0): four mode scores plus Coordination, each 0-100.
        // No total, no bands, no type label. Fragmentation is derived from these scores (cfiFragmentation).
        const scored = scoreCFI(finalAnswers);
        if (!scored.ok) {
          console.error('[CFI SCORE ERROR]', scored.errors);
          setScoreError('We could not score your answers: ' + (scored.errors || []).join(' ') + ' Please go back and check that every question has an answer.');
          return;
        }
        setScoreError('');
        const result = Object.assign({}, scored, { created_at: new Date().toISOString() });
        setCfiResult(result);
        setShowResult(true);
        if (user && !retestRef.current) nfEvent('first_result_viewed', {});
        // Finalizing updates the same in-progress row (draftId) if one exists,
        // rather than inserting a second row for this attempt.
        if (user) {
          setSaveState('saving');
          saveCFIResult(user.id, result, finalAnswers, draftId, consentResearch).then(({ data, error }) => {
            if (error) {
              // Keep draftId as-is on failure so a "Retry" click still targets
              // the same row instead of inserting a duplicate.
              console.error('[CFI SAVE ERROR] final result was NOT saved:', error);
              setSaveFailed(true);
              setSaveState('failed');
              setSaveErrorMsg(error.message || JSON.stringify(error));
            } else {
              setSaveState('saved');
              nfEvent('cfi_completed', { retest: retestRef.current }); if (retestRef.current) nfEvent('retest_completed', {});
              if (refreshCfiHistory) refreshCfiHistory();
              setSaveErrorMsg('row id: ' + (data && data[0] && data[0].id ? data[0].id : '(insert, id not returned)')); setSavedResultId(data && data[0] && data[0].id ? data[0].id : null);
              setDraftId(null);
            }
          });
        } else {
          // Anonymous: the result is already on screen. Store it server-side in the background; never block or gate the results.
          setSaveState('idle');
          if (!anonCid.current) anonCid.current = nfAnon.newId();
          nfAnon.submitAndStore(result, finalAnswers, anonCid.current).then(r => {
            setAnonStatus(r.ok ? 'stored' : 'unsaved');
            if (!r.ok) console.warn('[CFI ANON] result shown but not stored yet:', r.error);
            else nfEvent('cfi_completed', { retest: false, anonymous: true });
          });
        }
      };

      const handleAnswer = (item, val) => {
        const newAnswers = { ...answers, [item.id]: val };
        setAnswers(newAnswers);
        // Persist progress as the user goes (not just at the end), so a refresh,
        // dropped connection, or closed tab doesn't lose an authenticated attempt.
        // Changing an earlier answer updates the same draft row rather than
        // creating a new one.
        const isLastQuestion = item.id === CFI_ITEMS[CFI_ITEMS.length-1].id;
        // On the last question, skip the in-progress autosave entirely and go
        // straight to finalize(). Previously both writes fired at once here,
        // racing to update the same row - if the in-progress save (which only
        // touches answers/status) landed on the server AFTER the completed
        // save, it silently reset status back to 'in_progress' while leaving
        // scores populated, making a fully scored result vanish
        // from admin and from the user's own Analytics view.
        if (user && !isLastQuestion) {
          saveCFIProgress(user.id, newAnswers, draftId, consentResearch).then(id => { if (id && id !== draftId) setDraftId(id); });
        }
        if (!user) {
          if (!anonCid.current) anonCid.current = nfAnon.newId();
          if (!isLastQuestion) nfAnon.writeDraft(newAnswers, anonCid.current);
        }
        if (isLastQuestion) { finalize(newAnswers); }
        else { setStep(s => s+1); }
      };

      const handleRetake = () => { anonCid.current = null; setAnonStatus('idle'); nfAnon.clearDraft(); setStarted(false); setStep(0); setAnswers({}); setShowResult(false); setDraftId(null); setSaveState('idle'); setSaveErrorMsg(''); setScoreError(''); };

      // ── Results screen ──
      if (showResult && cfiResult) {
        return (
          React.createElement(React.Fragment, null,
            saveFailed && React.createElement("div", {style: { background:'#FEE2E2', borderBottom:'1px solid #FCA5A5', color:'#991B1B', padding:'12px 20px', textAlign:'center', fontSize:14, fontFamily:AC.font }},
              "Your result is shown below, but we couldn't save it to your account. Please check your connection and retry, or contact support if this keeps happening.",
              React.createElement("button", {className:"nf-a11y-btn", onClick: ()=>{
                setSaveFailed(false);
                setSaveState('saving');
                saveCFIResult(user.id, cfiResult, answers, draftId, consentResearch).then(({ data, error }) => {
                  if (error) { setSaveFailed(true); setSaveState('failed'); setSaveErrorMsg(error.message || JSON.stringify(error)); }
                  else { setSaveState('saved'); setSaveErrorMsg('row id: ' + (data && data[0] && data[0].id ? data[0].id : '(insert, id not returned)')); setSavedResultId(data && data[0] && data[0].id ? data[0].id : null); setDraftId(null); }
                });
              }, style: { marginLeft:12, background:'none', border:'1px solid #991B1B', borderRadius:8, color:'#991B1B', padding:'4px 12px', cursor:'pointer', fontSize:13, fontWeight:700 }}, 'Retry')
            ),
            React.createElement(CFIResults, { cfiResult, setView, user, setShowAuth, onRetake: handleRetake, saveState, cfiHistory, anonSave: { ensureStored }, shareResultId: savedResultId || (cfiHistory && cfiHistory.length ? cfiHistory[cfiHistory.length - 1].id : null) })
          )
        );
      }

      // ── Account gate ──────────────────────────────────────────────────
      // Shown instead of the questions when a signed-out visitor tries to begin.
      // An unauthenticated visitor can never reach the question screens below:
      // this is the only path from the intro into `started`, and it requires
      // `user` to be set first.
      if (showGate && !user) {
        return (
          React.createElement("div", {style: { paddingTop:80, paddingBottom:60, background:AC.bg, minHeight:'100vh', fontFamily:AC.font, display:'flex', alignItems:'center' }},
            React.createElement("div", {style: { maxWidth:520, margin:'0 auto', padding:'32px 20px', textAlign:'center' }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:14, fontWeight:700, letterSpacing:'0.06em', color:AC.goldDark, marginBottom:20, textTransform:'uppercase' }}, 'Cognitive Fragmentation Index'),
              React.createElement("h1", {style: { fontFamily:AC.font, fontSize:'clamp(24px,5vw,30px)', fontWeight:800, color:AC.text, marginBottom:16, lineHeight:1.3 }}, 'Your result starts here.'),
              React.createElement("p", {style: { fontSize:17, color:AC.text, lineHeight:1.7, marginBottom:28, maxWidth:440, margin:'0 auto 28px' }},
                'Create a free account first, so your result is saved.'
              ),
              React.createElement("div", {style: { fontSize:15, color:AC.muted, lineHeight:1.7, marginBottom:32, maxWidth:440, margin:'0 auto 32px', padding:'16px 20px', background:AC.surfaceAlt, border:`1px solid ${AC.border}`, borderRadius:16, textAlign:'left' }},
                'Your account keeps your result safe so you can see your progress later.'
              ),
              React.createElement("button", {className: "nf-a11y-btn", onClick: ()=>openAuthTab('signup'), style: {
                fontFamily:AC.font, fontSize:18, fontWeight:700, padding:'18px 40px', minHeight:56, width:'100%', maxWidth:360,
                background:AC.goldDark, color:'#FFFFFF', border:'none', borderRadius:16, cursor:'pointer',
                boxShadow:'0 2px 8px rgba(138,109,47,0.35)', marginBottom:16,
              }}, 'Create Free Account'),
              React.createElement("div", {style: { fontSize:15, color:AC.muted }},
                'Already have an account? ',
                React.createElement("button", {className: "nf-a11y-btn", onClick: ()=>openAuthTab('login'), style: {
                  background:'none', border:'none', color:AC.goldDark, fontWeight:700, fontSize:15, cursor:'pointer', textDecoration:'underline',
                }}, 'Sign In')
              ),
              React.createElement("div", {style: { marginTop:28 }},
                React.createElement("button", {className: "nf-a11y-btn", onClick: ()=>{ setShowGate(false); setAwaitingAuth(false); }, style: {
                  background:'none', border:'none', ...mono, fontSize:12, letterSpacing:1, color:AC.muted, cursor:'pointer',
                }}, '← Back')
              )
            )
          )
        );
      }

      // ── Post-auth transition ────────────────────────────────────────
      // Shown once, right after signup/login completes for someone who came
      // through the gate, before they land in the assessment itself.
      if (justAuthed) {
        return (
          React.createElement("div", {style: { paddingTop:80, paddingBottom:60, background:AC.bg, minHeight:'100vh', fontFamily:AC.font, display:'flex', alignItems:'center' }},
            React.createElement("div", {style: { maxWidth:520, margin:'0 auto', padding:'32px 20px', textAlign:'center' }},
              React.createElement("div", {style: { fontSize:30, color:AC.goldDark, marginBottom:16 }}, '✓'),
              React.createElement("h1", {style: { fontFamily:AC.font, fontSize:'clamp(24px,5vw,30px)', fontWeight:800, color:AC.text, marginBottom:16, lineHeight:1.3 }}, 'Your account is ready.'),
              React.createElement("p", {style: { fontSize:17, color:AC.text, lineHeight:1.7, marginBottom:32, maxWidth:440, margin:'0 auto 32px' }},
                'Your test is ready.'
              ),
              React.createElement("button", {className: "nf-a11y-btn", onClick: ()=>{ setJustAuthed(false); setStarted(true); }, style: {
                fontFamily:AC.font, fontSize:18, fontWeight:700, padding:'18px 40px', minHeight:56,
                background:AC.goldDark, color:'#FFFFFF', border:'none', borderRadius:16, cursor:'pointer',
                boxShadow:'0 2px 8px rgba(138,109,47,0.35)',
              }}, 'Begin Assessment →')
            )
          )
        );
      }

      // ── Intro screen (accessible) ──
      if (!started) {
        return (
          React.createElement("div", {style: { paddingTop:80, paddingBottom:60, background:AC.bg, minHeight:'100vh', fontFamily:AC.font }},
            React.createElement("div", {style: { maxWidth:720, margin:'0 auto', padding:'32px 20px', textAlign:'center' }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:14, fontWeight:700, letterSpacing:'0.06em', color:AC.goldDark, marginBottom:20, textTransform:'uppercase' }}, 'Cognitive Fragmentation Index'),
              React.createElement("h1", {style: { fontFamily:AC.font, fontSize:'clamp(26px,5vw,34px)', fontWeight:800, color:AC.text, marginBottom:20, lineHeight:1.3 }},
                'Discover how you think', React.createElement("br", null), React.createElement("span", {style: {color:AC.goldDark}}, 'when you work on a problem')
              ),
              React.createElement("p", {style: { fontSize:19, color:AC.text, lineHeight:1.7, marginBottom:20, maxWidth:560, margin:'0 auto 20px' }},
                `You'll answer ${CFI_ITEMS.length} short questions about how you work through problems and decisions. No jargon, nothing tricky. It takes about ${Math.ceil(CFI_ITEMS.length * 12 / 60)} minutes. Your answers are saved as you go, so you can stop and come back.`
              ),
              // Neurodivergent-support note
              React.createElement("div", {role:'note', style: { fontSize:18, color:AC.text, lineHeight:1.7, marginBottom:20, maxWidth:560, margin:'0 auto 20px', padding:'20px 22px', background:AC.goldTint, border:`1px solid ${AC.gold}`, borderRadius:16, textAlign:'left' }},
                'This assessment is designed to support a wide range of thinking styles, including ADHD, dyslexia, autism, and other neurodivergent profiles. There are no right or wrong answers. Respond based on your typical experience, not how you think you should perform.'
              ),
              React.createElement("div", {style: { fontSize:16, color:AC.muted, lineHeight:1.7, marginBottom:36, maxWidth:560, margin:'0 auto 36px', padding:'16px 20px', background:AC.surfaceAlt, border:`1px solid ${AC.border}`, borderRadius:16, textAlign:'left' }},
                `The test shows how often you use four ways of thinking (analytical, intuitive, associative and reflective) and how well you switch between them. It is ${CFI_VERSION}, a new, early-stage instrument. It is not a personality test, a mental health check or a diagnosis.`
              ),
              React.createElement("div", {style: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap:16, marginBottom:36, textAlign:'left' }},
                ['Four scores, one for each way of thinking', 'A Coordination score for how you switch between them', 'A Fragmentation score for how much of your thinking works in separate pieces', 'A lesson and a practice idea to start with', 'A baseline to measure your change against later'].map((item,i)=>(
                  React.createElement("div", {key: i, style: { padding:'18px 20px', display:'flex', alignItems:'center', gap:14, background:AC.surface, border:`1px solid ${AC.border}`, borderRadius:16, boxShadow:'0 1px 3px rgba(17,24,39,0.06)' }},
                    React.createElement("div", {style: { fontSize:20, color:AC.goldDark, flexShrink:0 }}, '◈'),
                    React.createElement("div", {style: { fontSize:16, color:AC.text, lineHeight:1.6 }}, item)
                  )
                ))
              ),
              user && React.createElement("label", {style: { display:'flex', alignItems:'flex-start', gap:12, textAlign:'left', maxWidth:560, margin:'0 auto 28px', fontSize:16, color:AC.text, lineHeight:1.6, cursor:'pointer' }},
                React.createElement("input", {type:'checkbox', checked: consentResearch, onChange: e => setConsentResearch(e.target.checked), style: { width:24, height:24, marginTop:2, flexShrink:0, accentColor:AC.goldDark }}),
                React.createElement("span", null, 'Optional: you may use my answers for research on how the CFI works. My answers stay linked to my account, and any research use would need the approval process of the institution running the study. I can leave this unticked and still take the CFI.')
              ),
              React.createElement("button", {className: "nf-a11y-btn", onClick: ()=> {
                if (user || !nfAnon.orgRequiresAuth()) {
                  setStarted(true);
                } else {
                  setShowGate(true);
                }
              }, style: {
                fontFamily:AC.font, fontSize:18, fontWeight:700, padding:'18px 40px', minHeight:56,
                background:AC.goldDark, color:'#FFFFFF', border:'none', borderRadius:16, cursor:'pointer',
                boxShadow:'0 2px 8px rgba(138,109,47,0.35)',
              }}, 'Take the CFI →'),
              React.createElement("div", {style: { ...mono, fontSize:12, color:AC.muted, marginTop:14 }}, (user ? 'Your results are saved to your account automatically.' : 'No account or email needed. You will see your full results as soon as you finish.'))
            )
          )
        );
      }

      // ── Question screen (accessible) ──
      const item = CFI_ITEMS[step];
      const qIndex = step;

      return (
        React.createElement("div", {style: { paddingTop:80, paddingBottom:60, background:AC.bg, minHeight:'100vh', fontFamily:AC.font }},
          React.createElement("div", {style: { maxWidth:680, margin:'0 auto', padding:'32px 20px', width:'100%' }},
            // Progress indicator
            React.createElement("div", {style: { display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:14, flexWrap:'wrap', gap:8 }},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:15, fontWeight:700, color:AC.text }}, 'Question ', qIndex+1, ' of ', CFI_ITEMS.length),
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:15, fontWeight:600, color:AC.goldDark }}, '~', estMinutes, ' min left')
            ),
            React.createElement("div", {role:'progressbar', 'aria-valuenow':percent, 'aria-valuemin':0, 'aria-valuemax':100, style: { height:10, background:AC.surfaceAlt, border:`1px solid ${AC.border}`, borderRadius:6, marginBottom:14, overflow:'hidden' }},
              React.createElement("div", {style: { width:`${percent}%`, height:'100%', background:AC.gold, borderRadius:6, transition:'width 0.4s ease' }})
            ),
            React.createElement("div", {style: { fontFamily:AC.font, fontSize:15, color:AC.muted, marginBottom:36 }}, motivation()),
            scoreError && React.createElement("div", {role:'alert', style: { background:'#FEE2E2', border:'1px solid #FCA5A5', color:'#991B1B', padding:'12px 16px', borderRadius:12, fontSize:15, marginBottom:24 }}, scoreError),
            React.createElement("div", {key: item.id, className: "nf-a11y-fade"},
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:17, fontWeight:600, color:AC.muted, lineHeight:1.5, marginBottom:10 }}, CFI_STEM),
              React.createElement("div", {style: { fontFamily:AC.font, fontSize:'clamp(20px,4.5vw,26px)', fontWeight:700, color:AC.text, lineHeight:1.5, marginBottom:36 }}, item.text),
              // Card-style response scale
              React.createElement("div", {role:'radiogroup', 'aria-label':'Response', style: { display:'flex', flexDirection:'column', gap:12 }}, SCALE_OPTIONS.map((opt)=>{
                const isSelected = answers[item.id]===opt.value;
                return (
                  React.createElement("button", {
                    key: opt.value,
                    className: "nf-a11y-scale-btn",
                    role:'radio',
                    'aria-checked': isSelected,
                    onClick: ()=>handleAnswer(item, opt.value),
                    style: {
                      width:'100%', textAlign:'left', padding:'20px 22px', minHeight:72,
                      borderRadius:16, border:`2px solid ${isSelected?AC.goldDark:AC.border}`,
                      background: isSelected ? AC.goldTint : AC.surface,
                      display:'flex', alignItems:'center', justifyContent:'space-between', gap:16,
                      cursor:'pointer', boxShadow: isSelected ? '0 2px 8px rgba(138,109,47,0.25)' : '0 1px 2px rgba(17,24,39,0.05)',
                      fontFamily:AC.font,
                    }
                  },
                    React.createElement("div", null,
                      React.createElement("div", {style: { fontSize:19, fontWeight:700, color:AC.text, marginBottom:4 }}, opt.label),
                      React.createElement("div", {style: { fontSize:15, color:AC.muted, lineHeight:1.5 }}, opt.subtitle)
                    ),
                    React.createElement("div", {"aria-hidden":"true", style: {
                      width:26, height:26, borderRadius:'50%', flexShrink:0,
                      border:`2px solid ${isSelected?AC.goldDark:AC.border}`,
                      background: isSelected ? AC.goldDark : 'transparent',
                      display:'flex', alignItems:'center', justifyContent:'center',
                    }}, isSelected && React.createElement("div", {style: { width:10, height:10, borderRadius:'50%', background:'#FFFFFF' }}))
                  )
                );
              }))
            ),
            React.createElement("button", {className: "nf-a11y-btn", onClick: ()=>setStep(s=>Math.max(0,s-1)), style: {
              fontFamily:AC.font, fontSize:16, fontWeight:600, marginTop:32, padding:'12px 18px', minHeight:48,
              background:'transparent', color:AC.muted, border:`1px solid ${AC.border}`, cursor:'pointer', borderRadius:12,
            }}, '← Previous')
          )
        )
      );
    }



    // ═══════════════════════════════════════════════════════════════════
    //  ANALYTICS VIEW
    // ═══════════════════════════════════════════════════════════════════
    // "MY PROGRESS": every completed CFI-2.0 attempt for this user, oldest to newest.
    // Change is shown as signed points per scale (later minus earlier). A higher score means the person reported that
    // kind of thinking more often, not that the result is "better", so no scale is ever labelled improved or worse.
    // Clarity Delta ("your change") is defined as the change in the Coordination score between attempts.
    function AnalyticsView({ cfiResult, lessonProgress, cfiHistory=[], setView, user }) {
      const E = React.createElement;
      const completedLessons = countCompletedLessons(lessonProgress);
      const [decisions, setDecisions] = useState([]);
      useEffect(() => { if (user) nfjLoadDecisions(user.id).then(setDecisions).catch(() => {}); }, [user]);
      const reviewed = decisions.filter(d => d.status === 'reviewed').length;
      const hist = (cfiHistory || []).map(cfiResultFromRow).filter(Boolean); // oldest → newest
      const first = hist[0], last = hist[hist.length - 1];
      const change = hist.length >= 2 ? cfiChange(first, last) : null;
      const box = { padding: '28px', marginBottom: 20 };
      const eyebrow = { ...mono, fontSize: 11, letterSpacing: 1.5, color: C.cyan, marginBottom: 14, textTransform: 'uppercase' };
      const big = { ...syne, fontSize: 26, fontWeight: 800, color: C.text, marginBottom: 6 };
      const small = { fontSize: 14, color: C.muted, lineHeight: 1.7 };
      const btn = (label, go, outline) => E("button", { className: outline ? 'btn-outline' : 'btn-primary', onClick: () => setView(go), style: { marginTop: 16 } }, label);
      const rowStyle = { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: `1px solid ${C.border}`, fontSize: 14, flexWrap: 'wrap' };
      const scoreRow = (s) => E("div", { key: s, style: rowStyle },
        E("span", { style: { color: C.text } }, CFI_MODES[s].name),
        E("span", { style: { color: C.text } }, cfiResult.scores[s] + ' / 100'));
      const fragRow = E("div", { key: 'F', style: rowStyle },
        E("span", { style: { color: C.text } }, 'Fragmentation (lower = more integrated)'),
        E("span", { style: { color: C.text } }, (cfiResult && cfiResult.fragmentation != null ? cfiResult.fragmentation : '-') + ' / 100'));
      const changeRow = (s) => E("div", { key: s, style: rowStyle },
        E("span", { style: { color: C.text } }, CFI_MODES[s].name),
        E("span", { style: { color: C.muted } }, cfiPointsText(change[s])));
      const latest = cfiResult && cfiResult.scores ? cfiResult : null;
      return E("div", { style: { paddingTop: 80, paddingBottom: 100 } },
        E("div", { style: { maxWidth: 760, margin: '0 auto', padding: '40px 24px' } },
          E("h1", { style: { ...syne, fontSize: 'clamp(24px,5vw,34px)', fontWeight: 800, color: C.text, marginBottom: 24 } }, 'My progress'),
          !latest
            ? E("div", { className: "card", style: box }, E("div", { style: big }, 'You have not taken the CFI yet'), E("div", { style: small }, 'Take the ' + Math.ceil(CFI_ITEMS.length * 12 / 60) + '-minute test and this page will show how your scores change over time.'), btn('Take the CFI', 'cfi'))
            : E("div", { className: "card", style: box },
                E("div", { style: eyebrow }, 'Your latest result'),
                CFI_SCALE_ORDER.map(scoreRow),
                fragRow,
                E("div", { style: { ...small, marginTop: 12 } }, 'Each score runs from 0 to 100 and shows how often you said you do that kind of thinking. A higher score is not automatically better.'),
                btn('See my full result', 'cfi', true)),
          latest ? E("div", { className: "card", style: box },
            E("div", { style: eyebrow }, 'Your change'),
            change === null
              ? E("div", { style: small }, 'Take the CFI again after a few lessons to see how your scores have moved.')
              : E("div", null,
                  E("div", { style: big }, 'Clarity Delta: ' + cfiPointsText(change.C)),
              E("div", { style: { ...small, marginBottom: 12 } }, 'Clarity Delta is the change in your reported Coordination score between CFI assessments. It is shown separately from the change in Fragmentation.'),
              [
                ['Baseline Coordination', first.scores.C + ' / 100'],
                ['Current Coordination', last.scores.C + ' / 100'],
                ['Clarity Delta (Coordination change)', (change.C > 0 ? '+' : '') + change.C],
                ['Baseline Fragmentation', first.fragmentation + ' / 100'],
                ['Current Fragmentation', last.fragmentation + ' / 100'],
                ['Fragmentation change (lower means more integrated)', (change.F > 0 ? '+' : '') + change.F],
              ].map((r) => E("div", { key: r[0], style: rowStyle }, E("span", { style: { color: C.text } }, r[0]), E("span", { style: { color: C.text } }, r[1]))),
              E("div", { style: { ...small, margin: '14px 0' } }, 'Compared with your first CFI. These are self-reported differences. They do not establish cause or show an objective change in thinking ability, and the CFI is early-stage and not independently validated. The mode scores are shown below for reference.'),
              CFI_MODE_ORDER.map(changeRow)),
            change === null ? btn('Take the CFI again', 'cfi', true) : null) : null,
          hist.length > 0 ? E("div", { className: "card", style: box },
            E("div", { style: eyebrow }, 'Your tests'),
            hist.slice().reverse().map((r, i) => E("div", { key: r.id || i, style: rowStyle },
              E("span", { style: { color: C.text } }, new Date(r.created_at).toLocaleDateString()),
              E("span", { style: { color: C.muted } }, CFI_SCALE_ORDER.map(s => CFI_MODES[s].name + ' ' + r.scores[s]).concat('Fragmentation ' + r.fragmentation).join(' · '))))) : null,
          E("div", { className: "card", style: box },
            E("div", { style: eyebrow }, 'Lessons'),
            E("div", { style: big }, completedLessons + (completedLessons === 1 ? ' lesson done' : ' lessons done')),
            btn(completedLessons ? 'Keep learning' : 'Start learning', 'lessons', true)),
          E("div", { className: "card", style: box },
            E("div", { style: eyebrow }, 'Decisions'),
            E("div", { style: big }, decisions.length + (decisions.length === 1 ? ' decision saved' : ' decisions saved')),
            decisions.length ? E("div", { style: small }, reviewed + ' reviewed so far.') : E("div", { style: small }, 'Think a real decision through and save it here.'),
            btn('Open my decisions', 'decisions', true))));
    }

    // ═══════════════════════════════════════════════════════════════════
    //  ACADEMY PERSONALIZATION ENGINE
    //  CFI → thinking result → Development Opportunity → Recommended
    //  Lesson → Training → Practice → Integration → Progress → Next.
    //  Reads ONLY real cfiResult / LESSONS / lessonProgress data. Never
    //  invents lessons, never fabricates metrics, never fakes completion.
    // ═══════════════════════════════════════════════════════════════════

    // Priority order (see master prompt "RECOMMENDATION LOGIC"):
    // 1. Cognitive development opportunity (weakest dim → matching lesson.brain)
    // 2. Current training progress (an in-progress lesson wins over a fresh one)
    // 3. Lessons already completed (skip them)
    // 4/5. Prerequisites / level progression (curriculum order, id ascending)
    function getAcademyRecommendation(cfiResult, lessonProgress) {
      const isComplete = id => (lessonProgress[id] || 0) === 100;
      const inProgress = LESSONS.find(l => { const p = lessonProgress[l.id] || 0; return p > 0 && p < 100; });
      if (inProgress) {
        return { lesson: inProgress, opportunityScale: cfiResult && cfiResult.lowest ? cfiResult.lowest : null,
          reason: `You're partway through this lesson. Finish it before starting something new: consistency matters more than coverage.` };
      }
      if (!cfiResult || !cfiResult.scores) {
        const first = LESSONS.find(l => !isComplete(l.id)) || LESSONS[0];
        return { lesson: first, opportunityScale: null,
          reason: `This is the best place to begin. Take the CFI and this suggestion will update to match your result.` };
      }
      // Foundation first, then the lesson that practises the scale the person reported lowest (see cfiPractice).
      const picks = Array.from(new Set([1, cfiResult.lessonId]));
      const ordered = [...picks].reverse();
      const fromPicks = ordered.map(id => LESSONS.find(l => l.id === id)).filter(Boolean).find(l => !isComplete(l.id));
      const nextInCurriculum = LESSONS.find(l => !isComplete(l.id));
      const lesson = fromPicks || nextInCurriculum || LESSONS[LESSONS.length - 1];
      const lowest = CFI_MODES[cfiResult.lowest];
      let reason;
      if (lesson.id === cfiResult.lessonId) reason = `${lowest.name} is the score you reported lowest, so this lesson is a good place to practise it. ${lowest.practice}`;
      else if (lesson.id === 1) reason = `This lesson builds the foundation every later lesson depends on, including the practice for ${lowest.name.toLowerCase()}.`;
      else if (!fromPicks && nextInCurriculum) reason = `You have finished the lessons picked for you. This is the next lesson in the course.`;
      else reason = `This is the most useful next step for you right now.`;
      return { lesson, opportunityScale: cfiResult.lowest, reason };
    }

    // Five-step training path. Only marks a step complete/current when real
    // state supports it: never a fabricated "in progress" for a step with
    // no underlying data.


    // ── Section 7: Today's Cognitive Practice ──────────────────────────
    // Simplest functional version: no existing daily-practice engine to
    // reuse, so this tracks only in-session state (no DB table exists for
    // it yet): an honest, un-fabricated completion marker for today.

    // ── Full Academy homepage (Sections 1–10), rendered above the lesson
    // library when the person is on the Lessons list view. ──────────────
    function AcademyHome({ setView, user, setShowAuth, cfiResult, cfiHistory = [], lessonProgress, isPro, onStartLesson, onUpgrade }) {
      const hasCFI = !!(cfiResult && cfiResult.scores);
      const rec = getAcademyRecommendation(cfiResult, lessonProgress);
      const completedCount = countCompletedLessons(lessonProgress);
      const inProgressLesson = LESSONS.find(l => { const p = lessonProgress[l.id] || 0; return p > 0 && p < 100; });
      // A lesson is locked when it isn't free and the person isn't Pro.
      const isLessonLocked = lesson => !!lesson && !lesson.free && !isPro;
      const LessonCTA = ({ lesson, label }) => isLessonLocked(lesson)
        ? React.createElement("div", null,
            React.createElement("div", { style: { display: 'inline-flex', alignItems: 'center', gap: 8, ...mono, fontSize: 10, letterSpacing: 1, color: '#C24545', marginBottom: 14 } }, 'PRO LESSON'),
            React.createElement("div", null, React.createElement(CPButton, { onClick: onUpgrade }, 'Unlock Lessons 2 to 5')))
        : React.createElement(CPButton, { onClick: () => onStartLesson(lesson.id) }, label);
      return (
        React.createElement("div", { style: { marginBottom: 56 } },
          React.createElement("div", { style: { marginBottom: 28 } },
            React.createElement(CPEyebrow, null, 'Lessons'),
            React.createElement("h1", { style: { ...syne, fontSize: 'clamp(22px,4.5vw,30px)', fontWeight: 800, color: CP.ink, marginBottom: 12, lineHeight: 1.15 } }, 'Lessons to help you think better'),
            React.createElement("div", { style: { fontSize: 14, color: CP.muted, lineHeight: 1.7, maxWidth: 520, marginBottom: 16 } }, hasCFI ? 'Short lessons you can do at your own pace. We picked the best place to start for you.' : 'Short lessons you can do at your own pace. Take the CFI first and we will suggest where to start.'),
            !hasCFI ? React.createElement(CPButton, { onClick: () => setView('cfi') }, 'Take the CFI') : null,
            completedCount > 0 ? React.createElement("div", { style: { ...mono, fontSize: 11, letterSpacing: 1, color: CP.goldDeep, marginTop: 12 } }, completedCount + ' OF ' + LESSONS.length + ' LESSONS DONE') : null
          ),
          React.createElement(CPCard, { style: { padding: '28px 26px', marginBottom: 20, borderColor: CP.borderStrong } },
            React.createElement(CPEyebrow, null, inProgressLesson ? 'Continue where you left off' : 'Start here'),
            React.createElement("div", { style: { ...syne, fontSize: 17, fontWeight: 800, color: CP.ink, marginBottom: 8 } }, (inProgressLesson || rec.lesson).title),
            React.createElement("div", { style: { fontSize: 14, color: CP.muted, lineHeight: 1.6, marginBottom: 14 } }, (inProgressLesson || rec.lesson).sub),
            !inProgressLesson ? React.createElement("div", { style: { fontSize: 14, color: CP.text, lineHeight: 1.7, marginBottom: 18 } }, rec.reason) : null,
            inProgressLesson ? React.createElement("div", { style: { display: 'flex', alignItems: 'center', gap: 12, marginBottom: 18 } },
              React.createElement("div", { style: { flex: 1, height: 6, background: CP.goldTint, borderRadius: 3, overflow: 'hidden' } }, React.createElement("div", { style: { width: `${lessonProgress[inProgressLesson.id]}%`, height: '100%', background: CP.gold } })),
              React.createElement("div", { style: { ...mono, fontSize: 11, color: CP.muted } }, `${lessonProgress[inProgressLesson.id]}% done`)) : null,
            React.createElement(LessonCTA, { lesson: inProgressLesson || rec.lesson, label: inProgressLesson ? 'Continue lesson' : 'Start this lesson' })
          )
        )
      );
    }

    // ═══════════════════════════════════════════════════════════════════
    //  LESSONS VIEW
    // ═══════════════════════════════════════════════════════════════════
    // ═══════════════════════════════════════════════════════════════════
    //  INTERACTIVE LESSON JOURNEY
    //  One reusable engine, five lesson configs. All config text is drawn from
    //  LESSON_CONTENT (same modes, Core Loop, Synthesis Framework, Stabilizers,
    //  Fuse trigger, worksheets, reflection questions, assignments, key insights).
    //  Persistence: table lesson_activity (see migration_lesson_activity.sql) plus
    //  the existing lesson_progress table. A saved state is shown only after Supabase confirms it.
    // ═══════════════════════════════════════════════════════════════════
    const NF_MODE_LIST = [
      { key:'A', name:'Analytical', tag:'Precision', sym:'\u25B0', best:'Decisions, planning and problem breakdown.', risk:'Overused, it produces rigidity and overthinking.', q:'What are the facts?', does:['Identify facts','Examine assumptions','Break down problems','Evaluate information','Establish structure'] },
      { key:'I', name:'Intuitive', tag:'Insight', sym:'\u25B1', best:'Fast judgment, pattern sensing and direction.', risk:'Overused, it produces impulsiveness.', q:'Pause, then ask: What feels correct?', does:['Notice what stands out','Recognize patterns','Consider instinctive impressions','Tell intuition apart from unquestioned assumptions'] },
      { key:'S', name:'Associative', tag:'Expansion', sym:'\u25B2', best:'Creativity, new ideas and connections.', risk:'Overused, it produces distraction.', q:'What else is this connected to?', does:['Generate alternative ideas','Connect seemingly unrelated information','Explore possibilities','Move beyond your first perspective'] },
      { key:'R', name:'Reflective', tag:'Meaning', sym:'\u25B3', best:'Self-awareness, evaluation and learning.', risk:'Overused, it produces rumination.', q:'What does this mean for me?', does:['Observe your own thinking','Review decisions','Recognize patterns in your approach','Extract lessons from experience'] },
    ];
    const NF_REFLECT_NOTE = 'There are no right answers here. The aim is awareness, not judgment.';

    const NF_JOURNEY = {
      1: {
        skill: 'Noticing which thinking mode is active',
        introduces: 'The four thinking modes and the five-stage Core Loop.',
        why: 'Every later skill (switching, synthesis, stabilization, fluency) builds on being able to name what is happening in your own mind. This lesson installs the map.',
        outcome: ['Explain what NeuralFusion is and the problem it solves', 'Name the four thinking modes and what each does', 'Walk the Core Loop in order', 'Complete a first conscious cycle on a real issue'],
        stages: [
          { id:'open', type:'reveal', label:'Opening question', q:'Have you ever spent so much time thinking about a problem that you became less certain about what to do?', options:[{t:'Yes, more often than I would like'},{t:'Sometimes'},{t:'Rarely'}], after:'Whichever you chose, this is the problem NeuralFusion is built for. Several parts of your mind are working, but not together. NeuralFusion calls that fragmented thinking. It produces overthinking, confusion and poor decisions.' },
          { id:'scn', type:'reveal', label:'A real situation', intro:'You receive a frustrating text message from someone you work with. You have a minute before you must reply. What do you do first?', q:'Pick the move closest to what you would actually do.', options:[
            {t:'Reread it carefully to see what was actually said', n:'That was Analytical: reviewing what was said.'},
            {t:'Go with the emotional charge I felt when I read it', n:'That was Intuitive: noticing the emotional charge.'},
            {t:'Imagine other reasons they might have written it', n:'That was Associative: considering alternative interpretations.'},
            {t:'Ask what kind of reply actually serves the relationship', n:'That was Reflective: asking what response serves the relationship.'}], after:'Each option was a different thinking mode. Most people default to one and never consult the other three. NeuralFusion trains you to hear all four before you respond.' },
          { id:'cpt', type:'cards', label:'The idea', cards:[
            {h:'What NeuralFusion is', b:'A trainable skill that fuses four natural thinking modes into one coordinated process.'},
            {h:'The problem it solves', b:'Fragmented thinking: modes working against each other, or one mode running everything. The result is overthinking, confusion and poor decisions.'},
            {h:'Mental leadership', b:'You are not your thoughts. You are the conductor of them. Awareness of your current mode is the first and most essential form of control.'}] },
          { id:'exp', type:'explore', label:'The four modes', intro:'Tap each mode. None is better than another, and you are not assigned to one. You use all four.', items:'modes' },
          { id:'ord', type:'order', label:'The Core Loop', intro:'The Core Loop is the engine of every later lesson. Tap the stages in the order they run.', items:['Decompose: write the issue in one sentence and list the facts','Sense: pause and note your immediate gut response','Expand: generate ideas and connections','Reflect: ask what this teaches you','Fuse: bring the four answers into one conclusion'], done:'Correct. Decompose, Sense, Expand, Reflect, Fuse. At the beginner stage a slow, deliberate loop is the goal.' },
          { id:'gp', type:'guided', label:'Guided practice', intro:'Your first full pass through the Core Loop. Use a real, mildly unresolved issue, not a hypothetical. Writing it down keeps the modes from blurring together.', example:'Example. Issue: I keep postponing a call with my landlord. Facts: the rent review is due Friday; I have not read the new terms. Gut: dread, but also relief when I imagine it done. Ideas: email first, ask a friend to read the terms, call at lunch. Teaches me: avoiding it costs more than doing it. Fuse: read the terms tonight and call tomorrow at lunch.', steps:[
            {label:'Decompose', prompt:'Write the issue in one sentence.'},
            {label:'Analytical', prompt:'List facts only. No emotion, no interpretation.'},
            {label:'Intuitive', prompt:'Pause, then write your immediate gut response.'},
            {label:'Associative', prompt:'Write three ideas or connections related to the issue.'},
            {label:'Reflective', prompt:'Ask: What does this teach me? Write the answer.'},
            {label:'Fuse', prompt:'Write one sentence that brings your four answers into one conclusion.'},
            {label:'Notice', prompt:'How has your sense of clarity changed compared to when you started?'}] },
          { id:'app', type:'apply', label:'Apply it to your life', prompt:'Think of a recent moment when your thinking became chaotic or overwhelming. Which mode were you stuck in? Write one short reflection on what you noticed.' },
          { id:'ref', type:'reflect', label:'Reflection', prompts:['Which of the four modes do you tend to trust the least, and why?','Describe a recent decision that might have gone differently if you had consciously used all four modes.','What does mental leadership mean to you after the first guided practice?'] },
        ],
        insight: 'You are not your thoughts. You are the conductor of them. NeuralFusion trains mental leadership: the ability to direct thinking rather than be directed by it.',
        recap: ['NeuralFusion fuses four natural thinking modes into one coordinated process.','Fragmented thinking produces overthinking, confusion and poor decisions.','The Core Loop (Decompose, Sense, Expand, Reflect, Fuse) is the engine of every later lesson.','Awareness of your current mode is the first form of control.'],
        assignment: ['Over the next 24 hours, observe when your thinking becomes chaotic.','Pause and ask: Which mode am I stuck in?','Write one short reflection on what you noticed.'],
        next: 'You can now notice which mode is active. Lesson 2 teaches you to choose it.',
      },
      2: {
        skill: 'Choosing and switching thinking modes on purpose',
        introduces: 'What each mode is best for, the risk of overusing it, and the question that switches you into it.',
        why: 'Lesson 1 taught you to notice the weather. Without a way to change it, awareness alone can become a passive habit: you see you are overthinking, but stay stuck. Mode activation gives you the lever.',
        outcome: ['Name the best use and overuse risk of each mode', 'Use an activation question to switch modes', 'Run the Emergency Reset from memory', 'Complete the Switching Drill'],
        stages: [
          { id:'open', type:'reveal', label:'Opening question', q:'Have you ever noticed you were overthinking, but could not stop?', options:[{t:'Yes, I notice it but stay stuck'},{t:'Sometimes I can break out'},{t:'Not really'}], after:'Noticing is Lesson 1. Moving is Lesson 2. The gap between the two is the skill you are about to practice.' },
          { id:'scn', type:'reveal', label:'A real situation', intro:'A sales lead has gone quiet after weeks of promising conversation. Your mind keeps replaying every message you sent.', q:'What would break the spiral fastest?', options:[
            {t:'Keep replaying until I find the mistake', n:'This is Reflective overused: rumination.'},
            {t:'Ask: What are the facts?', n:'This is the Analytical activation question.'},
            {t:'Send three different follow-ups right now', n:'This is Intuitive running unchecked: impulsiveness.'}], after:'The default reaction is anxious rumination. The Analytical question interrupts it: the facts are that the deal is delayed, not dead. A question is a switch.' },
          { id:'cpt', type:'cards', label:'The idea', cards:[
            {h:'Reaction is the default', b:'Most people do not think, they react. Thoughts arrive through habit, emotion or urgency rather than deliberate selection.'},
            {h:'Control begins at the point of choice', b:'It begins the moment you choose how to think about the situation, not after the thought has run its course.'},
            {h:'Reaction is automatic. Activation is chosen.', b:'Every time you pause before a default pattern takes over, you are practicing NeuralFusion.'}] },
          { id:'exp', type:'explore', label:'Mode toolkit', intro:'For each mode: what it is best for, what goes wrong when it is overused, and the question that switches you into it.', items:'modes2' },
          { id:'ord', type:'order', label:'The Emergency Reset', intro:'When thoughts feel overwhelming, use this four-step reset. Tap the steps in order.', items:['Pause','Name the mode you are stuck in','Switch deliberately to Reflective mode','Ask: What is one thing I can control right now?'], done:'Correct. Naming the mode creates the separation you need to switch out of it. Use it early, not at peak overload.' },
          { id:'gp', type:'guided', label:'Guided practice', intro:'The Switching Drill: about 60 seconds in each mode on the same neutral topic, for example your day so far. The goal is the felt texture of each mode, not the content.', example:'Example topic: my day so far. Analytical: two meetings, one deadline moved. Intuitive: the deadline change bothers me more than it should. Associative: this is like the project last spring. Reflective: I do better when I ask for clarity early.', steps:[
            {label:'Choose a topic', prompt:'Pick a neutral topic, for example your day so far.'},
            {label:'Analytical', prompt:'About 60 seconds: facts only.'},
            {label:'Intuitive', prompt:'About 60 seconds: your gut response.'},
            {label:'Associative', prompt:'About 60 seconds: ideas and connections.'},
            {label:'Reflective', prompt:'About 60 seconds: meaning or lesson.'},
            {label:'Texture', prompt:'How did each mode feel different from the inside?'}] },
          { id:'app', type:'apply', label:'Apply it to your life', prompt:'Recall the last time you felt stuck in a thought loop. Which mode were you likely overusing? Which activation question would you use next time?' },
          { id:'ref', type:'reflect', label:'Reflection', prompts:['What is your default mode, and in which situations does it serve you least well?','Which activation question was hardest to use naturally? What made it difficult?','Describe a moment this week when the Emergency Reset would have helped.'] },
        ],
        insight: 'Reaction is automatic. Activation is chosen. Mental freedom is the ability to switch your thoughts, not escape them.',
        recap: ['Control begins at the point of choice.','Each mode has a best use and a risk when overused: rigidity, impulsiveness, distraction or rumination.','Each mode has an activation question that switches you into it.','The Emergency Reset interrupts overload in under a minute.'],
        assignment: ['Over the next 48 hours, identify your default mode in three separate situations.','Practice switching mode deliberately at least once per day.','Write one sentence on what changed as a result.'],
        next: 'You can now choose a mode. Lesson 3 teaches you to combine all four into one decision.',
      },
      3: {
        skill: 'Turning four mode outputs into one decision',
        introduces: 'The Synthesis Framework (Extract, Align, Compress, Decide) and the Commitment Lock.',
        why: 'Most people are not short on information or ideas. They are short on a reliable method for integrating them. This is where separate skills become one usable decision.',
        outcome: ['Produce four distinct mode outputs for one decision', 'Run Extract, Align, Compress, Decide', 'Write a one-sentence decision', 'Use the Commitment Lock'],
        stages: [
          { id:'open', type:'reveal', label:'Opening question', q:'When you have several good options, what usually happens?', options:[{t:'I go back and forth for a long time'},{t:'I choose quickly, then doubt it'},{t:'I wait until something forces my hand'}], after:'In each case the modes are arguing rather than cooperating. Decisions fail from fragmentation, not from a lack of intelligence.' },
          { id:'scn', type:'reveal', label:'A real situation', intro:'A founder is deciding whether to enter a new market. Analytical finds strong demand data. Intuitive feels hesitation about timing. Associative suggests a phased entry. Reflective worries about spreading focus too thin.', q:'Which output should win?', options:[{t:'Analytical: the data is strong', n:'The data matters, but it is one advisor.'},{t:'Intuitive: trust the hesitation', n:'The hesitation matters, but it is one advisor.'},{t:'None should win outright', n:'Right. The modes are advisors, not rulers.'}], after:'Align: the hesitation and the focus concern point the same direction. Compress: enter, but only through the phased option. Decide: a limited pilot rather than a full launch. Every mode contributed, none dominated.' },
          { id:'cpt', type:'cards', label:'The idea', cards:[
            {h:'Synthesis is integration', b:'Every mode contributes, none dominates, one conclusion emerges.'},
            {h:'Clarity is compression', b:'The framework forces several valid inputs down into one usable conclusion.'},
            {h:'The Commitment Lock', b:'Once synthesis is complete, re-analysis stops and action begins, even if only a small first step. It trains decisiveness, not stubbornness.'}] },
          { id:'exp', type:'explore', label:'The Synthesis Framework', intro:'Tap each step to see what it asks of you.', items:[
            {h:'1. Extract', b:'Identify the single strongest output from each of the four thinking modes.'},
            {h:'2. Align', b:'Check the four outputs for overlap and for direct contradiction. Disagreement is information, not a problem to eliminate.'},
            {h:'3. Compress', b:'Reduce the aligned outputs into one core insight.'},
            {h:'4. Decide', b:'Commit mentally to a single direction based on that insight.'}] },
          { id:'ord', type:'order', label:'Build the sequence', intro:'Tap the four synthesis steps in their strict order.', items:['Extract','Align','Compress','Decide'], done:'Correct. Most people jump to compression too early. Extract all four outputs first.' },
          { id:'gp', type:'guided', label:'Guided practice', intro:'The Full NeuralFusion Cycle: about 10 minutes, one real decision, one direction.', example:'Example decision: whether to accept a freelance project. Analytical: pays well, overlaps my exam week. Intuitive: excitement and dread together. Associative: start after exams, or take half the scope. Reflective: I value finishing what I start. Common theme: timing. Decision: I will accept it with a start date after exams.', steps:[
            {label:'The decision', prompt:'Choose a real decision you are currently facing and describe it.'},
            {label:'Analytical output', prompt:'Facts and constraints.'},
            {label:'Intuitive output', prompt:'Your strongest gut signal.'},
            {label:'Associative output', prompt:'Your best idea or option.'},
            {label:'Reflective output', prompt:'The lesson or value at stake.'},
            {label:'Common theme', prompt:'What do the four outputs share?'},
            {label:'Your decision', prompt:'Write your decision as a single sentence. Then read it aloud, slowly.'}] },
          { id:'app', type:'apply', label:'Apply it to your life', prompt:'Which real decision will you run through the Synthesis Framework, and what small first step will you take once you decide?' },
          { id:'ref', type:'reflect', label:'Reflection', prompts:['What did the moment of compression feel like during your practice?','Where do you tend to break the Commitment Lock by re-analyzing after deciding?','Describe a past decision where one mode clearly dominated the others.'] },
        ],
        insight: 'Clarity is not finding the right answer; it is unifying the mind. NeuralFusion makes clarity repeatable.',
        recap: ['Decisions fail from fragmentation, not from a lack of intelligence.','The Synthesis Framework runs Extract, Align, Compress, Decide.','The Commitment Lock stops re-analysis once synthesis is complete.','Doubt after a decision usually means a mode is reactivating, not that the decision was wrong.'],
        assignment: ['Over the next 72 hours, apply the full Synthesis Framework to one real decision.','Act on it.','Record what changed, emotionally and mentally, after acting.'],
        next: 'You can now reach a clear decision in calm conditions. Lesson 4 trains that clarity to survive pressure.',
      },
      4: {
        skill: 'Holding a fused conclusion under pressure',
        introduces: 'Stabilization and the three Stabilizers: Cognitive Anchor, Temporal Compression, Mode Containment.',
        why: 'Lessons 1 to 3 build clarity in calm conditions. Real decisions happen under urgency and emotion, which is exactly when fused thinking is most likely to collapse.',
        outcome: ['Name your default pressure response', 'Use the three Stabilizers', 'Run the relapse prevention protocol', 'Rehearse a stabilizer on a past event'],
        stages: [
          { id:'open', type:'reveal', label:'Opening question', q:'When pressure rises, what changes first for you?', options:[{t:'My emotions take over'},{t:'My attention narrows'},{t:'One way of thinking dominates'}], after:'Those are the three common responses: emotional hijacking, narrow attention and mode dominance. Under pressure the brain shifts toward survival prioritization. That is normal biology, not personal failure.' },
          { id:'scn', type:'reveal', label:'A real situation', intro:'A founder receives an unexpectedly aggressive counteroffer minutes before a call.', q:'Which response is a stabilizer rather than an attempt to fight the pressure?', options:[{t:'Tell myself to stop feeling anxious', n:'That is suppression, which stabilization is not.'},{t:'Say: I already know my walk-away terms', n:'That is a Cognitive Anchor: it points to a completed synthesis.'},{t:'Reopen the whole analysis from scratch', n:'That is relapse into fragmented thinking.'}], after:'The anchor locks the earlier decision. Temporal Compression then narrows focus: what matters in the next 10 minutes is staying calm on the call. Containment names the flare of urgency and sets it back to one advisor among four.' },
          { id:'cpt', type:'cards', label:'The idea', cards:[
            {h:'Pressure is not the enemy', b:'Instability is. NeuralFusion does not fight pressure. It absorbs and stabilizes it.'},
            {h:'Containment, not suppression', b:'Stabilization means holding one fused conclusion while emotion or urgency is present, without letting either take over.'},
            {h:'What stable feels like', b:'Calm but alert, focused but flexible, certain without aggression.'}] },
          { id:'exp', type:'explore', label:'The three Stabilizers', intro:'Tap each Stabilizer.', items:[
            {h:'Cognitive Anchor', b:'A short internal statement that locks in a completed synthesis, such as "This is my decision" or "I have already fused this." It must refer to a real synthesis, not be empty self-talk.'},
            {h:'Temporal Compression', b:'Pressure makes distant consequences feel as urgent as immediate ones. Ask: "What matters in the next 10 minutes?" to narrow the decision to what is actionable now.'},
            {h:'Mode Containment', b:'When one mode flares up, most often emotion, do not eliminate it. Identify it, reduce its influence on this decision, and return authority to the completed synthesis.'}] },
          { id:'ord', type:'order', label:'Relapse prevention', intro:'Relapse is normal and reversible. Tap the protocol steps in order.', items:['Recognize the trigger that caused the relapse','Re-state the fused conclusion you had already reached','Take one action aligned with that conclusion, however small'], done:'Correct. Action stabilizes thought. A small aligned action beats analyzing why the relapse happened.' },
          { id:'gp', type:'guided', label:'Guided practice', intro:'Pressure Simulation, about 8 minutes. Rehearsing on a past event trains the same pathway as using it live, with none of the cost of getting it wrong.', example:'Example. Moment: a manager criticized my report in a meeting. Dominant mode: Intuitive, an emotional flare. Anchor: I wrote this carefully and can respond after the meeting. Next 10 minutes: listen and ask one clarifying question. Tension: lower than in my memory of it.', steps:[
            {label:'The moment', prompt:'Recall a recent stressful moment in specific detail.'},
            {label:'Dominant mode', prompt:'Which mode was dominant at the time?'},
            {label:'Cognitive Anchor', prompt:'Write one anchor you could have used.'},
            {label:'Temporal Compression', prompt:'What actually mattered in the next 10 minutes?'},
            {label:'Notice', prompt:'How does the tension compare to your memory of the original moment?'}] },
          { id:'app', type:'apply', label:'Apply it to your life', prompt:'Which upcoming situation is likely to put you under pressure, and which Stabilizer will you use? Avoid confidential or highly personal details.' },
          { id:'ref', type:'reflect', label:'Reflection', prompts:['What is your default pressure response?','Which of the three Stabilizers feels most natural, and which feels hardest?','Describe a recent relapse into fragmented thinking after a decision felt settled.'] },
        ],
        insight: 'Mental mastery is not calm thinking; it is stable thinking. NeuralFusion creates stability that survives pressure, rather than clarity that only works when conditions are ideal.',
        recap: ['Pressure triggers emotional hijacking, narrow attention and mode dominance in an untrained mind.','Stabilization is containment, not suppression.','The three Stabilizers are the Cognitive Anchor, Temporal Compression and Mode Containment.','Relapse is reversible through recognition, re-statement and one aligned action.'],
        assignment: ['Over the next 72 hours, apply stabilization during one real stressful event.','Use at least one of the three Stabilizers deliberately.','Record the outcome, including what worked and what did not.'],
        next: 'Your clarity can now hold under pressure. Lesson 5 turns this deliberate effort into fluency.',
      },
      5: {
        skill: 'Running the Core Loop automatically',
        introduces: 'Cognitive fluency, the three stages from skill to instinct, and the Automatic Fusion Trigger.',
        why: 'Every lesson so far required deliberate effort. That is right for early training but it is not the end state. Lesson 5 trains NeuralFusion to run without conscious effort, like an experienced driver who no longer thinks about the clutch.',
        outcome: ['Describe the three stages of skill development', 'Use the word Fuse as a trained trigger', 'Run a compressed Core Loop on a real situation', 'Set up daily integration'],
        stages: [
          { id:'open', type:'reveal', label:'Opening question', q:'Think of a skill you do without thinking. How did it feel when you first learned it?', options:[{t:'Slow and effortful'},{t:'Confusing at first'},{t:'I cannot remember'}], after:'Every trainable skill, physical or cognitive, passes through the same stages. The loop that took ten minutes of writing in Lesson 1 can eventually run in seconds.' },
          { id:'scn', type:'reveal', label:'A real situation', intro:'An experienced founder is asked a difficult question in an investor meeting with no time to prepare.', q:'What makes a clear answer possible in seconds?', options:[{t:'Natural talent for thinking fast', n:'Talent is not the explanation in NeuralFusion.'},{t:'Extensive practice that a single cue now triggers', n:'Yes. The word Fuse runs the loop silently.'},{t:'Skipping the structure entirely', n:'The structure still runs. It has become unconscious.'}], after:'The same process from Lesson 1, now compressed and unconscious. The word is not magic. It works because of the practice behind it.' },
          { id:'cpt', type:'cards', label:'The idea', cards:[
            {h:'Cognitive fluency', b:'Thinking that is fast (the loop completes in seconds), stable (clarity holds under pressure) and adaptive (it applies itself to whatever is in front of you).'},
            {h:'Mastery looks like less effort', b:'Not harder work indefinitely. The loop runs unnoticed.'},
            {h:'Daily integration', b:'Faster decisions without a drop in quality, less overthinking, calm confidence, clearer priorities.'}] },
          { id:'exp', type:'explore', label:'From skill to instinct', intro:'Tap each stage. Lessons 1 to 4 sit mainly in Stages 1 and 2. This lesson starts Stage 3.', items:[
            {h:'Stage 1: Conscious Control', b:'Slow and effortful. Every step of the Core Loop is walked through deliberately, usually in writing.'},
            {h:'Stage 2: Structured Practice', b:'Consistent and deliberate. The steps are familiar but still need attention.'},
            {h:'Stage 3: Automatic Execution', b:'Fast and natural. The Core Loop runs without step-by-step effort.'}] },
          { id:'ord', type:'order', label:'The Automatic Fusion Trigger', intro:'When you say "Fuse", the full loop runs. Tap what it does, in order.', items:['Decompose the situation automatically','Activate the relevant modes','Synthesize rapidly','Stabilize instantly'], done:'Correct. With repetition this becomes reflexive.' },
          { id:'gp', type:'guided', label:'Guided practice', intro:'One-Word Fusion, about 6 minutes. Sit calmly, think of a real situation, say "Fuse" internally, and let your mind organize itself without forcing structure.', example:'Example situation: whether to reply to a difficult email today. After "Fuse": facts are clear, my gut says reply briefly, an alternative is to call, what matters is staying respectful. Result: send three calm sentences this afternoon.', steps:[
            {label:'The situation', prompt:'Describe a current, real situation you are facing.'},
            {label:'After "Fuse"', prompt:'Say "Fuse" internally and wait. What organized itself?'},
            {label:'Clarity', prompt:'What clarity emerged, without straining for it?'},
            {label:'Next step', prompt:'What is the next small action?'}] },
          { id:'app', type:'apply', label:'Apply it to your life', prompt:'Where in your day will you use the Fuse trigger first? Name the situation and when it usually happens.' },
          { id:'ref', type:'reflect', label:'Reflection', prompts:['Which of the four signs of completion do you already notice, and which not yet?','When does your clarity fade, and what structure will you return to then?'] },
        ],
        insight: 'You do not control the mind by force; you train it by structure.',
        recap: ['Cognitive fluency is fast, stable and adaptive thinking that needs no deliberate effort.','Every skill passes through Conscious Control, Structured Practice and Automatic Execution.','Fuse is a trigger that activates the full Core Loop, once trained.','Return to conscious structure whenever clarity fades.'],
        assignment: ['Use NeuralFusion daily through the automatic trigger and the loop beneath it.','Teach it through behavior, not words.','Return to conscious structure whenever clarity fades, rather than assuming fluency is permanent.'],
        next: 'This completes the core system of NeuralFusion Level One. Keep practicing in your Decision Room and weekly challenges.',
      },
    };

    const nfJourneyItems = (it) => it === 'modes'
      ? NF_MODE_LIST.map(m => ({ h: m.sym + ' ' + m.name, tag: m.tag, b: m.tag + '. Learn to: ' + m.does.join('; ') + '.' }))
      : it === 'modes2'
      ? NF_MODE_LIST.map(m => ({ h: m.sym + ' ' + m.name, tag: m.tag, b: 'Best for: ' + m.best + ' ' + m.risk, q: m.q }))
      : it;

    function NFExplore({ s }) {
      const E = React.createElement;
      const items = nfJourneyItems(s.items);
      const [sel, setSel] = useState(0);
      const cur = items[sel];
      return E('div', null,
        s.intro && E('p', { style: { fontSize: 14, color: CP.muted, lineHeight: 1.7, marginBottom: 16 } }, s.intro),
        E('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 16 } }, items.map((it, i) =>
          E('button', { key: i, type: 'button', onClick: () => setSel(i), 'aria-pressed': sel === i,
            style: { minHeight: 44, padding: '10px 14px', borderRadius: 8, cursor: 'pointer', fontSize: 14, fontWeight: 600, border: '1px solid ' + (sel === i ? CP.goldDeep : CP.border), background: sel === i ? CP.goldTint : 'transparent', color: CP.ink } }, it.h))),
        E(CPCard, { style: { padding: '20px 20px' } },
          E('div', { style: { ...syne, fontSize: 16, fontWeight: 800, color: CP.ink, marginBottom: 8 } }, cur.h),
          E('p', { style: { fontSize: 15, color: CP.text, lineHeight: 1.75, margin: 0 } }, cur.b),
          cur.q && E('p', { style: { fontSize: 15, color: CP.goldDeep, lineHeight: 1.6, margin: '12px 0 0', fontWeight: 600 } }, 'Activation question: ' + cur.q)));
    }

    function NFOrder({ s, value, onChange }) {
      const E = React.createElement;
      const n = s.items.length;
      const seq = (value && value.seq) || [];
      const solved = !!(value && value.solved);
      const [wrong, setWrong] = useState(false);
      const order = s.items.map((_, i) => i).reverse();
      const add = (i) => {
        if (solved || seq.indexOf(i) !== -1) return;
        const next = seq.concat([i]);
        if (next.length < n) { setWrong(false); onChange({ seq: next, solved: false }); return; }
        const ok = next.every((v, k) => v === k);
        setWrong(!ok);
        onChange(ok ? { seq: next, solved: true } : { seq: next, solved: false });
      };
      const btn = { minHeight: 48, width: '100%', textAlign: 'left', padding: '12px 14px', borderRadius: 8, fontSize: 14, lineHeight: 1.5, cursor: 'pointer', color: CP.ink };
      return E('div', null,
        E('p', { style: { fontSize: 14, color: CP.muted, lineHeight: 1.7, marginBottom: 16 } }, s.intro),
        E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 8 } }, 'YOUR SEQUENCE'),
        E('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 18 } }, seq.length === 0
          ? E('div', { style: { fontSize: 13, color: CP.faint } }, 'Tap steps below to build the sequence.')
          : seq.map((i, k) => E('button', { key: k, type: 'button', disabled: solved, onClick: () => { setWrong(false); onChange({ seq: seq.slice(0, k), solved: false }); },
              style: { ...btn, border: '1px solid ' + (solved ? CP.goldDeep : CP.border), background: CP.goldTint } }, (k + 1) + '. ' + s.items[i]))),
        !solved && E('div', { style: { display: 'flex', flexDirection: 'column', gap: 8 } }, order.map(i => seq.indexOf(i) === -1 &&
          E('button', { key: i, type: 'button', onClick: () => add(i), style: { ...btn, border: '1px solid ' + CP.border, background: 'transparent' } }, s.items[i]))),
        wrong && !solved && E('div', { role: 'status', style: { marginTop: 14, fontSize: 14, color: '#C24545', lineHeight: 1.6 } }, 'That order is not quite right. Tap a step in your sequence to remove it from that point, then try again.'),
        solved && E(CPCard, { style: { padding: '16px 18px', marginTop: 14 } }, E('p', { style: { fontSize: 14, color: CP.text, lineHeight: 1.7, margin: 0 } }, s.done)));
    }

    function LessonJourney({ lesson, user, lessonProgress, onProgress, onExit, onSignIn, onNext }) {
      const E = React.createElement;
      const cfg = NF_JOURNEY[lesson.id];
      const li = LESSONS.findIndex(l => l.id === lesson.id);
      const stages = [{ id: 'orient', type: 'orient', label: 'Where you are' }].concat(cfg.stages, [{ id: 'done', type: 'complete', label: 'Complete' }]);
      const [pos, setPos] = useState(0);
      const [ans, setAns] = useState({});
      const [st, setSt] = useState({});
      const [ready, setReady] = useState(false);
      const [loadErr, setLoadErr] = useState(false);
      const [finishing, setFinishing] = useState(false);
      const timers = React.useRef({});
      const topRef = React.useRef(null);
      const completed = (lessonProgress[lesson.id] || 0) === 100;

      useEffect(() => {
        let dead = false;
        if (!user) { setReady(true); return; }
        sb.from('lesson_activity').select('step_key,response').eq('user_id', user.id).eq('lesson_id', lesson.id).then(({ data, error }) => {
          if (dead) return;
          if (error) { setLoadErr(true); setReady(true); return; }
          const a = {}; let p = 0;
          (data || []).forEach(r => { const v = r.response && r.response.v; if (r.step_key === '_pos') p = Math.max(0, Math.min(stages.length - 1, Number(v) || 0)); else a[r.step_key] = v; });
          setAns(a); setPos(p); setReady(true);
        });
        return () => { dead = true; };
      }, [lesson.id, user && user.id]);

      const save = async (key, val) => {
        if (!user) { setSt(s => ({ ...s, [key]: 'local' })); return false; }
        setSt(s => ({ ...s, [key]: 'saving' }));
        let ok = false;
        try {
          const { error } = await sb.from('lesson_activity').upsert({ user_id: user.id, lesson_id: lesson.id, step_key: key, response: { v: val }, updated_at: new Date().toISOString() }, { onConflict: 'user_id,lesson_id,step_key' });
          ok = !error;
        } catch (_) { ok = false; }
        setSt(s => ({ ...s, [key]: ok ? 'saved' : 'error' }));
        return ok;
      };
      const setVal = (key, val, instant) => {
        setAns(a => ({ ...a, [key]: val }));
        clearTimeout(timers.current[key]);
        if (instant) save(key, val); else timers.current[key] = setTimeout(() => save(key, val), 800);
      };
      const flush = (key, val) => { clearTimeout(timers.current[key]); save(key, val); };

      const filled = k => typeof ans[k] === 'string' && ans[k].trim().length >= 3;
      const gp = cfg.stages.find(s => s.type === 'guided');
      const ap = cfg.stages.find(s => s.type === 'apply');
      const gpDone = gp.steps.every((_, i) => filled(gp.id + '.' + i));
      const apDone = filled(ap.id);
      const canFinish = gpDone && apDone;
      const pctFor = n => Math.min(95, Math.round(100 * n / (stages.length - 1)));

      const go = (n) => {
        const t = Math.max(0, Math.min(stages.length - 1, n));
        setPos(t);
        if (topRef.current && topRef.current.scrollIntoView) topRef.current.scrollIntoView({ block: 'start' });
        if (!user) return;
        save('_pos', t);
        const cur = lessonProgress[lesson.id] || 0, p = pctFor(t);
        if (cur < 100 && p > cur && t < stages.length - 1) {
          upsertLessonProgress(user.id, lesson.id, p).then(r => { if (r && !r.error) onProgress(lesson.id, p); });
        }
      };

      const finish = async () => {
        if (!user) { onSignIn(); return; }
        setFinishing(true);
        let ok = false;
        try { const r = await upsertLessonProgress(user.id, lesson.id, 100); ok = !(r && r.error); } catch (_) { ok = false; }
        setFinishing(false);
        setSt(s => ({ ...s, _finish: ok ? 'saved' : 'error' }));
        if (ok) { onProgress(lesson.id, 100); nfEvent('lesson_completed', { lesson: lesson.id }); }
      };

      const statusLine = (key) => {
        const v = st[key];
        const m = { saving: ['Saving...', CP.muted], saved: ['Saved to your account', '#3E7CA6'], error: ['Not saved. Check your connection and edit again to retry.', '#C24545'], local: ['Sign in to save your answers', CP.muted] }[v];
        return m ? E('div', { role: 'status', style: { ...mono, fontSize: 10, letterSpacing: 0.5, color: m[1], marginTop: 6 } }, m[0]) : null;
      };
      const area = (key, ph, rows) => E('div', null,
        E('textarea', { value: typeof ans[key] === 'string' ? ans[key] : '', rows: rows || 4, placeholder: ph || 'Write here', 'aria-label': ph || 'Your response',
          onChange: e => setVal(key, e.target.value), onBlur: e => flush(key, e.target.value),
          style: { width: '100%', boxSizing: 'border-box', fontSize: 16, lineHeight: 1.6, padding: '12px 14px', borderRadius: 8, border: '1px solid ' + CP.border, background: '#fff', color: CP.ink, fontFamily: "'DM Sans', sans-serif", resize: 'vertical' } }),
        statusLine(key));
      const h2 = (t) => E('h2', { style: { ...syne, fontSize: 'clamp(19px,5vw,24px)', fontWeight: 800, color: CP.ink, lineHeight: 1.25, margin: '0 0 14px' } }, t);
      const p = (t, extra) => E('p', { style: { fontSize: 15, color: CP.text, lineHeight: 1.75, margin: '0 0 14px', ...(extra || {}) } }, t);
      const chip = (on) => ({ minHeight: 48, width: '100%', textAlign: 'left', padding: '12px 14px', borderRadius: 8, fontSize: 15, lineHeight: 1.5, cursor: 'pointer', color: CP.ink, border: '1px solid ' + (on ? CP.goldDeep : CP.border), background: on ? CP.goldTint : 'transparent' });

      const renderStage = (s) => {
        if (s.type === 'orient') {
          const learned = NF_SPEC.lessonTitles.slice(0, li);
          return E('div', null,
            E(CPEyebrow, null, 'Lesson ' + (li + 1) + ' of ' + LESSONS.length + ' | ' + lesson.duration),
            h2(lesson.title),
            E('div', { style: { display: 'flex', gap: 6, marginBottom: 18 } }, LESSONS.map((l, i) => E('div', { key: l.id, title: l.title, style: { flex: 1, height: 6, borderRadius: 3, background: (lessonProgress[l.id] || 0) === 100 ? '#3E7CA6' : i === li ? CP.goldDeep : CP.border } }))),
            E(CPCard, { style: { padding: '18px 18px', marginBottom: 12 } },
              E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'CORE SKILL'), p(cfg.skill, { margin: 0, fontWeight: 600 })),
            li > 0 && E(CPCard, { style: { padding: '18px 18px', marginBottom: 12 } },
              E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'WHAT YOU HAVE LEARNED'),
              learned.map(l => p(l.num + '. ' + l.learner, { margin: '0 0 4px' }))),
            E(CPCard, { style: { padding: '18px 18px', marginBottom: 12 } },
              E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'THIS LESSON INTRODUCES'), p(cfg.introduces, { margin: '0 0 12px' }),
              E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'WHY IT MATTERS'), p(cfg.why, { margin: 0 })),
            E(CPCard, { style: { padding: '18px 18px' } },
              E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'BY THE END YOU WILL BE ABLE TO'),
              cfg.outcome.map((o, i) => p('\u2022 ' + o, { margin: '0 0 4px' }))));
        }
        if (s.type === 'reveal') {
          const pick = ans[s.id];
          const o = typeof pick === 'number' ? s.options[pick] : null;
          return E('div', null,
            s.intro && E(CPCard, { style: { padding: '18px 18px', marginBottom: 16 } }, p(s.intro, { margin: 0 })),
            h2(s.q),
            E('div', { style: { display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 16 } }, s.options.map((op, i) => E('button', { key: i, type: 'button', 'aria-pressed': pick === i, onClick: () => setVal(s.id, i, true), style: chip(pick === i) }, op.t))),
            statusLine(s.id),
            o && E(CPCard, { style: { padding: '18px 18px', marginTop: 12, borderColor: CP.borderStrong } }, o.n && p(o.n, { fontWeight: 600, color: CP.goldDeep }), p(s.after, { margin: 0 })));
        }
        if (s.type === 'cards') {
          return E('div', null, s.cards.map((c, i) => E(CPCard, { key: i, style: { padding: '18px 18px', marginBottom: 12 } }, E('div', { style: { ...syne, fontSize: 15, fontWeight: 800, color: CP.ink, marginBottom: 6 } }, c.h), p(c.b, { margin: 0 }))));
        }
        if (s.type === 'explore') return E(NFExplore, { s, key: s.id });
        if (s.type === 'order') return E(NFOrder, { s, key: s.id, value: ans[s.id], onChange: v => setVal(s.id, v, true) });
        if (s.type === 'guided') {
          return E('div', null,
            p(s.intro),
            E('details', { style: { marginBottom: 18 } }, E('summary', { style: { cursor: 'pointer', minHeight: 44, display: 'flex', alignItems: 'center', fontSize: 14, fontWeight: 600, color: CP.goldDeep } }, 'See a worked example'),
              E(CPCard, { style: { padding: '14px 16px', marginTop: 8 } }, p(s.example, { margin: 0, fontSize: 14 }))),
            s.steps.map((st2, i) => E('div', { key: i, style: { marginBottom: 18 } },
              E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 4 } }, 'STEP ' + (i + 1) + ' | ' + st2.label.toUpperCase()),
              p(st2.prompt, { margin: '0 0 8px', fontWeight: 600 }), area(s.id + '.' + i, 'Your answer', 3))),
            E('div', { style: { fontSize: 13, color: gpDone ? '#3E7CA6' : CP.muted } }, gpDone ? 'Guided practice complete.' : 'Fill every step to complete the guided practice.'));
        }
        if (s.type === 'apply') {
          return E('div', null, p(s.prompt, { fontWeight: 600 }),
            E('p', { style: { fontSize: 13, color: CP.muted, lineHeight: 1.6, margin: '0 0 12px' } }, 'Please avoid highly personal, confidential or sensitive details. ' + (user ? 'Your response is saved to your account so you can return to it.' : 'Sign in to save your response.')),
            area(s.id, 'Your response', 6));
        }
        if (s.type === 'reflect') {
          return E('div', null, E('p', { style: { fontSize: 14, color: CP.muted, lineHeight: 1.7, marginBottom: 16 } }, NF_REFLECT_NOTE + ' Every question is optional.'),
            s.prompts.map((q, i) => E('div', { key: i, style: { marginBottom: 18 } }, p(q, { margin: '0 0 8px', fontWeight: 600 }), area(s.id + '.' + i, 'Optional', 3))));
        }
        if (s.type === 'complete') {
          const nextL = LESSONS[li + 1];
          const missing = [];
          if (!gpDone) missing.push({ t: 'Finish the guided practice', at: stages.findIndex(x => x.type === 'guided') });
          if (!apDone) missing.push({ t: 'Write your personal application', at: stages.findIndex(x => x.type === 'apply') });
          return E('div', null,
            E(CPEyebrow, null, completed ? 'Lesson complete' : 'Almost there'),
            h2(completed ? 'You completed ' + lesson.title : 'Review and complete'),
            E(CPCard, { style: { padding: '18px 18px', marginBottom: 12, borderColor: CP.borderStrong } }, E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'KEY INSIGHT'), p(cfg.insight, { margin: 0, fontWeight: 600 })),
            E(CPCard, { style: { padding: '18px 18px', marginBottom: 12 } }, E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'SKILL PRACTICED'), p(cfg.skill, { margin: '0 0 12px' }),
              E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'WHAT YOU LEARNED'), cfg.recap.map((r, i) => p('\u2022 ' + r, { margin: '0 0 4px' }))),
            E(CPCard, { style: { padding: '18px 18px', marginBottom: 12 } }, E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'YOUR PERSONAL TAKEAWAY'), p(filled(ap.id) ? ans[ap.id] : 'Not written yet.', { margin: 0, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' })),
            E(CPCard, { style: { padding: '18px 18px', marginBottom: 12 } }, E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'YOUR ASSIGNMENT'), cfg.assignment.map((r, i) => p((i + 1) + '. ' + r, { margin: '0 0 4px' }))),
            E(CPCard, { style: { padding: '18px 18px', marginBottom: 18 } }, E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.goldDeep, marginBottom: 6 } }, 'NEXT'), p(cfg.next, { margin: 0 })),
            !completed && missing.map((m, i) => E('button', { key: i, type: 'button', onClick: () => go(m.at), style: { ...chip(false), marginBottom: 8, color: '#C24545' } }, m.t + ' \u2192')),
            !completed && E('button', { type: 'button', disabled: !canFinish || finishing, onClick: finish, style: { minHeight: 52, width: '100%', borderRadius: 8, border: 'none', fontSize: 15, fontWeight: 700, cursor: canFinish ? 'pointer' : 'not-allowed', background: canFinish ? CP.gold : CP.border, color: CP.ink } }, finishing ? 'Saving...' : user ? 'Complete lesson' : 'Sign in to complete'),
            st._finish === 'error' && E('div', { role: 'alert', style: { marginTop: 10, fontSize: 14, color: '#C24545' } }, 'Your completion could not be saved. Check your connection and try again.'),
            completed && nextL && E('button', { type: 'button', onClick: () => onNext(nextL.id), style: { minHeight: 52, width: '100%', borderRadius: 8, border: 'none', fontSize: 15, fontWeight: 700, cursor: 'pointer', background: CP.gold, color: CP.ink } }, 'Continue to Lesson ' + (li + 2)),
            completed && !nextL && E('button', { type: 'button', onClick: onExit, style: { minHeight: 52, width: '100%', borderRadius: 8, border: 'none', fontSize: 15, fontWeight: 700, cursor: 'pointer', background: CP.gold, color: CP.ink } }, 'Back to lessons'));
        }
        return null;
      };

      const s = stages[pos];
      const navBtn = { minHeight: 48, padding: '0 20px', borderRadius: 8, fontSize: 15, fontWeight: 700, cursor: 'pointer' };
      return E('div', { style: { paddingTop: 80, paddingBottom: 60, minHeight: '100vh', background: CP.bg } },
        E('div', { ref: topRef, style: { maxWidth: 680, margin: '0 auto', padding: '24px 18px' } },
          E('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14, gap: 12 } },
            E('button', { type: 'button', onClick: onExit, style: { minHeight: 44, background: 'none', border: 'none', color: CP.muted, fontSize: 14, cursor: 'pointer', padding: 0 } }, '\u2190 Lessons'),
            E('div', { style: { ...mono, fontSize: 10, letterSpacing: 1, color: CP.muted } }, 'STAGE ' + (pos + 1) + ' OF ' + stages.length)),
          E('div', { style: { height: 4, background: CP.goldTint, borderRadius: 2, overflow: 'hidden', marginBottom: 10 } }, E('div', { style: { width: Math.round(100 * (pos + 1) / stages.length) + '%', height: '100%', background: CP.goldDeep, transition: 'width .3s' } })),
          s.type !== 'orient' && s.type !== 'complete' && E('div', { style: { ...mono, fontSize: 11, letterSpacing: 1, color: CP.goldDeep, marginBottom: 14, textTransform: 'uppercase' } }, s.label),
          loadErr && E('div', { role: 'alert', style: { fontSize: 13, color: '#C24545', marginBottom: 12 } }, 'Your saved answers could not be loaded. You can continue, but earlier answers may not appear.'),
          !user && E('div', { style: { fontSize: 13, color: CP.muted, marginBottom: 12 } }, 'You are not signed in. Your answers will not be saved. ', E('button', { type: 'button', onClick: onSignIn, style: { background: 'none', border: 'none', padding: 0, font: 'inherit', color: CP.goldDeep, textDecoration: 'underline', cursor: 'pointer' } }, 'Sign in')),
          !ready ? E('div', { style: { color: CP.muted, fontSize: 14 } }, 'Loading your lesson...') : E('div', { key: s.id }, renderStage(s)),
          ready && E('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 28 } },
            E('button', { type: 'button', disabled: pos === 0, onClick: () => go(pos - 1), style: { ...navBtn, border: '1px solid ' + CP.border, background: 'transparent', color: CP.ink, opacity: pos === 0 ? 0.35 : 1 } }, '\u2190 Back'),
            pos < stages.length - 1 && E('button', { type: 'button', onClick: () => go(pos + 1), style: { ...navBtn, border: 'none', background: CP.gold, color: CP.ink, flex: 1, maxWidth: 240 } }, 'Continue \u2192'))));
    }

    function LessonsView({ setView, user, session, paystackKey, setShowAuth, isPro, setIsPro, cfiResult, cfiHistory, lessonProgress, setLessonProgress, proPrice = 600000 }) {
      const [activeLesson, setActiveLesson] = useState(null);
      const [page, setPage] = useState(0);
      const [paystackLoading, setPaystackLoading] = useState(false);
      const paystackHandlerRef = React.useRef(null);
      useEffect(() => {
        if (activeLesson == null) return;
        if (!LESSONS.some(l => l.id === activeLesson)) { nfEvent('resource_opened', { resource: activeLesson }); return; }
        nfEvent('lesson_started', { lesson: activeLesson });
        if (!Object.keys(lessonProgress || {}).some(k => lessonProgress[k] > 0)) nfEvent('first_lesson_started', {});
      }, [activeLesson]);

      // Load Paystack script dynamically then open popup
      const loadPaystackScript = () => new Promise((resolve, reject) => {
        if (typeof PaystackPop !== 'undefined') { resolve(); return; }
        const s = document.createElement('script');
        s.src = 'https://js.paystack.co/v1/inline.js';
        s.onload = resolve;
        s.onerror = reject;
        document.head.appendChild(s);
      });

      // Server-side verification. The edge function checks the amount, currency,
      // owner and one-time use of the reference before granting Pro.
      const verifyProPayment = async (reference) => {
        const pendingKey = 'nf_pending_ref';
        const fail = (detail) => {
          try { localStorage.setItem(pendingKey, reference); } catch(_) {}
          nfNotify('Payment received but not confirmed yet. ' + detail + ' Reference: ' + reference + '. Tap Retry, or contact support with this reference.', {
            type: 'error', sticky: true, actionLabel: 'Retry', onAction: () => verifyProPayment(reference),
          });
        };
        try {
          let token = session?.access_token;
          try { const { data: cur } = await sb.auth.getSession(); token = cur?.session?.access_token || token; } catch(_) {}
          const res = await fetch(SUPABASE_URL + '/functions/v1/verify-payment', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + token },
            body: JSON.stringify({ reference, plan: 'pro' }),
          });
          let data = {};
          try { data = await res.json(); } catch(_) {}
          if (res.ok && data.success) {
            try { localStorage.removeItem(pendingKey); } catch(_) {}
            setIsPro(true);
            nfEvent('subscription_converted', { plan: 'pro' });
            nfNotify('Payment confirmed. Pro is now active.', { type: 'success' });
          } else {
            console.error('[verify-payment]', res.status, data);
            fail(data && data.error ? String(data.error) + '.' : 'Verification did not succeed.');
          }
        } catch(e) {
          console.error('[verify-payment]', e);
          fail('Network error during verification.');
        }
      };

      const handleProPayment = () => {
        if (!user) { setShowAuth(true); return; }
        const PAYSTACK_KEY = paystackKey || 'pk_live_dfa71eca29f942cadc337cb8e41834857e2b129b';
        setPaystackLoading(true);
        loadPaystackScript().then(() => {
          const handler = PaystackPop.setup({
            key: PAYSTACK_KEY,
            email: user.email,
            amount: proPrice,
            currency: 'NGN',
            ref: 'nf_pro_' + Date.now() + '_' + user.id.slice(0, 8),
            metadata: { user_id: user.id, plan: 'pro' },
            onSuccess: async (transaction) => {
              setPaystackLoading(false);
              await verifyProPayment(transaction.reference);
            },
            onCancel: () => { setPaystackLoading(false); },
          });
          handler.openIframe();
        }).catch(() => {
          setPaystackLoading(false);
          nfNotify('Could not load the payment system. Check your connection and try again.', { type: 'error' });
        });
      };

      const levelColors = { Foundation:C.cyan, Intermediate:'#FFD76A', Advanced:'#E8B931', Mastery:'#FFD76A', Reference:'#4CF7C0' };

      if (activeLesson && NF_JOURNEY[activeLesson] && LESSONS.some(l => l.id === activeLesson)) {
        const jl = LESSONS.find(l => l.id === activeLesson);
        return React.createElement(LessonJourney, { key: activeLesson, lesson: jl, user, lessonProgress,
          onProgress: (id, pp) => setLessonProgress(prev => ({ ...prev, [id]: pp })),
          onExit: () => { setActiveLesson(null); setPage(0); },
          onSignIn: () => setShowAuth(true),
          onNext: (id) => { const nl = LESSONS.find(l => l.id === id); if (nl && (nl.free || isPro)) { setActiveLesson(id); } else { setActiveLesson(null); handleProPayment(); } } });
      }

      if (activeLesson) {
        const isResource = !LESSONS.some(l=>l.id===activeLesson);
        const lesson = LESSONS.find(l=>l.id===activeLesson) || RESOURCES.find(l=>l.id===activeLesson);
        const content = LESSON_CONTENT[activeLesson];
        const pageData = content.pages[page];
        const isLast = page === content.pages.length-1;
        const col = levelColors[lesson.level] || C.cyan;

        const handleComplete = () => {
          // Supplementary resources are never recorded as lesson completions.
          if (!isResource) {
            const updated = {...lessonProgress, [activeLesson]:100};
            setLessonProgress(updated);
            if (user) { upsertLessonProgress(user.id, activeLesson, 100); nfEvent('lesson_completed', { lesson: activeLesson }); }
          }
          setActiveLesson(null);
          setPage(0);
        };

        return (
          React.createElement("div", {style: { paddingTop:80, paddingBottom:60, minHeight:'100vh' }}, React.createElement("div", {style: { maxWidth:760, margin:'0 auto', padding:'40px 24px' }}, React.createElement("div", {style: { display:'flex', alignItems:'center', gap:16, marginBottom:32 }}, React.createElement("button", {className: "btn-ghost", onClick: ()=>{ setActiveLesson(null); setPage(0); }}, '← Manuals'), React.createElement("div", {style: { flex:1, height:1, background:C.border }}), React.createElement("div", {style: { ...mono, fontSize:11, letterSpacing:1, color:C.muted }}, page+1, '/', content.pages.length)), React.createElement("div", {style: { height:2, background:C.panel, borderRadius:2, marginBottom:20, overflow:'hidden' }}, React.createElement("div", {style: { width:`${((page+1)/content.pages.length)*100}%`, height:'100%', background:col, borderRadius:2, transition:'width 0.4s ease' }})), React.createElement("div", {key: `${activeLesson}-${page}`, style: { animation:'fadeUp 0.4s ease both' }}, React.createElement("div", {style: { ...mono, fontSize:11, letterSpacing:1, color:col, marginBottom:12 }}, 'Lesson', activeLesson, '·', lesson.level.toUpperCase()), React.createElement("h1", {style: { ...syne, fontSize:15, fontWeight:800, color:C.text, marginBottom:32, lineHeight:1.1, overflowWrap:'break-word', minWidth:0}}, pageData.title), React.createElement("div", {className: "card", style: { padding:'32px 36px', position:'relative', overflow:'hidden' }}, React.createElement("div", {style: { position:'absolute', top:0, left:0, width:2, height:'100%', background:col }}), pageData.body.split('\n\n').map((para,i)=>(
                    React.createElement("p", {key: i, style: { fontSize:15, color:para.startsWith('◰')||para.startsWith('◱')||para.startsWith('◲')||para.startsWith('◳')||para.startsWith('1.')||para.startsWith('·') ? C.text : C.muted,
                      lineHeight:1.9, marginBottom:i<pageData.body.split('\n\n').length-1?20:0,
                      fontFamily: para.startsWith('◰')||para.startsWith('◱')||para.startsWith('◲')||para.startsWith('◳') ? "'Space Mono'" : "'DM Sans'",
                      fontSize: para.startsWith('◰')||para.startsWith('◱')||para.startsWith('◲')||para.startsWith('◳') ? 13 : 15,
                      whiteSpace:'pre-line', overflowWrap:'break-word',
                    }}, para)
                  ))), React.createElement("div", {style: { display:'flex', justifyContent:'space-between', marginTop:32, alignItems:'center' }}, React.createElement("button", {className: "btn-ghost", disabled: page===0, onClick: ()=>setPage(p=>p-1), style: { opacity:page===0?0.3:1 }}, '← Previous'), isLast ? (
                    React.createElement("button", {className: "btn-primary", style: { background:col }, onClick: handleComplete}, isResource ? 'Close' : 'Complete ✓')
                  ) : (
                    React.createElement("button", {className: "btn-primary", style: { background:col }, onClick: ()=>setPage(p=>p+1)}, 'Continue →')
                  )))))
        );
      }

      // ── Section 6: All lessons: categorize real lessons only,
      // never rename or fabricate. A lesson lands in the first category it
      // matches; nothing is duplicated or invented. ──
      const ACADEMY_CATEGORIES = [
        { name: 'Foundations', match: l => l.level === 'Foundation' },
        { name: 'Analytical Thinking', match: l => l.brain === 'analytical' },
        { name: 'Intuitive Thinking', match: l => l.brain === 'intuitive' },
        { name: 'Associative Thinking', match: l => l.brain === 'associative' },
        { name: 'Reflective Thinking', match: l => l.brain === 'reflective' },
      ];
      const assigned = new Set();
      const categorized = ACADEMY_CATEGORIES.map(cat => {
        const items = LESSONS.filter(l => !assigned.has(l.id) && cat.match(l));
        items.forEach(l => assigned.add(l.id));
        return { ...cat, items };
      }).filter(cat => cat.items.length > 0);

      return (
        React.createElement("div", {style: { paddingTop:80, paddingBottom:100, background:CP.bg }},
          React.createElement("div", {style: { maxWidth:1200, margin:'0 auto', padding:'40px 24px' }},

            React.createElement(AcademyHome, { setView, user, setShowAuth, cfiResult, cfiHistory, lessonProgress, isPro,
              onStartLesson: (id) => { const l = LESSONS.find(x=>x.id===id); if (l && (l.free || isPro)) { setActiveLesson(id); setPage(0); } },
              onUpgrade: handleProPayment }),

            React.createElement(CPEyebrow, null, 'All lessons'),
            React.createElement("h2", {style: { ...syne, fontSize:'clamp(18px,4vw,24px)', fontWeight:800, color:CP.ink, marginBottom:16, lineHeight:1.15 }}, 'Your lessons'),
            React.createElement("p", {style: { fontSize:14, color:CP.muted, maxWidth:560, lineHeight:1.8, marginBottom:40 }}, 'Five short lessons you can read at your own pace. Reference material is listed separately below and does not count toward lesson progress.'),

            categorized.map(cat => (
              React.createElement("div", {key: cat.name, style: { marginBottom:36 }},
                React.createElement("div", {style: { ...mono, fontSize:10.5, letterSpacing:1, color:CP.goldDeep, marginBottom:14, textTransform:'uppercase' }}, cat.name),
                React.createElement("div", {style: { display:'flex', flexDirection:'column', gap:14 }}, cat.items.map((lesson) => {
                  const col = levelColors[lesson.level] || CP.gold;
                  const prog = lessonProgress[lesson.id] || 0;
                  const isLocked = !lesson.free && !isPro;
                  const idx = LESSONS.findIndex(l => l.id === lesson.id);
                  return (
                    React.createElement(CPCard, {key: lesson.id, style: {
                      padding:'24px 26px', position:'relative', overflow:'hidden',
                      opacity: isLocked ? 0.65 : 1, cursor: isLocked ? 'default' : 'pointer',
                    }, onClick: ()=>{ if(!isLocked){ setActiveLesson(lesson.id); setPage(0); } }},
                      React.createElement("div", {style: { position:'absolute', top:0, left:0, width:3, height:'100%', background:prog===100?'#3E7CA6':prog>0?col:CP.border }}),
                      React.createElement("div", {style: { display:'grid', gridTemplateColumns:'auto 1fr auto', gap:20, alignItems:'center' }},
                        React.createElement("div", {style: { ...syne, fontSize:13, fontWeight:800, color:CP.faint }}, String(idx+1).padStart(2,'0')),
                        React.createElement("div", null,
                          React.createElement("div", {style: { display:'flex', gap:8, marginBottom:10, flexWrap:'wrap' }},
                            React.createElement("div", {style: { ...mono, fontSize:10, letterSpacing:1, color:col, padding:'3px 8px', border:`1px solid ${col}55`, borderRadius:2 }}, lesson.level.toUpperCase()),
                            React.createElement("div", {style: { ...mono, fontSize:10, letterSpacing:1, color:CP.muted, padding:'3px 8px', border:`1px solid ${CP.border}`, borderRadius:2 }}, lesson.duration.toUpperCase()),
                            lesson.free && React.createElement("div", {style: { ...mono, fontSize:10, letterSpacing:1, color:'#3E7CA6', padding:'3px 8px', border:'1px solid #3E7CA655', borderRadius:2 }}, 'Free'),
                            isLocked && React.createElement("div", {style: { ...mono, fontSize:10, letterSpacing:1, color:'#C24545', padding:'3px 8px', border:'1px solid #C2454555', borderRadius:2 }}, 'Pro required'),
                            prog===100 && React.createElement("div", {style: { ...mono, fontSize:10, letterSpacing:1, color:'#3E7CA6', padding:'3px 8px', border:'1px solid #3E7CA655', borderRadius:2 }}, '✓ Complete')
                          ),
                          React.createElement("div", {style: { ...syne, fontSize:13.5, fontWeight:700, color:CP.ink, marginBottom:6 }}, lesson.title),
                          React.createElement("div", {style: { fontSize:12.5, color:CP.muted }}, lesson.sub)
                        ),
                        React.createElement("div", {style: { ...mono, fontSize:14, color:CP.faint }}, isLocked ? '⊘' : prog===100 ? '✓' : '→')
                      ),
                      prog>0 && prog<100 && React.createElement("div", {style: { marginTop:14, height:4, background:CP.goldTint, borderRadius:2, overflow:'hidden' }},
                        React.createElement("div", {style: { width:`${prog}%`, height:'100%', background:col, borderRadius:2 }}))
                    )
                  );
                }))
              )
            )),

            React.createElement("div", {style: { marginTop:40 }}, React.createElement(CPEyebrow, null, 'Supplementary Learning Resources')),
            React.createElement("p", {style: { fontSize:14, color:CP.muted, maxWidth:620, lineHeight:1.8, marginBottom:20 }}, 'Reference material to use alongside the lessons: ' + NF_SPEC.resourceListing.join(', ') + '. These are resources, not lessons, and they are not part of lesson progress. Included with Pro access.'),
            RESOURCES.map(r => {
              const locked = !r.free && !isPro;
              return React.createElement(CPCard, {key: r.id, style: { padding:'24px 26px', marginBottom:14, opacity: locked ? 0.65 : 1, cursor: locked ? 'default' : 'pointer' }, onClick: () => { if (!locked) { setActiveLesson(r.id); setPage(0); } }},
                React.createElement("div", {style: { display:'flex', gap:8, marginBottom:10, flexWrap:'wrap' }},
                  React.createElement("div", {style: { ...mono, fontSize:10, letterSpacing:1, color:'#4CF7C0', padding:'3px 8px', border:'1px solid #4CF7C055', borderRadius:2 }}, 'RESOURCE'),
                  locked && React.createElement("div", {style: { ...mono, fontSize:10, letterSpacing:1, color:'#C24545', padding:'3px 8px', border:'1px solid #C2454555', borderRadius:2 }}, 'Pro required')),
                React.createElement("div", {style: { ...syne, fontSize:13.5, fontWeight:700, color:CP.ink, marginBottom:6 }}, r.title),
                React.createElement("div", {style: { fontSize:12.5, color:CP.muted }}, r.sub));
            }),

            !isPro && React.createElement(CPCard, {style: { marginTop:24, padding:'40px', textAlign:'center' }},
              React.createElement(CPEyebrow, null, 'Unlock Lessons 2 to 5'),
              React.createElement("div", {style: { ...syne, fontSize:15, fontWeight:800, color:CP.ink, marginBottom:8 }}, 'Pro access'),
              React.createElement("div", {style: { ...syne, fontSize:14, fontWeight:800, color:CP.goldDeep, marginBottom:2 }}, `₦${(proPrice/100).toLocaleString()}`),
              React.createElement("div", {style: { fontSize:12, color:CP.faint, marginBottom:16 }}, usdApprox(proPrice), ' · billed in Naira'),
              React.createElement("div", {style: { fontSize:14, color:CP.muted, marginBottom:32, maxWidth:400, margin:'0 auto 32px' }}, 'One-time payment. Unlocks ' + NF_SPEC.paidLessonRange + ' and the Supplementary Learning Resources.'),
              React.createElement(CPButton, {onClick: handleProPayment, style: paystackLoading ? { opacity:0.6, pointerEvents:'none' } : {}}, paystackLoading ? 'Opening...' : `Upgrade to Pro: ₦${(proPrice/100).toLocaleString()} →`)
            ),
            React.createElement(CPCard, {style: { marginTop:20, padding:'40px', textAlign:'center', borderColor:'#3E7CA655', background:'#F5F9FB' }},
              React.createElement(CPEyebrow, {color: '#3E7CA6'}, 'NeuralFusion for Teams'),
              React.createElement("div", {style: { ...syne, fontSize:15, fontWeight:800, color:CP.ink, marginBottom:8 }}, 'Train your whole team together'),
              React.createElement("div", {style: { fontSize:14, color:CP.muted, marginBottom:32, maxWidth:480, margin:'0 auto 32px', lineHeight:1.8 }}, 'Create a team · share one link · CFI assessment · 5-lesson programme · team results'),
              React.createElement("button", {type:'button', onClick: () => setView('teams'), style: {
                display:'inline-block', textAlign:'center',
                ...syne, fontSize:14, fontWeight:700, letterSpacing:'0.02em',
                padding:'14px 32px', background:'#3E7CA6', color:'#FFFFFF',
                border:'1px solid #3E7CA6', cursor:'pointer', borderRadius:2,
              }}, 'Create a team →')
            )
          )
        )
      );
    }
    // ═══════════════════════════════════════════════════════════════════

    // ═══════════════════════════════════════════════════════════════════
    //  LEGAL VIEW: Privacy, Terms & Data Protection
    // ═══════════════════════════════════════════════════════════════════
    // ═══════════════════════════════════════════════════════════════════
    //  RESOURCES VIEW
    // ═══════════════════════════════════════════════════════════════════

    function LegalView({ setView }) {
      const [tab, setTab] = React.useState('privacy');

      const tabStyle = (id) => ({
        background: 'none', border: 'none', cursor: 'pointer',
        padding: '10px 20px',
        fontFamily: "'Space Mono', monospace",
        fontSize: 10, letterSpacing: 2, textTransform: 'uppercase',
        color: tab === id ? C.cyan : C.muted,
        borderBottom: tab === id ? `1px solid ${C.cyan}` : '1px solid transparent',
        transition: 'color 0.2s, border-color 0.2s',
      });

      const Section = ({ num, title, children }) => (
        React.createElement("div", {style: { marginBottom: 48, paddingBottom: 48, borderBottom: `1px solid ${C.border}` }}, React.createElement("div", {style: { display: 'flex', alignItems: 'flex-start', gap: 18, marginBottom: 20 }}, React.createElement("div", {style: { ...mono, fontSize: 9, letterSpacing: 2, color: C.cyan, opacity: 0.6, paddingTop: 5, minWidth: 26 }}, num), React.createElement("div", {style: { ...syne, fontSize: 20, fontWeight: 700, color: C.text, letterSpacing: '-0.02em', lineHeight: 1.2 }}, title)), React.createElement("div", {style: { paddingLeft: 44 }}, children))
      );

      const P = ({ children }) => (
        React.createElement("p", {style: { fontSize: 14, color: C.muted, lineHeight: 1.85, marginBottom: 14 }}, children)
      );

      const UL = ({ items }) => (
        React.createElement("ul", {style: { listStyle: 'none', padding: 0, margin: '0 0 14px' }}, items.map((item, i) => (
            React.createElement("li", {key: i, style: { position: 'relative', paddingLeft: 18, fontSize: 14, color: C.muted, marginBottom: 8, lineHeight: 1.7 }}, React.createElement("span", {style: { position: 'absolute', left: 0, top: 6, width: 6, height: 1, background: C.cyan, opacity: 0.5 }}), item)
          )))
      );

      const HB = ({ title: t, children }) => (
        React.createElement("div", {style: { background: 'rgba(232,185,49,0.06)', border: `1px solid rgba(232,185,49,0.18)`, borderLeft: `3px solid ${C.cyan}`, padding: '18px 22px', margin: '20px 0', fontSize: 14, color: C.muted, lineHeight: 1.8 }}, t && React.createElement("div", {style: { ...syne, fontSize: 12, fontWeight: 700, color: C.cyan, marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}, t), children)
      );

      const DataTable = ({ rows }) => (
        React.createElement("div", {style: { overflowX: 'auto', margin: '20px 0' }}, React.createElement("table", {style: { width: '100%', borderCollapse: 'collapse', fontSize: 13 }}, React.createElement("thead", null, React.createElement("tr", null, ['Data category','Purpose','Legal basis'].map(h => (
                  React.createElement("th", {key: h, style: { ...mono, fontSize: 9, letterSpacing: 2, textTransform: 'uppercase', color: C.muted, padding: '10px 14px', textAlign: 'left', borderBottom: `1px solid ${C.border}`, background: C.deep }}, h)
                )))), React.createElement("tbody", null, rows.map((r,i) => (
                React.createElement("tr", {key: i, style: { borderBottom: `1px solid rgba(232,185,49,0.06)` }}, React.createElement("td", {style: { padding: '12px 14px', color: C.cyan, fontWeight: 600, fontSize: 13, verticalAlign: 'top' }}, r[0]), React.createElement("td", {style: { padding: '12px 14px', color: C.muted, fontSize: 13, verticalAlign: 'top', lineHeight: 1.6 }}, r[1]), React.createElement("td", {style: { padding: '12px 14px', color: C.muted, fontSize: 13, verticalAlign: 'top', lineHeight: 1.6 }}, r[2]))
              )))))
      );

      const ContactCard = ({ items }) => (
        React.createElement("div", {style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px,1fr))', gap: 20, background: C.deep, border: `1px solid ${C.border}`, padding: 28, margin: '20px 0' }}, items.map((item,i) => (
            React.createElement("div", {key: i}, React.createElement("div", {style: { ...mono, fontSize: 9, letterSpacing: 2, color: C.muted, textTransform: 'uppercase', marginBottom: 4 }}, item.label), React.createElement("div", {style: { fontSize: 13, color: C.cyan, fontWeight: 500 }}, item.value))
          )))
      );

      const tabs = [
        { id: 'privacy', label: 'Privacy policy' },
        { id: 'terms', label: 'Terms & conditions' },
        { id: 'data', label: 'Data protection' },
      ];

      const PrivacyContent = () => (
        React.createElement("div", null, React.createElement(Section, {num: "01", title: "Who we are"}, React.createElement(P, null, 'NeuralFusion is a thinking-skills platform developed and operated by', React.createElement("strong", {style: {color:C.text}}, 'Life Edet'), ', accessible at tryneuralfusion.com. The platform delivers a structured training programme teaching participants to work across four ways of thinking through a curriculum delivered to individual users and to teams.'), React.createElement(P, null, '"We," "us," and "our" refer to NeuralFusion and its operator. "You" refers to any individual who accesses or uses the platform, including individual subscribers and members of teams.')), React.createElement(Section, {num: "02", title: "Information we collect"}, React.createElement(P, null, 'We collect the following categories of personal information:'), React.createElement(UL, {items: [
              'Account Information: Name, email address, and password when you register.',
              'Test data: your answers, your scores across five areas of thinking, and your overall score.',
              'Learning Progress: Lesson completion records, module progress, and programme milestone data.',
              'Team data: team membership and role, whether you have completed each step, and test results linked to a team (shown to team owners only as aggregates).',
              'Payment Information: Transaction records processed through Paystack. Full card details are not stored on our systems.',
              'Usage Data: IP address, browser type, device type, pages visited, and session data collected automatically.',
            ]})), React.createElement(Section, {num: "02A", title: "Anonymous CFI assessments and saving your results"}, React.createElement(P, null, 'You can take the CFI and read your full results without creating an account or giving an email address.'), React.createElement(P, null, 'When you finish, we store your answers, your five scores, response-quality flags, the instrument version and the completion time, linked to a random assessment reference. We do not store your name or email address with it. To limit abuse we also keep a one-way (hashed) form of your network address with the record; it cannot be turned back into your address.'), React.createElement(P, null, 'Your browser keeps that reference and a secret key so you can reopen your results on the same device for up to 30 days. Clearing your browser data removes that access.'), React.createElement(P, null, 'Saving is optional. If you enter your email address we send a one-time sign-in link, with no password. We link the assessment to an account only after you open the link and your email address is verified. Until then, an email address you typed is not treated as proof that you own the assessment.'), React.createElement(P, null, 'Authorised NeuralFusion administrators can view anonymous assessments (answers and scores, without any identity) and, for registered accounts, the verified email address and assessment history. Team owners continue to see only aggregate team results, and joining a team still requires an account.'), React.createElement(P, null, 'Retention: an anonymous assessment that is never saved to an account is deleted after 12 months. Once saved to an account, it is kept until you ask us to delete that account.'), React.createElement(P, null, 'Deletion: to delete your account and the assessments saved in it, email us using the contact details in this policy. An unsaved anonymous assessment is not linked to your name or email, so we usually cannot identify yours to delete earlier; it is removed automatically after 12 months.')), React.createElement(Section, {num: "03", title: "How we use your information"}, React.createElement(UL, {items: [
              'To create and manage your account and provide access to the platform.',
              'To deliver the lessons and track your progress.',
              'To create your result and give you personalised insights from the CFI.',
              'To provide team features, enabling team owners to see completion status and aggregate team results.',
              'To process payments and manage subscription access.',
              'To send transactional and, where consented, promotional communications.',
              'To improve the platform through analysis of aggregated, anonymised usage data.',
              'To comply with legal obligations.',
            ]})), React.createElement(Section, {num: "04", title: "Legal bases for processing"}, React.createElement(UL, {items: [
              'Contract performance: Processing necessary to deliver the platform services you have engaged.',
              'Legitimate interests: Platform security, fraud prevention, and service improvement where these do not override your rights.',
              'Consent: For marketing communications and any processing where we have sought your explicit consent.',
              'Legal obligation: Compliance with applicable Nigerian law and regulatory requirements.',
            ]})), React.createElement(Section, {num: "05", title: "Sharing your information"}, React.createElement(P, null, 'We do not sell your personal information. We may share data only in these circumstances:'), React.createElement(UL, {items: [
              'Service Providers: Supabase (database/authentication) and Paystack (payment processing), each bound to use your data only to deliver their services.',
              'Team owners: if you join a team, its owner can see whether you completed each step and aggregate team results. Your individual answers and score are not shown to them.',
              'Legal Requirements: Where required by law, court order, or government authority.',
              'Business Transfers: In the event of a merger or acquisition, subject to equivalent privacy protections.',
            ]}), React.createElement(HB, {title: "Team Members"}, 'Your team owner sees whether you completed each step, and aggregate team results once enough people have completed the assessment. They do not see your individual answers or score. If you have concerns, please contact your team owner before joining.')), React.createElement(Section, {num: "06", title: "Data storage & security"}, React.createElement(P, null, 'Your data is stored on Supabase infrastructure. We implement appropriate technical and organisational measures including TLS/HTTPS encryption in transit, row-level security and access control policies, and secure session management via Supabase Auth.'), React.createElement(P, null, 'We retain your personal data for as long as your account is active or as necessary to fulfil the purposes described here, and thereafter as required by applicable law.')), React.createElement(Section, {num: "07", title: "Your rights"}, React.createElement(P, null, 'Under the Nigeria Data Protection Act 2023, you have the right of access, rectification, erasure, restriction, data portability, and the right to object to certain processing. To exercise any right, contact us at the details below. We will respond within 30 days.')), React.createElement(Section, {num: "08", title: "Children's privacy"}, React.createElement(P, null, 'NeuralFusion is designed for professional and organisational use and is not directed at children under 13. We do not knowingly collect personal information from children.')), React.createElement(Section, {num: "09", title: "Changes & contact"}, React.createElement(P, null, 'We may update this policy from time to time. Continued use after changes constitutes acceptance. For privacy queries, contact us:'), React.createElement(ContactCard, {items: [
              { label: 'Platform', value: 'NeuralFusion' },
              { label: 'Operator', value: 'Life Edet' },
              { label: 'Website', value: 'tryneuralfusion.com' },
              { label: 'Subject Line', value: 'Privacy Request: NeuralFusion' },
            ]})))
      );

      const TermsContent = () => (
        React.createElement("div", null, React.createElement(Section, {num: "01", title: "Acceptance of terms"}, React.createElement(P, null, 'By accessing or using the NeuralFusion platform at tryneuralfusion.com, you agree to be bound by these Terms and Conditions. If you do not agree, you must not access or use the platform.'), React.createElement(P, null, 'These Terms constitute a legally binding agreement between you and', React.createElement("strong", {style: {color:C.text}}, 'Life Edet'), ', the developer and operator of NeuralFusion. If using the platform on behalf of an organisation, you represent that you have authority to bind that organisation.')), React.createElement(Section, {num: "02", title: "Description of service"}, React.createElement(P, null, 'NeuralFusion is a thinking-skills platform delivering:'), React.createElement(UL, {items: [
              'A structured five-lesson programme, taken at your own pace, with supplementary learning resources. Facilitated institutional delivery runs on a separate seven-week programme timetable.',
              'The Cognitive Fragmentation Index (CFI-2.0): 40 questions, about 8 minutes.',
              'A personal result: four thinking-mode scores, a Coordination score and a derived Fragmentation score.',
              'Team features: create a team, share one team link, run the assessment and training programme together, and see aggregate team results.',
            ]})), React.createElement(Section, {num: "03", title: "Account Registration"}, React.createElement(P, null, 'You agree to provide accurate information, maintain the security of your credentials, notify us promptly of any unauthorised access, and accept responsibility for all activity under your account.')), React.createElement(Section, {num: "04", title: "Subscription & Payments"}, React.createElement(P, null, React.createElement("strong", {style: {color:C.text}}, 'Pro Access:'), 'Full access requires payment of the current Pro fee, as displayed on the platform. Payments are processed via Paystack. Pricing may be updated by the platform administrator with reasonable notice.'), React.createElement(P, null, React.createElement("strong", {style: {color:C.text}}, 'Refunds:'), 'Due to the digital nature of platform content, all sales are generally final. Refund requests are considered on a case-by-case basis within 7 days of purchase where the platform has not been substantially accessed.')), React.createElement(Section, {num: "05", title: "Teams"}, React.createElement(P, null, 'Team owners agree to use the platform for legitimate organisational training purposes, share the team link responsibly, and comply with all applicable employment, data protection, and privacy laws when asking people to take assessments.'), React.createElement(HB, {title: "Participant Consent"}, 'Team owners are responsible for obtaining appropriate consent from participants before asking them to take the test and for complying with any applicable workplace data collection obligations in their jurisdiction.')), React.createElement(Section, {num: "06", title: "Permitted Use & Restrictions"}, React.createElement(P, null, 'You must not:'), React.createElement(UL, {items: [
              'Reproduce, distribute, or create derivative works of the platform content without written permission.',
              'Reverse engineer, decompile, or extract the source code of the platform.',
              'Use the platform to train competing AI or machine learning systems.',
              'Share, resell, or sublicense your account access to third parties.',
              'Use automated tools, bots, or scripts to access or interact with the platform.',
              'Use the platform for any unlawful purpose.',
            ]})), React.createElement(Section, {num: "07", title: "Intellectual property"}, React.createElement(P, null, 'All content on the NeuralFusion platform, including the curriculum, CFI assessment, cognitive framework, scoring methodologies, interface design, and software, is the intellectual property of', React.createElement("strong", {style: {color:C.text}}, 'Life Edet'), 'and is protected by Nigerian and international copyright law.'), React.createElement(P, null, 'The NeuralFusion name and logo are trademarks of Life Edet. You may not use these marks without prior written consent.')), React.createElement(Section, {num: "08", title: "Assessment Content & Accuracy"}, React.createElement("div", {style: { background: 'rgba(200,60,60,0.06)', border: '1px solid rgba(200,60,60,0.2)', borderLeft: '3px solid rgba(200,80,80,0.6)', padding: '18px 22px', margin: '0 0 16px', fontSize: 14, color: C.muted, lineHeight: 1.8 }}, React.createElement("div", {style: { ...syne, fontSize: 12, fontWeight: 700, color: 'rgba(240,160,160,0.85)', marginBottom: 6, textTransform: 'uppercase', letterSpacing: 1 }}, 'Not Clinical or Diagnostic'), 'NeuralFusion assessments are not clinical, psychological, or diagnostic tools. Results should not be used as a basis for medical or clinical evaluation. If you have concerns about your cognitive health, consult a qualified healthcare professional.'), React.createElement(P, null, 'We make no warranty that assessment results are accurate, complete, or suitable for any specific purpose beyond the developmental and training context for which they are designed.')), React.createElement(Section, {num: "09", title: "Disclaimers & Limitation of Liability"}, React.createElement(P, null, 'The platform is provided on an "as is" and "as available" basis. We disclaim all warranties, express or implied. To the maximum extent permitted by Nigerian law, our total aggregate liability shall not exceed the amount paid by you in the 12 months preceding any claim.')), React.createElement(Section, {num: "10", title: "Governing Law, Changes & Contact"}, React.createElement(P, null, 'These Terms are governed by the laws of the', React.createElement("strong", {style: {color:C.text}}, 'Federal Republic of Nigeria'), '. We may modify these Terms from time to time; continued use after changes constitutes acceptance.'), React.createElement(ContactCard, {items: [
              { label: 'Platform', value: 'NeuralFusion' },
              { label: 'Operator', value: 'Life Edet' },
              { label: 'Website', value: 'tryneuralfusion.com' },
              { label: 'Subject Line', value: 'Terms Query: NeuralFusion' },
            ]})))
      );

      const DataContent = () => (
        React.createElement("div", null, React.createElement(Section, {num: "01", title: "Our Commitment"}, React.createElement(P, null, 'NeuralFusion is committed to protecting the personal data of every individual who interacts with the platform. We process personal data lawfully, fairly, and transparently in accordance with the', React.createElement("strong", {style: {color:C.text}}, 'Nigeria Data Protection Act 2023 (NDPA)'), 'and regulations issued by the Nigeria Data Protection Commission (NDPC).'), React.createElement(HB, {title: "Regulatory Framework"}, 'This policy is written in compliance with the NDPA 2023. Where teams and organisations operate across jurisdictions subject to additional frameworks (such as GDPR), this policy is designed to be compatible with those requirements.')), React.createElement(Section, {num: "02", title: "Data controller"}, React.createElement(ContactCard, {items: [
              { label: 'Controller', value: 'Life Edet' },
              { label: 'Trading As', value: 'NeuralFusion' },
              { label: 'Platform', value: 'tryneuralfusion.com' },
              { label: 'Jurisdiction', value: 'Federal Republic of Nigeria' },
            ]})), React.createElement(Section, {num: "03", title: "Data we process"}, React.createElement(DataTable, {rows: [
              ['Name & Email', 'Account creation, authentication, communications', 'Contract performance'],
              ['Test answers', 'Your result and personalised insights', 'Contract performance / Consent'],
              ['Lesson Progress', 'Curriculum delivery and completion tracking', 'Contract performance'],
              ['Team Data', 'Team management and aggregate reporting', 'Contract performance / Legitimate interests'],
              ['Payment Records', 'Transaction processing and fraud prevention', 'Contract performance / Legal obligation'],
              ['Usage & Device Data', 'Platform security, analytics, improvements', 'Legitimate interests'],
            ]})), React.createElement(Section, {num: "04", title: "Data Retention"}, React.createElement(UL, {items: [
              'Active account data: Retained for the lifetime of your account until you request deletion.',
              'Test results: Retained for the duration of your account. Team results are retained for the duration of your account unless otherwise agreed.',
              'Payment records: Retained for 7 years in accordance with Nigerian financial record-keeping obligations.',
              'Usage/log data: Retained for up to 12 months for security and analytics purposes.',
            ]})), React.createElement(Section, {num: "05", title: "Third-Party Processors"}, React.createElement(P, null, 'We engage the following third-party processors, each contracted to process data only on our instruction:'), [
              { name: 'Supabase', role: 'Database & Authentication', desc: 'Provides database infrastructure, authentication, and row-level security. SOC 2 Type II compliant.' },
              { name: 'Paystack', role: 'Payment Processing', desc: 'Processes subscription payments. PCI-DSS compliant and regulated by the Central Bank of Nigeria.' },
              { name: 'Vercel', role: 'Platform Hosting', desc: 'Hosts the web application. May process request metadata (IP addresses, headers) as part of CDN operations.' },
            ].map((p,i) => (
              React.createElement("div", {key: i, style: { background: C.deep, border: `1px solid ${C.border}`, padding: '18px 22px', marginBottom: 10, display: 'grid', gridTemplateColumns: '140px 1fr', gap: 16, alignItems: 'start' }}, React.createElement("div", null, React.createElement("div", {style: { ...syne, fontSize: 14, fontWeight: 700, color: C.cyan }}, p.name), React.createElement("div", {style: { ...mono, fontSize: 9, letterSpacing: 1, color: C.muted, marginTop: 3, textTransform: 'uppercase' }}, p.role)), React.createElement("div", {style: { fontSize: 13, color: C.muted, lineHeight: 1.7 }}, p.desc))
            ))), React.createElement(Section, {num: "06", title: "Security Measures"}, React.createElement(UL, {items: [
              'Encryption in transit: All data is encrypted using TLS 1.2 or higher (HTTPS).',
              'Access control: Row-level security policies in Supabase ensure users can only access their own data. Team data is segmented by team.',
              'Authentication: Secure session-based authentication via Supabase Auth with password hashing and token management.',
              'Administrative access: Restricted and subject to strong credential requirements.',
            ]})), React.createElement(Section, {num: "07", title: "Your data rights"}, React.createElement(P, null, 'Under the NDPA 2023, you have the right to be informed, the right of access, rectification, erasure, restriction of processing, data portability, and the right to object to certain processing. To exercise any right, contact us at the details below. We will respond within', React.createElement("strong", {style: {color:C.text}}, '30 days'), '.')), React.createElement(Section, {num: "08", title: "Data Breach Response"}, React.createElement(P, null, 'In the event of a personal data breach, we will assess the breach without undue delay, notify the NDPC within 72 hours where required, notify affected individuals where there is high risk to their rights, and take appropriate remedial action.')), React.createElement(Section, {num: "09", title: "Contact & Complaints"}, React.createElement(P, null, 'For all data protection enquiries or to report a security concern:'), React.createElement(ContactCard, {items: [
              { label: 'Data Controller', value: 'Life Edet / NeuralFusion' },
              { label: 'Website', value: 'tryneuralfusion.com' },
              { label: 'Subject Line', value: 'Data Protection: NeuralFusion' },
              { label: 'Response Time', value: 'Within 30 days' },
            ]}), React.createElement(P, null, 'If unsatisfied with our response, you may lodge a complaint with the', React.createElement("strong", {style: {color:C.text}}, 'Nigeria Data Protection Commission (NDPC)'), 'at ndpc.gov.ng.')))
      );

      return (
        React.createElement("div", {style: { paddingTop: 80, paddingBottom: 120, minHeight: '100vh' }}, React.createElement("div", {style: { maxWidth: 900, margin: '0 auto', padding: '60px 24px 0' }}, React.createElement("div", {style: { marginBottom: 48 }}, React.createElement("div", {style: { ...mono, fontSize: 9, letterSpacing: 4, color: C.cyan, marginBottom: 16, textTransform: 'uppercase', display: 'flex', alignItems: 'center', gap: 12 }}, React.createElement("span", {style: { width: 28, height: 1, background: C.cyan, opacity: 0.5, display: 'inline-block' }}), 'Legal Documentation'), React.createElement("h1", {style: { ...syne, fontSize: 'clamp(16px,1.5vw,20px)', fontWeight: 800, color: C.text, letterSpacing: '-0.04em', lineHeight: 0.96, marginBottom: 16 }}, 'Legal &', React.createElement("span", {style: { color: C.cyan }}, 'Compliance')), React.createElement("p", {style: { fontSize: 14, color: C.muted, maxWidth: 520, lineHeight: 1.8 }}, 'Our commitments to your privacy, the terms governing your use of NeuralFusion, and our data protection practices under the Nigeria Data Protection Act 2023.'), React.createElement("div", {style: { display: 'flex', gap: 32, marginTop: 24, paddingTop: 24, borderTop: `1px solid ${C.border}`, flexWrap: 'wrap' }}, [{ label: 'Effective', value: '4 June 2026' }, { label: 'Governing Law', value: 'Nigeria (NDPA 2023)' }, { label: 'Controller', value: 'Life Edet' }].map((m,i) => (
                  React.createElement("div", {key: i}, React.createElement("div", {style: { ...mono, fontSize: 9, letterSpacing: 2, color: C.muted, textTransform: 'uppercase', marginBottom: 3 }}, m.label), React.createElement("div", {style: { fontSize: 13, color: C.cyan, fontWeight: 500 }}, m.value))
                )))), React.createElement("div", {style: { borderBottom: `1px solid ${C.border}`, marginBottom: 48, display: 'flex', gap: 4, overflowX: 'auto' }}, tabs.map(t => (
                React.createElement("button", {key: t.id, style: tabStyle(t.id), onClick: () => setTab(t.id)}, t.label)
              ))), tab === 'privacy' && React.createElement(PrivacyContent, null), tab === 'terms'   && React.createElement(TermsContent, null), tab === 'data'    && React.createElement(DataContent, null)))
      );
    }

    // ═══════════════════════════════════════════════════════════════════
    //  FOOTER
    // ═══════════════════════════════════════════════════════════════════
    // ── Grouped public navigation (signed-out menu and footer) ─────────
    const NF_LINK_GROUPS = [
      { title: 'DISCOVER', items: [
        { label: 'What is NeuralFusion?', href: '/' },
        { label: 'Four Thinking Modes', href: '/thinking' },
        { label: 'Core Loop', href: '/#core-loop' },
        { label: 'Cognitive Fragmentation', href: '/cognitive-fragmentation' },
        { label: 'CFI Methodology', href: '/methodology' },
      ] },
      { title: 'INDIVIDUALS', items: [
        { label: 'Take the CFI', v: 'cfi' },
        { label: 'Cognitive Training', v: 'lessons' },
        { label: 'Executive Programme', href: '/executive' },
      ] },
      { title: 'ACADEMIA', items: [
        { label: 'Academic Programme', href: '/academic-partnerships' },
        { label: 'Research Collaboration', href: '/academic-partnerships#research-collab' },
        { label: 'Institutional Enquiries', href: '/academic-partnerships#enquire' },
      ] },
      { title: 'ORGANISATIONS', items: [
        { label: 'Enterprise Programme', href: '/organisations' },
        { label: 'Team Development', v: 'teams' },
        { label: 'Request a Demonstration', href: '/organisations#enquire' },
      ] },
      { title: 'INSIGHTS', items: [
        { label: 'Articles', href: '/blog' },
        { label: 'Research', href: '/research' },
        { label: 'Decision-making', href: '/decision-making' },
      ] },
      { title: 'ABOUT', items: [
        { label: 'Mission', href: '/about#mission' },
        { label: 'Founder', href: '/about#founder' },
        { label: 'Contact', href: '/contact' },
      ] },
    ];    function NFGroupedLinks({ onNav, columns }) {
      const linkStyle = { display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', padding: '14px 0', color: '#D3DCF0', fontFamily: "'DM Sans', sans-serif", fontSize: 17, lineHeight: 1.3, textDecoration: 'none', cursor: 'pointer' };
      return React.createElement("div", { style: columns ? { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '0 40px' } : {} },
        NF_LINK_GROUPS.map(g => React.createElement("div", { key: g.title, style: { marginBottom: 20 } },
          React.createElement("div", { style: { fontFamily: "'Space Mono', monospace", fontSize: 12, letterSpacing: '0.22em', color: '#E8B931', margin: '16px 0 6px' } }, g.title),
          g.items.map(it => it.href
            ? React.createElement("a", { key: it.label, href: it.href, style: linkStyle }, it.label)
            : React.createElement("button", { key: it.label, type: 'button', onClick: () => onNav(it.v), style: linkStyle }, it.label)))));
    }
    function NFLegalLine() {
      return React.createElement("div", { style: { borderTop: '1px solid rgba(232,185,49,0.15)', marginTop: 8, paddingTop: 28, color: '#C5CFE6', fontFamily: "'DM Sans', sans-serif", fontSize: 15, lineHeight: 1.65, textAlign: 'left' } },
        '\u00A9 2026 ', React.createElement("span", { style: { color: '#E8B931' } }, 'Life Edet'),
        ' \u00B7 NeuralFusion is a Cognitive Performance Operating System for how you think. NeuralFusion is a trademark of Life Edet. The CFI is a proprietary self-report framework, not a clinical or diagnostic instrument. ',
        React.createElement("a", { href: '/privacy', style: { color: '#FFD76A' } }, 'Privacy'), ' \u00B7 ', React.createElement("a", { href: '/terms', style: { color: '#FFD76A' } }, 'Terms'));
    }
    function Footer({ setView, user }) {
      if (!user) {
        return React.createElement("footer", { className: "nf-footer", style: { background: '#061431', borderTop: `1px solid ${C.border}`, padding: '24px 20px 48px' } },
          React.createElement("div", { style: { maxWidth: 1200, margin: '0 auto' } },
            React.createElement(NFGroupedLinks, { onNav: (v) => setView(v), columns: true }),
            React.createElement(NFLegalLine, null)));
      }
      const links = [
        { label:'Home', v:'home' },
        { label:'Take the CFI', v:'cfi' },
        { label:'Lessons', v:'lessons' },
        { label:'My progress', v:'analytics' },
        { label:'Decisions', v:'decisions' },
        { label:'For Teams', v:'teams' },
      ];
      const pathwayLinks = [
        { label:'For Organisations', href:'/organisations' },
        { label:'Academic Partnerships', href:'/academic-partnerships' },
        { label:'Executive Programme', href:'/executive' },
      ];
      const legalLinks = [
        { label:'About', href:'/about' },
        { label:'Research', href:'/research' },
        { label:'Methodology', href:'/methodology' },
        { label:'Contact', href:'/contact' },
        { label:'Privacy policy', href:'/privacy' },
        { label:'Terms & conditions', href:'/terms' },
      ];
      const articleLinks = [
        { label:'How to think better', href:'/blog/cognitive-performance-operating-system' },
        { label:'How to think more clearly', href:'/blog/how-to-think-more-clearly' },
        { label:'How to make decisions under pressure', href:'/blog/how-to-make-decisions-under-pressure' },
        { label:'Signs your thinking is scattered', href:'/blog/signs-of-cognitive-fragmentation' },
        { label:'Using AI without losing critical thinking', href:'/blog/how-to-use-ai-without-losing-critical-thinking' },
        { label:'All articles', href:'/blog' },
      ];
      return (
        React.createElement("footer", {className: "nf-footer", style: { borderTop:`1px solid ${C.border}`, padding:'48px 24px 32px', textAlign:'center' }}, React.createElement("div", {style: { maxWidth:1200, margin:'0 auto' }}, React.createElement("div", {style: { display:'flex', alignItems:'center', justifyContent:'center', marginBottom:32 }}, React.createElement(NFLogoLockup, {iconSize: 26, gap: 10, wordmarkColor: C.text})), React.createElement("div", {style: { display:'flex', justifyContent:'center', flexWrap:'wrap', gap:24, marginBottom:20 }}, links.map(l=>(
                React.createElement("button", {key: l.v, onClick: ()=>setView(l.v), style: { background:'none', border:'none', color:C.muted, fontSize:12, cursor:'pointer' }}, l.label)
              )), pathwayLinks.map(l => React.createElement("a", {key: l.href, href: l.href, style: { color:C.muted, fontSize:12, textDecoration:'none' }}, l.label))), React.createElement("div", {style: { marginBottom:12, paddingTop:16, borderTop:`1px solid ${C.border}`, ...mono, fontSize:10, letterSpacing:1, color:C.dim }}, 'LATEST ARTICLES'), React.createElement("div", {style: { display:'flex', justifyContent:'center', flexWrap:'wrap', gap:20, marginBottom:24 }}, articleLinks.map(l=>(
                React.createElement("a", {key: l.href, href: l.href, style: { color:C.muted, fontSize:12, textDecoration:'none' }}, l.label)
              ))), React.createElement("div", {style: { display:'flex', justifyContent:'center', flexWrap:'wrap', gap:20, marginBottom:32, paddingTop:16, borderTop:`1px solid ${C.border}` }}, legalLinks.map(l=>(
                React.createElement("a", {key: l.label, href: l.href, style: { background:'none', border:'none', color:C.dim, fontSize:10, cursor:'pointer', fontFamily:"'Space Mono', monospace", letterSpacing:1, textDecoration:'none' }}, l.label)
              ))), React.createElement("div", {style: { ...mono, fontSize:11, letterSpacing:1, color:C.dim }}, '© 2026 LIFE EDET · NEURALFUSION · ALL RIGHTS RESERVED')))
      );
    }

    // ═══════════════════════════════════════════════════════════════════
    //  ADMIN PORTAL: Full Platform Management
    // ═══════════════════════════════════════════════════════════════════
    // ── ADMIN: all CFI assessments (anonymous + registered) ───────────────────────────────
    // Data comes from the server function admin_cfi_overview, which refuses anyone who is not profiles.is_admin.
    function AdminAssessmentsPanel() {
      const E = React.createElement;
      const P = { text: '#111827', muted: '#4B5563', border: '#D1D5DB', gold: '#E8B931', navy: '#0A2A6B', tint: '#FFF6DB', alt: '#F9FAFB', err: '#B91C1C', font: "'Atkinson Hyperlegible', 'Inter', -apple-system, sans-serif" };
      const [rows, setRows] = useState([]);
      const [progress, setProgress] = useState({});
      const [loading, setLoading] = useState(true);
      const [err, setErr] = useState('');
      const [view, setView] = useState('all');           // all | anonymous | registered | participants
      const [verified, setVerified] = useState('any');   // any | verified | unverified
      const [version, setVersion] = useState('any');
      const [from, setFrom] = useState(''); const [to, setTo] = useState('');
      const [dim, setDim] = useState('any'); const [lo, setLo] = useState(''); const [hi, setHi] = useState('');
      const [open, setOpen] = useState(null);

      useEffect(() => {
        let off = false;
        (async () => {
          const { data, error } = await sb.rpc('admin_cfi_overview', { p_limit: 5000 });
          if (off) return;
          if (error) { setErr('Could not load assessments: ' + error.message); setLoading(false); return; }
          setRows(Array.isArray(data) ? data : []);
          setLoading(false);
          // Training progress (best effort: shown as a dash if the table is not readable)
          try {
            const lp = await sb.from('lesson_progress').select('user_id,progress');
            if (!off && !lp.error && lp.data) { const m = {}; lp.data.forEach(r => { if (r.progress === 100) m[r.user_id] = (m[r.user_id] || 0) + 1; }); setProgress(m); }
          } catch (_) {}
        })();
        return () => { off = true; };
      }, []);

      const scoresOf = (r) => ({ A: r.analytical, I: r.intuitive, S: r.associative, R: r.reflective, C: r.coordination });
      const fragOf = (r) => { try { return cfiFragmentation(scoresOf(r)); } catch (_) { return null; } };
      const dimVal = (r, d) => d === 'F' ? fragOf(r) : scoresOf(r)[d];
      const regOf = (r) => r.user_id ? 'Registered' : 'Anonymous';
      const short = (id) => id ? String(id).slice(0, 8) : '';
      const day = (t) => t ? new Date(t).toISOString().slice(0, 10) : '';
      const versions = Array.from(new Set(rows.map(r => r.instrument_version).filter(Boolean)));

      const filtered = rows.filter(r => {
        if (view === 'anonymous' && r.source !== 'anonymous') return false;
        if (view === 'registered' && !r.user_id) return false;
        if (verified === 'verified' && !(r.user_id && r.email_verified)) return false;
        if (verified === 'unverified' && !(r.user_id && !r.email_verified)) return false;
        if (version !== 'any' && r.instrument_version !== version) return false;
        const d = day(r.completed_at);
        if (from && d < from) return false;
        if (to && d > to) return false;
        if (dim !== 'any') { const v = dimVal(r, dim); if (lo !== '' && v < Number(lo)) return false; if (hi !== '' && v > Number(hi)) return false; }
        return true;
      });

      // Participants: one line per registered user, with Clarity Delta (change in Coordination, as defined in the CFI results).
      const people = (() => {
        const m = {};
        filtered.filter(r => r.user_id).forEach(r => { (m[r.user_id] = m[r.user_id] || []).push(r); });
        return Object.keys(m).map(uid => {
          const a = m[uid].slice().sort((x, y) => new Date(x.completed_at) - new Date(y.completed_at));
          const first = a[0], last = a[a.length - 1];
          return { uid, email: last.email, verified: last.email_verified, n: a.length, dates: a.map(x => day(x.completed_at)), first, last, delta: a.length > 1 ? last.coordination - first.coordination : null, lessons: progress[uid] };
        }).sort((x, y) => new Date(y.last.completed_at) - new Date(x.last.completed_at));
      })();

      const csvCell = (v) => { v = v == null ? '' : String(v); return /^[=+\-@\t\r]/.test(v) ? "'" + v : v; };  // blocks spreadsheet formula injection
      const exportCsv = () => {
        const head = ['assessment_id', 'completed', 'version', 'status', 'analytical', 'intuitive', 'associative', 'reflective', 'coordination', 'fragmentation', 'registration', 'email_verified', 'user_id', 'claimed_anonymous'];
        const lines = [head.join(',')].concat(filtered.map(r => [r.id, r.completed_at, r.instrument_version, r.status, r.analytical, r.intuitive, r.associative, r.reflective, r.coordination, fragOf(r), regOf(r), r.user_id ? !!r.email_verified : '', r.user_id || '', r.source === 'anonymous' ? !!r.claimed : ''].map(csvCell).map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')));
        const url = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' }));
        const a = document.createElement('a'); a.href = url; a.download = 'cfi-assessments-' + day(new Date()) + '.csv'; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 2000);
      };

      const inp = { fontFamily: P.font, fontSize: 14, padding: '8px 10px', border: '1px solid ' + P.border, borderRadius: 8, background: '#fff', color: P.text, minHeight: 40 };
      const pillBtn = (id, label) => E('button', { key: id, onClick: () => setView(id), style: { fontFamily: P.font, fontSize: 14, fontWeight: 700, padding: '8px 14px', minHeight: 40, borderRadius: 999, cursor: 'pointer', border: '1px solid ' + (view === id ? P.gold : P.border), background: view === id ? P.tint : '#fff', color: P.navy } }, label);
      const th = { textAlign: 'left', padding: '10px 12px', fontSize: 12, letterSpacing: '0.04em', color: P.muted, borderBottom: '1px solid ' + P.border, whiteSpace: 'nowrap' };
      const td = { padding: '10px 12px', fontSize: 13.5, color: P.text, borderBottom: '1px solid ' + P.border, whiteSpace: 'nowrap' };

      if (loading) return E('div', { style: { padding: 40, textAlign: 'center', fontFamily: P.font, color: P.muted } }, 'Loading assessments…');
      if (err) return E('div', { role: 'alert', style: { padding: 24, fontFamily: P.font, color: P.err } }, err);

      const anonCount = rows.filter(r => r.source === 'anonymous').length, claimedCount = rows.filter(r => r.source === 'anonymous' && r.claimed).length;
      return E('div', { style: { fontFamily: P.font } },
        E('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 } }, pillBtn('all', 'All assessments'), pillBtn('anonymous', 'Anonymous'), pillBtn('registered', 'Registered'), pillBtn('participants', 'Participants')),
        E('div', { style: { fontSize: 13.5, color: P.muted, marginBottom: 14 } }, rows.length + ' completed assessments · ' + anonCount + ' started anonymously (' + claimedCount + ' later claimed by a verified account)'),
        E('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 } },
          E('select', { 'aria-label': 'Account status', value: verified, onChange: e => setVerified(e.target.value), style: inp }, E('option', { value: 'any' }, 'Any account status'), E('option', { value: 'verified' }, 'Verified accounts'), E('option', { value: 'unverified' }, 'Unverified accounts')),
          E('select', { 'aria-label': 'Instrument version', value: version, onChange: e => setVersion(e.target.value), style: inp }, E('option', { value: 'any' }, 'All versions'), versions.map(v => E('option', { key: v, value: v }, v))),
          E('input', { type: 'date', 'aria-label': 'From date', value: from, onChange: e => setFrom(e.target.value), style: inp }),
          E('input', { type: 'date', 'aria-label': 'To date', value: to, onChange: e => setTo(e.target.value), style: inp }),
          E('select', { 'aria-label': 'Score dimension', value: dim, onChange: e => setDim(e.target.value), style: inp }, E('option', { value: 'any' }, 'Score range: off'), [['A', 'Analytical'], ['I', 'Intuitive'], ['S', 'Associative'], ['R', 'Reflective'], ['C', 'Coordination'], ['F', 'Fragmentation']].map(x => E('option', { key: x[0], value: x[0] }, x[1]))),
          dim !== 'any' && E('input', { type: 'number', min: 0, max: 100, placeholder: 'min', 'aria-label': 'Minimum score', value: lo, onChange: e => setLo(e.target.value), style: Object.assign({}, inp, { width: 80 }) }),
          dim !== 'any' && E('input', { type: 'number', min: 0, max: 100, placeholder: 'max', 'aria-label': 'Maximum score', value: hi, onChange: e => setHi(e.target.value), style: Object.assign({}, inp, { width: 80 }) }),
          E('button', { onClick: exportCsv, style: { fontFamily: P.font, fontSize: 14, fontWeight: 700, padding: '8px 16px', minHeight: 40, borderRadius: 999, cursor: 'pointer', border: '1px solid ' + P.gold, background: P.gold, color: '#1A1204' } }, 'Export CSV'),
          E('span', { style: { fontSize: 13.5, color: P.muted } }, (view === 'participants' ? people.length + ' participants' : filtered.length + ' shown'))),
        view === 'participants'
          ? E('div', { style: { overflowX: 'auto', border: '1px solid ' + P.border, borderRadius: 12 } }, E('table', { style: { borderCollapse: 'collapse', width: '100%', minWidth: 900 } },
              E('thead', null, E('tr', null, ['VERIFIED EMAIL', 'ACCOUNT REF', 'ASSESSMENTS', 'COMPLETION DATES', 'FIRST → LATEST A/I/S/R/C', 'CLARITY DELTA', 'LESSONS DONE'].map(h => E('th', { key: h, style: th }, h)))),
              E('tbody', null, people.length === 0 && E('tr', null, E('td', { colSpan: 7, style: Object.assign({}, td, { textAlign: 'center', color: P.muted }) }, 'No registered participants for this filter.')),
                people.map(p => E('tr', { key: p.uid },
                  E('td', { style: td }, (p.email || '(none)') + (p.verified ? '' : ' (unverified)')), E('td', { style: td }, short(p.uid)), E('td', { style: td }, p.n),
                  E('td', { style: Object.assign({}, td, { whiteSpace: 'normal' }) }, p.dates.join(', ')),
                  E('td', { style: td }, [p.first, p.last].map(r => [r.analytical, r.intuitive, r.associative, r.reflective, r.coordination].join('/')).join(' → ')),
                  E('td', { style: td }, p.delta == null ? '—' : (p.delta > 0 ? '+' : '') + p.delta), E('td', { style: td }, p.lessons == null ? '—' : p.lessons))))))
          : E('div', { style: { overflowX: 'auto', border: '1px solid ' + P.border, borderRadius: 12, maxHeight: 640, overflowY: 'auto' } }, E('table', { style: { borderCollapse: 'collapse', width: '100%', minWidth: 1080 } },
              E('thead', null, E('tr', null, ['ASSESSMENT', 'COMPLETED', 'VERSION', 'STATUS', 'A', 'I', 'S', 'R', 'C', 'FRAG', 'REGISTRATION', 'EMAIL VERIFIED', 'USER', 'CLAIMED'].map(h => E('th', { key: h, style: th }, h)))),
              E('tbody', null, filtered.length === 0 && E('tr', null, E('td', { colSpan: 14, style: Object.assign({}, td, { textAlign: 'center', color: P.muted }) }, 'No assessments match these filters.')),
                filtered.map(r => [
                  E('tr', { key: r.id, onClick: () => setOpen(open === r.id ? null : r.id), style: { cursor: 'pointer', background: open === r.id ? P.tint : 'transparent' } },
                    E('td', { style: td }, short(r.id)), E('td', { style: td }, day(r.completed_at)), E('td', { style: td }, r.instrument_version), E('td', { style: td }, r.status),
                    E('td', { style: td }, r.analytical), E('td', { style: td }, r.intuitive), E('td', { style: td }, r.associative), E('td', { style: td }, r.reflective), E('td', { style: td }, r.coordination), E('td', { style: td }, fragOf(r)),
                    E('td', { style: td }, regOf(r)), E('td', { style: td }, r.user_id ? (r.email_verified ? 'Yes' : 'No') : '—'), E('td', { style: td }, r.user_id ? short(r.user_id) : '—'), E('td', { style: td }, r.source === 'anonymous' ? (r.claimed ? 'Yes' : 'No') : '—')),
                  open === r.id && E('tr', { key: r.id + '-d' }, E('td', { colSpan: 14, style: Object.assign({}, td, { whiteSpace: 'normal', background: P.alt }) },
                    'Full ID: ' + r.id + ' · Source: ' + r.source + (r.user_id ? ' · User: ' + r.user_id + (r.email ? ' · ' + r.email : '') : '') + (r.assessment_number ? ' · Attempt #' + r.assessment_number : '') + ' · Response-quality flags: ' + (r.flags ? JSON.stringify(r.flags) : 'none')))
                ])))));
    }

    function AdminView({ user, setView, onPriceChange }) {
      // ── Light "CFI assessment" look ───────────────────────────────────
      // Same tokens as the CFI assessment (white surfaces, gold accents, Atkinson Hyperlegible).
      // They shadow the dark globals (C, mono, syne) inside AdminView only.
      const AC = {
        bg: '#FFFFFF', surface: '#FFFFFF', surfaceAlt: '#F9FAFB',
        text: '#111827', muted: '#4B5563', border: '#D1D5DB',
        gold: '#E8B931', goldDark: '#0A2A6B', goldTint: '#FFF6DB', focus: '#0A2A6B',
        error: '#B91C1C', errorTint: '#FEF2F2', success: '#166534', successTint: '#F0FDF4',
        font: "'Atkinson Hyperlegible', 'Inter', -apple-system, sans-serif",
      };
      const C = { void: AC.bg, deep: AC.surfaceAlt, surface: AC.surface, panel: AC.surfaceAlt, border: AC.border, borderBright: AC.gold,
        cyan: AC.goldDark, cyanBright: AC.goldDark, cyanDim: AC.goldTint, text: AC.text, muted: AC.muted, dim: AC.muted };
      const mono = { fontFamily: AC.font };
      const syne = { fontFamily: AC.font };
      useEffect(() => {
        if (!document.getElementById('nf-a11y-font')) {
          const link = document.createElement('link');
          link.id = 'nf-a11y-font';
          link.rel = 'stylesheet';
          link.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Inter:wght@400;600;700;800&display=swap';
          document.head.appendChild(link);
        }
      }, []);
      const [tab, setTab]           = useState('overview');

      // Data
      const [users,      setUsers]      = useState([]);
      const [cfiData,    setCfiData]    = useState([]);
      const [loading,    setLoading]    = useState(false);
      const [actionMsg,  setActionMsg]  = useState('');
      const [actionType, setActionType] = useState('info'); // info | success | error
      const [lastLoaded, setLastLoaded] = useState(null);

      // Pricing
      const [proPrice,    setProPrice]    = useState(600000);
      const [priceInput,  setPriceInput]  = useState('6000');
      const [priceSaved,  setPriceSaved]  = useState(false);
      const [paystackKeyInput, setPaystackKeyInput] = useState('');
      const [keySaved, setKeySaved] = useState(false);

      // Users search / filter
      const [userSearch, setUserSearch] = useState('');
      const [proFilter,  setProFilter]  = useState('all');

      // CFI filter
      const [cfiFilter, setCfiFilter] = useState('all');

      // Settings toggles


      const showMsg = (msg, type='info') => {
        setActionMsg(msg); setActionType(type);
        setTimeout(() => setActionMsg(''), 4000);
      };

      // Load admin data on mount, access is already gated server-side via profiles.is_admin
      useEffect(() => { loadAdminData(); }, []);

      const loadAdminData = async () => {
        setLoading(true);
        try {
          const [usersRes, cfiRes] = await Promise.all([
            sb.from('profiles').select('*').order('created_at', { ascending: false }),
            sb.from('cfi2_results').select('*').order('created_at', { ascending: false }),
          ]);
          // Surface load errors instead of silently showing empty/stale data:
          // a blocked select (e.g. an RLS policy issue) previously failed silently
          // here, making the dashboard look correct while quietly showing nothing.
          if (usersRes.error) { console.error('[ADMIN LOAD ERROR] profiles select failed:', usersRes.error); showMsg('Could not load users: ' + usersRes.error.message, 'error'); }
          if (cfiRes.error)   { console.error('[ADMIN LOAD ERROR] cfi2_results select failed:', cfiRes.error);   showMsg('Could not load CFI results: ' + cfiRes.error.message, 'error'); }
          setUsers(usersRes.data || []);
          setCfiData(cfiRes.data || []);
          setLastLoaded(new Date());
          try {
            const { data: s } = await sb.from('platform_settings').select('value').eq('key','pro_price').maybeSingle();
            if (s?.value) { setProPrice(s.value); setPriceInput(String(s.value/100)); }
          } catch(e) { console.error('[admin load pro_price]', e); }
          try {
            const { data: pk } = await sb.from('platform_settings').select('text_value').eq('key','paystack_public_key').maybeSingle();
            if (pk?.text_value) { setPaystackKeyInput(pk.text_value); }
          } catch(e) { console.error('[admin load paystack key]', e); }
        } catch(e) { showMsg('Error loading data: ' + e.message, 'error'); }
        setLoading(false);
      };

      const togglePro = async (uid, current) => {
        const { error } = await sb.from('profiles').update({ is_pro: !current }).eq('id', uid);
        if (!error) {
          setUsers(u => u.map(x => x.id === uid ? {...x, is_pro: !current} : x));
          showMsg(`Pro status ${!current ? 'granted' : 'revoked'}.`, 'success');
        } else { console.error('[togglePro]', error); showMsg('Could not update Pro status: ' + error.message, 'error'); }
      };

      const deleteUser = async (uid) => {
        if (!window.confirm('Delete this user profile? This cannot be undone.')) return;
        const { error } = await sb.from('profiles').delete().eq('id', uid);
        if (!error) { setUsers(u => u.filter(x => x.id !== uid)); showMsg('User deleted.', 'success'); }
        else { console.error('[deleteUser]', error); showMsg('Could not delete user: ' + error.message, 'error'); }
      };

      const savePrice = async () => {
        const raw = parseFloat(priceInput);
        if (isNaN(raw) || raw < 100) { showMsg('Enter a valid price (minimum ₦100).', 'error'); return; }
        const kobo = Math.round(raw * 100);
        const saved = await setPlatformSetting('pro_price', kobo);
        if (!saved.ok) { showMsg('Could not save Pro price: ' + (saved.error?.message || 'unknown error'), 'error'); return; }
        setProPrice(kobo);
        if (onPriceChange) onPriceChange(kobo);
        setPriceSaved(true);
        setTimeout(() => setPriceSaved(false), 3000);
        showMsg('Pro price saved.', 'success');
      };

      const savePaystackKey = async () => {
        const key = paystackKeyInput.trim();
        if (!key.startsWith('pk_')) { showMsg('Invalid Paystack public key. Must start with pk_', 'error'); return; }
        const saved = await setTextSetting('paystack_public_key', key);
        if (!saved.ok) { showMsg('Could not save Paystack key: ' + (saved.error?.message || 'unknown error'), 'error'); return; }
        setKeySaved(true);
        setTimeout(() => setKeySaved(false), 3000);
        showMsg('Paystack key saved.', 'success');
      };

      const deleteCFIResult = async (id) => {
        const { error } = await sb.from('cfi2_results').delete().eq('id', id);
        if (!error) { setCfiData(d => d.filter(x => x.id !== id)); showMsg('CFI result deleted.', 'success'); }
        else { console.error('[deleteCFIResult]', error); showMsg('Could not delete CFI result: ' + error.message, 'error'); }
      };

      /* ── LOADING ── */
      if (loading && users.length === 0) return (
        React.createElement("div", {className: "nf-admin", style: { paddingTop:80, minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:AC.bg, fontFamily:AC.font }}, React.createElement("div", {style: { textAlign:'center' }}, React.createElement("div", {style: { ...mono, fontSize:16, color:C.cyan, animation:'neuralPulse 2s ease-in-out infinite' }}, '◈'), React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.muted, marginTop:16 }}, 'LOADING ADMIN DATA...')))
      );

      /* ── TABS ── */
      const tabs = [
        { id:'overview',   label:'Overview',    icon:'◈' },
        { id:'users',      label:'Users',        icon:'◱' },
        { id:'cfi',        label:'CFI Results',  icon:'◎' },
        { id:'assessments', label:'All Assessments', icon:'◈' },
        { id:'pro',        label:'Pro Subs',     icon:'★' },
        { id:'organisations', label:'Teams', icon:'⬡' },
        { id:'leads', label:'Leads', icon:'\u2709' },
        { id:'pricing',    label:'Pricing',      icon:'₦' },
      ];

      const proUsers     = users.filter(u => u.is_pro);
      const filteredUsers = users.filter(u => {
        const matchSearch = !userSearch || (u.full_name||'').toLowerCase().includes(userSearch.toLowerCase()) || (u.email||'').toLowerCase().includes(userSearch.toLowerCase());
        const matchPro = proFilter === 'all' || (proFilter === 'pro' ? u.is_pro : !u.is_pro);
        return matchSearch && matchPro;
      });
      // completedCFI excludes in-progress drafts (status:'in_progress') so counts
      // and band distribution only reflect finished, scored assessments.
      // Historical rows saved before the `status` column existed default to
      // 'completed' (see migration notes), so they're included here too.
      // Only 'completed' rows carry scores. Every row in cfi2_results is CFI-2.0, so scored aggregates
      // can never mix instruments. Old CFI-1.0 data stays in the old table and is never read here.
      const completedCFI     = cfiData.filter(r => r.status === 'completed');
      const uniqueCFIUserIds = new Set(completedCFI.map(r => r.user_id).filter(Boolean));
      // NeuralFusion 100 = count of unique authenticated users with at least one
      // completed CFI assessment, capped for display at the campaign target.
      // Computed dynamically from cfi2_results every load, never hard-coded.
      const nf100Count = uniqueCFIUserIds.size;
      const cfiRowScores = (r) => ({ A: r.analytical, I: r.intuitive, S: r.associative, R: r.reflective, C: r.coordination });
      const cfiRowFlagged = (r) => !!(r.flags && (r.flags.possible_yes_saying || r.flags.straight_lining));
      const cfiScored = completedCFI.filter(r => CFI_SCALE_ORDER.every(s => Number.isInteger(cfiRowScores(r)[s])));
      const flaggedCFI = cfiScored.filter(cfiRowFlagged);
      const consentedCFI = cfiScored.filter(r => r.consent_research);
      const filteredCFI = completedCFI.filter(r => cfiFilter === 'all' || (cfiFilter === 'flagged' && cfiRowFlagged(r)) || (cfiFilter === 'research' && r.consent_research));
      const msgColor = actionType === 'success' ? AC.success : actionType === 'error' ? AC.error : AC.goldDark;

      // ── Scale averages and retest change (CFI-2.0, raw 0-100 scores, no bands or norms). F = derived Fragmentation. ──
      // Participants with several assessments count once each: change = latest minus first, per scale.
      const avgByScale = {};
      CFI_SCALE_ORDER.forEach(s => { avgByScale[s] = cfiScored.length ? Math.round(cfiScored.reduce((a, r) => a + cfiRowScores(r)[s], 0) / cfiScored.length * 10) / 10 : null; });
      const byUser = {};
      cfiScored.forEach(r => { (byUser[r.user_id] = byUser[r.user_id] || []).push(r); });
      const retestedUserIds = Object.keys(byUser).filter(uid => byUser[uid].length > 1);
      const avgChangeByScale = {};
      CFI_SCALE_ORDER.forEach(s => {
        let sum = 0;
        retestedUserIds.forEach(uid => { const rows = [...byUser[uid]].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)); sum += cfiRowScores(rows[rows.length - 1])[s] - cfiRowScores(rows[0])[s]; });
        avgChangeByScale[s] = retestedUserIds.length ? Math.round(sum / retestedUserIds.length * 10) / 10 : null;
      });
      const fragRows = cfiScored.map(r => cfiFragmentation(cfiRowScores(r)));
      avgByScale.F = fragRows.length ? Math.round(fragRows.reduce((a, b) => a + b, 0) / fragRows.length * 10) / 10 : null;
      { let sum = 0; retestedUserIds.forEach(uid => { const rows = [...byUser[uid]].sort((a, b) => new Date(a.created_at) - new Date(b.created_at)); sum += cfiFragmentation(cfiRowScores(rows[rows.length - 1])) - cfiFragmentation(cfiRowScores(rows[0])); }); avgChangeByScale.F = retestedUserIds.length ? Math.round(sum / retestedUserIds.length * 10) / 10 : null; }
      const fmtChange = (v) => v == null ? '-' : (v > 0 ? '+' : '') + v;

      return (
        React.createElement("div", {className: "nf-admin", style: { paddingTop:80, paddingBottom:60, minHeight:'100vh', background:AC.bg, color:AC.text, fontFamily:AC.font }}, React.createElement("div", {style: { maxWidth:1280, margin:'0 auto', padding:'32px 24px' }}, React.createElement("div", {style: { display:'flex', alignItems:'flex-start', justifyContent:'space-between', flexWrap:'wrap', gap:16, marginBottom:32 }}, React.createElement("div", null, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.cyan, marginBottom:8 }}, 'ADMIN PORTAL · NEURALFUSION'), React.createElement("div", {style: { ...syne, fontSize:30, fontWeight:800, color:C.text, marginBottom:6, overflowWrap:'break-word', minWidth:0}}, 'Control Dashboard'), React.createElement("div", {style: { fontSize:15, color:C.muted }}, 'Signed in as', React.createElement("span", {style: { color:C.cyan }}, user?.email))), React.createElement("div", {style: { display:'flex', gap:10, alignItems:'center' }}, actionMsg && (
                  React.createElement("div", {style: { padding:'8px 16px', background:(actionType==='error'?AC.errorTint:actionType==='success'?AC.successTint:AC.goldTint), border:`2px solid ${actionType==='error'?AC.error:actionType==='success'?AC.success:AC.goldDark}`, borderRadius:8, ...mono, fontSize:13, color:msgColor }}, actionMsg)
                ), React.createElement("button", {className: "btn-outline", style: { fontSize:13 }, onClick: loadAdminData}, '↺ Refresh'), React.createElement("button", {className: "btn-ghost", style: { fontSize:13 }, onClick: () => setView('home')}, '← Exit Admin'))), React.createElement("div", {style: { display:'flex', gap:4, marginBottom:32, background:C.deep, padding:4, borderRadius:12, flexWrap:'wrap', border:`1px solid ${AC.border}` }}, tabs.map(t => (
                React.createElement("button", {key: t.id, onClick: () => setTab(t.id), style: {
                  flex:'1 1 auto', padding:'12px 16px', minHeight:48, fontWeight:700,
                  background: tab===t.id ? C.surface : 'transparent',
                  border: tab===t.id ? `1px solid ${C.borderBright}` : '1px solid transparent',
                  color: tab===t.id ? C.cyan : C.muted,
                  ...mono, fontSize:12, letterSpacing:'0.04em', cursor:'pointer', borderRadius:8,
                  display:'flex', alignItems:'center', justifyContent:'center', gap:6,
                  transition:'all 0.2s',
                }}, React.createElement("span", null, t.icon), React.createElement("span", null, t.label.toUpperCase()))
              ))), loading && (
              React.createElement("div", {style: { textAlign:'center', padding:'60px', color:C.muted }}, React.createElement("div", {style: { ...mono, fontSize:18, color:C.cyan, animation:'neuralPulse 2s ease-in-out infinite' }}, '◈'), React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', marginTop:16 }}, 'LOADING DATA...'))
            ), !loading && (
              React.createElement(React.Fragment, null, tab === 'overview' && (
                  React.createElement("div", {style: { display:'flex', justifyContent:'flex-end', alignItems:'center', gap:10, marginBottom:12 }},
                    React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.dim }},
                      lastLoaded ? `Last refreshed ${lastLoaded.toLocaleTimeString()}` : ''
                    ),
                    React.createElement("button", {className:"btn-outline", style:{ fontSize:13, padding:'6px 12px' }, onClick: loadAdminData}, '↺ Refresh')
                  ),
                  React.createElement("div", {className: "card bento-shimmer", style: { padding:'24px 28px', marginBottom:20, borderColor:'#E8B931' }}, React.createElement("div", {style: { display:'flex', justifyContent:'space-between', alignItems:'center', flexWrap:'wrap', gap:12 }}, React.createElement("div", null, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:8 }}, 'NEURALFUSION 100 · unique authenticated participants'), React.createElement("div", {style: { ...syne, fontSize:32, fontWeight:800, color:AC.goldDark }}, nf100Count, ' / 100')), React.createElement("div", {style: { textAlign:'right' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.muted, marginBottom:4 }}, 'Completed assessments'), React.createElement("div", {style: { ...syne, fontSize:16, fontWeight:700, color:C.text }}, completedCFI.length), React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.muted, marginTop:8, marginBottom:4 }}, 'Total attempts (incl. drafts)'), React.createElement("div", {style: { ...syne, fontSize:16, fontWeight:700, color:C.muted }}, cfiData.length)))), React.createElement("div", null, React.createElement("div", {style: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(180px,100%),1fr))', gap:16, marginBottom:32 }}, [
                        { label:'Total users',       value:users.length,         color:AC.goldDark, icon:'◱' },
                        { label:'PRO subscribers',   value:proUsers.length,       color:AC.goldDark, icon:'★' },
                        { label:'Unique CFI participants', value:uniqueCFIUserIds.size, color:AC.goldDark, icon:'◈' },
                        { label:'Completed CFI assessments', value:completedCFI.length, color:AC.success, icon:'◇' },
                        { label:'FREE users',        value:users.filter(u=>!u.is_pro).length, color:AC.muted, icon:'◰' },
                      ].map((s,i) => (
                        React.createElement("div", {key: i, className: "card bento-shimmer", style: { padding:'24px 20px' }}, React.createElement("div", {style: { display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:AC.muted }}, s.label), React.createElement("div", {style: { ...mono, fontSize:16, color:s.color }}, s.icon)), React.createElement("div", {style: { ...syne, fontSize:16, fontWeight:800, color:s.color, lineHeight:1.2, letterSpacing:'-0.02em', overflowWrap:'break-word', minWidth:0}}, s.value))
                      ))), React.createElement("div", {style: { display:'grid', gridTemplateColumns:'repeat(auto-fit, minmax(min(320px,100%),1fr))', gap:24, marginBottom:24 }}, React.createElement("div", {className: "card", style: { padding:'28px' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.cyan, marginBottom:20 }}, 'Average score by scale · CFI-2.0'), CFI_SCALE_ORDER.concat(['F']).map(s => React.createElement("div", {key: s, style: { marginBottom:16 }}, React.createElement("div", {style: { display:'flex', justifyContent:'space-between', marginBottom:6 }}, React.createElement("div", {style: { fontSize:14, color:C.muted }}, s === 'F' ? 'Fragmentation (derived)' : CFI_MODES[s].name), React.createElement("div", {style: { ...mono, fontSize:13, color:AC.goldDark }}, avgByScale[s] ?? '-')), React.createElement("div", {style: { height:10, background:AC.surfaceAlt, border:`1px solid ${AC.border}`, borderRadius:6, overflow:'hidden' }}, React.createElement("div", {style: { width:`${avgByScale[s] || 0}%`, height:'100%', background:AC.goldDark, borderRadius:6, transition:'width 0.8s ease' }})))), cfiScored.length === 0 && React.createElement("div", {style: { color:C.dim, fontSize:15 }}, 'No CFI-2.0 data yet.'), React.createElement("div", {style: { marginTop:12, ...mono, fontSize:13, color:C.dim }}, 'Average of 0-100 scale scores across ', cfiScored.length, ' completed assessment(s). Fragmentation is derived from Coordination and mode imbalance. Raw scores only: no bands and no norms yet.')), React.createElement("div", {className: "card", style: { padding:'28px' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.cyan, marginBottom:20 }}, 'Retests and response quality · CFI-2.0'), [
                          { label:'Participants with multiple assessments', value: retestedUserIds.length },
                          { label:'Average Coordination change, first to latest', value: fmtChange(avgChangeByScale.C) },
                          { label:'Average Fragmentation change (down = more integrated)', value: fmtChange(avgChangeByScale.F) },
                          { label:'Average Analytical change', value: fmtChange(avgChangeByScale.A) },
                          { label:'Average Intuitive change', value: fmtChange(avgChangeByScale.I) },
                          { label:'Average Associative change', value: fmtChange(avgChangeByScale.S) },
                          { label:'Average Reflective change', value: fmtChange(avgChangeByScale.R) },
                          { label:'Possible yes-saying or identical answers', value: flaggedCFI.length, color:AC.goldDark },
                          { label:'Agreed to research use', value: consentedCFI.length },
                        ].map((s,i) => (
                          React.createElement("div", {key: i, style: { display:'flex', justifyContent:'space-between', padding:'6px 0', borderBottom: i<7?`1px solid ${C.border}`:'none' }}, React.createElement("div", {style: { fontSize:14, color:C.muted }}, s.label), React.createElement("div", {style: { ...mono, fontSize:14, color: s.color || C.text }}, s.value))
                        ))), React.createElement("div", {className: "card", style: { padding:'28px' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.cyan, marginBottom:20 }}, 'Recent signups'), users.slice(0,8).map((u,i) => (
                          React.createElement("div", {key: u.id, style: { display:'flex', alignItems:'center', gap:12, padding:'10px 0', borderBottom:`1px solid ${C.border}` }}, React.createElement("div", {style: {
                              width:32, height:32, borderRadius:'50%',
                              background:AC.goldTint,
                              border:`1px solid ${C.border}`,
                              display:'flex', alignItems:'center', justifyContent:'center',
                              ...mono, fontSize:13, color:C.cyan, flexShrink:0,
                            }}, (u.full_name||u.email||'?')[0].toUpperCase()), React.createElement("div", {style: { flex:1, minWidth:0 }}, React.createElement("div", {style: { fontSize:15, color:C.text, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}, u.full_name || 'Unnamed'), React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted, letterSpacing:'0.04em' }}, u.email || u.id?.slice(0,12))), u.is_pro && React.createElement("div", {style: { ...mono, fontSize:12, color:AC.goldDark, background:'#EEF2FF', border:'1px solid #E8B931', padding:'4px 10px', borderRadius:100 }}, 'Pro'))
                        )), users.length === 0 && React.createElement("div", {style: { color:C.dim, fontSize:15 }}, 'No users yet.')), React.createElement("div", {className: "card", style: { padding:'28px' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.cyan, marginBottom:20 }}, 'Quick actions'), React.createElement("div", {style: { display:'flex', flexDirection:'column', gap:10 }}, [
                            { label:'Manage Users', desc:'Grant or revoke Pro', tab:'users', icon:'◱' },
                            { label:'View CFI Results', desc:'Filter and delete assessments', tab:'cfi', icon:'◎' },
                            { label:'Teams', desc:'Seats, on/off and report threshold', tab:'organisations', icon:'⬡' },
                            { label:'Edit Pricing', desc:'Pro price and Paystack key', tab:'pricing', icon:'₦' },
                          ].map((a,i) => (
                            React.createElement("button", {key: i, onClick: () => setTab(a.tab), style: {
                              display:'flex', alignItems:'center', gap:12,
                              padding:'12px 14px', background:C.deep,
                              border:`1px solid ${C.border}`, borderRadius:8,
                              cursor:'pointer', textAlign:'left', transition:'border-color 0.2s',
                            }, onMouseEnter: e => e.currentTarget.style.borderColor=C.borderBright, onMouseLeave: e => e.currentTarget.style.borderColor=C.border}, React.createElement("span", {style: { ...mono, fontSize:16, color:C.cyan }}, a.icon), React.createElement("div", null, React.createElement("div", {style: { fontSize:15, color:C.text, fontWeight:500 }}, a.label), React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted, letterSpacing:'0.04em' }}, a.desc)))
                          )))), React.createElement("div", {className: "card", style: { padding:'28px', borderColor:'#E8B931' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.cyan, marginBottom:20 }}, 'Revenue snapshot'), [
                          { label:'Pro Price', value:`₦${(proPrice/100).toLocaleString()}`, color:C.cyan },
                          { label:'Est. Pro Revenue', value:`₦${((proUsers.length * proPrice)/100).toLocaleString()}`, color:AC.goldDark },
                          { label:'Pro Conversion', value:`${users.length ? Math.round(proUsers.length/users.length*100) : 0}%`, color:AC.goldDark },
                        ].map((r,i) => (
                          React.createElement("div", {key: i, style: { display:'flex', justifyContent:'space-between', padding:'10px 0', borderBottom:`1px solid ${C.border}` }}, React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted, letterSpacing:'0.04em' }}, r.label.toUpperCase()), React.createElement("div", {style: { ...syne, fontSize:16, fontWeight:700, color:r.color, overflowWrap:'break-word', minWidth:0}}, r.value))
                        )), React.createElement("button", {className: "btn-outline", style: { fontSize:13, marginTop:16 }, onClick: () => setTab('pricing')}, 'Edit Pricing →'))))
                ), tab === 'users' && (
                  React.createElement("div", null, React.createElement("div", {style: { display:'flex', gap:12, marginBottom:20, flexWrap:'wrap', alignItems:'center' }}, React.createElement("input", {value: userSearch, onChange: e => setUserSearch(e.target.value), placeholder: "Search by name or email...", style: { flex:1, minWidth:200, fontSize:15 }}), React.createElement("div", {style: { display:'flex', gap:4, background:C.deep, padding:4, borderRadius:8 }}, ['all','pro','free'].map(f => (
                          React.createElement("button", {key: f, onClick: () => setProFilter(f), style: {
                            padding:'8px 14px', background:proFilter===f?C.surface:'transparent',
                            border:proFilter===f?`1px solid ${C.borderBright}`:'1px solid transparent',
                            color:proFilter===f?C.cyan:C.muted,
                            ...mono, fontSize:12, letterSpacing:'0.04em', cursor:'pointer', borderRadius:8,
                          }}, f)
                        ))), React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted, letterSpacing:'0.04em' }}, filteredUsers.length, 'USERS')), React.createElement("div", {className: "card", style: { overflow:'hidden' }}, React.createElement("div", {style: { display:'grid', gridTemplateColumns:'1fr 1.5fr 80px 110px 200px', gap:12, padding:'14px 20px', borderBottom:`1px solid ${C.border}`, background:C.deep }}, ['NAME','EMAIL','Pro','JOINED','ACTIONS'].map(h => (
                          React.createElement("div", {key: h, style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.muted }}, h)
                        ))), React.createElement("div", {style: { maxHeight:560, overflowY:'auto' }}, filteredUsers.length === 0 && (
                          React.createElement("div", {style: { padding:'40px', textAlign:'center', color:C.dim, fontSize:15 }}, 'No users match filter.')
                        ), filteredUsers.map((u,i) => (
                          React.createElement("div", {key: u.id, style: {
                            display:'grid', gridTemplateColumns:'1fr 1.5fr 80px 110px 200px', gap:12,
                            padding:'12px 20px', borderBottom:`1px solid ${C.border}`,
                            transition:'background 0.15s',
                          }, onMouseEnter: e => e.currentTarget.style.background=C.deep, onMouseLeave: e => e.currentTarget.style.background='transparent'}, React.createElement("div", {style: { fontSize:14, color:C.text, fontWeight:500, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}, u.full_name || 'N/A'), React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}, u.email || u.id?.slice(0,16)+'...'), React.createElement("div", null, u.is_pro
                                ? React.createElement("span", {style: { ...mono, fontSize:12, color:AC.goldDark, background:'#EEF2FF', border:'1px solid #E8B931', padding:'4px 10px', borderRadius:100 }}, 'Pro')
                                : React.createElement("span", {style: { ...mono, fontSize:12, color:C.dim, background:C.deep, border:`1px solid ${C.border}`, padding:'4px 10px', borderRadius:100 }}, '--')
                              ), React.createElement("div", {style: { ...mono, fontSize:12, color:C.dim }}, u.created_at ? new Date(u.created_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit'}) : '--'), React.createElement("div", {style: { display:'flex', gap:6, flexWrap:'wrap' }}, React.createElement("button", {onClick: () => togglePro(u.id, u.is_pro), style: {
                                ...mono, fontSize:12, padding:'8px 12px', borderRadius:8, cursor:'pointer',
                                background: u.is_pro ? '#FEF2F2' : '#EEF2FF',
                                border: u.is_pro ? '1px solid #FCA5A5' : '1px solid #E8B931',
                                color: u.is_pro ? AC.error : AC.goldDark,
                              }}, u.is_pro ? 'Revoke Pro' : 'Pro +'), React.createElement("button", {onClick: () => deleteUser(u.id), style: {
                                ...mono, fontSize:12, padding:'8px 12px', borderRadius:8, cursor:'pointer',
                                background:'#FEF2F2', border:'1px solid #FCA5A5', color:AC.error,
                              }}, '✕')))
                        )))))
                ), tab === 'cfi' && (
                  React.createElement("div", null, React.createElement("div", {style: { display:'flex', gap:12, marginBottom:20, flexWrap:'wrap', alignItems:'center' }}, React.createElement("div", {style: { display:'flex', gap:4, background:C.deep, padding:4, borderRadius:8, flexWrap:'wrap' }}, ['all','flagged','research'].map(f => (
                          React.createElement("button", {key: f, onClick: () => setCfiFilter(f), style: {
                            padding:'7px 12px', background:cfiFilter===f?C.surface:'transparent',
                            border:cfiFilter===f?`1px solid ${C.borderBright}`:'1px solid transparent',
                            color:cfiFilter===f?C.cyan:C.muted,
                            ...mono, fontSize:12, letterSpacing:'0.04em', cursor:'pointer', borderRadius:8,
                          }}, f === 'all' ? 'ALL' : f === 'flagged' ? 'FLAGGED' : 'RESEARCH OK')
                        ))), React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted, letterSpacing:'0.04em' }}, filteredCFI.length, 'RESULTS')), React.createElement("div", {className: "card", style: { overflow:'hidden' }}, React.createElement("div", {style: { display:'grid', gridTemplateColumns:'1.4fr 300px 90px 110px 120px 110px', gap:12, padding:'14px 20px', borderBottom:`1px solid ${C.border}`, background:C.deep }}, ['USER ID','SCORES (A I S R C · FRAG)','FLAGS','RESEARCH','DATE','ACTION'].map(h => (
                          React.createElement("div", {key: h, style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.muted }}, h)
                        ))), React.createElement("div", {style: { maxHeight:520, overflowY:'auto' }}, filteredCFI.length === 0 && (
                          React.createElement("div", {style: { padding:'40px', textAlign:'center', color:C.dim, fontSize:15 }}, 'No CFI results', cfiFilter !== 'all' ? ' for this filter' : '', '.')
                        ), filteredCFI.map((r,i) => {
                          const rs = cfiRowScores(r); const flagged = cfiRowFlagged(r);
                          return (
                            React.createElement("div", {key: r.id, style: {
                              display:'grid', gridTemplateColumns:'1.4fr 300px 90px 110px 120px 110px', gap:12,
                              padding:'14px 20px', borderBottom:`1px solid ${C.border}`,
                              transition:'background 0.15s',
                            }, onMouseEnter: e => e.currentTarget.style.background=C.deep, onMouseLeave: e => e.currentTarget.style.background='transparent'}, React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}, r.user_id?.slice(0,18), '...'), React.createElement("div", {style: { ...mono, fontSize:12, color:C.text, minWidth:0, overflowWrap:'break-word' }}, CFI_SCALE_ORDER.map(s => s + ' ' + (rs[s] ?? '-')).join('   ') + '   F ' + (CFI_SCALE_ORDER.every(s => Number.isInteger(rs[s])) ? cfiFragmentation(rs) : '-')), React.createElement("div", null, React.createElement("span", {style: { ...mono, fontSize:12, color: flagged ? AC.error : C.dim }}, flagged ? 'check' : 'ok')), React.createElement("div", {style: { fontSize:14, color:C.muted }}, r.consent_research ? 'Yes' : 'No'), React.createElement("div", {style: { ...mono, fontSize:12, color:C.dim }}, r.created_at ? new Date(r.created_at).toLocaleDateString('en-GB',{day:'2-digit',month:'short',year:'2-digit'}) : '--'), React.createElement("div", null, React.createElement("button", {onClick: () => deleteCFIResult(r.id), style: {
                                  ...mono, fontSize:12, padding:'8px 12px', cursor:'pointer',
                                  background:'#FEF2F2', border:'1px solid #FCA5A5',
                                  color:AC.error, borderRadius:8,
                                }}, 'Delete')))
                          );
                        }))))
                ), tab === 'assessments' && React.createElement(AdminAssessmentsPanel, null), tab === 'pro' && (
                  React.createElement("div", null, React.createElement("div", {style: { display:'flex', gap:16, marginBottom:24, flexWrap:'wrap' }}, React.createElement("div", {className: "card", style: { padding:'24px 28px', flex:'none' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:AC.muted, marginBottom:10 }}, 'PRO subscribers'), React.createElement("div", {style: { ...syne, fontSize:40, fontWeight:800, color:AC.goldDark, overflowWrap:'break-word', minWidth:0}}, proUsers.length)), React.createElement("div", {className: "card", style: { padding:'24px 28px', flex:'none' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:AC.muted, marginBottom:10 }}, 'Conversion rate'), React.createElement("div", {style: { ...syne, fontSize:40, fontWeight:800, color:C.cyan, overflowWrap:'break-word', minWidth:0}}, users.length ? Math.round(proUsers.length/users.length*100) : 0, '%')), React.createElement("div", {className: "card", style: { padding:'24px 28px', flex:'none' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:AC.muted, marginBottom:10 }}, 'EST. REVENUE'), React.createElement("div", {style: { ...syne, fontSize:40, fontWeight:800, color:AC.success, overflowWrap:'break-word', minWidth:0}}, `₦${((proUsers.length * proPrice / 100)).toLocaleString()}`))), React.createElement("div", {className: "card", style: { overflow:'hidden' }}, React.createElement("div", {style: { display:'grid', gridTemplateColumns:'1fr 1.5fr 100px 120px', gap:16, padding:'14px 20px', borderBottom:`1px solid ${C.border}`, background:C.deep }}, ['NAME','EMAIL','STATUS','ACTION'].map(h => (
                          React.createElement("div", {key: h, style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.muted }}, h)
                        ))), React.createElement("div", {style: { maxHeight:480, overflowY:'auto' }}, proUsers.length === 0 && (
                          React.createElement("div", {style: { padding:'40px', textAlign:'center', color:C.dim, fontSize:15 }}, 'No Pro subscribers yet.')
                        ), proUsers.map((u,i) => (
                          React.createElement("div", {key: u.id, style: {
                            display:'grid', gridTemplateColumns:'1fr 1.5fr 100px 120px', gap:16,
                            padding:'14px 20px', borderBottom:`1px solid ${C.border}`,
                            transition:'background 0.15s',
                          }, onMouseEnter: e => e.currentTarget.style.background=C.deep, onMouseLeave: e => e.currentTarget.style.background='transparent'}, React.createElement("div", {style: { fontSize:15, color:C.text, fontWeight:500 }}, u.full_name || 'N/A'), React.createElement("div", {style: { ...mono, fontSize:13, color:C.muted, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}, u.email || u.id?.slice(0,16)), React.createElement("div", null, React.createElement("span", {style: { ...mono, fontSize:12, color:AC.goldDark, background:'#EEF2FF', border:'1px solid #E8B931', padding:'4px 10px', borderRadius:100 }}, 'Active PRO')), React.createElement("div", null, React.createElement("button", {onClick: () => togglePro(u.id, true), style: {
                                ...mono, fontSize:12, padding:'8px 14px', cursor:'pointer',
                                background:'#FEF2F2', border:'1px solid #FCA5A5',
                                color:AC.error, borderRadius:8,
                              }}, 'Revoke')))
                        )))))
                ), tab === 'organisations' && (
                  React.createElement(window.NF_ORG.AdminTeamsPanel, {onChanged: loadAdminData})
                ), tab === 'leads' && (
                  React.createElement(window.NF_LEADS.AdminLeadsPanel, null)
                ), tab === 'pricing' && (
                  React.createElement("div", {style: { display:'grid', gridTemplateColumns:'repeat(auto-fit,minmax(min(400px,100%),1fr))', gap:20 }}, React.createElement("div", {className: "card", style: { padding:'40px', position:'relative', overflow:'hidden', borderColor:'#E8B931' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.cyan, marginBottom:16 }}, 'PRO plan pricing'), React.createElement("div", {style: { ...syne, fontSize:18, fontWeight:800, color:C.text, marginBottom:8, overflowWrap:'break-word', minWidth:0}}, 'Edit Pro Price'), React.createElement("div", {style: { fontSize:15, color:C.muted, marginBottom:28, lineHeight:1.7 }}, 'Updates the price shown on the platform and passed to Paystack for payment processing.'), React.createElement("div", {style: { marginBottom:20 }}, React.createElement("div", {style: { ...mono, fontSize:12, letterSpacing:'0.04em', color:C.muted, marginBottom:8 }}, 'CURRENT PRICE (NAIRA)'), React.createElement("div", {style: { ...syne, fontSize:16, fontWeight:800, color:C.cyan, lineHeight:1.2, marginBottom:4, overflowWrap:'break-word', minWidth:0}}, `₦${(proPrice/100).toLocaleString()}`), React.createElement("div", {style: { ...mono, fontSize:12, color:C.muted }}, '=', proPrice.toLocaleString(), 'kobo')), React.createElement("div", {style: { marginBottom:20 }}, React.createElement("div", {style: { ...mono, fontSize:12, letterSpacing:'0.04em', color:C.muted, marginBottom:8 }}, 'NEW PRICE (₦)'), React.createElement("div", {style: { display:'flex', gap:12, alignItems:'center' }}, React.createElement("div", {style: { position:'relative', flex:1 }}, React.createElement("div", {style: { position:'absolute', left:16, top:'50%', transform:'translateY(-50%)', ...syne, fontSize:16, fontWeight:700, color:C.muted, overflowWrap:'break-word', minWidth:0}}, '₦'), React.createElement("input", {type: "number", value: priceInput, onChange: e => setPriceInput(e.target.value), style: { paddingLeft:36, fontSize:16, ...syne, fontWeight:700, overflowWrap:'break-word', minWidth:0}, min: "100", step: "100"})), React.createElement("button", {className: "btn-primary", onClick: savePrice, style: { whiteSpace:'nowrap' }}, priceSaved ? '✓ Saved!' : 'Save Price'))), React.createElement("div", {style: { padding:'20px', background:C.deep, borderRadius:8, border:`1px solid ${C.border}` }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:C.muted, marginBottom:8 }}, 'Paystack integration'), React.createElement("div", {style: { fontSize:15, color:C.muted, lineHeight:1.7 }}, 'Live key:', React.createElement("span", {style: { color:C.cyan, fontFamily:'monospace' }}, 'loaded from platform_settings at runtime'), React.createElement("br", null), 'Currency: NGN · Gateway: Paystack inline · Verified server-side'))), React.createElement("div", {className: "card", style: { padding:'40px', position:'relative', overflow:'hidden', borderColor:'#E8B931', gridColumn:'1 / -1' }}, React.createElement("div", {style: { ...mono, fontSize:13, letterSpacing:'0.04em', color:AC.goldDark, marginBottom:16 }}, 'Payment gateway'), React.createElement("div", {style: { ...syne, fontSize:18, fontWeight:800, color:C.text, marginBottom:8, overflowWrap:'break-word', minWidth:0}}, 'Paystack Public Key'), React.createElement("div", {style: { fontSize:15, color:C.muted, marginBottom:28, lineHeight:1.7 }}, 'Your Paystack public key (pk_live_... or pk_test_...). Stored in platform_settings and loaded at runtime, so no redeploy is needed.'), React.createElement("div", {style: { display:'flex', gap:12, alignItems:'center' }}, React.createElement("input", {type: "text", value: paystackKeyInput, onChange: e => setPaystackKeyInput(e.target.value), placeholder: 'pk_live_...', style: { flex:1, fontSize:15, fontFamily:'monospace', letterSpacing:'0.02em', overflowWrap:'break-word', minWidth:0 }}), React.createElement("button", {className: "btn-primary", onClick: savePaystackKey, style: { whiteSpace:'nowrap' }}, keySaved ? '✓ Saved!' : 'Save Key')), paystackKeyInput && React.createElement("div", {style: { marginTop:16, padding:'12px 16px', background:C.deep, borderRadius:8, border:`1px solid ${C.border}`, ...mono, fontSize:13, color:C.muted }}, 'Active: ', React.createElement("span", {style: { color:AC.goldDark }}, paystackKeyInput.slice(0,12), '...', paystackKeyInput.slice(-6)))))
                                ))
            )))
      );
    }

    // ═══════════════════════════════════════════════════════════════════
    //  TEAM TRAINING PROGRAMME (the five lessons a team works through)
    //  One system: this is rendered inside the team dashboard (ProgrammePanel).
    // ═══════════════════════════════════════════════════════════════════


    // Design tokens for the training programme. Mirrors the CFI assessment palette.
    const TEAM_THEME = {
      bg: '#FFFFFF', surface: '#FFFFFF', surfaceAlt: '#F9FAFB',
      text: '#111827', muted: '#4B5563', border: '#D1D5DB',
      gold: '#E8B931', goldDark: '#0A2A6B', goldTint: '#FFF6DB',
      focus: '#0A2A6B',
      error: '#B91C1C', errorTint: '#FEF2F2', success: '#166534',
      font: "'Atkinson Hyperlegible', 'Inter', -apple-system, sans-serif",
    };
    const TT = TEAM_THEME;

    const TEAM_LESSONS = [
      { num:1, week:2, title:'Foundation of Integrated Thinking', skill:'Cognitive Mode Awareness', level:'Beginner', duration:90,
        framing:'Lesson One creates the cognitive baseline from which everything else builds. Your job is not to convince participants NeuralFusion works; give them their first conscious experience of a NeuralFusion cycle and let the experience do the convincing. By the end, every participant should have completed the Core Loop at least once with a real problem.',
        plan:[
          {t:'0–10 min',act:'Welcome & Programme Context',detail:'Explain 7-week structure, what the CFI measures, and what participants will be able to do by Week 5. Do NOT reveal CFI pre-scores.'},
          {t:'10–20 min',act:'Read Lesson One aloud',detail:'Cover: What is NeuralFusion, the Problem it Solves, the Four Modes, the Core Loop. Speak slowly and clearly.'},
          {t:'20–30 min',act:'Pair Discussion',detail:'"Which way of thinking do you default to most? When does that cause problems?" (8 min pairs + 2 min group feedback).'},
          {t:'30–55 min',act:'Guided Practice (Group Format)',detail:'Walk the whole team through the First Guided Practice simultaneously. 25 minutes.'},
          {t:'55–70 min',act:'Group Debrief',detail:'Use the debrief prompts. Capture key responses on the whiteboard.'},
          {t:'70–80 min',act:'Key Insight Delivery',detail:'Read the Key Insight of Lesson One. Ask each participant to write it in their own words.'},
          {t:'80–90 min',act:'Assignment Brief',detail:'Issue the 24-hour assignment. Set expectation for Lesson Two.'},
        ],
        practice:["'Sit comfortably, feet flat, pen in hand. We are going to run NeuralFusion together for the first time.'","'Think of a simple challenge you are currently facing at work, in your studies, or in a decision. Write it in one sentence. You have 90 seconds.'","'Now write only the FACTS about this challenge. No opinions, no feelings; only what is provably true.' [Pause 2 min]","'Put your pen down. Close your eyes for 30 seconds. What does your gut tell you about this situation?' [After 30 sec] 'Open your eyes and write that down in one sentence.'","'Write three ideas or connections this situation brings to mind, even unusual or unrelated ones.' [Pause 2 min]","'Finally, what does this challenge mean for you? What lesson is it offering? Write one sentence.' [Pause 2 min]","'Look at your page. You have just completed one NeuralFusion cycle. You activated all four modes in sequence. Notice how your relationship with the challenge has shifted.'"],
        debrief:['What was the most uncomfortable mode to enter? Why?','Which mode felt most natural to you? What does that tell you about your default?','Did the challenge feel different after completing the cycle? How?','What surprised you about the exercise?','Where in your daily work do you skip one of these modes entirely?'],
        watchpoints:["Participants who say they 'don't have gut feelings'; redirect: gut feeling is any immediate non-analytical response. It does not have to feel dramatic.","Those who overthink the Associative mode step; reassure them: unusual connections are the point.","Participants writing nothing during Reflective mode are stuck in Analysis. Prompt: 'What is one word that describes what this experience means for you?'","If someone shares something very personal, acknowledge briefly and redirect to cognitive mechanics: 'That is exactly what Lesson Four addresses.'"],
        assignment:'24-hour assignment: Observe which way of thinking you default to in at least three situations today. Record the situation, the mode, and what happened as a result.',
        keyInsight:'Cognitive clarity is not an absence of complexity; it is the ability to move through complexity using all four modes in sequence.',
      },
      { num:2, week:2, title:'Mode Activation & Mental Control', skill:'Deliberate Mode Switching', level:'Beginner–Intermediate', duration:90,
        framing:"Lesson Two moves from awareness to control. The key shift is: from 'I notice what mode I am in' to 'I choose what mode I enter.' Many participants will arrive with the 24-hour assignment incomplete; that is acceptable. Any observation is usable in today's session.",
        plan:[
          {t:'0–10 min',act:'Assignment Review',detail:'Ask 3–4 participants to share one observation from the 24-hour assignment. Record the dominant modes identified on the whiteboard.'},
          {t:'10–20 min',act:'Read Lesson Two content',detail:'Core Truth of Mental Control, the Four Modes revisited with risks, Mode Activation Signals. Emphasise: "Questions are switches."'},
          {t:'20–40 min',act:'The Switching Drill: Group Format',detail:'Run the full 7-minute drill as a group, led by the team lead, then repeat once independently.'},
          {t:'40–55 min',act:'Pair Exercise: Emergency Reset Practice',detail:'Each pair walks through a recalled stressful moment and applies the Emergency Reset protocol together.'},
          {t:'55–70 min',act:'Group Debrief',detail:'Use prompts below.'},
          {t:'70–80 min',act:'Key Insight Delivery',detail:"Ask participants: 'What does mental freedom mean to you now, vs what it meant before this lesson?'"},
          {t:'80–90 min',act:'Assignment Brief',detail:'48-hour assignment. Explain that Lesson Three requires participants to arrive with at least one real decision they are currently facing.'},
        ],
        practice:["'Sit upright. We are going to move through all four ways of thinking in sequence. I will time each one. Your topic is your day so far: what has happened since you woke up.'","ANALYTICAL: 60 sec: 'Facts only. What happened today? No feelings, no interpretations.' [60 sec silence] 'Stop.'","INTUITIVE: 60 sec: 'Gut only. What does today feel like overall? One word or one sentence.' [60 sec] 'Stop.'","ASSOCIATIVE: 60 sec: 'Connections. What does today remind you of? What ideas or images come to mind?' [60 sec] 'Stop.'","REFLECTIVE: 60 sec: 'Meaning. What is today teaching you?' [60 sec] 'Stop.'","'Notice what that felt like. Each mode has a different mental texture. Now repeat the drill silently and independently. Same topic. 7 minutes total.'","After the independent drill, ask: 'Was the second time faster? Did any mode feel different the second time?'"],
        debrief:['Which mode is hardest for you to enter deliberately? Which is hardest to exit?','What happened in your body when you shifted from Analytical to Intuitive?','Can you identify one situation this week where the Emergency Reset would have helped?','What is the difference between "thinking" and "reacting" now that you have experienced it?','Where in your professional role do you need the most mode control?'],
        watchpoints:['Participants from highly analytical environments (engineering, finance, law) may resist the Intuitive step. Let the discomfort stand as data; it is a sign you may rely on one way of thinking (Coordination on the CFI).','If group energy drops during the independent drill, that is not failure; it is concentration. Silence is productive.','The Emergency Reset pair exercise may surface real distress. Monitor the room. If visibly distressed, acknowledge privately after the session.','Some will try to combine all four modes simultaneously; sequential activation is the point. Fusion comes later. Control comes first.'],
        assignment:'48-hour assignment: Practice the Switching Drill once daily. Identify one moment where you used the Emergency Reset protocol. Arrive to Lesson Three with a real decision you are currently facing.',
        keyInsight:'Mental freedom is not doing whatever you feel; it is choosing which faculty of your mind to lead with in any given moment.',
      },
      { num:3, week:3, title:'Synthesis & Decision Mastery', skill:'Multi-mode Integration', level:'Intermediate', duration:90,
        framing:"Lesson Three is the technical core of NeuralFusion. This is where the framework moves from interesting to practical, and where visible behaviour change is most likely to emerge. Ask at the start: 'Did you bring a real decision?' If not, invite them to identify one in the first 5 minutes.",
        plan:[
          {t:'0–10 min',act:'Assignment Review',detail:'Ask who practiced mode-switching. Ask for one example of a mode shift that changed an outcome. Validate and reinforce.'},
          {t:'10–25 min',act:'Read Lesson Three content',detail:'Why Decisions Fail, What Synthesis Means, The Synthesis Framework (Extract → Align → Compress → Decide). Slow and clear.'},
          {t:'25–55 min',act:'Full Synthesis Drill',detail:'30 minutes with a real decision. Led by the team lead.'},
          {t:'55–65 min',act:'Commitment Lock Discussion',detail:'"When do you revisit decisions that don\'t need revisiting? What triggers that?" Map on whiteboard.'},
          {t:'65–75 min',act:'Group Debrief',detail:'Use prompts below.'},
          {t:'75–85 min',act:'Key Insight',detail:'"Write and discuss: \'Clarity is not finding the right answer; it is unifying the mind.\'"'},
          {t:'85–90 min',act:'Assignment Brief',detail:'72-hour assignment: apply full synthesis to one real decision and act on it.'},
        ],
        practice:['Phase 1: Individual Extraction (12 min): Each participant writes their decision at the top of a page.','ANALYTICAL (2.5 min): "List the facts and constraints of this decision only."','INTUITIVE (2.5 min): "What is your strongest gut signal about this? One sentence."','ASSOCIATIVE (2.5 min): "What is the most useful idea or angle you have not yet considered?"','REFLECTIVE (2.5 min): "What does your deepest value or lesson tell you here?"','Phase 2: Synthesis (10 min): "Underline the single most powerful output from each mode. What is the common direction they are pointing to? Write one sentence beginning with: My decision is..."','Phase 3: Commitment Lock (8 min): Ask 3–4 volunteers to read their decision sentence to the group. After each one, ask the group: "Is that a clear, committed decision or is it still a question?"'],
        debrief:['What did your four modes agree on? Where did they conflict?','Was the decision you wrote at the end different from what you expected at the start?','What happened when you read the decision sentence aloud?','Has anyone experienced the opposite: making a decision and then endlessly revisiting it? What mode was driving that?','How would your team or department operate differently if this process was normal?'],
        watchpoints:['Decision sentences that are still questions ("I think I might need to..."); push: "Rephrase that as a committed statement."','If someone cannot produce a one-sentence decision: "Your mind is still negotiating. What mode is blocking synthesis?"','The Commitment Lock discussion can provoke strong reactions in corporate environments where decisions are frequently revisited.','Watch for "decisions" about someone else\'s behaviour. Redirect: "NeuralFusion synthesises YOUR thinking. What is YOUR decision here?"'],
        assignment:'72-hour assignment: Apply the full Synthesis Framework to one real decision you are currently facing. Make the decision. Notice what happens.',
        keyInsight:'Clarity is not finding the right answer; it is unifying the mind.',
      },
      { num:4, week:4, title:'Stabilization Under Pressure', skill:'Cognitive Stability', level:'Intermediate–Advanced', duration:90,
        framing:'Lesson Four is the pressure test. Participants have learned to think clearly in calm conditions; this session trains the same clarity to survive stress, urgency, and emotional activation. It is arguably the most practically valuable lesson for corporate, leadership, and government teams. Deliver this lesson with a calmer, more grounded energy than previous sessions.',
        plan:[
          {t:'0–10 min',act:'Assignment Review',detail:'Who applied full synthesis to a real decision? Invite 2–3 brief accounts. Focus on what changed emotionally or mentally, not just the decision outcome.'},
          {t:'10–25 min',act:'Read Lesson Four content',detail:'Why Clarity Collapses, Stabilization Principle, Three Stabilizers: Cognitive Anchor, Temporal Compression, Mode Containment.'},
          {t:'25–45 min',act:'Pressure Simulation: Group Format',detail:'20 minutes.'},
          {t:'45–60 min',act:'Relapse Prevention Discussion',detail:'"What are your personal relapse triggers? When do you abandon a fused decision?" Map on whiteboard.'},
          {t:'60–72 min',act:'Group Debrief',detail:'Use prompts below.'},
          {t:'72–82 min',act:'Key Insight',detail:'"Mental mastery is not calm thinking; it is stable thinking." Ask: What is the difference?'},
          {t:'82–90 min',act:'Assignment Brief',detail:'72-hour assignment: apply stabilization during one real stressful event.'},
        ],
        practice:['Part A: Individual Recall (8 min): "Think of a recent stressful situation where your thinking became unclear or you acted in a way you later questioned."','"Write: (1) What was the situation. (2) Which mode dominated your thinking at the time. (3) What did you do or decide as a result." [6 min silent writing]','Part B: Retroactive Stabilization (8 min): "Now re-run that situation through NeuralFusion stabilization."','"Apply ONE cognitive anchor; write a short internal statement that would have locked your clarity."','"Apply temporal compression; what mattered most in the next 10 minutes of that situation?"','"Apply mode containment; name the mode that was flaring and write: I acknowledge [mode] and return authority to synthesis."','Part C: Forward Application (4 min): "Write one upcoming situation where you predict you will need stabilization. Write your cognitive anchor for it now, in advance."'],
        debrief:['What mode most commonly dominates your thinking under pressure?','Has anyone been in a situation where one person\'s emotional reactivity destabilized an entire team? What mode were they in?','What does a cognitive anchor feel like compared to positive thinking or affirmations?','Where in your role does temporal compression have the most practical value?','What are your top two personal relapse triggers? What do you now know to do?'],
        watchpoints:['This session can surface genuine workplace trauma. Stay alert. If anyone becomes visibly distressed, offer a private break. Do not allow the session to become a group debriefing of workplace grievances.','Some conflate stabilization with emotional suppression. Be clear: "Stabilization does not mean you stop feeling. It means the feeling does not take over your cognitive process."','Participants wanting to apply this to others; redirect: "Your assignment is your own stability first. Leading others with NeuralFusion is a Level Two competency."','Cognitive anchors should be short, personal, and grounded. If someone writes a long statement, help them compress: "What is the one sentence that locks clarity for you?"'],
        assignment:'72-hour assignment: Apply at least one stabilizer (Cognitive Anchor, Temporal Compression, or Mode Containment) during one real stressful event this week. Record what happened.',
        keyInsight:'Mental mastery is not calm thinking; it is stable thinking.',
      },
      { num:5, week:5, title:'Automatic Integration & Cognitive Fluency', skill:'Cognitive Automation', level:'Advanced', duration:90,
        framing:'Lesson Five completes the programme. The tone shifts from training to installation; you are not teaching new content, you are consolidating a cognitive habit. Many participants will arrive differently from how they arrived to Lesson One. Acknowledge that shift without dramatising it.',
        plan:[
          {t:'0–15 min',act:'Assignment Review & Reflection',detail:'Ask who applied stabilization in a stressful event. Invite 3–4 to share briefly. Then ask the whole group: "How has your thinking changed across the five weeks?"'},
          {t:'15–30 min',act:'Read Lesson Five content',detail:'Cognitive Fluency, From Skill to Instinct (three stages), The Automatic Fusion Trigger, Living NeuralFusion.'},
          {t:'30–50 min',act:'Fluency Installation: Group Format',detail:'20 minutes.'},
          {t:'50–65 min',act:'Signs of Completion Discussion',detail:'Read the five signs of completion aloud one by one. Ask the group to mark which they recognise in themselves.'},
          {t:'65–75 min',act:'Group Debrief',detail:'Use prompts below.'},
          {t:'75–82 min',act:'Final Insight Delivery',detail:'Read the Final Insight slowly and allow silence after.'},
          {t:'82–90 min',act:'Programme Closing',detail:'Announce CFI post-assessment (Week 6), change report and certification (Week 7). Thank the team.'},
        ],
        practice:['Part A: One Word Fusion (6 min): "Sit calmly and comfortably. Eyes open or closed, your choice."','"Think of any current situation: work, a relationship, a project, a decision, whatever is live in your mind right now."','"Internally, say the word: Fuse."','"Do not force anything. Just allow the mind to begin organising itself. Trust the four lessons you have completed. Observe what happens." [2 min silence]','"Write down one sentence, whatever arrived. It might be a clarity, a decision, a feeling, an insight." [90 seconds]','Part B: Group Fluency Round (8 min): Ask each table group to share their one sentence. 4 min. Then invite 2–3 from the room to share with the full group.','Part C: Lifetime Protocol Installation (6 min): "Write three personal commitments: (1) Use NeuralFusion daily; in what context specifically? (2) Teach it through behaviour; what behaviour will change first? (3) Return to structure when clarity fades; what is your first early warning signal?"'],
        debrief:['What does "thinking with structure" feel like differently from how you thought before this programme?','Which of the five Signs of Completion resonates most strongly for you right now?','What is the most important thing you are taking out of this programme?','Where in your professional or personal life will NeuralFusion have the most immediate impact?','What would you say to someone beginning this programme tomorrow?'],
        watchpoints:['Do not allow Lesson Five to become a celebration. The completion is real but the programme is a beginning; Level Two exists.','If participants say they "don\'t feel different", do not force it. The CFI will show the data.','Some participants will want to continue the conversation after the session. Invite them to the Week 7 certification session and encourage peer practice groups.','Remind clearly: Week 6 is the CFI post-assessment. Same format as Week 1. Same conditions.'],
        assignment:'Lifetime Protocol: three personal commitments for how you will use NeuralFusion going forward.',
        keyInsight:'You do not control the mind by force. You train it by structure.',
      },
    ];

    const teamH = React.createElement;

    function teamStylesCSS() {
      const T = TT;
      return `
/* Team training programme styles (scoped to .nf-team) */
.nf-team{font-family:${T.font};background:${T.bg};color:${T.text};min-height:100vh;font-size:17px;line-height:1.6;overflow-x:hidden;-webkit-text-size-adjust:100%;}
.nf-team *, .nf-team *::before, .nf-team *::after{box-sizing:border-box;}
.nf-team button, .nf-team input, .nf-team select, .nf-team textarea{font-family:inherit;}
.nf-team :focus-visible{outline:3px solid ${T.focus};outline-offset:3px;}
.nf-team h1, .nf-team h2, .nf-team h3, .nf-team p{margin:0;}
.nf-team-container{width:100%;max-width:1100px;margin:0 auto;padding:96px 24px 64px;}
.nf-team-container--mid{max-width:880px;}
.nf-team-container--narrow{max-width:720px;}
.nf-team-header{margin-bottom:32px;}
.nf-team-header--center{text-align:center;}
.nf-team-eyebrow{font-size:14px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;color:${T.goldDark};margin-bottom:10px;overflow-wrap:anywhere;}
.nf-team-h1{font-size:clamp(26px,5vw,38px);font-weight:800;line-height:1.2;color:${T.text};margin-bottom:12px;overflow-wrap:anywhere;}
.nf-team-h3{font-size:20px;font-weight:700;line-height:1.35;color:${T.text};margin-bottom:8px;overflow-wrap:anywhere;}
.nf-team-lead{font-size:18px;line-height:1.7;color:${T.muted};max-width:640px;}
.nf-team-header--center .nf-team-lead{margin:0 auto;}
.nf-team-text{font-size:17px;line-height:1.7;color:${T.text};overflow-wrap:anywhere;}
.nf-team-muted{font-size:16px;line-height:1.6;color:${T.muted};overflow-wrap:anywhere;}
.nf-team-small{font-size:15px;color:${T.muted};}
.nf-team-section{margin-bottom:32px;}
.nf-team-stack{display:flex;flex-direction:column;gap:16px;}
.nf-team-stack--tight{gap:12px;}
.nf-team-card{background:${T.surface};border:1px solid ${T.border};border-radius:16px;padding:24px;min-width:0;}
.nf-team-card--interactive{cursor:pointer;transition:border-color .15s ease,box-shadow .15s ease;}
.nf-team-card--interactive:hover{border-color:${T.gold};box-shadow:0 2px 10px rgba(138,109,47,0.12);}
.nf-team-card--tint{background:${T.goldTint};border-color:${T.gold};}
.nf-team-card--alt{background:${T.surfaceAlt};}
.nf-team-grid-2{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px;}
.nf-team-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:12px 22px;border-radius:12px;border:1px solid transparent;font-size:16px;font-weight:700;line-height:1.3;text-align:center;cursor:pointer;transition:background .15s ease,border-color .15s ease,color .15s ease;max-width:100%;}
.nf-team-btn--primary{background:${T.goldDark};color:#FFFFFF;box-shadow:0 1px 3px rgba(138,109,47,0.35);}
.nf-team-btn--primary:hover:not([disabled]){background:#061431;}
.nf-team-btn--ghost{background:transparent;color:${T.text};}
.nf-team-btn--ghost:hover:not([disabled]){background:${T.goldTint};color:${T.goldDark};}
.nf-team-btn[disabled]{opacity:0.5;cursor:not-allowed;}
.nf-team-chips{display:flex;flex-wrap:wrap;gap:8px;}
.nf-team-chip{min-height:48px;padding:0 18px;border:1px solid ${T.border};border-radius:999px;background:#FFFFFF;color:${T.text};font-size:16px;font-weight:700;cursor:pointer;}
.nf-team-chip:hover{border-color:${T.gold};background:${T.goldTint};}
.nf-team-chip[aria-pressed="true"]{border-color:${T.goldDark};background:${T.goldTint};}
.nf-team-pill{display:inline-block;padding:4px 12px;border-radius:999px;border:1px solid ${T.border};background:#FFFFFF;font-size:14px;font-weight:700;line-height:1.4;white-space:nowrap;}
.nf-team-pill--wait{color:${T.goldDark};border-color:${T.gold};background:${T.goldTint};}
.nf-team-lesson{display:grid;grid-template-columns:56px minmax(0,1fr) auto;gap:20px;align-items:center;}
.nf-team-lesson__num{font-size:28px;font-weight:800;color:${T.goldDark};}
.nf-team-meta{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px;}
.nf-team-planrow{display:grid;grid-template-columns:120px minmax(0,1fr);gap:20px;padding:16px 0;border-bottom:1px solid ${T.border};}
.nf-team-planrow__t{font-weight:700;color:${T.goldDark};}
.nf-team-step{display:flex;gap:16px;align-items:flex-start;}
.nf-team-step__n{font-weight:800;color:${T.goldDark};flex:0 0 auto;min-width:28px;}
.nf-team-dot{width:8px;height:8px;border-radius:50%;background:${T.gold};flex:0 0 auto;margin-top:11px;}
@media (max-width:767px){  .nf-team{font-size:16px;}
  .nf-team-container{padding:88px 16px 48px;}
  .nf-team-container--tabs{padding-top:136px;}
  .nf-team-header{margin-bottom:24px;}
  .nf-team-lead{font-size:17px;}
  .nf-team-card{padding:16px;}
  .nf-team-grid-2{grid-template-columns:minmax(0,1fr);}
  .nf-team-lesson{grid-template-columns:minmax(0,1fr);gap:8px;}
  .nf-team-lesson .nf-team-btn{width:100%;margin-top:8px;}
  .nf-team-planrow{grid-template-columns:minmax(0,1fr);gap:4px;}
  .nf-team-step{gap:12px;}}
@media (max-width:360px){  .nf-team-card{padding:14px 12px;}
  .nf-team-container{padding-left:12px;padding-right:12px;}}
@media (prefers-reduced-motion:reduce){  .nf-team *, .nf-team *::before, .nf-team *::after{animation:none !important;transition:none !important;}}

`;
    }

    function useTeamStyles() {
      useEffect(() => {
        if (!document.getElementById('nf-a11y-font')) {
          const link = document.createElement('link');
          link.id = 'nf-a11y-font';
          link.rel = 'stylesheet';
          link.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Inter:wght@400;600;700;800&display=swap';
          document.head.appendChild(link);
        }
        if (!document.getElementById('nf-team-styles')) {
          const style = document.createElement('style');
          style.id = 'nf-team-styles';
          style.textContent = teamStylesCSS();
          document.head.appendChild(style);
        }
      }, []);
    }

    function TeamMain({ width, tabs = true, children }) {
      const cls = 'nf-team-container' + (width ? ' nf-team-container--' + width : '') + (tabs ? ' nf-team-container--tabs' : '');
      return teamH("main", {className: cls}, children);
    }
    function TeamHeader({ eyebrow, title, lead, center }) {
      return teamH("header", {className: 'nf-team-header' + (center ? ' nf-team-header--center' : '')},
        eyebrow && teamH("div", {className: "nf-team-eyebrow"}, eyebrow),
        teamH("h1", {className: "nf-team-h1"}, title),
        lead && teamH("p", {className: "nf-team-lead"}, lead)
      );
    }

    // Seat-based lesson access: a team with 5 seats or fewer gets Lesson 1 only;
    // 6 seats and above (6-9, 10, 25, 50...) gets all five lessons.
    const TEAM_FULL_PROGRAMME_SEATS = 6;
    const teamOpenLessons = (seatLimit) => (seatLimit == null || seatLimit >= TEAM_FULL_PROGRAMME_SEATS) ? 5 : 1;

    function TeamProgrammeView({ session, done, onDone, openCount = 5, seatLimit = null }) {
      const [activeLesson, setActiveLesson] = useState(null);
      const [lessonTab, setLessonTab] = useState('plan');

      if (activeLesson!==null) {
        const L = TEAM_LESSONS[activeLesson];
        const tabs = [['plan','Session Plan'],['practice','Practice Script'],['debrief','Debrief Prompts'],['watchpoints','Watch-Points']];
        return (
          teamH(TeamMain, {width: 'mid'},
            teamH("div", {className: "nf-team-section"}, teamH("button", {type: "button", className: "nf-team-btn nf-team-btn--ghost", onClick: ()=>setActiveLesson(null)}, '← Back to Programme')),
            teamH(TeamHeader, {eyebrow: `Session guide ${L.num} · ${L.level}`, title: L.title}),
            teamH("section", {className: "nf-team-card nf-team-card--tint nf-team-section"},
              teamH("h2", {className: "nf-team-h3"}, 'Session framing'),
              teamH("p", {className: "nf-team-text"}, L.framing)
            ),
            teamH("div", {className: "nf-team-chips nf-team-section", role: "group", "aria-label": "Lesson sections"}, tabs.map(([id,label]) =>
              teamH("button", {key: id, type: "button", className: "nf-team-chip", "aria-pressed": lessonTab===id, onClick: ()=>setLessonTab(id)}, label)
            )),
            lessonTab==='plan' && (
              teamH("div", null,
                L.plan.map((row,i) => (
                  teamH("div", {key: i, className: "nf-team-planrow"},
                    teamH("span", {className: "nf-team-planrow__t"}, row.t),
                    teamH("div", null, teamH("div", {className: "nf-team-text", style: {fontWeight: 700}}, row.act), teamH("div", {className: "nf-team-muted"}, row.detail))
                  )
                )),
                teamH("div", {className: "nf-team-card nf-team-card--tint", style: {marginTop: 24}},
                  teamH("div", {className: "nf-team-eyebrow"}, 'Assignment'),
                  teamH("p", {className: "nf-team-text"}, L.assignment)
                )
              )
            ),
            lessonTab==='practice' && (
              teamH("div", {className: "nf-team-stack nf-team-stack--tight"}, L.practice.map((step,i) => (
                teamH("div", {key: i, className: "nf-team-card nf-team-step"},
                  teamH("span", {className: "nf-team-step__n"}, String(i+1).padStart(2,'0')),
                  teamH("span", {className: "nf-team-text", style: {fontStyle: step.startsWith("'") ? 'italic' : 'normal'}}, step)
                )
              )))
            ),
            lessonTab==='debrief' && (
              teamH("div", {className: "nf-team-stack nf-team-stack--tight"}, L.debrief.map((q,i) => (
                teamH("div", {key: i, className: "nf-team-card nf-team-step"},
                  teamH("span", {className: "nf-team-step__n", "aria-hidden": "true"}, '→'),
                  teamH("span", {className: "nf-team-text"}, q)
                )
              )))
            ),
            lessonTab==='watchpoints' && (
              teamH("div", {className: "nf-team-grid-2"}, L.watchpoints.map((w,i) => (
                teamH("div", {key: i, className: "nf-team-card nf-team-step"},
                  teamH("span", {className: "nf-team-dot", "aria-hidden": "true"}),
                  teamH("span", {className: "nf-team-text"}, w)
                )
              )))
            ),
            teamH("section", {className: "nf-team-card nf-team-card--alt", style: {marginTop: 32, textAlign: 'center', padding: '28px 20px'}},
              teamH("div", {className: "nf-team-eyebrow"}, 'Key Insight · Lesson ', L.num),
              teamH("p", {style: {fontSize: 'clamp(19px,4vw,24px)', fontWeight: 700, lineHeight: 1.5}}, L.keyInsight)
            ),
            onDone && teamH("div", {style: {marginTop: 24, textAlign: 'center'}},
              (done && done.indexOf(L.num) >= 0)
                ? teamH("span", {className: "nf-team-pill"}, 'Lesson completed')
                : teamH("button", {type: "button", className: "nf-team-btn nf-team-btn--primary", onClick: ()=>onDone(L.num)}, 'Mark lesson complete')
            )
          )
        );
      }

      return (
        teamH(TeamMain, {width: 'mid'},
          teamH(TeamHeader, {eyebrow: 'Five session guides', title: 'Facilitator guides', lead: 'Session plans for running the five core NeuralFusion lessons live with your team. Pilot teams follow the interactive Learning Journey; these guides are an optional companion.'}),
          openCount < 5 && teamH("div", {className: "nf-team-card nf-team-card--tint nf-team-section"}, teamH("p", {className: "nf-team-text"}, 'Your team has ' + (seatLimit != null ? seatLimit : 'a small number of') + ' seats, so Lesson 1 is open. Lessons 2 to 5 open when your team has ' + TEAM_FULL_PROGRAMME_SEATS + ' or more seats.')),
          teamH("div", {className: "nf-team-stack"}, TEAM_LESSONS.map((L,i) => (
            teamH("article", {key: i, className: "nf-team-card nf-team-card--interactive nf-team-lesson", onClick: ()=>{ if (L.num <= openCount) setActiveLesson(i); }, style: L.num > openCount ? { opacity: 0.65, cursor: 'default' } : undefined},
              teamH("div", {className: "nf-team-lesson__num", "aria-hidden": "true"}, String(L.num).padStart(2,'0')),
              teamH("div", {style: {minWidth: 0}},
                teamH("h2", {className: "nf-team-h3", style: {marginBottom: 4}}, teamH("span", {className: "nf-team-small", style: {display: 'block'}}, 'Lesson ', L.num), L.title),
                teamH("p", {className: "nf-team-muted"}, L.skill),
                teamH("div", {className: "nf-team-meta"},
                  teamH("span", {className: "nf-team-pill"}, L.duration, ' min'),
                                    teamH("span", {className: "nf-team-pill nf-team-pill--wait"}, L.level),
                  done && done.indexOf(L.num) >= 0 && teamH("span", {className: "nf-team-pill"}, 'Completed'),
                  L.num > openCount && teamH("span", {className: "nf-team-pill"}, 'Locked')
                )
              ),
              L.num > openCount
                ? teamH("button", {type: "button", className: "nf-team-btn nf-team-btn--ghost", disabled: true, "aria-label": 'Lesson ' + L.num + ' opens at ' + TEAM_FULL_PROGRAMME_SEATS + ' seats'}, 'Opens at ' + TEAM_FULL_PROGRAMME_SEATS + '+ seats')
                : teamH("button", {type: "button", className: "nf-team-btn nf-team-btn--primary", onClick: e => { e.stopPropagation(); setActiveLesson(i); }, "aria-label": 'Start lesson ' + L.num + ': ' + L.title}, 'Start Lesson →')
            )
          )))
        )
      );
    }

    window.NF_TRAINING = { TeamProgrammeView, useTeamStyles, teamOpenLessons };


    // ═══════════════════════════════════════════════════════════════════
    //  MAIN APP
    // ═══════════════════════════════════════════════════════════════════
    function App() {
      const [view, setView] = useState(() => (nfVerifyIdFromPath() ? 'verify' : ((window.NF_ORG && window.NF_ORG.initialView()) || nfDeepLinkView() || 'home')));
      const [hasOrg, setHasOrg] = useState(false);
      const [showAuth, setShowAuth] = useState(false);
      const [authInitialTab, setAuthInitialTab] = useState('login');

      const [user, setUser] = useState(null);
      const [profile, setProfile] = useState(null);
      const [authLoading, setAuthLoading] = useState(false);
      const [session, setSession] = useState(null);       // JWT session for Edge Function calls

      const [isPro, setIsPro] = useState(false);
      const [cfiResult, setCfiResult] = useState(null);
      const [claimNotice, setClaimNotice] = useState(null);   // result of moving an anonymous assessment into the account
      useEffect(() => { if (!claimNotice) return undefined; const t = setTimeout(() => setClaimNotice(null), 12000); return () => clearTimeout(t); }, [claimNotice]);
      const [cfiHistory, setCfiHistory] = useState([]);   // full CFI attempt history, oldest→newest, for change
      const [lessonProgress, setLessonProgress] = useState({});
      // Display defaults only. The authoritative price is platform_settings on
      // the server and the verify-payment edge function re-checks the amount.
      const [proPrice, setProPrice] = useState(600000);
      const [paystackKey, setPaystackKey] = useState('pk_live_dfa71eca29f942cadc337cb8e41834857e2b129b');

      // Load platform settings from Supabase on mount
      useEffect(()=>{
        getPlatformSetting('pro_price').then(val=>{
          if (val) {
            const p = parseInt(val);
            if (!isNaN(p)) { setProPrice(p); }
          }
        });
        getPlatformSetting('paystack_public_key').then(val=>{
          if (val) { setPaystackKey(val); }
        });
      },[]);

      // Auth
      useEffect(()=>{
        sb.auth.getSession().then(({ data })=>{
          const u = data?.session?.user || null;
          setUser(u);
          setSession(data?.session || null);
          if (u) { loadUser(u); nfOncePerSession('nf_ss', () => nfEvent('session_started', {})); }
          else setAuthLoading(false);
        }).catch(()=>{
          // Supabase unreachable (paused project, network error, etc.)
          // Always unblock the app so users can still access the platform
          setAuthLoading(false);
        });
        const { data:{ subscription } } = sb.auth.onAuthStateChange((event, session)=>{
          if (event === 'PASSWORD_RECOVERY') {
            // User clicked the reset link: show update-password screen immediately
            setAuthInitialTab('update-password');
            setShowAuth(true);
            setAuthLoading(false);
            return;
          }
          if (event === 'USER_UPDATED') {
            // Password was successfully updated: close modal, sign them in normally
            setShowAuth(false);
            setAuthInitialTab('login');
          }
          if (event === 'SIGNED_IN' && session?.user) {
            // Upsert profile on first confirmed sign-in (covers email confirmation flow)
            const u = session.user;
            const name = u.user_metadata?.full_name || '';
            sb.from('profiles').upsert({ id: u.id, full_name: name, is_pro: false }, { onConflict: 'id', ignoreDuplicates: true }).then(()=>{});
          }
          const u = session?.user || null;
          setSession(session || null);
          setUser(u);
          if (u) loadUser(u);
          else { setIsPro(false); setLessonProgress({}); setAuthLoading(false); }
        });
        return ()=>subscription.unsubscribe();
      },[]);

      useEffect(()=>{
        if (user && window.NF_ORG) window.NF_ORG.loadMyOrgs().then(l => setHasOrg(l.length > 0));
        else setHasOrg(false);
      }, [user && user.id]);

      const loadUser = async (u) => {
        setAuthLoading(true);
        try {
          // Anonymous-first CFI: if this device holds an unclaimed anonymous assessment, move it into this verified
          // account first (server-side, single use), so it is part of the history loaded just below.
          let claimed = null;
          try { claimed = await nfAnon.claim(); } catch (_) {}
          const [prof, lp] = await Promise.all([getProfile(u.id), loadLessonProgress(u.id)]);
          if (prof) {
            setProfile(prof);
            // Admins get full platform access (Pro) without needing is_pro set on their profile row.
            const isAdmin = prof.is_admin === true;
            setIsPro(isAdmin || !!prof.is_pro);
          }
          setLessonProgress(lp);
          // Load full CFI-2.0 history from Supabase (needed for change, not just the latest result).
          // Only 'completed' rows carry scores: 'in_progress' draft rows (auto-saved while taking the
          // assessment) do not, and including them would blank My progress whenever the most recent
          // row happened to be an unfinished attempt.
          const { data: cfiRows, error: cfiErr } = await sb.from('cfi2_results').select('*').eq('user_id', u.id).eq('status', 'completed').order('created_at', { ascending: false });
          if (cfiErr) console.error('[ANALYTICS LOAD ERROR] cfi2_results fetch failed:', cfiErr);
          if (cfiRows && cfiRows.length > 0) {
            setCfiHistory([...cfiRows].reverse()); // oldest → newest
            // Rebuild the latest result from exactly what was saved, so every reload shows the same result.
            setCfiResult(cfiResultFromRow(cfiRows[0]));
          }
          if (claimed && claimed.ok) { setClaimNotice({ ok: true }); setView('analytics'); }
          else if (claimed && (claimed.error === 'expired' || claimed.error === 'invalid_token')) setClaimNotice({ ok: false });
        } catch(e){ console.error('[LOAD USER ERROR]', e); }
        setAuthLoading(false);
      };

      const handleSignOut = async () => {
        await sb.auth.signOut();
        setUser(null); setProfile(null); setIsPro(false); setLessonProgress({}); setCfiResult(null); setCfiHistory([]);
      };

      // Opens the auth modal on a specific tab (e.g. 'signup' or 'login'). Used by
      // the CFI account gate so "Create Free Account" and "Sign In" land on the
      // right tab instead of always defaulting to login.
      const openAuth = (tab='login') => { setAuthInitialTab(tab); setShowAuth(true); };

      // Entry from the static commercial pages: /?auth=login or /?auth=signup opens the sign-in modal
      // (only when nobody is signed in). The view/auth params are then removed from the address bar.
      useEffect(() => {
        try {
          const p = new URLSearchParams(window.location.search);
          const a = p.get('auth');
          if (a === 'login' || a === 'signup') {
            sb.auth.getSession().then(r => { if (!(r && r.data && r.data.session)) openAuth(a); }).catch(() => {});
          }
          if (p.has('view') || p.has('auth')) {
            p.delete('view'); p.delete('auth');
            const q = p.toString();
            window.history.replaceState({}, '', window.location.pathname + (q ? '?' + q : ''));
          }
        } catch (_) {}
      }, []);

      const refreshCfiHistory = async () => {
        if (!user) return;
        const { data, error } = await sb.from('cfi2_results').select('*').eq('user_id', user.id).eq('status', 'completed').order('created_at', { ascending: false });
        if (error) { console.error('[CFI HISTORY REFRESH ERROR]', error); return; }
        if (data) setCfiHistory([...data].reverse()); // oldest → newest, same shape as loadUser
      };

      const viewProps = { refreshCfiHistory, authLoading, setView, user, session, paystackKey, setShowAuth, openAuth, isPro, setIsPro, cfiResult, setCfiResult, cfiHistory, lessonProgress, setLessonProgress, proPrice };

      return (
        React.createElement("div", {style: { background:C.void, minHeight:'100vh', color:C.text }}, showAuth && React.createElement(AuthModal, {initialTab: authInitialTab, onClose: ()=>{ setShowAuth(false); setAuthInitialTab('login'); }, onSuccess: ()=>{ setShowAuth(false); setAuthInitialTab('login'); }}), React.createElement(Navbar, {view: view, setView: setView, user: user, profile: profile, setShowAuth: setShowAuth, onSignOut: handleSignOut, authLoading: authLoading, hasOrg: hasOrg}), claimNotice && React.createElement("div", {role:'status', style:{position:'fixed', top:72, left:12, right:12, maxWidth:560, margin:'0 auto', zIndex:950, padding:'14px 44px 14px 18px', borderRadius:14, background: claimNotice.ok ? '#0A2A6B' : '#FFF6DB', color: claimNotice.ok ? '#FFFFFF' : '#111827', border:'1px solid #E8B931', fontSize:14, lineHeight:1.6, boxShadow:'0 6px 24px rgba(0,0,0,0.25)'}}, claimNotice.ok ? 'Your email is verified and your CFI results are saved to your account. Welcome to your dashboard.' : 'We could not add your earlier anonymous result to your account because its save window has ended. You can retake the CFI any time.', React.createElement("button", {onClick:()=>setClaimNotice(null), 'aria-label':'Dismiss', style:{position:'absolute', top:8, right:10, background:'none', border:'none', color:'inherit', fontSize:20, cursor:'pointer'}}, '\u00d7')), React.createElement("main", {key: user ? user.id : 'anon'}, view==='home'        && React.createElement(HomeView, viewProps), view==='feed'        && React.createElement(HomeView, Object.assign({}, viewProps, { mode: 'feed' })), view==='cfi'         && React.createElement(CFIView, viewProps), view==='protocol'    && React.createElement(ProtocolView, viewProps), view==='decisions'   && React.createElement(DecisionVaultView, viewProps), view==='record'      && React.createElement(ThinkingRecordView, viewProps), view==='verify'      && React.createElement(VerifyCredentialView, null), view==='pressure'    && React.createElement(PressureModeView, viewProps), view==='analytics'   && React.createElement(AnalyticsView, viewProps), view==='lessons'     && React.createElement(LessonsView, viewProps), view==='legal'       && React.createElement(LegalView, {setView: setView}), view==='teams'       && React.createElement(window.NF_ORG.TeamsLanding, {user: user, setShowAuth: setShowAuth, setView: setView, openAuth: openAuth, onOrgsChanged: l => setHasOrg(l.length > 0)}), view==='org'         && React.createElement(window.NF_ORG.OrgPortal, {user: user, session: session, setView: setView, setShowAuth: setShowAuth, openAuth: openAuth, onOrgsChanged: l => setHasOrg(l.length > 0)}), view==='join'        && React.createElement(window.NF_ORG.JoinPage, {user: user, session: session, setView: setView, setShowAuth: setShowAuth, openAuth: openAuth, onOrgsChanged: l => setHasOrg(l.length > 0)}), view==='admin'       && profile?.is_admin === true && React.createElement(AdminView, {user: user, setView: setView, onPriceChange: setProPrice})), React.createElement(Footer, {setView: setView, user: user}), React.createElement(BottomNav, {view: view, setView: setView, user: user, hasOrg: hasOrg}))
      );
    }


    // ═══ NEURALFUSION_ORG_MODULE_START (self-serve team assessments, formerly org.js) ═══
// NeuralFusion teams module: the ONE team system. An ADMIN-APPROVED account creates a team (create_approved_organisation, see migration_team_approval.sql), becomes its owner,
// and shares ONE team link (?team=TOKEN). People who open it sign up, auto-join and go straight into the assessment.
// There are no cohort codes, facilitator portal, admin onboarding or email invitations any more.
// See migration_self_serve_teams.sql and migration_unify_one_system.sql.
// It only touches the globals
// app.js defines (React, sb, SUPABASE_URL, C, mono, syne, inter) at call time, inside functions.
// All authority lives in Supabase RPCs/RLS (the admin_* functions are platform-admin only).
(function () {
  const h = React.createElement;
  const { useState, useEffect } = React;

  // ---------- Theme: the SAME accessible light palette as the individual CFI assessment ----------
  // (white page, gold accents, Atkinson Hyperlegible, rounded cards, 48px+ touch targets).
  const AC = {
    bg: '#FFFFFF', surface: '#FFFFFF', surfaceAlt: '#F9FAFB',
    text: '#111827', muted: '#4B5563', border: '#D1D5DB',
    gold: '#E8B931', goldDark: '#0A2A6B', goldTint: '#FFF6DB', focus: '#0A2A6B',
    error: '#B91C1C', errorTint: '#FEF2F2', success: '#166534', successTint: '#F0FDF4',
    font: "'Atkinson Hyperlegible', 'Inter', -apple-system, sans-serif",
  };
  // Local light tokens. They shadow the app's dark globals (C, mono, syne) for this module only, so every
  // component below renders in the light CFI look without touching the rest of the app.
  const C = { void: AC.bg, deep: AC.surfaceAlt, surface: AC.surface, panel: AC.surfaceAlt, border: AC.border, borderBright: AC.border,
    cyan: AC.goldDark, cyanBright: AC.goldDark, cyanDim: AC.goldTint, text: AC.text, muted: AC.muted, dim: AC.muted };
  const mono = { fontFamily: AC.font };
  const syne = { fontFamily: AC.font };

  // Storage can throw (blocked cookies, some in-app browsers). Never let that blank the portal.
  const ses = {
    get(k) { try { return window.sessionStorage.getItem(k); } catch (_) { return null; } },
    set(k, v) { try { window.sessionStorage.setItem(k, v); } catch (_) {} },
    del(k) { try { window.sessionStorage.removeItem(k); } catch (_) {} },
  };

  // ---------- analytics (existing GTM dataLayer, no new framework) ----------
  const track = (name, props) => { if (typeof nfEvent === 'function') { nfEvent(name, props); return; } try { (window.dataLayer = window.dataLayer || []).push(Object.assign({ event: 'nf_' + name }, props || {})); } catch (_) {} };
  const rpc = async (name, args) => {
    try {
      const { data, error } = await sb.rpc(name, args || {});
      if (error) { console.error('[NF_ORG ' + name + ']', error); return { ok: false, error: 'request_failed' }; }
      return data;
    } catch (e) { console.error('[NF_ORG ' + name + ']', e); return { ok: false, error: 'network' }; }
  };
  const ERR = {
    not_signed_in: 'Please sign in first.', not_authorised: 'You do not have permission to do that.',
    invalid_org_name: 'Enter a team name (2 to 120 characters).', invalid_seats: 'Enter a seat count between 1 and 100000.',
    organisation_inactive: 'This team is not active.', not_found: 'That team no longer exists.', seats_below_used: 'Seat limit cannot be lower than the seats already in use.',
    network: 'Network error. Please try again.', server_error: 'Something went wrong. Please try again.', request_failed: 'Something went wrong. Please try again.',
    invalid_team_link: 'This team link is not valid or was reset. Ask your team owner for the current link.',
    team_full: 'This team has no seats left. Ask your team owner to add seats.',
    not_approved: 'Your account has not been approved to create a team yet. Request your team pilot and we will approve it.',
    no_account: 'No account exists for that email yet. Ask the person to sign up first, then approve again.', invalid_email: 'Enter a valid email address.',
    team_limit: 'You have reached the limit for teams created from one account. Contact us if you need more.',
    challenge_not_open: 'This challenge is no longer open.', already_submitted: 'You have already submitted this challenge.',
    invalid_option: 'Choose one of the listed actions.', invalid_text: 'Your answers are too long (2000 characters maximum each).',
  };
  const errText = (r) => ERR[r && r.error] || 'Something went wrong. Please try again.';

  // ---------- URL entry point: the one team link (?team=TOKEN) ----------
  // Retired links (?invite=..., ?enterprise=1&code=...) are not honoured any more; they land on the team start page.
  function initialView() {
    try {
      const p = new URLSearchParams(window.location.search);
      const team = p.get('team'), retired = p.get('invite') || p.get('enterprise');
      localStorage.removeItem('nf_invite_token'); sessionStorage.removeItem('nf_cohort_code');
      if (team) localStorage.setItem('nf_team_token', team.trim().slice(0, 80));
      if (team || retired) window.history.replaceState({}, '', window.location.pathname);
      if (team || localStorage.getItem('nf_team_token')) return 'join';
      if (retired) return 'teams';
    } catch (_) {}
    return null;
  }
  const loadMyOrgs = async () => { const r = await rpc('my_organisations'); return Array.isArray(r) ? r : []; };

  // CFI hook: app.js calls this after a completed CFI-2.0 save. Links (does not copy) the result
  // to the organisation the participant explicitly started from. Membership is re-checked in SQL.
  async function afterCfiSaved(resultId) {
    let ctx = null;
    try { ctx = JSON.parse(sessionStorage.getItem('nf_org_assess') || 'null'); } catch (_) {}
    if (!ctx || !resultId || Date.now() - ctx.t > 2 * 3600 * 1000) return;
    const r = await rpc('link_cfi2_result_to_org', { p_result_id: resultId, p_org: ctx.org });
    if (r && r.ok) { ses.del('nf_org_assess'); track('cfi_completed', { organisation_id: ctx.org }); }
  }

  // ---------- UI kit (matches the individual CFI assessment) ----------
  const card = (extra) => Object.assign({ background: AC.surface, border: '1px solid ' + AC.border, borderRadius: 16, padding: 24, boxShadow: '0 1px 3px rgba(17,24,39,0.06)', minWidth: 0 }, extra || {});
  const eyebrow = { fontFamily: AC.font, fontSize: 14, fontWeight: 700, letterSpacing: '0.06em', color: AC.goldDark, textTransform: 'uppercase' };
  const label = Object.assign({}, eyebrow, { marginBottom: 10 });
  const inputStyle = { width: '100%', background: AC.surface, border: '2px solid ' + AC.border, color: AC.text, padding: '12px 14px', borderRadius: 12, fontSize: 16, minHeight: 48, boxSizing: 'border-box', fontFamily: AC.font };
  const btnBase = { fontFamily: AC.font, fontSize: 16, fontWeight: 700, minHeight: 48, padding: '12px 24px', borderRadius: 12, cursor: 'pointer', lineHeight: 1.3, textAlign: 'center', maxWidth: '100%' };
  const cap = (s) => { s = String(s == null ? '' : s); return s.charAt(0).toUpperCase() + s.slice(1); };
  // Buttons here were written in ALL CAPS; the CFI uses sentence case, so convert all-caps labels.
  const sentence = (t) => (typeof t === 'string' && t.length > 1 && t === t.toUpperCase())
    ? t.charAt(0) + t.slice(1).toLowerCase().replace(/\bcfi\b/g, 'CFI').replace(/\bwhatsapp\b/g, 'WhatsApp') : t;
  const pill = (color, bg) => ({ display: 'inline-block', padding: '4px 12px', borderRadius: 999, border: '1px solid ' + AC.border, background: bg || '#FFFFFF', color: color || AC.text, fontFamily: AC.font, fontSize: 14, fontWeight: 700, lineHeight: 1.4, whiteSpace: 'nowrap' });
  function Btn({ children, onClick, variant, disabled, style }) {
    const ghost = variant === 'ghost';
    return h('button', { type: 'button', onClick, disabled, className: 'nf-pbtn' + (ghost ? ' nf-pbtn--ghost' : ''),
      style: Object.assign({}, btnBase,
        ghost ? { background: '#FFFFFF', color: AC.goldDark, border: '2px solid ' + AC.goldDark }
              : { background: AC.goldDark, color: '#FFFFFF', border: '2px solid ' + AC.goldDark, boxShadow: '0 2px 8px rgba(138,109,47,0.35)' },
        disabled ? { opacity: 0.5, cursor: 'not-allowed' } : {}, style || {}) }, sentence(children));
  }
  function LinkBtn({ href, children, onClick, style }) {
    return h('a', { href, onClick, className: 'nf-pbtn',
      style: Object.assign({}, btnBase, { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', textDecoration: 'none',
        background: AC.goldDark, color: '#FFFFFF', border: '2px solid ' + AC.goldDark, boxShadow: '0 2px 8px rgba(138,109,47,0.35)' }, style || {}) }, sentence(children));
  }
  const Stat = (l, v, sub) => h('div', { key: l, style: card({ padding: 20 }) }, h('div', { style: label }, l),
    h('div', { style: { fontFamily: AC.font, fontSize: 30, fontWeight: 800, lineHeight: 1.2, color: AC.goldDark, overflowWrap: 'anywhere' } }, v),
    sub ? h('div', { style: { fontSize: 15, color: AC.muted, marginTop: 6, lineHeight: 1.5 } }, sub) : null);
  const Msg = ({ m }) => {
    if (!m) return null;
    const err = m.type === 'error';
    return h('div', { role: err ? 'alert' : 'status', style: { padding: '14px 18px', marginBottom: 16, borderRadius: 12, fontSize: 16, lineHeight: 1.6,
      background: err ? AC.errorTint : AC.successTint, border: '1px solid ' + (err ? '#FCA5A5' : '#86EFAC'), color: err ? AC.error : AC.success } }, m.text);
  };

  // Fonts + focus rings + hover states, injected once (same approach as the CFI assessment screens).
  function ensurePortalStyles() {
    if (typeof document === 'undefined') return;
    try { nfjEnsureStyles(); } catch (_) {}
    if (!document.getElementById('nf-a11y-font')) {
      const l = document.createElement('link');
      l.id = 'nf-a11y-font'; l.rel = 'stylesheet';
      l.href = 'https://fonts.googleapis.com/css2?family=Atkinson+Hyperlegible:wght@400;700&family=Inter:wght@400;600;700;800&display=swap';
      document.head.appendChild(l);
    }
    if (document.getElementById('nf-portal-styles')) return;
    const s = document.createElement('style');
    s.id = 'nf-portal-styles';
    s.textContent = '.nf-portal{font-size:17px;line-height:1.6;-webkit-text-size-adjust:100%;overflow-x:hidden}'
      + '.nf-portal *,.nf-portal *::before,.nf-portal *::after{box-sizing:border-box}'
      + '.nf-portal button,.nf-portal input,.nf-portal select,.nf-portal textarea{font-family:inherit}'
      + '.nf-portal h1,.nf-portal h2,.nf-portal h3,.nf-portal p{margin:0}'
      + '.nf-portal :focus-visible{outline:3px solid #0A2A6B;outline-offset:3px}'
      + '.nf-portal .nf-pbtn{transition:background .15s ease,border-color .15s ease}'
      + '.nf-portal .nf-pbtn:hover:not([disabled]){background:#0A2A6B!important;border-color:#0A2A6B!important;color:#FFFFFF!important}'
      + '.nf-portal .nf-pbtn--ghost:hover:not([disabled]){background:#FFF6DB!important;color:#0A2A6B!important;border-color:#0A2A6B!important}'
      + '.nf-portal .nf-tab:hover{border-color:#E8B931!important;background:#FFF6DB!important}'
      + '.nf-portal .nf-team{background:transparent!important;min-height:0!important}'
      + '.nf-portal .nf-team-container{padding:8px 0 32px!important;max-width:none!important}'
      + '.nf-portal .nfj-sum:focus-visible{outline:3px solid #0A2A6B;outline-offset:3px}'
      + '@media (max-width:767px){.nf-portal{font-size:16px}}'
      + '@media (prefers-reduced-motion:reduce){.nf-portal *{animation:none!important;transition:none!important}}';
    document.head.appendChild(s);
  }
  function PortalFrame({ children }) {
    useEffect(ensurePortalStyles, []);
    return h('div', { className: 'nf-portal', style: { background: AC.bg, minHeight: '100vh', paddingTop: 80, paddingBottom: 100, color: AC.text, fontFamily: AC.font } },
      h('div', { style: { maxWidth: 1000, margin: '0 auto', padding: '32px 20px' } }, children));
  }
  const Shell = (children) => h(PortalFrame, null, children);

  // ====================================================================
  // TEAMS LANDING (create a team, share one link)
  // ====================================================================
  const FOUNDER_EMAIL = 'edetlife94@gmail.com';
  const TEAM_MAILTO = 'mailto:' + FOUNDER_EMAIL + '?subject=' + encodeURIComponent('Team enquiry: NeuralFusion') +
    '&body=' + encodeURIComponent('Organisation:\nCountry:\nApproximate team size:\nWhat you want to achieve:\n');


  // ---------- 4-Week Team Pilot: the single entry offer ----------
  // CTA goes to the existing corporate enquiry form (preselects "Team pilot"). No checkout is implied.
  const PILOT_ENQUIRY_URL = '/organisations?enquiry=team%20pilot#enquire';
  const PILOT_INCLUDED = [
    '40-question cognitive assessment',
    'Five structured training lessons',
    'Four thinking modes',
    'Cognitive integration practice',
    'Problem-solving exercises',
    'Decision-making practice',
    'Weekly thinking challenges',
    'Team training experience',
    'Training completion and review',
  ];
  const PILOT_MODES = [
    ['01', 'ANALYTICAL', 'Precision, structure, evaluation, and problem breakdown.', '#E8EEF9', '#0A2A6B'],
    ['02', 'INTUITIVE', 'Insight, pattern recognition, and directional judgment.', '#FFF6DB', '#8A6D2F'],
    ['03', 'ASSOCIATIVE', 'Connections, possibilities, and creative expansion.', '#E6F4EF', '#14532D'],
    ['04', 'REFLECTIVE', 'Awareness, evaluation, and learning from experience.', '#F1EAF7', '#4C1D95'],
  ];
  const PILOT_STEPS = [
    ['01', 'ENROLL YOUR TEAM', 'Register 10 participants for the four-week programme.'],
    ['02', 'COMPLETE THE TRAINING', 'Participants take the baseline assessment and work through the four-week Learning Journey: eight interactive team lessons, five challenges, the Team Thinking Room and the Team Decision Lab.'],
    ['03', 'REVIEW THE EXPERIENCE', 'Complete the programme and review participation, assessment information, and available team insights.'],
  ];
  const pilotCta = (where) => h(LinkBtn, { href: PILOT_ENQUIRY_URL, onClick: () => track('team_pilot_requested', { where }), style: { minHeight: 56, padding: '14px 32px', fontSize: 17, letterSpacing: '0.04em', textTransform: 'uppercase' } }, 'REQUEST YOUR TEAM PILOT');
  function TeamPilot({ user, openAuth, setShowAuth }) {
    const fact = (big, small) => h('div', { key: big, style: { flex: '1 1 140px', minWidth: 0 } },
      h('div', { style: { fontSize: 18, fontWeight: 800, color: AC.text, lineHeight: 1.3 } }, big),
      small ? h('div', { style: { fontSize: 14, color: AC.muted, marginTop: 2 } }, small) : null);
    return h('div', { key: 'pilot', id: 'nf-pilot', style: { marginBottom: 56 } },
      h('div', { style: card({ padding: 0, overflow: 'hidden', border: '2px solid ' + AC.goldDark, boxShadow: '0 8px 28px rgba(10,42,107,0.10)' }) },
        h('div', { style: { background: AC.goldDark, color: '#FFFFFF', padding: '14px 28px', display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', alignItems: 'center' } },
          h('div', { style: { fontSize: 15, fontWeight: 800, letterSpacing: '0.14em' } }, '4-WEEK TEAM PILOT'),
          h('div', { style: { fontSize: 14, letterSpacing: '0.08em', color: AC.gold, fontWeight: 700 } }, 'FULL TRAINING ACCESS')),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(320px,100%),1fr))', gap: 0 } },
          h('div', { style: { padding: 28, borderBottom: '1px solid ' + AC.border } },
            h('div', { style: { display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' } },
              h('span', { style: { fontSize: 'clamp(52px,9vw,68px)', fontWeight: 800, color: AC.goldDark, lineHeight: 1 } }, '$300'),
              h('span', { style: { fontSize: 16, fontWeight: 700, letterSpacing: '0.1em', color: AC.muted } }, 'TOTAL')),
            h('div', { style: { fontSize: 17, color: AC.text, margin: '10px 0 22px' } }, '$30 per participant'),
            h('div', { style: { display: 'flex', gap: 20, flexWrap: 'wrap', borderTop: '1px solid ' + AC.border, paddingTop: 18, marginBottom: 24 } },
              fact('10 PARTICIPANTS', 'one team'), fact('4 WEEKS', 'one pilot')),
            h('p', { style: { fontSize: 16, color: AC.muted, lineHeight: 1.7, margin: '0 0 22px' } }, 'One payment gives your team the complete NeuralFusion training programme for the four weeks. This is not a demo, a partial course or a trial with locked lessons.'),
            h('div', { style: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' } }, pilotCta('card'),
              !user ? h(Btn, { variant: 'ghost', onClick: () => (openAuth ? openAuth('signup') : setShowAuth(true)), style: { minHeight: 56 } }, 'CREATE FREE ACCOUNT') : null),
            h('p', { style: { fontSize: 14, color: AC.muted, lineHeight: 1.6, margin: '14px 0 0' } }, 'Create a free account first, then send your request using the same email so we can approve your account. Nothing is charged when you submit it. We reply by email with next steps.')),
          h('div', { style: { padding: 28, background: AC.surfaceAlt, borderLeft: '1px solid ' + AC.border } },
            h('div', { style: Object.assign({}, label, { marginBottom: 14 }) }, 'Included programme'),
            h('ul', { style: { listStyle: 'none', margin: 0, padding: 0 } },
              PILOT_INCLUDED.map((t) => h('li', { key: t, style: { display: 'flex', gap: 12, alignItems: 'flex-start', padding: '9px 0', borderBottom: '1px solid ' + AC.border, fontSize: 16, color: AC.text, lineHeight: 1.5 } },
                h('span', { 'aria-hidden': 'true', style: { color: AC.goldDark, fontWeight: 800, flex: '0 0 auto' } }, '✓'), t)))))),
      h('div', { style: { margin: '48px 0 0' } },
        h('div', { style: Object.assign({}, eyebrow, { marginBottom: 8 }) }, 'THE FRAMEWORK'),
        h('div', { style: { fontSize: 22, fontWeight: 800, color: AC.text, marginBottom: 18, lineHeight: 1.3 } }, 'Four thinking modes, one integrated approach'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(220px,100%),1fr))', gap: 16 } },
          PILOT_MODES.map(([n, t, d, bg, fg]) => h('div', { key: t, style: card({ background: bg, borderColor: fg, borderTop: '4px solid ' + fg }) },
            h('div', { style: { fontSize: 13, fontWeight: 700, letterSpacing: '0.12em', color: fg, marginBottom: 8 } }, n),
            h('div', { style: { fontSize: 18, fontWeight: 800, letterSpacing: '0.06em', color: AC.text, marginBottom: 8 } }, t),
            h('div', { style: { fontSize: 15, color: AC.text, lineHeight: 1.6 } }, d))))),
      h('div', { style: card({ margin: '32px 0 0', background: AC.goldTint, borderColor: AC.gold }) },
        h('div', { style: Object.assign({}, eyebrow, { marginBottom: 8 }) }, 'Who this programme is for'),
        h('p', { style: { fontSize: 17, color: AC.text, lineHeight: 1.7, margin: 0 } }, 'Organizations, teams, businesses, educational groups, and professionals who want to develop how their people approach thinking, problems, and decisions.')),
      h('div', { id: 'nf-how', style: { margin: '48px 0 0' } },
        h('div', { style: Object.assign({}, eyebrow, { marginBottom: 8 }) }, 'HOW THE PILOT WORKS'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(260px,100%),1fr))', gap: 16, marginBottom: 28 } },
          PILOT_STEPS.map(([n, t, d]) => h('div', { key: n, style: card() },
            h('div', { style: Object.assign({}, eyebrow, { marginBottom: 10 }) }, 'STEP ' + n),
            h('div', { style: { fontSize: 18, fontWeight: 800, marginBottom: 8, lineHeight: 1.3 } }, t),
            h('div', { style: { fontSize: 15, color: AC.muted, lineHeight: 1.7 } }, d)))),
        h('div', { style: { textAlign: 'center' } }, pilotCta('steps'))));
  }

  const TEAM_VALUES = [
    ['Measure how your team thinks', 'Each person takes the 40-item CFI in about eight minutes. You see aggregate team patterns across the four ways of thinking once enough people have completed it.'],
    ['A structured Learning Journey', 'Eight interactive lessons across five stages (Recognize, Understand, Practice, Integrate, Apply), mapped to four pilot weeks, with progress saved for each person and team progress shown as aggregates.'],
    ['Team Challenges', 'Five short challenges, one for each thinking mode and one that brings all four together. Answers are shared with the team without names; reflections stay private.'],
    ['Team Thinking Room', 'Work one shared problem through an Analytical, Intuitive, Associative and Reflective round, then integrate the team\u2019s contributions into an outcome.'],
    ['Weekly thinking challenge', 'One realistic business scenario each week. Everyone works through it using the four ways of thinking and records a decision. Owners see participation and how the team split, never individual answers.'],
    ['Team Decision Lab', 'Take a real decision through DEFINE, ANALYZE, SENSE, EXPAND, REFLECT, INTEGRATE and DECIDE, and keep a Team Decision Record you can revisit, print or copy. Individual decisions can still be saved to the team with a review date.'],
    ['Recommended practice', 'A short practice matched to your team\u2019s results by simple, visible rules. With too little data you get a general practice instead of a guess.'],
    ['See change over time', 'Everyone retakes the CFI after training. If they choose to share the retest, your before-and-after appears in Insights once enough people have shared.'],
    ['Privacy built in', 'Owners see completion status and aggregates, never individual scores or answers. Small groups are hidden to protect individuals.'],
    ['One link, one dashboard', 'No setup for your team. Share one link, people sign up and land in the assessment, and you manage everything in one place.'],
  ];
  function TeamsFAQ() {
    nfjEnsureStyles();
    const items = [
      ['What is included in the pilot?', 'The full NeuralFusion training programme: the 40-question CFI assessment, an introduction to the four thinking modes, eight interactive team lessons, five team challenges, the Team Thinking Room, the Team Decision Lab with Team Decision Records, weekly thinking challenges, a post-training reassessment and team insights where enough people have completed.'],
      ['Who can participate?', 'Teams, organizations, educational groups, and professionals interested in structured thinking development.'],
      ['How many participants are included?', '10 participants.'],
      ['How long does the programme last?', 'Four weeks.'],
      ['How much does it cost?', '$300 for the entire 10-person, four-week programme.'],
      ['Is this a limited version of NeuralFusion?', 'No. The pilot is intended to provide access to the full training programme included in the four-week experience.'],
      ['What happens after the four weeks?', 'Participants complete the pilot and review their experience and available results. Any future engagement is discussed separately.'],
      ['How does my team get started?', 'Create a free account and request your team pilot using the same email address. We review the request and approve your account. You then create your team, share one link, and your participants sign up, join and complete the assessment.'],
      ['What will each person do?', 'Each person completes the 40-item CFI (about eight minutes), works through the four-week Learning Journey, then retakes the CFI to see their own change.'],
      ['What does the CFI measure, and what does it not?', 'It measures how often you use four ways of thinking (analytical, intuitive, associative, reflective) when you work on a problem or decision, and how well you coordinate them, each on a 0 to 100 scale. From those scores it also works out a derived Fragmentation score. It is a new, early-stage instrument. It does not measure intelligence, personality, health or job performance.'],
      ['What will I see as the team owner?', 'Who has completed what, and aggregate team patterns once enough people have completed the CFI. Individual profiles stay private to each person.'],
    ];
    return h('div', { key: 'faq', style: { marginBottom: 56 } },
      h('div', { style: Object.assign({}, eyebrow, { marginBottom: 12 }) }, 'QUESTIONS'),
      items.map(([q, a]) => h('details', { key: q, style: { borderTop: '1px solid ' + C.border, padding: '4px 0' } },
        h('summary', { className: 'nfj-sum', style: { cursor: 'pointer', minHeight: 48, display: 'flex', alignItems: 'center', fontSize: 17, fontWeight: 700, color: C.text } }, q),
        h('p', { style: { fontSize: 16, color: C.muted, lineHeight: 1.8, margin: '4px 0 16px' } }, a))));
  }

  // ── Sample team report: FICTIONAL, display only. Mirrors the Team Results tab (org_team_results_cfi2). ──
  // TEAM_REPORT_THRESHOLD must match the unlock threshold configured in the database (5).
  // Figures are team averages of the five CFI-2.0 scale scores, each 0 to 100.
  const TEAM_REPORT_THRESHOLD = 5;
  const TEAM_SAMPLE = {
    members: 10, completed: 8,
    scores: { analytical: 64, intuitive: 58, associative: 49, reflective: 52, coordination: 55 },
  };

  function TeamsSampleReport() {
    nfjEnsureStyles();
    const d = TEAM_SAMPLE;
    const keys = Object.keys(d.scores).slice().sort((a, b) => d.scores[a] - d.scores[b]);
    const lo = keys[0], hi = keys[keys.length - 1];
    const row = (k, v) => h('div', { key: k, style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid ' + C.border, fontSize: 16 } }, h('span', null, k), h('span', { style: mono }, String(v)));
    const note = (t) => h('div', { style: { fontSize: 15, color: C.muted, marginTop: 12, lineHeight: 1.6 } }, t);
    return h('details', { key: 'sample-report', id: 'nf-sample-report', style: { borderTop: '1px solid ' + C.border, borderBottom: '1px solid ' + C.border, marginBottom: 56, padding: '4px 0' } },
      h('summary', { className: 'nfj-sum', style: { cursor: 'pointer', minHeight: 48, display: 'flex', alignItems: 'center', fontSize: 17, fontWeight: 700, color: C.text } }, 'See a sample team report'),
      h('div', { style: { padding: '8px 0 20px' } },
        h('div', { role: 'note', style: { fontSize: 15, color: C.muted, lineHeight: 1.6, marginBottom: 16 } }, 'SAMPLE: a fictional team, not real data. This is the layout a team owner sees under Team Results.'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(200px,100%),1fr))', gap: 14, marginBottom: 20 } },
          Stat('Completed', d.completed + ' of ' + d.members), Stat('Instrument', CFI_VERSION)),
        h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Average score by scale'),
          Object.keys(DIM_LABELS).map((k) => row(DIM_LABELS[k], d.scores[k])),
          row('Fragmentation (derived, lower = more integrated)', teamFragmentation(d.scores)),
          note('Team averages of 0 to 100 scale scores. A higher average means team members reported that kind of thinking more often, not that it is better. These describe thinking patterns across the team, not individuals and not performance.')),
        h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'How to read this'),
          h('div', { style: { fontSize: 16, color: C.text, lineHeight: 1.8 } }, 'In this fictional team, ' + DIM_LABELS[hi].toLowerCase() + ' has the highest average (' + d.scores[hi] + ') and ' + DIM_LABELS[lo].toLowerCase() + ' the lowest (' + d.scores[lo] + '). That is an observation about team thinking patterns, not a judgment of any person and not a prediction of results.'),
          note('A prompt for team discussion, not a measured result: run a real team decision through the Decision Room and give the step for the scale with the lowest average extra time.')),
        h('div', { style: card({ marginBottom: 12 }) }, h('div', { style: label }, 'Before enough people have completed'),
          h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7 } }, 'Team results are not available yet. To protect individual privacy, aggregate insight appears once ' + TEAM_REPORT_THRESHOLD + ' people have completed the CFI.')),
        note('A team report never shows individual results, and it does not claim business outcomes such as ROI. It shows team averages of self-reported CFI-2.0 answers only.')));
  }

  // ====================================================================
  // SELF-SERVE TEAM START: create a team, share one link, everything else is guided
  // ====================================================================
  const TEAM_NAME_KEY = 'nf_pending_team_name';
  const teamLinkUrl = (t) => window.location.origin + '/?team=' + t;
  const startAssessment = (org, setView) => {
    try { sessionStorage.setItem('nf_org_assess', JSON.stringify({ org: org.id, t: Date.now() })); } catch (_) {}
    track('cfi_started', { organisation_id: org.id });
    setView('cfi');
  };

  function CreateTeamCard({ user, setShowAuth, openAuth, setView, onOrgsChanged }) {
    const [name, setName] = useState(() => { try { return sessionStorage.getItem(TEAM_NAME_KEY) || ''; } catch (_) { return ''; } });
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState(null);
    const [access, setAccess] = useState('checking'); // checking | approved | pending
    useEffect(() => {
      if (!user) { setAccess('pending'); return; }
      let live = true;
      setAccess('checking');
      rpc('my_team_creator_status').then((r) => { if (live) setAccess(r && r.ok && r.approved ? 'approved' : 'pending'); });
      return () => { live = false; };
    }, [user && user.id]);
    const create = async () => {
      const n = name.trim();
      if (n.length < 2 || n.length > 120) { setMsg({ type: 'error', text: ERR.invalid_org_name }); return; }
      if (!user) {
        try { sessionStorage.setItem(TEAM_NAME_KEY, n); } catch (_) {}
        if (openAuth) openAuth('signup'); else setShowAuth(true);
        return;
      }
      setBusy(true); setMsg(null);
      const r = await rpc('create_approved_organisation', { p_name: n });
      setBusy(false);
      if (!r || !r.ok) { if (r && r.error === 'not_approved') setAccess('pending'); setMsg({ type: 'error', text: errText(r) }); return; }
      try { sessionStorage.removeItem(TEAM_NAME_KEY); sessionStorage.setItem('nf_active_org', r.organisation_id); } catch (_) {}
      track('team_created', { organisation_id: r.organisation_id });
      const l = await loadMyOrgs();
      if (onOrgsChanged) onOrgsChanged(l);
      setView('org');
    };
    if (access === 'checking') return h('div', { style: card({ maxWidth: 520, margin: '0 auto', color: AC.muted }) }, 'Checking your access...');
    if (access === 'pending') return h('div', { style: card({ maxWidth: 520, margin: '0 auto' }) },
      h('div', { style: label }, 'Team access is by approval'),
      h('p', { style: { fontSize: 16, color: AC.text, lineHeight: 1.7, margin: '0 0 12px' } }, user
        ? 'Your account is signed in but has not been approved to create a team yet. Request your team pilot using this account\u2019s email address and we will approve it.'
        : 'Create a free account, then request your team pilot using the same email address. Once we approve your request you can create your team here and share one link with your participants.'),
      h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
        !user ? h(Btn, { onClick: () => (openAuth ? openAuth('signup') : setShowAuth(true)) }, 'CREATE FREE ACCOUNT') : null,
        !user ? h(Btn, { variant: 'ghost', onClick: () => (openAuth ? openAuth('login') : setShowAuth(true)) }, 'I HAVE AN ACCOUNT') : null,
        h(LinkBtn, { href: PILOT_ENQUIRY_URL, onClick: () => track('team_pilot_requested', { where: 'access_card' }), style: user ? {} : { background: '#FFFFFF', color: AC.goldDark } }, 'REQUEST YOUR TEAM PILOT')));
    return h('div', { style: card({ maxWidth: 520, margin: '0 auto' }) },
      h('div', { style: label }, 'Team or organisation name'),
      h('input', { value: name, onChange: (e) => setName(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') create(); }, placeholder: 'For example: Acme Sales Team', maxLength: 120, style: Object.assign({}, inputStyle, { marginBottom: 14 }) }),
      h(Msg, { m: msg }),
      h(Btn, { onClick: create, disabled: busy, style: { width: '100%' } }, busy ? 'CREATING...' : (user ? 'CREATE MY TEAM' : 'SIGN UP AND CREATE MY TEAM')),
      h('div', { style: { fontSize: 14, color: C.muted, marginTop: 12, lineHeight: 1.6 } }, 'Your request is approved. You become the team owner and get one link to share with your participants.'));
  }

  function TeamsLanding({ user, setShowAuth, openAuth, setView, onOrgsChanged }) {
    useEffect(() => { track('enterprise_page_viewed'); }, []);
    useEffect(() => {
      if (!user) return;
      let live = true;
      loadMyOrgs().then((l) => { if (live && l.length > 0 && setView) setView('org'); });
      return () => { live = false; };
    }, [user && user.id]);
    const step = (n, t, d) => h('div', { key: n, style: card() },
      h('div', { style: Object.assign({}, eyebrow, { marginBottom: 12 }) }, 'STEP ' + n),
      h('div', { style: { ...syne, fontSize: 18, fontWeight: 800, marginBottom: 8 } }, t),
      h('div', { style: { fontSize: 15, color: C.muted, lineHeight: 1.7 } }, d));
    return Shell([
      h('div', { key: 'hero', style: { textAlign: 'center', padding: '16px 0 40px', maxWidth: 720, margin: '0 auto' } },
        h('div', { style: Object.assign({}, eyebrow, { marginBottom: 20 }) }, 'NeuralFusion for Teams'),
        h('h1', { style: { fontFamily: AC.font, fontSize: 'clamp(28px,6vw,44px)', fontWeight: 800, color: AC.goldDark, margin: '0 0 20px', lineHeight: 1.15, letterSpacing: '0.01em' } }, 'TRAIN HOW YOUR TEAM THINKS.'),
        h('p', { style: { fontSize: 19, color: AC.text, maxWidth: 620, margin: '0 auto 20px', lineHeight: 1.7 } }, 'NeuralFusion is a structured cognitive training programme designed to help participants develop, integrate, and apply different modes of thinking when approaching problems, evaluating situations, and making decisions.'),
        h('div', { role: 'note', style: { fontSize: 16, color: AC.text, lineHeight: 1.7, maxWidth: 560, margin: '0 auto', padding: '16px 20px', background: AC.goldTint, border: '1px solid ' + AC.gold, borderRadius: 16, textAlign: 'left' } }, 'You see how the team is doing, never anyone\u2019s personal answers. Small groups are hidden to protect individuals.')),
      h(TeamPilot, { key: 'pilot', user, openAuth, setShowAuth }),
      h('div', { key: 'create', style: { marginBottom: 56 } }, h('div', { style: { textAlign: 'center', maxWidth: 520, margin: '0 auto 16px', fontSize: 16, color: AC.muted, lineHeight: 1.7 } }, 'Approved teams create their team here and share one link. Participants sign up, join and complete the assessment.'), h(CreateTeamCard, { user, setShowAuth, openAuth, setView, onOrgsChanged })),
      h('div', { key: 'values', id: 'nf-values', style: { marginBottom: 56 } },
        h('div', { style: Object.assign({}, eyebrow, { marginBottom: 12 }) }, 'WHAT YOUR TEAM GETS'),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(260px,100%),1fr))', gap: 16 } },
          TEAM_VALUES.map(([t, d]) => h('div', { key: t, style: card() },
            h('div', { style: { ...syne, fontSize: 18, fontWeight: 800, marginBottom: 8 } }, t),
            h('div', { style: { fontSize: 15, color: C.muted, lineHeight: 1.7 } }, d))))),
      TeamsSampleReport(),
      TeamsFAQ(),
      h('div', { key: 'more', style: { textAlign: 'center', fontSize: 15, color: C.muted, lineHeight: 1.7 } }, 'Questions about the pilot? ', h('a', { href: TEAM_MAILTO, onClick: () => track('contact_founder_clicked'), style: { color: C.cyan } }, 'Email the founder'), '.'),
    ]);
  }

  // ====================================================================
  // ORG PORTAL (owner/admin dashboard, participant panel, payment return)
  // ====================================================================
  function OrgPortal({ user, session, setView, setShowAuth, openAuth, onOrgsChanged }) {
    const [orgs, setOrgs] = useState(null);
    const [active, setActive] = useState(() => ses.get('nf_active_org'));
    const [notice, setNotice] = useState(null);

    const reload = async () => { const l = await loadMyOrgs(); setOrgs(l); if (onOrgsChanged) onOrgsChanged(l); return l; };

    useEffect(() => {
      if (!user) return;
      reload();
    }, [user && user.id, session && session.access_token]);

    if (!user) return Shell(h('div', { style: card({ textAlign: 'center' }) }, h('div', { style: { marginBottom: 16 } }, 'Sign in to open your team dashboard.'), h(Btn, { onClick: () => setShowAuth(true) }, 'SIGN IN')));
    if (orgs === null) return Shell(h('div', { style: { color: C.muted } }, notice ? notice.text : 'Loading...'));
    if (orgs.length === 0) return Shell([h(Msg, { key: 'm', m: notice }), h('div', { key: 'c', style: { textAlign: 'center', marginBottom: 24 } }, h('div', { style: { ...syne, fontSize: 24, fontWeight: 800, marginBottom: 8 } }, 'Create your team'), h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 20 } }, 'Name your team and get one link to share. Joining a team? Open the link your team owner sent you.')), h(CreateTeamCard, { key: 'f', user, setShowAuth, openAuth, setView, onOrgsChanged })]);
    const org = orgs.find((o) => o.id === active) || orgs[0];
    const pick = (id) => { ses.set('nf_active_org', id); setActive(id); };
    const header = h('div', { key: 'hd', style: { marginBottom: 28 } },
      h('div', { style: Object.assign({}, eyebrow, { marginBottom: 8 }) }, 'Your team'),
      h('div', { style: { display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' } },
        h('h1', { style: { fontFamily: AC.font, fontSize: 'clamp(26px,5vw,34px)', fontWeight: 800, color: AC.text, lineHeight: 1.3, margin: 0, overflowWrap: 'anywhere' } }, org.name),
        orgs.length > 1 ? h('select', { value: org.id, onChange: (e) => pick(e.target.value), style: Object.assign({}, inputStyle, { width: 'auto' }) }, orgs.map((o) => h('option', { key: o.id, value: o.id }, o.name))) : null));
    const body = (org.role === 'owner' || org.role === 'admin') ? h(Dashboard, { key: org.id, org, user, session, reload, setView }) : h(ParticipantPanel, { key: org.id, org, setView, user, session });
    return Shell([h(Msg, { key: 'n', m: notice }), header, body]);
  }

  function TeamLinkCard({ org, ov }) {
    const [tok, setTok] = useState(null);
    const [state, setState] = useState('loading');
    const [msg, setMsg] = useState(null);
    const load = () => rpc('get_team_link', { p_org: org.id }).then((r) => { if (r && r.ok && r.token) { setTok(r.token); setState('ok'); } else setState('error'); });
    useEffect(() => { load(); }, [org.id]);
    const url = tok ? teamLinkUrl(tok) : '';
    const copy = () => {
      const done = () => { setMsg({ type: 'ok', text: 'Team link copied. Paste it anywhere.' }); track('team_link_copied', { organisation_id: org.id }); };
      try { navigator.clipboard.writeText(url).then(done, () => window.prompt('Copy this link', url)); } catch (_) { window.prompt('Copy this link', url); }
    };
    const wa = 'https://wa.me/?text=' + encodeURIComponent('Join our team on NeuralFusion. Open this link, create a free account and take the 40-question thinking assessment (about eight minutes): ' + url);
    const reset = async () => {
      if (!window.confirm('Reset the team link? The old link stops working for new people. Current members stay.')) return;
      const r = await rpc('reset_team_link', { p_org: org.id });
      if (r && r.ok && r.token) { setTok(r.token); setMsg({ type: 'ok', text: 'New link created.' }); } else setMsg({ type: 'error', text: errText(r) });
    };
    const full = ov.seats.remaining <= 0;
    return h('div', { id: 'nf-team-link', style: card({ marginBottom: 20 }) },
      h('div', { style: label }, 'Your team link'),
      state === 'loading' ? h('div', { style: { color: C.muted, fontSize: 16 } }, 'Loading...') :
      state === 'error' ? h('div', { style: { color: AC.error, fontSize: 16, lineHeight: 1.7 } }, 'Team links are not enabled on the database yet. Run migration_self_serve_teams.sql in the Supabase SQL editor, then reload.') :
      h('div', null,
        h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 14 } }, 'Send this one link to your team. Each person opens it, creates a free account, and goes straight into the assessment. Nothing else to set up.'),
        h('div', { style: Object.assign({}, inputStyle, { wordBreak: 'break-all', marginBottom: 14, fontSize: 15 }) }, url),
        full ? h('div', { style: { color: AC.error, fontSize: 16, marginBottom: 12 } }, 'All ' + ov.seats.limit + ' seats are used. New people cannot join until you add seats (Plan and Seats tab).') : null,
        h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
          h(Btn, { onClick: copy, style: { padding: '12px 22px' } }, 'COPY LINK'),
          h(LinkBtn, { href: wa, style: { padding: '12px 22px', background: 'transparent', color: C.cyan } }, 'SHARE ON WHATSAPP'),
          h('button', { type: 'button', onClick: reset, style: { fontFamily: AC.font, fontSize: 16, fontWeight: 700, background: 'none', border: 'none', color: AC.muted, textDecoration: 'underline', cursor: 'pointer', minHeight: 48, padding: '0 12px' } }, 'Reset link')),
        h(Msg, { m: msg }),
        h('div', { style: { fontSize: 14, color: C.muted, marginTop: 12 } }, ov.seats.used + ' of ' + ov.seats.limit + ' seats used.')));
  }

  // ====================================================================
  // PRACTICE LOOP: Weekly Thinking Challenge, Decision Room entry, Recommended Practice
  // Server contract: migration_team_practice_loop.sql (org_current_challenge,
  // submit_challenge_response, org_challenge_summary, org_recent_decisions).
  // Recommended Practice reads org_team_results_cfi2(p_org) and invents no scores.
  // ====================================================================
  const textareaStyle = Object.assign({}, inputStyle, { minHeight: 76, resize: 'vertical', fontFamily: 'inherit', lineHeight: 1.6 });
  const fmtDate = (d) => { try { return new Date(d).toLocaleDateString(); } catch (_) { return ''; } };
  const MODE_NAME = { analytical: 'Analytical', intuitive: 'Intuitive', associative: 'Associative', reflective: 'Reflective' };
  const CHALLENGE_MODES = [
    ['analytical', 'ans_analytical', 'prompt_analytical', 'Analytical'],
    ['intuitive', 'ans_intuitive', 'prompt_intuitive', 'Intuitive'],
    ['associative', 'ans_associative', 'prompt_associative', 'Associative'],
    ['reflective', 'ans_reflective', 'prompt_reflective', 'Reflective'],
  ];

  // ---- Team decision context: set when a person starts a decision from the Team Portal ----
  // The Save panel shows an explicit "save to team" checkbox; nothing is shared without it.
  function startTeamDecision(org, setView) {
    try { sessionStorage.setItem('nf_decision_org', JSON.stringify({ org: org.id, name: org.name || '', t: Date.now() })); } catch (_) {}
    track('team_decision_started', { organisation_id: org.id });
    setView('decisions');
  }
  function getDecisionContext() {
    try {
      const c = JSON.parse(sessionStorage.getItem('nf_decision_org') || 'null');
      if (!c || !c.org || Date.now() - c.t > 2 * 3600 * 1000) { sessionStorage.removeItem('nf_decision_org'); return null; }
      return c;
    } catch (_) { return null; }
  }
  function clearDecisionContext() { try { sessionStorage.removeItem('nf_decision_org'); } catch (_) {} }

  // ---- Recommended Practice: transparent rules over the existing team results ----
  // Transparent rule over the team averages (no bands, no new scores): the scale with the lowest team average of the
  // five CFI-2.0 scales decides the practice. Coordination maps to the integrated practice.
  const PRACTICES = {
    analytical: { mode: 'Analytical', title: 'Separate facts from assumptions', minutes: 7,
      steps: ['Pick one problem your team is facing right now.', 'Write two lists: what we know for certain, and what we are assuming.', 'Circle the one missing fact that would change the decision most, and decide who finds it out.'], lesson: 'Lesson 2: Mode Activation & Mental Control' },
    intuitive: { mode: 'Intuitive', title: 'Name the signals', minutes: 7,
      steps: ['Pick one problem your team is facing right now.', 'Each person writes three concerns, hunches or patterns they have noticed. No need to justify them yet.', 'Ask: which of these would we most regret ignoring?'], lesson: 'Lesson 2: Mode Activation & Mental Control' },
    associative: { mode: 'Associative', title: 'Find three alternatives', minutes: 7,
      steps: ['Pick one problem your team is facing right now.', 'Identify three alternative solutions. Make at least one of them unconventional.', 'For each, write one sentence on what would have to be true for it to work.'], lesson: 'Lesson 2: Mode Activation & Mental Control' },
    reflective: { mode: 'Reflective', title: 'Run a failure check', minutes: 7,
      steps: ['Pick one decision your team is about to make.', 'Imagine it has failed in three months. Write the three most likely reasons.', 'For each reason, write one thing you could do now to reduce the risk.'], lesson: 'Lesson 2: Mode Activation & Mental Control' },
    integrated: { mode: 'Integrated', title: 'Run one decision through all four modes', minutes: 10,
      steps: ['Pick one real decision. Write what you know and what is missing (Analytical).', 'Write the signals and concerns you may be overlooking (Intuitive).', 'List at least three options (Associative), then the main risks and assumptions behind each (Reflective).', 'Finish with one sentence: what will we do, and who owns it?'], lesson: 'Lesson 3: Synthesis & Decision Mastery', decision: true },
  };
  function recommendPractice(r) {
    if (!r || !r.ok) return { state: 'unavailable' };
    if (!r.unlocked) return { state: 'insufficient', completed: r.completed || 0, threshold: r.threshold };
    const d = r.avg_scores || {};
    const keys = ['analytical', 'intuitive', 'associative', 'reflective', 'coordination'];
    const vals = keys.map((k) => Number(d[k]));
    if (vals.some((v) => !isFinite(v))) return { state: 'general', kind: 'integrated', practice: PRACTICES.integrated, reason: 'Team results do not yet include enough detail to point to one scale, so this is a general practice.' };
    const round1 = (v) => Math.round(v * 10) / 10;
    const low = Math.min.apply(null, vals.map(round1));
    const lowest = keys.filter((k, i) => round1(vals[i]) === low);
    if (lowest.length !== 1) return { state: 'general', kind: 'integrated', practice: PRACTICES.integrated, reason: 'No single scale has the lowest average in your team results, so this is a general practice.' };
    const k = lowest[0];
    const kind = k === 'coordination' ? 'integrated' : k;
    return { state: 'ready', kind, practice: PRACTICES[kind], reason: DIM_LABELS[k] + ' has the lowest team average of the five CFI scores (' + round1(Number(d[k])) + ' out of 100). It is a place to start practising, not a verdict.' };
  }

  function PracticeCard({ org, go, setView, compact }) {
    const [r, setR] = useState(null);
    const [open, setOpen] = useState(false);
    useEffect(() => { let live = true; setR(null); rpc('org_team_results_cfi2', { p_org: org.id }).then((x) => { if (live) setR(x); }); return () => { live = false; }; }, [org.id]);
    const wrap = (kids) => h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Your team\u2019s recommended practice'), kids);
    if (!r) return wrap(h('div', { style: { color: C.muted, fontSize: 16 }, role: 'status' }, 'Loading...'));
    const rec = recommendPractice(r);
    const general = PRACTICES.integrated;
    let intro;
    if (rec.state === 'insufficient') intro = 'Team-specific recommendations appear once ' + rec.threshold + ' people have completed the assessment (' + rec.completed + ' so far). Until then, here is a general practice.';
    else if (rec.state === 'unavailable') intro = 'Team results are not available to your role right now, so here is a general practice.';
    else if (rec.state === 'general') intro = rec.reason;
    else intro = 'A suggested place to practise next is ' + (rec.kind === 'integrated' ? 'Integrated Thinking' : MODE_NAME[rec.kind] + ' Thinking') + '. ' + rec.reason;
    const p = rec.practice || general;
    return wrap(h('div', null,
      h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 12 } }, intro),
      h('div', { style: { ...syne, fontSize: 20, fontWeight: 800, marginBottom: 4 } }, p.title),
      h('div', { style: { fontSize: 15, color: C.muted, marginBottom: 14 } }, 'Time required: ' + p.minutes + ' minutes'),
      compact && !open ? h(Btn, { onClick: () => go('practice'), style: { padding: '10px 18px', fontSize: 14 } }, 'START PRACTICE') : null,
      !compact && !open ? h(Btn, { onClick: () => { setOpen(true); track('practice_started', { organisation_id: org.id, kind: rec.kind || 'general' }); }, style: { padding: '10px 18px', fontSize: 14 } }, 'START PRACTICE') : null,
      open ? h('div', null,
        h('ol', { style: { paddingLeft: 20, margin: '0 0 14px', fontSize: 16, lineHeight: 1.8 } }, p.steps.map((s, i) => h('li', { key: i }, s))),
        h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
          h(Btn, { variant: 'ghost', onClick: () => go('programme'), style: { padding: '10px 18px', fontSize: 14 } }, 'OPEN RELATED LESSON'),
          p.decision ? h(Btn, { onClick: () => startTeamDecision(org, setView), style: { padding: '10px 18px', fontSize: 14 } }, 'START A TEAM DECISION') : null),
        h('div', { style: { fontSize: 14, color: C.muted, marginTop: 10 } }, 'Related lesson: ' + p.lesson + '. Practice completion is not tracked; lesson progress is tracked in Training.')) : null));
  }

  function ChallengeCard({ org, role, go, compact }) {
    const [d, setD] = useState(null);
    const [f, setF] = useState({ ans_analytical: '', ans_intuitive: '', ans_associative: '', ans_reflective: '', option: null, reasoning: '' });
    const [busy, setBusy] = useState(false); const [msg, setMsg] = useState(null);
    const lead = role === 'owner' || role === 'admin';
    const load = () => rpc('org_current_challenge', { p_org: org.id }).then(setD);
    useEffect(() => { let live = true; setD(null); rpc('org_current_challenge', { p_org: org.id }).then((x) => { if (live) setD(x); }); return () => { live = false; }; }, [org.id]);
    const wrap = (kids) => h('div', { id: 'nf-challenge', style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'This week\u2019s thinking challenge'), kids);
    if (!d) return wrap(h('div', { style: { color: C.muted, fontSize: 16 }, role: 'status' }, 'Loading...'));
    if (!d.ok) return wrap(h('div', { role: 'alert' },
      h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 12 } }, lead && d.error === 'request_failed' ? 'The weekly challenge is not enabled on the database yet. Run migration_team_practice_loop.sql in the Supabase SQL editor, then reload.' : 'The weekly challenge is not available right now.'),
      h(Btn, { variant: 'ghost', onClick: () => { setD(null); load(); }, style: { padding: '10px 18px', fontSize: 14 } }, 'TRY AGAIN')));
    const c = d.challenge;
    if (!c) return wrap(h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7 } }, 'There is no challenge this week. A new one appears here as soon as it is published.'));
    const mine = d.my_response;
    const title = h('div', { style: { ...syne, fontSize: 20, fontWeight: 800, marginBottom: 8 } }, c.title);
    if (compact) return wrap(h('div', null, title,
      h('div', { style: { fontSize: 16, color: mine ? AC.success : C.muted, marginBottom: 14 } }, mine ? 'You submitted on ' + fmtDate(mine.submitted_at) + '.' : 'About ' + c.time_minutes + ' minutes. You have not submitted yet.'),
      h(Btn, { onClick: () => go('practice'), variant: mine ? 'ghost' : undefined, style: { padding: '10px 18px', fontSize: 14 } }, mine ? 'VIEW YOUR RESPONSE' : 'OPEN CHALLENGE')));
    const scenario = h('div', null, title, h('div', { style: { fontSize: 17, lineHeight: 1.8, marginBottom: 6 } }, c.scenario), h('div', { style: { fontSize: 14, color: C.muted, marginBottom: 18 } }, 'About ' + c.time_minutes + ' minutes. Open until ' + fmtDate(c.ends_on) + '.'));
    const opts = Array.isArray(c.options) ? c.options : [];
    if (mine) return wrap(h('div', null, scenario,
      h(Msg, { m: msg }),
      h('div', { style: { fontSize: 16, color: AC.success, marginBottom: 12 } }, 'Submitted on ' + fmtDate(mine.submitted_at) + '. Only you can see your answers.'),
      CHALLENGE_MODES.filter((m) => mine[m[1]]).map((m) => h('div', { key: m[0], style: { marginBottom: 12 } }, h('div', { style: label }, m[3]), h('div', { style: { fontSize: 16, lineHeight: 1.7 } }, mine[m[1]]))),
      h('div', { style: label }, 'Your recommendation'), h('div', { style: { fontSize: 16, fontWeight: 700, marginBottom: 6 } }, opts[mine.chosen_option] != null ? String(opts[mine.chosen_option]) : ''),
      h('div', { style: { fontSize: 16, lineHeight: 1.7 } }, mine.reasoning)));
    const set = (k, v) => setF((x) => Object.assign({}, x, { [k]: v }));
    const submit = async () => {
      if (f.option == null) { setMsg({ type: 'error', text: 'Choose the action you recommend.' }); return; }
      if (!f.reasoning.trim()) { setMsg({ type: 'error', text: 'Explain your reasoning in a sentence or two.' }); return; }
      setBusy(true); setMsg(null);
      const r = await rpc('submit_challenge_response', { p_org: org.id, p_challenge: c.id, p_analytical: f.ans_analytical, p_intuitive: f.ans_intuitive, p_associative: f.ans_associative, p_reflective: f.ans_reflective, p_option: f.option, p_reasoning: f.reasoning });
      setBusy(false);
      if (r && r.ok) { track('challenge_submitted', { organisation_id: org.id }); track('team_challenge_completed', { organisation_id: org.id }); setMsg({ type: 'ok', text: 'Saved. Thank you.' }); load(); }
      else if (r && r.error === 'already_submitted') { setMsg({ type: 'ok', text: 'You have already submitted this challenge.' }); load(); }
      else setMsg({ type: 'error', text: ERR[r && r.error] || 'Something went wrong. Please try again.' });
    };
    return wrap(h('div', null, scenario,
      CHALLENGE_MODES.map((m) => h('div', { key: m[0], style: { marginBottom: 14 } },
        h('label', { htmlFor: 'nfc-' + m[0], style: label }, m[3] + ' (optional)'),
        h('div', { style: { fontSize: 16, marginBottom: 6, lineHeight: 1.6 } }, c[m[2]]),
        h('textarea', { id: 'nfc-' + m[0], value: f[m[1]], maxLength: 2000, onChange: (e) => set(m[1], e.target.value), style: textareaStyle }))),
      h('div', { style: label }, 'Decision'),
      h('div', { style: { fontSize: 16, marginBottom: 8, lineHeight: 1.6 } }, c.decision_prompt),
      h('div', { role: 'radiogroup', style: { marginBottom: 12 } }, opts.map((o, i) => h('label', { key: i, style: { display: 'flex', gap: 10, alignItems: 'flex-start', padding: '10px 12px', marginBottom: 6, borderRadius: 12, cursor: 'pointer', fontSize: 16, lineHeight: 1.6, background: f.option === i ? AC.goldTint : '#FFFFFF', border: '2px solid ' + (f.option === i ? AC.goldDark : AC.border) } },
        h('input', { type: 'radio', name: 'nfc-option', checked: f.option === i, onChange: () => set('option', i), style: { marginTop: 3, width: 20, height: 20, accentColor: AC.goldDark, flex: '0 0 auto' } }), h('span', null, String(o))))),
      h('label', { htmlFor: 'nfc-reasoning', style: label }, 'Your reasoning'),
      h('textarea', { id: 'nfc-reasoning', value: f.reasoning, maxLength: 2000, onChange: (e) => set('reasoning', e.target.value), style: Object.assign({}, textareaStyle, { marginBottom: 12 }) }),
      h(Msg, { m: msg }),
      h(Btn, { onClick: submit, disabled: busy }, busy ? 'SAVING...' : 'SAVE MY RESPONSE'),
      h('div', { style: { fontSize: 14, color: C.muted, marginTop: 10 } }, 'You can submit once. Your answers are private to you; your team owner sees participation and the overall split of recommendations only.')));
  }

  function ChallengeSummary({ org }) {
    const [s, setS] = useState(null);
    const [tick, setTick] = useState(0);
    useEffect(() => { let live = true; setS(null); rpc('org_challenge_summary', { p_org: org.id }).then((x) => { if (live) setS(x); }); return () => { live = false; }; }, [org.id, tick]);
    const shell = (kids) => h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Team participation (owners and admins)'), kids);
    if (!s) return shell(h('div', { style: { color: C.muted, fontSize: 16 }, role: 'status' }, 'Loading...'));
    if (!s.ok) return shell(h('div', { role: 'alert' }, h('div', { style: { fontSize: 16, color: C.muted, marginBottom: 12 } }, 'Participation is not available right now.'), h(Btn, { variant: 'ghost', onClick: () => setTick((t) => t + 1), style: { padding: '10px 18px', fontSize: 14 } }, 'TRY AGAIN')));
    if (!s.challenge) return null;
    const dist = s.distribution || [];
    const used = dist.filter((x) => x.count > 0).length;
    return shell(h('div', null,
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(140px,100%),1fr))', gap: 14, marginBottom: 16 } },
        Stat('Eligible', s.eligible), Stat('Submitted', s.submitted), Stat('Participation', s.participation_pct + '%')),
      !s.unlocked ? h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7 } }, 'The split of recommendations appears once ' + s.threshold + ' people have submitted, which protects individuals. ' + s.submitted + ' so far.') :
      h('div', null, h('div', { style: label }, 'What the team recommended'),
        dist.map((x) => h('div', { key: x.option, style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid ' + C.border, fontSize: 16 } }, h('span', null, x.label), h('span', { style: mono }, String(x.count)))),
        h('div', { style: { fontSize: 16, lineHeight: 1.7, marginTop: 12 } }, used > 1 ? 'The team is split across ' + used + ' options. Use the discussion to find out why people chose differently.' : 'Everyone who submitted chose the same option. Ask what could make that choice wrong.')),
      h('div', { style: { fontSize: 14, color: C.muted, marginTop: 12, lineHeight: 1.7 } }, 'Individual answers and written reasoning are never shown to you. Written answers are not analysed automatically: ask people to share their reasoning when you discuss the challenge as a team.')));
  }

  function DecisionEntry({ org, setView, compact, role }) {
    const [d, setD] = useState(null); const [open, setOpen] = useState(null);
    useEffect(() => { let live = true; setD(null); rpc('org_recent_decisions', { p_org: org.id, p_limit: 10 }).then((x) => { if (live) setD(x); }); return () => { live = false; }; }, [org.id, compact]);
    const all = d && d.ok ? (d.decisions || []) : [];
    const list = all.slice(0, compact ? 1 : 5);
    const today = nfLocalDate();
    const isDue = (x) => !!x.review_date && x.review_date <= today && x.status !== 'reviewed';
    const dueN = all.filter(isDue).length, doneN = all.filter((x) => x.status === 'reviewed').length;
    const lead = role === 'owner' || role === 'admin';
    return h('div', { style: card({ marginBottom: 20 }) },
      h('div', { style: label }, 'Decision room'),
      h('div', { style: { ...syne, fontSize: 20, fontWeight: 800, marginBottom: 6 } }, 'Have a real decision to make?'),
      h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 14 } }, 'Work through the decision with your team using NeuralFusion\u2019s structured thinking process: facts, signals, alternatives, reflection, then a decision.'),
      h(Btn, { onClick: () => startTeamDecision(org, setView) }, 'START A TEAM DECISION'),
      lead && dueN > 0 ? h('div', { role: 'status', style: { marginTop: 16, padding: '12px 14px', borderLeft: '3px solid ' + AC.goldDark, background: AC.goldTint, fontSize: 16, lineHeight: 1.6 } }, dueN === 1 ? 'Decision review due: 1 team decision has reached its review date.' : 'Decision review due: ' + dueN + ' team decisions have reached their review date.', h('div', { style: { fontSize: 14, color: C.muted, marginTop: 4 } }, 'The person who saved each decision records what happened. Their written review stays with them.')) : null,
      h('div', { style: { marginTop: 18 } },
        h('div', { style: label }, compact ? 'Most recent team decision' : 'Recent team decisions'),
        !d ? h('div', { style: { color: C.muted, fontSize: 16 }, role: 'status' }, 'Loading...') :
        !d.ok ? h('div', { style: { color: C.muted, fontSize: 15, lineHeight: 1.7 }, role: 'alert' }, 'Team decisions are not available right now.') :
        list.length === 0 ? h('div', { style: { color: C.muted, fontSize: 16, lineHeight: 1.7 } }, 'No team decisions saved yet. When you save one to the team it appears here.') :
        list.map((x) => h('div', { key: x.id, style: { padding: '10px 0', borderTop: '1px solid ' + C.border } },
          h('button', { onClick: () => setOpen(open === x.id ? null : x.id), 'aria-expanded': open === x.id, style: { all: 'unset', cursor: 'pointer', display: 'block', width: '100%', fontSize: 16, fontWeight: 700, lineHeight: 1.5, color: C.text } }, x.title || x.decision || 'Decision'),
          h('div', { style: { fontFamily: AC.font, fontSize: 15, color: C.muted, marginTop: 4 } }, cap(x.status || 'open') + ' \u00b7 ' + fmtDate(x.created_at) + (x.review_date ? ' \u00b7 review ' + fmtDate(x.review_date) : '') + (isDue(x) ? ' \u00b7 review due' : '')),
          open === x.id ? h('div', { style: { fontSize: 16, lineHeight: 1.7, marginTop: 8 } },
            x.next_action ? h('div', null, h('strong', null, 'Agreed action: '), x.next_action) : null,
            x.responsible ? h('div', null, h('strong', null, 'Responsible: '), x.responsible) : null,
            x.mine ? h('div', { style: { marginTop: 8 } }, h(Btn, { variant: isDue(x) ? 'primary' : 'ghost', onClick: () => { if (isDue(x)) nfSetReviewFocus(x.id); setView('decisions'); }, style: { padding: '8px 14px', fontSize: 14 } }, isDue(x) ? 'REVIEW THIS DECISION' : 'OPEN IN MY DECISIONS')) : null) : null))));
  }

  function TabBar({ tabs, tab, setTab }) {
    return h('div', { role: 'tablist', 'aria-label': 'Team sections', style: { display: 'flex', gap: 8, marginBottom: 28, flexWrap: 'wrap' } }, tabs.map(([k, l]) => h('button', { key: k, type: 'button', role: 'tab', 'aria-selected': tab === k, className: 'nf-tab', onClick: () => setTab(k),
      style: { fontFamily: AC.font, fontSize: 16, fontWeight: 700, minHeight: 48, padding: '0 20px', cursor: 'pointer', borderRadius: 999, background: tab === k ? AC.goldTint : '#FFFFFF', color: tab === k ? AC.goldDark : AC.text, border: '1px solid ' + (tab === k ? AC.goldDark : AC.border) } }, l)));
  }

  // The Team workspace. Experience tabs (Overview, Learning Journey, Thinking Room, Challenges, Decision Lab, Insights)
  // come from team-experience.js (window.NF_TEAMX). Existing features are kept and surfaced inside those tabs:
  // team link and seats (Overview), facilitator guides (Journey), weekly challenge and recommended practice (Challenges),
  // individual decisions shared with the team (Decision Lab), assessment results (Insights).
  function Dashboard({ org, user, session, reload, setView, participant }) {
    const [tab, setTab] = useState('home');
    const [ov, setOv] = useState(null);
    const closeRef = React.useRef(null);
    const [nonce, setNonce] = useState(0);
    const refresh = async () => setOv(await rpc('org_overview', { p_org: org.id }));
    useEffect(() => { refresh(); }, [org.id]);
    const TX = window.NF_TEAMX;
    const role = (ov && ov.role) || org.role;
    const lead = role === 'owner' || role === 'admin';
    const changeTab = (k) => { if (closeRef.current) closeRef.current(); setNonce((n) => n + 1); setTab(k); };
    const go = (k) => changeTab(({ programme: 'journey', practice: 'challenges' })[k] || k);
    const ctx = TX ? TX.useTeamData({ org, ov, sb, user, role, setView, startAssessment: () => startAssessment(org, setView), track, setTab: changeTab }) : null;
    closeRef.current = ctx ? ctx.close : null;
    if (!ov) return h('div', { style: { color: C.muted } }, 'Loading...');
    if (!ov.ok) return h(Msg, { m: { type: 'error', text: errText(ov) } });
    const tabs = (TX ? TX.TAB_LABELS : [['home', 'Home']]).concat(lead && !participant ? [['team', 'People'], ['billing', 'Plan and Seats']] : []);
    const legacy = {
      home: () => lead && !participant ? h('div', { style: { marginTop: 4 } }, h(TeamLinkCard, { org, ov }),
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(150px,1fr))', gap: 14 } },
          Stat('Seats', ov.seats.used + ' / ' + ov.seats.limit), Stat('Completed', ov.completed), Stat('Awaiting assessment', ov.awaiting_assessment), Stat('Completion rate', ov.completion_rate + '%'))) : null,
      guides: () => h(ProgrammePanel, { key: org.id, org, role, setView, onStart: () => startAssessment(org, setView) }),
      weekly: () => h('div', null, h(ChallengeCard, { org, role, go }), lead ? h(ChallengeSummary, { org }) : null, h(PracticeCard, { org, go, setView })),
      decisions: () => h(DecisionEntry, { org, setView, role }),
      results: () => lead ? h('div', null, h(TeamLoopCard, { org, setView, go }), h(ResultsTab, { org })) : null,
    };
    return h('div', null,
      h(TabBar, { tabs, tab, setTab: changeTab }),
      TX && TX.TAB_KEYS.indexOf(tab) >= 0 ? h(TX.Section, { key: tab + ':' + nonce, tab, ctx, legacy }) : null,
      tab === 'team' && lead && !participant ? h(TeamTab, { org, role, refresh }) : null,
      tab === 'billing' && lead && !participant ? h(BillingTab, { org, ov }) : null,
      participant ? h('div', { style: { fontSize: 14, color: C.muted, marginTop: 16, lineHeight: 1.7 } }, org.name + ' sees aggregate team results and whether you have completed each step. Your individual answers, scores and private reflections are not shown to your organisation or teammates.') : null);
  }

  // Team insight as a living loop, not a static report: practising -> deciding -> learning -> practise next.
  // Uses only existing RPCs (org_challenge_summary, org_recent_decisions, org_team_results_cfi2 via PracticeCard). Shows counts
  // and the titles of decisions people chose to share with the team. Never individual answers, reasoning or reviews.
  function TeamLoopCard({ org, setView, go }) {
    const [s, setS] = useState(null); const [d, setD] = useState(null);
    useEffect(() => { let live = true; setS(null); setD(null);
      rpc('org_challenge_summary', { p_org: org.id }).then((x) => { if (live) setS(x); });
      rpc('org_recent_decisions', { p_org: org.id, p_limit: 10 }).then((x) => { if (live) setD(x); });
      return () => { live = false; }; }, [org.id]);
    const sec = (title, kids) => h('div', { style: { padding: '14px 0', borderTop: '1px solid ' + C.border } }, h('div', { style: label }, title), kids);
    const body = { fontSize: 16, lineHeight: 1.7 };
    const muted = { fontSize: 16, lineHeight: 1.7, color: C.muted };
    const today = nfLocalDate();
    const list = d && d.ok ? (d.decisions || []) : null;
    const reviewed = list ? list.filter((x) => x.status === 'reviewed').length : 0;
    const due = list ? list.filter((x) => x.review_date && x.review_date <= today && x.status !== 'reviewed').length : 0;
    return h('div', null,
      h('div', { style: card({ marginBottom: 20 }) },
        h('div', { style: label }, 'The team loop'),
        h('div', { style: { ...syne, fontSize: 20, fontWeight: 800, marginBottom: 4 } }, 'Practise, decide, review, learn'),
        sec('What the team is practising', !s ? h('div', { style: muted, role: 'status' }, 'Loading...')
          : (!s.ok || !s.challenge) ? h('div', { style: muted }, 'No weekly challenge to report yet.')
          : h('div', { style: body }, s.submitted + ' of ' + s.eligible + ' people have submitted this week\u2019s challenge (' + s.participation_pct + '%).')),
        sec('What the team is deciding', !d ? h('div', { style: muted, role: 'status' }, 'Loading...')
          : !list ? h('div', { style: muted }, 'Team decisions are not available right now.')
          : list.length === 0 ? h('div', { style: muted }, 'No team decisions saved yet. Start one from the Practice tab.')
          : h('div', null, list.slice(0, 3).map((x) => h('div', { key: x.id, style: { ...body, padding: '4px 0' } }, (x.title || x.decision || 'Decision') , h('span', { style: { color: C.muted } }, ' \u00b7 ' + fmtDate(x.created_at)))))),
        sec('What the team is learning', !list ? h('div', { style: muted }, list === null && d ? 'Not available right now.' : 'Loading...')
          : list.length === 0 ? h('div', { style: muted }, 'Reviews appear here once the team has saved decisions.')
          : h('div', { style: body }, reviewed + ' of ' + list.length + ' recent decisions have been reviewed.' + (due > 0 ? ' ' + due + (due === 1 ? ' is' : ' are') + ' due for review.' : ''),
              h('div', { style: { fontSize: 14, color: C.muted, marginTop: 4 } }, 'Each person records their own review. Written reflections are not shown here.'))),
        sec('Where the team should practise next', h('div', { style: { fontSize: 14, color: C.muted } }, 'From your team\u2019s results, using the same published rules as before:'))),
      h(PracticeCard, { org, go, setView, compact: true }));
  }

  const DIM_LABELS = { analytical: 'Analytical', intuitive: 'Intuitive', associative: 'Associative', reflective: 'Reflective', coordination: 'Coordination' };
  // Team Fragmentation: the same formula as an individual result (cfiFragmentation), applied to the five TEAM AVERAGES.
  // Computed in the browser, so the team RPCs and database need no change. Null when any average is missing.
  // It describes the team's average pattern. It is not the average of each member's own Fragmentation, and individuals are never shown.
  function teamFragmentation(avg) {
    if (!avg) return null;
    const v = { A: Number(avg.analytical), I: Number(avg.intuitive), S: Number(avg.associative), R: Number(avg.reflective), C: Number(avg.coordination) };
    if (Object.keys(v).some((k) => avg[{ A: 'analytical', I: 'intuitive', S: 'associative', R: 'reflective', C: 'coordination' }[k]] == null || !isFinite(v[k]))) return null;
    return cfiFragmentation(v);
  }
  function ResultsTab({ org }) {
    const [r, setR] = useState(null);
    useEffect(() => { rpc('org_team_results_cfi2', { p_org: org.id }).then((x) => { setR(x); if (x && x.unlocked) track('team_report_unlocked', { organisation_id: org.id }); }); }, [org.id]);
    if (!r) return h('div', { style: { color: C.muted } }, 'Loading...');
    if (!r.ok) return h(Msg, { m: { type: 'error', text: errText(r) } });
    if (!r.unlocked) return h('div', { style: card() }, h('div', { style: { ...syne, fontSize: 20, fontWeight: 800, marginBottom: 10 } }, 'Team results are not available yet'),
      h('div', { style: { color: C.muted, lineHeight: 1.7, fontSize: 16 } }, 'To protect individual privacy, aggregate insight appears once ' + r.threshold + ' people have completed the CFI. ' + r.completed + ' of ' + r.members + ' members have completed it so far.'));
    const sc = r.avg_scores || {};
    return h('div', null,
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(200px,1fr))', gap: 14, marginBottom: 20 } },
        Stat('Completed', r.completed + ' of ' + r.members), Stat('Instrument', r.assessment_version || CFI_VERSION)),
      h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Average score by scale'),
        Object.keys(DIM_LABELS).map((k) => h('div', { key: k, style: { display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid ' + C.border, fontSize: 16 } }, h('span', null, DIM_LABELS[k]), h('span', { style: { ...mono, color: C.cyanBright } }, sc[k] == null ? 'n/a' : sc[k]))),
        h('div', { key: 'frag', style: { display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid ' + C.border, fontSize: 16 } }, h('span', null, 'Fragmentation (derived, lower = more integrated)'), h('span', { style: { ...mono, color: C.cyanBright } }, teamFragmentation(sc) == null ? 'n/a' : teamFragmentation(sc))),
        h('div', { style: { fontSize: 14, color: C.muted, marginTop: 12, lineHeight: 1.6 } }, 'Values are team averages of 0 to 100 scale scores from CFI-2.0. A higher average means team members reported that kind of thinking more often, not that it is better. Fragmentation is worked out from the five team averages (Coordination and the gap between the highest and lowest mode), so it describes the team\u2019s average pattern, not any one person. These describe thinking patterns reported on the CFI, not personality, health or clinical status. Individual results are never shown.')),
      h(TeamDevelopment, { org }));
  }

  // ── Team development over time (pre/post). Server contract: org_team_progress_cfi2(p_org) ──
  // See migration_cfi2_teams.sql. Until that function exists, rpc() returns { ok:false } and this card says
  // "not available right now" (it never invents numbers). All figures are aggregates over people who retook the CFI.
  // change = latest - baseline, per scale: positive = the team reported that kind of thinking MORE often. It is not a quality judgement.
  const teamNum = (v) => (v === null || v === undefined || isNaN(Number(v))) ? '\u2013' : String(Math.round(Number(v) * 10) / 10);
  function TeamDevelopmentView({ r, onRetry }) {
    const shell = (kids) => h('div', { style: card({ marginTop: 20 }) }, h('div', { style: label }, 'Team development over time'), kids);
    if (!r) return shell(h('div', { style: { color: C.muted, fontSize: 16 }, role: 'status' }, 'Loading...'));
    if (!r.ok) return shell(h('div', { role: 'alert' },
      h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 12 } }, "The before-and-after comparison isn't available right now."),
      h(Btn, { variant: 'ghost', onClick: onRetry }, 'TRY AGAIN')));
    if (!r.unlocked) return shell(h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7 } },
      'To protect individual privacy, the comparison appears once ' + r.threshold + ' people have shared a retest. ' + (r.members_with_retest || 0) + ' so far. Members choose whether to share when they retake the CFI.'));
    const b = r.avg_scores_baseline || {}, l = r.avg_scores_latest || {};
    const ch = Number(l.coordination) - Number(b.coordination);
    const meaning = !isFinite(ch) ? 'The team Coordination average could not be compared.'
      : ch > 0 ? 'Team Coordination is up ' + teamNum(ch) + ' points from the starting assessment.'
      : ch < 0 ? 'Team Coordination is down ' + teamNum(-ch) + ' points from the starting assessment.'
      : 'Team Coordination is unchanged from the starting assessment.';
    return shell([
      h('div', { key: 's', style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(180px,100%),1fr))', gap: 14, marginBottom: 16 } },
        Stat('Starting Coordination', teamNum(b.coordination), 'Team average, 0 to 100'), Stat('Retest Coordination', teamNum(l.coordination), 'Team average, 0 to 100'), Stat('People included', r.members_with_retest, 'Retook the CFI')),
      h('div', { key: 'm', style: { fontSize: 16, color: C.text, lineHeight: 1.8, marginBottom: 16 } }, meaning),
      h('div', { key: 'd', style: { marginBottom: 12 } }, Object.keys(DIM_LABELS).map((k) => h('div', { key: k, style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid ' + C.border, fontSize: 16 } },
        h('span', null, DIM_LABELS[k]), h('span', { style: mono }, teamNum(b[k]) + ' \u2192 ' + teamNum(l[k])))).concat([h('div', { key: 'frag', style: { display: 'flex', justifyContent: 'space-between', gap: 12, padding: '10px 0', borderBottom: '1px solid ' + C.border, fontSize: 16 } },
        h('span', null, 'Fragmentation (lower = more integrated)'), h('span', { style: mono }, teamNum(teamFragmentation(b)) + ' \u2192 ' + teamNum(teamFragmentation(l))))])),
      h('div', { key: 'c', style: { fontSize: 15, color: C.muted, lineHeight: 1.7 } }, 'Only people who chose to share a retest are included, so this can differ from the whole team. It uses each person\u2019s first shared retest and updates only when a whole group of ' + (r.batch_size || r.threshold || 5) + ' more people has shared, which protects individuals. These are self-reported answers at two points in time: they show what changed, not what caused it. Scores are out of 100, and a higher score means that kind of thinking was reported more often.'),
    ]);
  }
  function TeamDevelopment({ org }) {
    const [r, setR] = useState(null);
    const [tick, setTick] = useState(0);
    useEffect(() => { let live = true; setR(null); rpc('org_team_progress_cfi2', { p_org: org.id }).then((x) => { if (live) setR(x); }); return () => { live = false; }; }, [org.id, tick]);
    return h(TeamDevelopmentView, { r, onRetry: () => setTick((t) => t + 1) });
  }

  function TeamTab({ org, role, refresh }) {
    const [data, setData] = useState(null); const [msg, setMsg] = useState(null);
    const load = async () => setData(await rpc('list_org_members', { p_org: org.id }));
    useEffect(() => { load(); }, [org.id]);
    const act = async (fn, args) => { const r = await rpc(fn, args); setMsg(r && r.ok ? { type: 'ok', text: 'Updated.' } : { type: 'error', text: errText(r) }); load(); refresh(); };
    return h('div', null, h(Msg, { m: msg }),
      h('div', { style: card() }, h('div', { style: label }, 'People'),
        !data || !data.members ? 'Loading...' : data.members.map((m) => h('div', { key: m.user_id, style: { display: 'flex', justifyContent: 'space-between', gap: 8, padding: '10px 0', borderBottom: '1px solid ' + C.border, flexWrap: 'wrap', alignItems: 'center', fontSize: 16 } },
          h('div', { style: { overflowWrap: 'anywhere', minWidth: 0 } }, m.email || 'Unknown email'),
          h('div', { style: { display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' } },
            h('span', { style: pill(m.completed ? AC.success : AC.muted, m.completed ? AC.successTint : AC.surfaceAlt) }, m.completed ? 'Completed' : 'Not yet completed'),
            m.role === 'owner' ? h('span', { style: pill(AC.goldDark, AC.goldTint) }, 'Owner') :
            [role === 'owner' ? h('select', { key: 's', 'aria-label': 'Role for ' + (m.email || 'member'), value: m.role, onChange: (e) => act('set_member_role', { p_org: org.id, p_user: m.user_id, p_role: e.target.value }), style: Object.assign({}, inputStyle, { width: 'auto', padding: '6px 10px' }) }, ['participant', 'admin'].map((x) => h('option', { key: x, value: x }, cap(x)))) : h('span', { key: 'r', style: pill(AC.muted, AC.surfaceAlt) }, cap(m.role || 'participant')),
             (role === 'owner' || m.role === 'participant') ? h('button', { key: 'x', onClick: () => { if (window.confirm('Remove this member? Their seat is freed.')) act('remove_org_member', { p_org: org.id, p_user: m.user_id }); }, style: { fontFamily: AC.font, fontSize: 15, fontWeight: 700, background: '#FFFFFF', border: '1px solid #FCA5A5', color: AC.error, padding: '0 16px', minHeight: 44, borderRadius: 12, cursor: 'pointer' } }, 'Remove') : null]))),
        h('div', { style: { fontSize: 14, color: C.muted, marginTop: 12 } }, 'You see completion status only. Individual scores are never shown to team owners. To add people, share your team link from the Home tab.')));
  }

  function BillingTab({ org, ov }) {
    const row = (l, v) => h('div', { key: l, style: { display: 'flex', justifyContent: 'space-between', padding: '10px 0', borderBottom: '1px solid ' + C.border, fontSize: 16 } }, h('span', { style: { color: C.muted } }, l), h('span', null, v));
    const seatMail = 'mailto:' + FOUNDER_EMAIL + '?subject=' + encodeURIComponent('Seat request: ' + org.name) + '&body=' + encodeURIComponent('Organisation: ' + org.name + '\nSeats needed:\n');
    return h('div', null,
      h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Your plan'),
        row('Organisation', org.name), row('Plan', (ov.plan && ov.plan.name) || 'Team'), row('Seats', ov.seats.limit), row('Used seats', ov.seats.used), row('Remaining seats', ov.seats.remaining),
        row('Created', ov.purchase_date ? new Date(ov.purchase_date).toLocaleDateString() : 'n/a')),
      h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Team pilot'), h('div', { style: { fontSize: 16, color: C.muted, lineHeight: 1.7, marginBottom: 16 } }, 'The 4-Week Team Pilot is $300 total for 10 participants and full training access. Request it through the enquiry form and we will reply with next steps.'), h(LinkBtn, { href: PILOT_ENQUIRY_URL, onClick: () => track('team_pilot_requested', { where: 'billing' }) }, 'REQUEST YOUR TEAM PILOT')),
      h('div', { style: { fontSize: 15, color: C.muted, lineHeight: 1.7 } }, 'Already paid or need a different number of seats? ', h('a', { href: seatMail, style: { color: C.cyan } }, 'Email us'), ' with your team name and we will update your seat limit.'));
  }

  function ProgrammePanel({ org, role, setView, onStart }) {
    const useStyles = (window.NF_TRAINING && window.NF_TRAINING.useTeamStyles) || function () {};
    useStyles();
    const [st, setSt] = useState(null); const [sum, setSum] = useState(null); const [msg, setMsg] = useState(null);
    const [seatLimit, setSeatLimit] = useState(null);
    const lead = role === 'owner' || role === 'admin';
    const loadSum = () => rpc('org_programme_summary', { p_org: org.id }).then(setSum);
    useEffect(() => { rpc('org_programme_state', { p_org: org.id }).then(setSt); if (lead) loadSum(); rpc('org_overview', { p_org: org.id }).then((o) => { if (o && o.ok && o.seats && o.seats.limit != null) setSeatLimit(Number(o.seats.limit)); }); }, [org.id]);
    const ENT = window.NF_TRAINING;
    const wrap = (kids) => h('div', { style: { marginTop: 8 } }, h('div', { style: Object.assign({}, eyebrow, { marginBottom: 12 }) }, 'TRAINING PROGRAMME'), kids);
    if (!ENT) return null;
    if (!st) return wrap(h('div', { style: { color: C.muted } }, 'Loading...'));
    if (!st.ok) return wrap(h(Msg, { m: { type: 'error', text: st.error === 'request_failed' ? 'Training is not enabled on the database yet. Run migration_unified_programme.sql.' : errText(st) } }));
    if (!st.unlocked) return wrap(h('div', { style: card({ maxWidth: 640 }) }, h('div', { style: { fontSize: 17, lineHeight: 1.8, marginBottom: 16 } }, 'The five-lesson training programme opens as soon as you complete the team assessment.'), onStart ? h(Btn, { onClick: onStart }, 'START ASSESSMENT') : null));
    const done = st.completed_lessons || [];
    const openCount = ENT.teamOpenLessons ? ENT.teamOpenLessons(seatLimit) : 5;
    const mark = async (n) => {
      setMsg(null);
      if (n > openCount) return;
      const r = await rpc('org_mark_lesson', { p_org: org.id, p_lesson: n });
      if (r && r.ok) { setSt((x) => Object.assign({}, x, { completed_lessons: Array.from(new Set((x.completed_lessons || []).concat([n]))).sort((a, b) => a - b) })); if (lead) loadSum(); }
      else setMsg({ type: 'error', text: errText(r) });
    };
    const sumBox = lead && sum ? h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Team training progress'),
      sum.ok && sum.unlocked
        ? h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(110px,1fr))', gap: 12 } }, (sum.lessons || []).map((l) => h('div', { key: l.num, style: { fontSize: 14, color: C.muted } }, h('div', { style: { ...syne, fontSize: 24, fontWeight: 800, color: C.cyanBright } }, l.completed == null ? 'under ' + sum.threshold : l.completed), 'Lesson ' + l.num + ' completed')))
        : h('div', { style: { fontSize: 15, color: C.muted, lineHeight: 1.7 } }, sum.ok ? (sum.started || 0) + ' people have started. Progress counts appear once ' + sum.threshold + ' have started, which protects individuals.' : 'Team progress is not available yet.')) : null;
    const retake = setView && done.length >= openCount ? h('div', { style: card({ marginTop: 20 }) }, h('div', { style: label }, 'Measure again'),
      h('div', { style: { fontSize: 16, lineHeight: 1.8, marginBottom: 14 } }, 'You have finished the programme. Take the CFI again to see your own change. After your result you can choose to share it, and your organisation only ever sees team averages.'),
      h(Btn, { onClick: () => setView('cfi') }, 'RETAKE THE CFI')) : null;
    return wrap(h('div', null,
      h('div', { style: { fontSize: 15, color: C.muted, marginBottom: 14 } }, done.length + ' of ' + openCount + ' open lessons completed' + (lead ? '. You can run these sessions with your team.' : '.')),
      sumBox, h(Msg, { m: msg }),
      h('div', { className: 'nf-team', style: { minHeight: 0, borderRadius: 16, overflow: 'hidden' } }, h(ENT.TeamProgrammeView, { session: { org: org.id }, done, onDone: mark, openCount, seatLimit })),
      retake));
  }

  function ParticipantPanel({ org, setView, user, session }) {
    return h(Dashboard, { org, user, session, reload: function () {}, setView, participant: true });
  }

  // ====================================================================
  // JOIN PAGE: the team link (auto-join, straight to assessment)
  // ====================================================================
  function JoinPage({ user, session, setShowAuth, openAuth, setView, onOrgsChanged }) {
    const [token] = useState(() => { try { return localStorage.getItem('nf_team_token'); } catch (_) { return null; } });
    const [pv, setPv] = useState(null); const [msg, setMsg] = useState(null); const [busy, setBusy] = useState(false);
    const started = React.useRef(false);
    const dropToken = () => { try { localStorage.removeItem('nf_team_token'); } catch (_) {} };
    useEffect(() => {
      if (!token) { setPv({ ok: false, error: 'invalid_team_link' }); return; }
      rpc('get_team_join_preview', { p_token: token }).then((x) => { if (!x || !x.ok) { dropToken(); setPv({ ok: false, error: 'invalid_team_link' }); } else setPv(x); });
    }, [token]);
    const joinTeam = async () => {
      setBusy(true); setMsg(null);
      const r = await rpc('join_team_by_link', { p_token: token });
      setBusy(false);
      if (!r || !r.ok) { started.current = false; setMsg({ type: 'error', text: errText(r) }); return; }
      track('team_joined', { organisation_id: r.organisation_id });
      dropToken();
      try { sessionStorage.setItem('nf_active_org', r.organisation_id); } catch (_) {}
      if (onOrgsChanged) loadMyOrgs().then(onOrgsChanged);
      if (!r.already_member) startAssessment({ id: r.organisation_id }, setView); else setView('org');
    };
    useEffect(() => {
      if (!user || !session || !pv || !pv.ok || started.current) return;
      started.current = true; joinTeam();
    }, [user && user.id, session && session.access_token, pv]);
    if (!pv) return Shell(h('div', { style: { color: C.muted } }, 'Loading...'));
    if (!pv.ok) return Shell(h('div', { style: card({ maxWidth: 600, margin: '0 auto' }) }, h(Msg, { m: { type: 'error', text: errText(pv) } }), h(Btn, { variant: 'ghost', onClick: () => setView('home') }, 'GO HOME')));
    const orgName = pv.org_name;
    return Shell(h('div', { style: card({ maxWidth: 600, margin: '0 auto' }) },
      h('div', { style: Object.assign({}, eyebrow, { marginBottom: 12 }) }, 'JOIN YOUR TEAM'),
      h('div', { style: { ...syne, fontSize: 26, fontWeight: 800, marginBottom: 12 } }, orgName),
      h('div', { style: { fontSize: 17, lineHeight: 1.8, marginBottom: 16 } }, 'Take the 40-question thinking assessment (about eight minutes), then follow a short training programme with your team.'),
      h('div', { style: { fontSize: 15, color: C.muted, marginBottom: 20, lineHeight: 1.7 } }, orgName + ' sees aggregate team results and whether you completed each step. It does not see your individual answers or score.'),
      h(Msg, { m: msg }),
      user ? h(Btn, { onClick: joinTeam, disabled: busy }, busy ? 'JOINING...' : (msg ? 'TRY AGAIN' : 'JOIN NOW'))
           : h('div', { style: { display: 'flex', gap: 10, flexWrap: 'wrap' } },
               h(Btn, { onClick: () => (openAuth ? openAuth('signup') : setShowAuth(true)) }, 'CREATE FREE ACCOUNT TO JOIN'),
               h(Btn, { variant: 'ghost', onClick: () => (openAuth ? openAuth('login') : setShowAuth(true)) }, 'I HAVE AN ACCOUNT'))));
  }

  // ====================================================================
  // ADMIN > TEAMS: seats, on/off and report threshold (platform admin only;
  // enforced by RLS and each RPC's own is_admin check)
  // ====================================================================
  function AdminTeamsPanel({ onChanged }) {
    const [orgs, setOrgs] = useState(null); const [msg, setMsg] = useState(null); const [thr, setThr] = useState('5');
    const load = async () => {
      const r = await rpc('admin_list_organisations');
      if (r && r.ok && Array.isArray(r.organisations)) setOrgs(r.organisations);
      else { const { data } = await sb.from('organisations').select('*').order('created_at', { ascending: false }); setOrgs(data || []); }
      const t = await getPlatformSetting('org_min_report_threshold'); setThr(String(parseInt(t) || 5));
    };
    useEffect(() => { load(); }, []);
    const editSeats = async (o) => {
      const v = window.prompt('Seat limit for ' + o.name, String(o.seat_limit));
      if (v === null) return;
      const st = parseInt(v, 10);
      if (!(st >= 1 && st <= 100000)) { setMsg({ type: 'error', text: ERR.invalid_seats }); return; }
      const { data, error } = await sb.rpc('admin_set_org_seats', { p_org: o.id, p_seats: st });
      if (error) { console.error('[admin_set_org_seats]', error); setMsg({ type: 'error', text: ERR.server_error }); return; }
      if (!data || !data.ok) { setMsg({ type: 'error', text: errText(data) }); return; }
      setMsg({ type: 'ok', text: 'Seat limit updated.' }); load();
    };
    // Permanently deletes a team, its members/join link and every CFI result linked to the team.
    // Server-side: admin_delete_organisation (platform admin only). Requires typing the team name.
    const deleteTeam = async (o) => {
      const typed = window.prompt('This permanently deletes the team "' + o.name + '", its members and join link, and ALL CFI results linked to this team. This cannot be undone.\n\nType the team name to confirm:');
      if (typed === null) return;
      if (typed.trim() !== String(o.name).trim()) { setMsg({ type: 'error', text: 'Team name did not match. Nothing was deleted.' }); return; }
      const { data, error } = await sb.rpc('admin_delete_organisation', { p_org: o.id, p_delete_results: true });
      if (error) { console.error('[admin_delete_organisation]', error); setMsg({ type: 'error', text: ERR.server_error }); return; }
      if (!data || !data.ok) { setMsg({ type: 'error', text: errText(data) }); return; }
      const n = data.deleted_results != null ? data.deleted_results : 0;
      setMsg({ type: 'ok', text: 'Team deleted, with ' + n + ' CFI result' + (n === 1 ? '' : 's') + '.' });
      load(); if (typeof onChanged === 'function') onChanged();
    };
    const saveThreshold = async () => {
      const { error } = await sb.from('platform_settings').upsert({ key: 'org_min_report_threshold', value: Math.max(2, parseInt(thr) || 5) }, { onConflict: 'key' });
      setMsg(error ? { type: 'error', text: ERR.server_error } : { type: 'ok', text: 'Saved.' });
    };
    const cell = { padding: '8px 6px', fontSize: 14, borderBottom: '1px solid ' + C.border };
    const list = orgs || [];
    const [creators, setCreators] = useState(null); const [apEmail, setApEmail] = useState(''); const [apBusy, setApBusy] = useState(false);
    const loadCreators = async () => { const r = await rpc('admin_list_team_creators'); setCreators(r && r.ok && Array.isArray(r.creators) ? r.creators : []); };
    useEffect(() => { loadCreators(); }, []);
    const approve = async () => {
      const e = apEmail.trim();
      if (!e) { setMsg({ type: 'error', text: ERR.invalid_email }); return; }
      setApBusy(true); const r = await rpc('admin_approve_team_creator', { p_email: e }); setApBusy(false);
      if (!r || !r.ok) { setMsg({ type: 'error', text: errText(r) }); return; }
      setApEmail(''); setMsg({ type: 'ok', text: e + ' can now create a team.' }); loadCreators();
    };
    const revoke = async (c) => {
      if (!window.confirm('Remove team creation access for ' + c.email + '? Teams they already created stay as they are.')) return;
      const r = await rpc('admin_revoke_team_creator', { p_user: c.user_id });
      if (!r || !r.ok) { setMsg({ type: 'error', text: errText(r) }); return; }
      loadCreators();
    };
    return h('div', { style: { marginBottom: 24 } }, h(Msg, { m: msg }),
      h('div', { style: card({ marginBottom: 20 }) }, h('div', { style: label }, 'Approved team creators (' + (creators ? creators.length : '...') + ')'),
        h('div', { style: { fontSize: 15, color: C.muted, lineHeight: 1.6, marginBottom: 12 } }, 'Only approved accounts can create a team. The person must already have signed up. Approve them with the email they signed up with, then they create their team and share the link.'),
        h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', marginBottom: 14 } },
          h('input', { type: 'email', value: apEmail, placeholder: 'person@organisation.com', 'aria-label': 'Email to approve', onChange: (e) => setApEmail(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') approve(); }, style: Object.assign({}, inputStyle, { flex: '1 1 260px', width: 'auto' }) }),
          h(Btn, { onClick: approve, disabled: apBusy, style: { padding: '8px 18px' } }, apBusy ? 'APPROVING...' : 'APPROVE')),
        creators === null ? h('div', { style: { color: C.muted, fontSize: 15 } }, 'Loading...') :
        creators.length === 0 ? h('div', { style: { color: C.muted, fontSize: 15 } }, 'No approved creators yet.') :
        creators.map((c) => h('div', { key: c.user_id, style: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center', padding: '8px 0', borderTop: '1px solid ' + C.border, flexWrap: 'wrap' } },
          h('span', { style: { overflowWrap: 'anywhere', fontSize: 15 } }, c.email, h('span', { style: { color: C.muted, marginLeft: 8, fontSize: 13 } }, c.approved_at ? new Date(c.approved_at).toLocaleDateString() : '')),
          h('button', { onClick: () => revoke(c), style: { fontFamily: AC.font, fontSize: 14, fontWeight: 700, background: '#FFFFFF', border: '1px solid ' + C.border, color: AC.error, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' } }, 'Remove')))),
      h('div', { style: card({ marginBottom: 20, overflowX: 'auto' }) }, h('div', { style: label }, 'Teams (' + list.length + ')'),
        orgs === null ? h('div', { style: { color: C.muted, fontSize: 15 } }, 'Loading...') :
        list.length === 0 ? h('div', { style: { color: C.muted, fontSize: 15 } }, 'No teams yet. Teams appear here as people create them.') :
        h('table', { style: { width: '100%', borderCollapse: 'collapse', color: C.text } }, h('thead', null, h('tr', null, ['Team', 'Owner', 'Seats used', 'Completed', 'Created', 'Seat limit', 'Active', 'Delete'].map((x) => h('th', { key: x, style: Object.assign({}, cell, { fontWeight: 700, color: C.muted, textAlign: 'left' }) }, x)))),
          h('tbody', null, list.map((o) => h('tr', { key: o.id },
            [o.name, o.owner_email || 'n/a', (o.active_members != null ? o.active_members : 'n/a') + ' / ' + o.seat_limit, o.completed != null ? o.completed : 'n/a', o.created_at ? new Date(o.created_at).toLocaleDateString() : 'n/a'].map((v, i) => h('td', { key: i, style: cell }, String(v))),
            h('td', { style: cell }, h('button', { onClick: () => editSeats(o), style: { fontFamily: AC.font, fontSize: 14, fontWeight: 700, background: '#FFFFFF', border: '1px solid ' + C.border, color: C.cyan, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' } }, 'Edit')),
            h('td', { style: cell }, h('button', { onClick: async () => { await rpc('admin_set_org_active', { p_org: o.id, p_active: !o.is_active }); load(); }, style: { fontFamily: AC.font, fontSize: 14, fontWeight: 700, background: '#FFFFFF', border: '1px solid ' + C.border, color: o.is_active ? AC.success : AC.error, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' } }, o.is_active ? 'On' : 'Off')),
            h('td', { style: cell }, h('button', { onClick: () => deleteTeam(o), style: { fontFamily: AC.font, fontSize: 14, fontWeight: 700, background: AC.errorTint, border: '1px solid #FCA5A5', color: AC.error, padding: '6px 12px', borderRadius: 8, cursor: 'pointer' } }, 'Delete team'))))))),
      h('div', { style: card() }, h('div', { style: label }, 'Minimum completions before aggregate team results are shown'),
        h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap' } }, h('input', { type: 'number', min: 2, value: thr, onChange: (e) => setThr(e.target.value), style: Object.assign({}, inputStyle, { width: 120 }) }), h(Btn, { onClick: saveThreshold, style: { padding: '8px 16px' } }, 'SAVE'))));
  }

  // A render error in the portal must never blank the whole site: catch it and offer a reload.
  class PortalBoundary extends React.Component {
    constructor(p) { super(p); this.state = { failed: false }; }
    static getDerivedStateFromError() { return { failed: true }; }
    componentDidCatch(e) { console.error('[NF_ORG render error]', e); }
    render() {
      if (!this.state.failed) return this.props.children;
      return Shell(h('div', { role: 'alert', style: card({ maxWidth: 600, margin: '0 auto', textAlign: 'center' }) },
        h('div', { style: Object.assign({}, eyebrow, { marginBottom: 12 }) }, 'Something went wrong'),
        h('p', { style: { fontSize: 18, lineHeight: 1.7, marginBottom: 20 } }, 'This page hit a problem. Your data is safe. Please reload and try again.'),
        h(Btn, { onClick: () => window.location.reload() }, 'Reload page')));
    }
  }
  const guard = (Comp) => function Guarded(props) { return h(PortalBoundary, null, h(Comp, props)); };
  // The admin screen shares the light CFI look; the teams panel renders directly on it.
  function AdminTeamsFrame(props) {
    useEffect(ensurePortalStyles, []);
    return h('div', { className: 'nf-portal', style: { background: 'transparent', color: AC.text, padding: 0, fontFamily: AC.font, minHeight: 0 } }, h(AdminTeamsPanel, { onChanged: props && props.onChanged }));
  }

  window.NF_ORG = { TeamsLanding: guard(TeamsLanding), OrgPortal: guard(OrgPortal), JoinPage: guard(JoinPage), AdminTeamsPanel: guard(AdminTeamsFrame), initialView, loadMyOrgs, afterCfiSaved, track, getDecisionContext, clearDecisionContext, recommendPractice };
})();

    // ═══ NEURALFUSION_ORG_MODULE_END ═══

    // === NEURALFUSION_LEADS_MODULE_START ===
    // Admin > Leads: inbound business leads (corporate, academic, executive, research, partnership, general).
    // All reads and writes go through the admin_* Supabase functions, which re-check profiles.is_admin on the
    // server (see migration_business_leads.sql). Ordinary signed-in users receive a not_authorised error.
(function () {
  const h = React.createElement;
  const { useState, useEffect } = React;
  const AC = {
    bg: '#FFFFFF', surfaceAlt: '#F9FAFB', text: '#111827', muted: '#4B5563', border: '#D1D5DB',
    gold: '#E8B931', goldDark: '#0A2A6B', goldTint: '#FFF6DB',
    error: '#B91C1C', errorTint: '#FEF2F2', success: '#166534', successTint: '#F0FDF4',
    font: "'Atkinson Hyperlegible', 'Inter', -apple-system, sans-serif",
  };
  const STATUSES = [
    ['new', 'New'], ['contacted', 'Contacted'], ['qualified', 'Qualified'], ['meeting_scheduled', 'Meeting Scheduled'],
    ['proposal_sent', 'Proposal Sent'], ['converted', 'Converted'], ['not_interested', 'Not Interested'],
  ];
  const CATEGORIES = [
    ['corporate', 'Corporate'], ['academic', 'Academic'], ['executive', 'Executive'],
    ['research', 'Research'], ['partnership', 'Partnership'], ['general', 'General enquiry'],
  ];
  const label = (list, v) => { const f = list.find(x => x[0] === v); return f ? f[1] : (v || ''); };
  const fmtDate = (iso) => { try { return new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: '2-digit', hour: '2-digit', minute: '2-digit' }); } catch (_) { return iso || ''; } };
  const today = () => new Date().toISOString().slice(0, 10);
  let leadsFullListAvailable = true; // flips to false if migration_lead_management.sql has not been run yet

  const inputStyle = { fontFamily: AC.font, fontSize: 16, padding: '10px 12px', minHeight: 44, border: '1px solid ' + AC.border, borderRadius: 8, background: '#fff', color: AC.text, width: '100%', boxSizing: 'border-box' };
  const btn = (primary) => ({ fontFamily: AC.font, fontSize: 15, fontWeight: 700, minHeight: 44, padding: '10px 18px', borderRadius: 8, cursor: 'pointer',
    border: '1px solid ' + (primary ? AC.goldDark : AC.border), background: primary ? AC.goldDark : '#fff', color: primary ? '#fff' : AC.text });
  const card = { background: '#fff', border: '1px solid ' + AC.border, borderRadius: 12, padding: 16 };

  // CSV with protection against spreadsheet formula injection (cells starting with = + - @ tab CR).
  function csvCell(v) {
    let s = v === null || v === undefined ? '' : String(v);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }
  const CSV_COLS = ['id', 'created_at', 'full_name', 'email', 'organisation', 'position', 'country', 'lead_category', 'enquiry_type', 'team_size',
    'message', 'source_page', 'referrer', 'utm_source', 'utm_medium', 'utm_campaign', 'consent', 'status', 'assigned_to', 'internal_notes', 'follow_up_at', 'last_contacted_at'];
  function downloadCsv(rows) {
    const lines = [CSV_COLS.join(',')].concat(rows.map(r => CSV_COLS.map(c => csvCell(r[c])).join(',')));
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'neuralfusion-leads-' + today() + '.csv';
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  // ---- Clipboard (modern API with a legacy fallback) ----
  function legacyCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text; ta.setAttribute('readonly', '');
      ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;';
      document.body.appendChild(ta); ta.focus(); ta.select();
      try { ta.setSelectionRange(0, text.length); } catch (_) {}
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return !!ok;
    } catch (_) { return false; }
  }
  function copyText(text) {
    text = String(text == null ? '' : text);
    if (navigator.clipboard && navigator.clipboard.writeText && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(() => true, () => legacyCopy(text));
    }
    return Promise.resolve(legacyCopy(text));
  }
  // Built only from the lead record loaded from the database. Empty optional fields are left out, never filled with placeholders.
  function leadDetailsText(l) {
    const lines = ['NEURALFUSION LEAD DETAILS', '', 'Name: ' + (l.full_name || ''), 'Email: ' + (l.email || '')];
    const opt = (k, v) => { if (v !== null && v !== undefined && String(v).trim() !== '') lines.push(k + ': ' + v); };
    opt('Organisation', l.organisation); opt('Position', l.position); opt('Country', l.country); opt('Phone', l.phone);
    lines.push('Category: ' + label(CATEGORIES, l.lead_category));
    opt('Enquiry Type', l.enquiry_type); opt('Team Size', l.team_size);
    lines.push('', 'Message:', l.message || '', '');
    opt('Source', l.source_page);
    lines.push('Date Received: ' + fmtDate(l.created_at), 'Status: ' + label(STATUSES, l.status));
    return lines.join('\n');
  }
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  function validateLead(f) {
    const e = {};
    if (!String(f.full_name || '').trim()) e.full_name = 'Full name is required.';
    const em = String(f.email || '').trim();
    if (!em) e.email = 'Email address is required.'; else if (!EMAIL_RE.test(em) || em.length > 254) e.email = 'Enter a valid email address.';
    if (!String(f.message || '').trim()) e.message = 'Message is required.';
    if (!f.lead_category) e.lead_category = 'Choose a category.';
    if (!f.status) e.status = 'Choose a status.';
    return e;
  }
  function friendlyError(error, what) {
    const m = (error && error.message) || '';
    if (/not_authorised/.test(m)) return 'You do not have permission to ' + what + '.';
    if (/invalid_email/.test(m)) return 'The database rejected that email address. Enter a valid one.';
    if (/full_name_required/.test(m)) return 'Full name is required.';
    if (/message_required/.test(m)) return 'Message is required.';
    if (/lead_not_found/.test(m)) return 'This lead no longer exists. Refresh the list.';
    if (/does not exist|schema cache|Could not find/i.test(m)) return 'The lead management functions are not installed yet. Run migration_lead_management.sql in the Supabase SQL editor.';
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'Network problem. Check your connection and try again.';
    return 'Could not ' + what + (m ? ': ' + m.slice(0, 200) : '. Please try again.');
  }

  function Modal({ title, onClose, busy, children, width }) {
    useEffect(() => {
      const onKey = (e) => { if (e.key === 'Escape' && !busy) onClose(); };
      document.addEventListener('keydown', onKey);
      return () => document.removeEventListener('keydown', onKey);
    }, [busy, onClose]);
    return h('div', { style: { position: 'fixed', inset: 0, background: 'rgba(17,24,39,0.55)', zIndex: 10000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 12 } },
      h('div', { role: 'dialog', 'aria-modal': 'true', 'aria-label': title, style: { background: '#fff', borderRadius: 12, width: '100%', maxWidth: width || 720, maxHeight: '92vh', overflowY: 'auto', padding: 20, fontFamily: AC.font, color: AC.text, boxSizing: 'border-box' } },
        h('div', { style: { fontSize: 20, fontWeight: 800, marginBottom: 14 } }, title), children));
  }

  const EDIT_KEYS = ['full_name', 'email', 'organisation', 'position', 'country', 'phone', 'lead_category', 'enquiry_type', 'team_size', 'message', 'status', 'assigned_to', 'follow_up_at', 'internal_notes'];
  const formFrom = (l) => { const f = {}; EDIT_KEYS.forEach(k => { f[k] = l[k] === null || l[k] === undefined ? '' : String(l[k]); }); f.follow_up_at = f.follow_up_at.slice(0, 10); return f; };

  function EditLead({ lead, onClose, onSaved, notify }) {
    const original = formFrom(lead);
    const [f, setF] = useState(original);
    const [errs, setErrs] = useState({});
    const [srv, setSrv] = useState(null);
    const [busy, setBusy] = useState(false);
    const dirty = EDIT_KEYS.some(k => f[k] !== original[k]);
    const set = (k, v) => { setF(Object.assign({}, f, { [k]: v })); if (errs[k]) setErrs(Object.assign({}, errs, { [k]: undefined })); };
    const close = () => { if (busy) return; if (dirty && !window.confirm('Discard your unsaved changes?')) return; onClose(); };
    const save = async () => {
      setSrv(null);
      const v = validateLead(f);
      if (Object.keys(v).length) { setErrs(v); setSrv('Please fix the highlighted fields.'); return; }
      if (!dirty) { setSrv('No changes to save.'); return; }
      const t = (k) => String(f[k] || '').trim();
      const patch = {
        full_name: t('full_name'), email: t('email').toLowerCase(), organisation: t('organisation'), position: t('position'), country: t('country'),
        phone: t('phone') || null, lead_category: f.lead_category, enquiry_type: t('enquiry_type'), team_size: t('team_size') || null,
        message: f.message.trim(), status: f.status, assigned_to: t('assigned_to'), follow_up_at: f.follow_up_at || null, internal_notes: f.internal_notes,
      };
      setBusy(true);
      const { data, error } = await sb.rpc('admin_edit_business_lead', { p_id: String(lead.id), p_patch: patch });
      setBusy(false);
      if (error) { console.error('[admin_edit_business_lead]', error); setSrv(friendlyError(error, 'save changes')); return; }
      if (!data || typeof data !== 'object') { setSrv('The save did not return the updated record. Refresh the list to confirm.'); return; }
      onSaved(data); notify('Lead updated.', true); onClose();
    };
    const lab = { display: 'block', fontSize: 14, fontWeight: 700, marginBottom: 4 };
    const field = (k, text, opts) => {
      opts = opts || {};
      const id = 'ed-' + k;
      const common = { id, value: f[k], disabled: busy, 'aria-invalid': errs[k] ? 'true' : undefined, onChange: (e) => set(k, e.target.value), style: Object.assign({}, inputStyle, errs[k] ? { borderColor: AC.error } : {}) };
      let ctl;
      if (opts.select) {
        const list = opts.select.slice(); if (f[k] && !list.some(x => x[0] === f[k])) list.push([f[k], f[k]]);
        ctl = h('select', common, list.map(x => h('option', { key: x[0], value: x[0] }, x[1])));
      } else if (opts.area) ctl = h('textarea', Object.assign({}, common, { rows: opts.rows || 5, maxLength: opts.max || 8000, style: Object.assign({}, common.style, { resize: 'vertical' }) }));
      else ctl = h('input', Object.assign({}, common, { type: opts.type || 'text', maxLength: opts.max || 200, autoFocus: k === 'full_name' }));
      return h('div', { key: k, style: { marginBottom: 12, gridColumn: opts.wide ? '1 / -1' : undefined } },
        h('label', { htmlFor: id, style: lab }, text + (opts.req ? ' *' : '')), ctl,
        errs[k] ? h('div', { role: 'alert', style: { color: AC.error, fontSize: 14, marginTop: 4 } }, errs[k]) : null);
    };
    return h(Modal, { title: 'Edit lead', onClose: close, busy },
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(260px,100%),1fr))', columnGap: 16 } },
        field('full_name', 'Full name', { req: true }), field('email', 'Email', { req: true, type: 'email', max: 254 }),
        field('organisation', 'Organisation'), field('position', 'Position'), field('country', 'Country'), field('phone', 'Phone', { type: 'tel', max: 40 }),
        field('lead_category', 'Lead category', { req: true, select: CATEGORIES }), field('enquiry_type', 'Enquiry type'),
        field('team_size', 'Team size', { max: 40 }), field('status', 'Status', { req: true, select: STATUSES }),
        field('assigned_to', 'Assigned to', { max: 120 }), field('follow_up_at', 'Follow-up date', { type: 'date' }),
        field('message', 'Message', { req: true, area: true, rows: 5, wide: true }), field('internal_notes', 'Internal notes (never shown to the lead)', { area: true, rows: 4, wide: true })),
      srv ? h('div', { role: 'alert', style: { background: AC.errorTint, border: '1px solid ' + AC.error, color: AC.error, borderRadius: 8, padding: 10, marginBottom: 12 } }, srv) : null,
      h('div', { style: { display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' } },
        h('button', { type: 'button', onClick: close, disabled: busy, style: btn(false) }, 'Cancel'),
        h('button', { type: 'button', onClick: save, disabled: busy, style: btn(true) }, busy ? 'Saving...' : 'Save changes')));
  }

  function DeleteLead({ lead, onClose, onDeleted, notify }) {
    const [busy, setBusy] = useState(false);
    const [err, setErr] = useState(null);
    const go = async () => {
      setBusy(true); setErr(null);
      const { data, error } = await sb.rpc('admin_delete_business_lead', { p_id: String(lead.id) });
      setBusy(false);
      if (error || !data || data.deleted !== true) { if (error) console.error('[admin_delete_business_lead]', error); setErr(error ? friendlyError(error, 'delete this lead') : 'The database did not confirm the deletion. The lead was kept.'); return; }
      onDeleted(lead.id); notify('Lead deleted.', true); onClose();
    };
    return h(Modal, { title: 'Delete lead', onClose, busy, width: 460 },
      h('p', { style: { fontSize: 16, lineHeight: 1.6, margin: '0 0 8px' } }, 'Are you sure you want to permanently delete this lead? This action cannot be undone.'),
      h('p', { style: { fontSize: 15, color: AC.muted, margin: '0 0 16px', overflowWrap: 'anywhere' } }, [lead.full_name, lead.email].filter(Boolean).join(' - ')),
      err ? h('div', { role: 'alert', style: { background: AC.errorTint, border: '1px solid ' + AC.error, color: AC.error, borderRadius: 8, padding: 10, marginBottom: 12 } }, err) : null,
      h('div', { style: { display: 'flex', gap: 10, justifyContent: 'flex-end', flexWrap: 'wrap' } },
        h('button', { type: 'button', onClick: onClose, disabled: busy, autoFocus: true, style: btn(false) }, 'Cancel'),
        h('button', { type: 'button', onClick: go, disabled: busy, style: Object.assign({}, btn(true), { background: AC.error, borderColor: AC.error }) }, busy ? 'Deleting...' : 'Confirm Delete')));
  }

  function Detail({ lead, onSaved }) {
    const [d, setD] = useState({ status: lead.status, assigned_to: lead.assigned_to || '', internal_notes: lead.internal_notes || '', follow_up_at: lead.follow_up_at || '' });
    const [busy, setBusy] = useState(false);
    const [msg, setMsg] = useState(null);
    useEffect(() => { setD({ status: lead.status, assigned_to: lead.assigned_to || '', internal_notes: lead.internal_notes || '', follow_up_at: lead.follow_up_at || '' }); }, [lead.status, lead.assigned_to, lead.internal_notes, lead.follow_up_at]);
    const set = (k, v) => setD(Object.assign({}, d, { [k]: v }));
    const save = async () => {
      setBusy(true); setMsg(null);
      const { data, error } = await sb.rpc('admin_update_business_lead', {
        p_id: lead.id,
        p_patch: { status: d.status, assigned_to: d.assigned_to, internal_notes: d.internal_notes, follow_up_at: d.follow_up_at || null },
      });
      setBusy(false);
      if (error) { console.error('[admin_update_business_lead]', error); setMsg({ ok: false, text: 'Could not save. ' + (/not_authorised/.test(error.message || '') ? 'You do not have permission.' : 'Please try again.') }); return; }
      setMsg({ ok: true, text: 'Saved.' });
      if (onSaved && data) onSaved(data);
    };
    const row = (k, v) => v ? h('div', { style: { marginBottom: 6, fontSize: 15 } }, h('strong', null, k + ': '), v) : null;
    const lab = { display: 'block', fontSize: 14, fontWeight: 700, color: AC.text, marginBottom: 4 };
    return h('div', { style: { background: AC.surfaceAlt, borderTop: '1px solid ' + AC.border, padding: 16 } },
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(300px,100%),1fr))', gap: 20 } },
        h('div', null,
          row('Email', h('a', { href: 'mailto:' + lead.email, style: { color: AC.goldDark } }, lead.email)),
          row('Organisation', lead.organisation), row('Position', lead.position), row('Country', lead.country), row('Phone', lead.phone),
          row('Enquiry type', lead.enquiry_type), row('Group size', lead.team_size),
          row('Source page', lead.source_page), row('Referrer', lead.referrer),
          row('Campaign', [lead.utm_source, lead.utm_medium, lead.utm_campaign].filter(Boolean).join(' / ')),
          row('Consent given', lead.consent ? 'Yes' : 'No'), row('Last contacted', lead.last_contacted_at ? fmtDate(lead.last_contacted_at) : ''),
          h('div', { style: { marginTop: 12, fontSize: 15, lineHeight: 1.6, whiteSpace: 'pre-wrap', overflowWrap: 'anywhere', background: '#fff', border: '1px solid ' + AC.border, borderRadius: 8, padding: 12 } }, lead.message || '')),
        h('div', null,
          h('label', { style: lab, htmlFor: 'ld-status-' + lead.id }, 'Status'),
          h('select', { id: 'ld-status-' + lead.id, value: d.status, onChange: (e) => set('status', e.target.value), style: Object.assign({}, inputStyle, { marginBottom: 12 }) }, STATUSES.map(s => h('option', { key: s[0], value: s[0] }, s[1]))),
          h('label', { style: lab, htmlFor: 'ld-assign-' + lead.id }, 'Assigned to'),
          h('input', { id: 'ld-assign-' + lead.id, type: 'text', maxLength: 120, value: d.assigned_to, onChange: (e) => set('assigned_to', e.target.value), style: Object.assign({}, inputStyle, { marginBottom: 12 }) }),
          h('label', { style: lab, htmlFor: 'ld-fu-' + lead.id }, 'Follow-up date'),
          h('input', { id: 'ld-fu-' + lead.id, type: 'date', value: d.follow_up_at, onChange: (e) => set('follow_up_at', e.target.value), style: Object.assign({}, inputStyle, { marginBottom: 12 }) }),
          h('label', { style: lab, htmlFor: 'ld-notes-' + lead.id }, 'Internal notes (never shown to the lead)'),
          h('textarea', { id: 'ld-notes-' + lead.id, rows: 5, maxLength: 8000, value: d.internal_notes, onChange: (e) => set('internal_notes', e.target.value), style: Object.assign({}, inputStyle, { marginBottom: 12, resize: 'vertical' }) }),
          h('button', { type: 'button', onClick: save, disabled: busy, style: btn(true) }, busy ? 'Saving...' : 'Save changes'),
          msg ? h('div', { role: 'status', style: { marginTop: 10, fontSize: 15, color: msg.ok ? AC.success : AC.error } }, msg.text) : null)));
  }

  function AdminLeadsPanel() {
    const [rows, setRows] = useState(null);
    const [err, setErr] = useState(null);
    const [q, setQ] = useState('');
    const [cat, setCat] = useState('');
    const [status, setStatus] = useState('');
    const [from, setFrom] = useState('');
    const [to, setTo] = useState('');
    const [dueOnly, setDueOnly] = useState(false);
    const [openId, setOpenId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [toast, setToast] = useState(null);
    const [editing, setEditing] = useState(null);
    const [deleting, setDeleting] = useState(null);
    const [auto, setAuto] = useState(true);
    const [loadedAt, setLoadedAt] = useState(null);
    const toastTimer = React.useRef(null);
    const live = React.useRef({});
    live.current = { cat, status, q, from, to, busyModal: !!(editing || deleting) };
    const notify = (text, ok) => { setToast({ text, ok: ok !== false }); clearTimeout(toastTimer.current); toastTimer.current = setTimeout(() => setToast(null), 3500); };
    useEffect(() => () => clearTimeout(toastTimer.current), []);

    const load = async (silent) => {
      const f = live.current;
      if (!silent) { setLoading(true); setErr(null); }
      const params = { p_category: f.cat || null, p_status: f.status || null, p_search: f.q || null, p_from: f.from || null, p_to: f.to || null, p_limit: 1000 };
      let res = null;
      if (leadsFullListAvailable) {
        res = await sb.rpc('admin_list_business_leads_full', params);
        if (res.error && /does not exist|schema cache|Could not find/i.test(res.error.message || '')) { leadsFullListAvailable = false; res = null; }
      }
      if (!res) res = await sb.rpc('admin_list_business_leads', params);
      const { data, error } = res;
      if (!silent) setLoading(false);
      if (error) {
        console.error('[admin_list_business_leads]', error);
        if (silent) return;
        const m = error.message || '';
        setErr(/not_authorised/.test(m) ? 'You do not have permission to view leads.'
          : (/does not exist|schema cache|Could not find/i.test(m) ? 'The leads database has not been set up yet. Run migration_business_leads.sql in the Supabase SQL editor.' : 'Could not load leads. Please try again.'));
        setRows([]); return;
      }
      setRows(Array.isArray(data) ? data : []);
      setLoadedAt(new Date());
    };
    useEffect(() => { load(); }, []);
    // Lightweight auto-refresh: only while this panel is mounted, the tab is visible and no dialog is open.
    useEffect(() => {
      if (!auto) return undefined;
      const t = setInterval(() => { if (document.visibilityState === 'visible' && !live.current.busyModal) load(true); }, 60000);
      return () => clearInterval(t);
    }, [auto]);

    const list = (rows || []).filter(r => !dueOnly || (r.follow_up_at && r.follow_up_at <= today() && r.status !== 'converted' && r.status !== 'not_interested'));
    const count = (fn) => (rows || []).filter(fn).length;
    const dueCount = count(r => r.follow_up_at && r.follow_up_at <= today() && r.status !== 'converted' && r.status !== 'not_interested');
    const sources = {};
    (rows || []).forEach(r => { const k = (r.utm_source ? r.utm_source + ' (campaign)' : (r.referrer ? r.referrer.split('/')[0] : 'direct')) + ' > ' + r.source_page; sources[k] = (sources[k] || 0) + 1; });
    const topSources = Object.keys(sources).sort((a, b) => sources[b] - sources[a]).slice(0, 8);

    const onSaved = (u) => setRows((prev) => (prev || []).map(r => String(r.id) === String(u.id) ? Object.assign({}, r, u) : r));
    const onDeleted = (id) => setRows((prev) => (prev || []).filter(r => String(r.id) !== String(id)));
    const copyEmail = async (r) => {
      if (await copyText(r.email || '')) notify('Email address copied.', true);
      else window.prompt('Copy the email address (Ctrl+C / Cmd+C):', r.email || '');
    };
    const copyDetails = async (r) => { notify((await copyText(leadDetailsText(r))) ? 'Lead details copied.' : 'Copy failed. Open the lead and select the text manually.', null); };
    const stat = (t, v) => h('div', { key: t, style: Object.assign({}, card, { textAlign: 'center' }) }, h('div', { style: { fontSize: 28, fontWeight: 800, color: AC.text } }, v), h('div', { style: { fontSize: 14, color: AC.muted } }, t));
    const lab = { display: 'block', fontSize: 14, fontWeight: 700, color: AC.text, marginBottom: 4 };

    return h('div', { style: { fontFamily: AC.font, color: AC.text } },
      h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(130px,1fr))', gap: 12, marginBottom: 20 } },
        stat('Shown', rows === null ? '...' : list.length), stat('New', rows === null ? '...' : count(r => r.status === 'new')),
        stat('Follow-ups due', rows === null ? '...' : dueCount), stat('Converted', rows === null ? '...' : count(r => r.status === 'converted'))),
      h('div', { style: Object.assign({}, card, { marginBottom: 20 }) },
        h('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(auto-fit,minmax(min(200px,100%),1fr))', gap: 12 } },
          h('div', null, h('label', { style: lab, htmlFor: 'ld-q' }, 'Search'), h('input', { id: 'ld-q', type: 'search', value: q, placeholder: 'Name, email, organisation, message', onChange: (e) => setQ(e.target.value), onKeyDown: (e) => { if (e.key === 'Enter') load(); }, style: inputStyle })),
          h('div', null, h('label', { style: lab, htmlFor: 'ld-cat' }, 'Category'), h('select', { id: 'ld-cat', value: cat, onChange: (e) => setCat(e.target.value), style: inputStyle }, [h('option', { key: 'all', value: '' }, 'All categories')].concat(CATEGORIES.map(c => h('option', { key: c[0], value: c[0] }, c[1]))))),
          h('div', null, h('label', { style: lab, htmlFor: 'ld-st' }, 'Status'), h('select', { id: 'ld-st', value: status, onChange: (e) => setStatus(e.target.value), style: inputStyle }, [h('option', { key: 'all', value: '' }, 'All statuses')].concat(STATUSES.map(c => h('option', { key: c[0], value: c[0] }, c[1]))))),
          h('div', null, h('label', { style: lab, htmlFor: 'ld-from' }, 'From date'), h('input', { id: 'ld-from', type: 'date', value: from, onChange: (e) => setFrom(e.target.value), style: inputStyle })),
          h('div', null, h('label', { style: lab, htmlFor: 'ld-to' }, 'To date'), h('input', { id: 'ld-to', type: 'date', value: to, onChange: (e) => setTo(e.target.value), style: inputStyle }))),
        h('div', { style: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center', marginTop: 14 } },
          h('button', { type: 'button', onClick: () => load(), disabled: loading, style: btn(true) }, loading ? 'Loading...' : 'Apply filters'),
          h('button', { type: 'button', onClick: () => load(), disabled: loading, style: btn(false) }, 'Refresh'),
          h('button', { type: 'button', onClick: () => { setQ(''); setCat(''); setStatus(''); setFrom(''); setTo(''); setDueOnly(false); setTimeout(load, 0); }, style: btn(false) }, 'Reset'),
          h('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontSize: 15 } }, h('input', { type: 'checkbox', checked: dueOnly, onChange: (e) => setDueOnly(e.target.checked), style: { width: 20, height: 20 } }), 'Follow-ups due'),
          h('label', { style: { display: 'flex', gap: 8, alignItems: 'center', fontSize: 15 } }, h('input', { type: 'checkbox', checked: auto, onChange: (e) => setAuto(e.target.checked), style: { width: 20, height: 20 } }), 'Auto-refresh (1 min)'),
          loadedAt ? h('span', { style: { fontSize: 14, color: AC.muted } }, 'Updated ' + loadedAt.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })) : null,
          h('button', { type: 'button', disabled: !list.length, onClick: () => { if (window.confirm('This export contains personal data (names, emails, messages). Handle it according to your privacy policy. Export ' + list.length + ' lead(s) as CSV?')) downloadCsv(list); }, style: Object.assign({}, btn(false), { marginLeft: 'auto' }) }, 'Export CSV'))),
      err ? h('div', { role: 'alert', style: { background: AC.errorTint, border: '1px solid ' + AC.error, color: AC.error, borderRadius: 10, padding: 14, marginBottom: 16 } }, err) : null,
      topSources.length ? h('div', { style: Object.assign({}, card, { marginBottom: 20 }) },
        h('div', { style: { fontWeight: 800, marginBottom: 8 } }, 'Lead sources'),
        h('div', { style: { display: 'grid', gap: 4, fontSize: 15, color: AC.muted } }, topSources.map(k => h('div', { key: k, style: { display: 'flex', justifyContent: 'space-between', gap: 12 } }, h('span', { style: { overflowWrap: 'anywhere' } }, k), h('strong', { style: { color: AC.text } }, sources[k]))))) : null,
      rows === null ? h('div', { style: { color: AC.muted } }, 'Loading leads...') :
        (list.length === 0 && !err ? h('div', { style: Object.assign({}, card, { color: AC.muted, textAlign: 'center' }) }, 'No leads match these filters yet.') :
          h('div', { style: { display: 'grid', gap: 12 } }, list.map(r => h('div', { key: r.id, style: { border: '1px solid ' + AC.border, borderRadius: 12, overflow: 'hidden', background: '#fff' } },
            h('button', { type: 'button', 'aria-expanded': openId === r.id, onClick: () => setOpenId(openId === r.id ? null : r.id), style: { width: '100%', textAlign: 'left', background: 'none', border: 'none', cursor: 'pointer', padding: 14, fontFamily: AC.font, color: AC.text, display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr) minmax(0,1fr)', gap: 10, alignItems: 'center' } },
              h('div', { style: { minWidth: 0 } }, h('div', { style: { fontWeight: 800, overflowWrap: 'anywhere' } }, r.status === 'new' ? h('span', { style: { background: AC.error, color: '#fff', borderRadius: 6, padding: '1px 8px', fontSize: 12, fontWeight: 800, marginRight: 8, letterSpacing: 0.5 } }, 'NEW') : null, r.full_name), h('div', { style: { fontSize: 14, color: AC.muted, overflowWrap: 'anywhere' } }, [r.organisation, r.email].filter(Boolean).join(' - '))),
              h('div', { style: { fontSize: 14 } }, h('span', { style: { background: AC.goldTint, border: '1px solid ' + AC.gold, borderRadius: 999, padding: '2px 10px', fontWeight: 700 } }, label(CATEGORIES, r.lead_category)), h('div', { style: { color: AC.muted, marginTop: 4 } }, fmtDate(r.created_at))),
              h('div', { style: { fontSize: 14, fontWeight: 700, color: r.status === 'new' ? AC.error : (r.status === 'converted' ? AC.success : AC.text) } }, label(STATUSES, r.status), r.follow_up_at ? h('div', { style: { fontWeight: 400, color: AC.muted } }, 'Follow up ' + r.follow_up_at) : null)),
            h('div', { style: { display: 'flex', gap: 8, flexWrap: 'wrap', padding: '0 14px 12px' } },
              h('button', { type: 'button', onClick: () => copyEmail(r), style: Object.assign({}, btn(false), { minHeight: 40, padding: '6px 14px' }) }, 'Copy Email'),
              h('button', { type: 'button', onClick: () => copyDetails(r), style: Object.assign({}, btn(false), { minHeight: 40, padding: '6px 14px' }) }, 'Copy Details'),
              r.email ? h('button', { type: 'button', onClick: async () => {
                const { data, error } = await sb.rpc('admin_approve_team_creator', { p_email: r.email, p_lead_id: r.id });
                if (error || !data || !data.ok) notify(data && data.error === 'no_account' ? 'No account for ' + r.email + ' yet. Ask them to sign up first, then approve again.' : 'Could not approve. Run migration_team_approval.sql if you have not yet.', false);
                else notify(r.email + ' can now create a team.', true);
              }, style: Object.assign({}, btn(false), { minHeight: 40, padding: '6px 14px', color: AC.success, borderColor: AC.success }) }, 'Approve as team creator') : null,
              h('button', { type: 'button', onClick: () => setEditing(r), style: Object.assign({}, btn(false), { minHeight: 40, padding: '6px 14px' }) }, 'Edit Lead'),
              h('button', { type: 'button', onClick: () => setDeleting(r), style: Object.assign({}, btn(false), { minHeight: 40, padding: '6px 14px', color: AC.error, borderColor: AC.error }) }, 'Delete Lead'),
              h('a', { href: 'mailto:' + r.email, style: { fontFamily: AC.font, fontSize: 14, color: AC.goldDark, alignSelf: 'center', marginLeft: 4 } }, 'Open in email app')),
            openId === r.id ? h(Detail, { key: 'd' + r.id, lead: r, onSaved }) : null)))),
      editing ? h(EditLead, { lead: editing, onClose: () => setEditing(null), onSaved, notify }) : null,
      deleting ? h(DeleteLead, { lead: deleting, onClose: () => setDeleting(null), onDeleted, notify }) : null,
      toast ? h('div', { role: 'status', 'aria-live': 'polite', style: { position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', zIndex: 10001, background: toast.ok ? AC.success : AC.error, color: '#fff', padding: '12px 20px', borderRadius: 10, fontFamily: AC.font, fontSize: 15, fontWeight: 700, boxShadow: '0 4px 16px rgba(0,0,0,0.25)', maxWidth: '90vw' } }, toast.text) : null);
  }

  window.NF_LEADS = { AdminLeadsPanel, __test: { leadDetailsText, validateLead, copyText, friendlyError, csvCell } };
})();
    // === NEURALFUSION_LEADS_MODULE_END ===

    // Root error boundary. Without this, any render error (for example right after sign-in, when the
    // signed-out tree swaps for the signed-in one) unmounts the whole app and leaves a blank page
    // until the user refreshes. On error we remount once automatically (same as a refresh, the session
    // is restored from storage), and if it fails again we show a reload card instead of a blank screen.
    class AppBoundary extends React.Component {
      constructor(props) { super(props); this.state = { failed: false, attempt: 0 }; }
      static getDerivedStateFromError() { return { failed: true }; }
      componentDidCatch(err) {
        console.error('[NF APP RENDER ERROR]', err);
        let retried = false;
        try { retried = window.sessionStorage.getItem('nf_boundary_retry') === '1'; } catch (_) {}
        if (!retried) {
          try { window.sessionStorage.setItem('nf_boundary_retry', '1'); } catch (_) {}
          setTimeout(() => this.setState(st => ({ failed: false, attempt: st.attempt + 1 })), 0);
          // Allow future automatic recoveries once the app has been healthy for a while.
          setTimeout(() => { try { window.sessionStorage.removeItem('nf_boundary_retry'); } catch (_) {} }, 30000);
        }
      }
      render() {
        if (!this.state.failed) return React.createElement(React.Fragment, { key: this.state.attempt }, this.props.children);
        let retried = false;
        try { retried = window.sessionStorage.getItem('nf_boundary_retry') === '1'; } catch (_) {}
        if (!retried) return null;
        return React.createElement('div', { role: 'alert', style: { minHeight: '100vh', background: '#0A0E1A', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, textAlign: 'center', fontFamily: 'sans-serif' } },
          React.createElement('div', { style: { maxWidth: 420 } },
            React.createElement('p', { style: { fontSize: 18, lineHeight: 1.6, marginBottom: 20 } }, 'Something went wrong loading this page. Your data is safe.'),
            React.createElement('button', { type: 'button', onClick: () => { try { window.sessionStorage.removeItem('nf_boundary_retry'); } catch (_) {} window.location.reload(); }, style: { background: '#E8B931', color: '#151513', border: 'none', borderRadius: 4, padding: '14px 26px', fontSize: 15, fontWeight: 600, cursor: 'pointer' } }, 'Reload page')));
      }
    }

    // Mount
    const root = ReactDOM.createRoot(document.getElementById('root'));
    root.render(React.createElement(AppBoundary, null, React.createElement(App)));

    // Hide splash
    window.addEventListener('load', ()=>{
      setTimeout(()=>{
        const s = document.getElementById('splash');
        if (s) { s.classList.add('hidden'); setTimeout(()=>s.remove(), 500); }
      }, 600);
    });

    // Service worker disabled for performance
