/* NeuralFusion Independent Thinking Laboratory
 * One reusable exercise runner drives all five categories.
 * Feedback uses a fixed, published rubric (see DIMS and scoreField). No AI is involved.
 * Exposes window.NF_LAB = { LabView, useLabStats, summarise, ... }. Loaded before app.js.
 */
(function () {
  'use strict';

  // ── Rubric ──────────────────────────────────────────────────────────
  // Each text field is scored 0-2 on how fully the person worked through it.
  // This measures the completeness and structure of reasoning, not whether
  // the conclusion is right. The interface says so.
  var DIMS = {
    understanding: { label: 'Problem understanding',
      f: ['You did not describe the problem yet. Start by saying what is actually going on, in your own words.',
          'You gave a brief description. Add who or what is affected, and what you are still unsure the problem is.',
          'You described the problem clearly and in enough detail to work from.'] },
    evidence: { label: 'Use of evidence',
      f: ['No evidence was named. Point to specific facts in the scenario that support your view.',
          'You mentioned some evidence. Make it specific: which fact, and why does it matter?',
          'You tied your thinking to specific facts.'] },
    consistency: { label: 'Logical consistency',
      f: ['The reasoning is missing. Show the steps that lead from the facts to your conclusion.',
          'You gave some reasoning. Spell out each step so someone else could follow it.',
          'Your reasoning was set out step by step.'] },
    alternatives: { label: 'Alternatives considered',
      f: ['No alternatives were listed. Write at least two other ways to read or handle this, one per line.',
          'You listed two options. A third option, even an unlikely one, often shows what you were assuming.',
          'You considered several alternatives.'] },
    assumptions: { label: 'Assumption recognition',
      f: ['No assumptions were named. Ask: what am I taking for granted that the scenario never says?',
          'You named an assumption briefly. Say what would change if it turned out to be wrong.',
          'You named what you are assuming and thought about it.'] },
    justification: { label: 'Decision justification',
      f: ['No justification was given. Say why this answer rather than the others.',
          'You gave a reason. Compare it with at least one option you did not choose.',
          'You explained your choice against other options.'] },
    reconsideration: { label: 'Willingness to reconsider',
      f: ['You did not engage with the new information. Say what it changes, or why it changes nothing.',
          'You responded to the new information briefly. Say exactly which part of your view it affects.',
          'You took the new information seriously and said how it affects your view.'] },
    uncertainty: { label: 'Recognising uncertainty',
      f: ['No unknowns were named. List what you cannot tell from the scenario.',
          'You named some unknowns. Say which ones matter most to the decision.',
          'You were clear about what is not known and why it matters.'] }
  };

  var MODES = {
    analytical: 'Analytical thinking', intuitive: 'Intuitive thinking',
    associative: 'Associative thinking', reflective: 'Reflective thinking'
  };

  var CATEGORIES = [
    { id: 'think-before', name: 'Think before you see', blurb: 'Form your own answer first. No suggested solution is shown until you submit.' },
    { id: 'challenge', name: 'Challenge your own answer', blurb: 'Give an answer, then meet new information and reconsider it.' },
    { id: 'missing', name: 'Missing information', blurb: 'Separate what is known from what is not, and say what you would need.' },
    { id: 'reconstruct', name: 'Problem reconstruction', blurb: 'Take a vague problem and rewrite it so it can be investigated.' },
    { id: 'decision', name: 'Independent decision challenge', blurb: 'Weigh facts, assumptions and options, then decide and explain.' }
  ];

  // ── Field builders (reusable across categories) ─────────────────────
  function T(id, label, dim, hint) { return { id: id, type: 'text', label: label, dim: dim, hint: hint || '' }; }
  function L(id, label, dim, hint) { return { id: id, type: 'list', label: label, dim: dim, hint: hint || 'One per line.' }; }
  function S(id, label) { return { id: id, type: 'scale', label: label || 'How confident are you?', dim: null }; }
  function CH(id, label, options, dim) { return { id: id, type: 'choice', label: label, options: options, dim: dim || null }; }

  function thinkBefore(x) {
    return { id: x.id, category: 'think-before', mode: x.mode, title: x.title, scenario: x.scenario,
      considerations: x.considerations,
      stages: [{ fields: [
        T('interpretation', 'What do you think the problem is?', 'understanding'),
        T('reasoning', 'Walk through your reasoning.', 'consistency'),
        T('answer', 'What is your proposed answer?', 'justification'),
        T('evidence', 'What in the scenario supports it?', 'evidence'),
        S('confidence')
      ] }] };
  }
  function challenge(x) {
    return { id: x.id, category: 'challenge', mode: x.mode, title: x.title, scenario: x.scenario,
      considerations: x.considerations,
      stages: [
        { fields: [
          T('answer', 'What is your first answer, and why?', 'justification'),
          S('confidence')
        ] },
        { title: 'New information', info: x.newInfo, fields: [
          T('overlooked', 'What had you overlooked or assumed?', 'assumptions'),
          T('contradiction', 'Which part of this information supports or contradicts your first answer?', 'evidence'),
          CH('changed', 'Has your conclusion changed?', ['Yes, it changed', 'Partly', 'No, it stands']),
          T('why', 'Explain why, in a few sentences.', 'reconsideration')
        ] }
      ] };
  }
  function missing(x) {
    return { id: x.id, category: 'missing', mode: x.mode, title: x.title, scenario: x.scenario,
      considerations: x.considerations,
      stages: [{ fields: [
        L('known', 'What is already known?', 'understanding'),
        L('unknown', 'What is not known?', 'uncertainty'),
        L('needed', 'What information is missing and would matter most?', 'evidence'),
        T('before', 'What would you need to see before deciding?', 'justification'),
        S('confidence', 'How ready are you to decide right now?')
      ] }] };
  }
  function reconstruct(x) {
    return { id: x.id, category: 'reconstruct', mode: x.mode, title: x.title, scenario: x.scenario,
      considerations: x.considerations,
      stages: [{ fields: [
        T('issue', 'What do you think the underlying issue is?', 'understanding'),
        L('symptoms', 'Which parts of the statement are symptoms?', 'consistency'),
        L('causes', 'What could be causing them? (Possible causes, not confirmed ones.)', 'assumptions'),
        T('rewrite', 'Rewrite the problem clearly in one or two sentences.', 'understanding'),
        T('first', 'What should be investigated first, and why?', 'justification')
      ] }] };
  }
  function decision(x) {
    return { id: x.id, category: 'decision', mode: x.mode, title: x.title, scenario: x.scenario,
      considerations: x.considerations,
      stages: [{ fields: [
        L('facts', 'What are the facts you have?', 'evidence'),
        L('assumptions', 'What are you assuming?', 'assumptions'),
        L('alternatives', 'What are the options? (Include ones not listed below.)', 'alternatives'),
        T('consequences', 'What are the likely consequences of the main options?', 'consistency'),
        CH('choice', 'Which option do you select?', x.options),
        T('explain', 'Explain your decision.', 'justification'),
        S('confidence')
      ] }] };
  }

  // ── Exercises ───────────────────────────────────────────────────────
  var EXERCISES = [
    thinkBefore({ id: 'tb-cafe', mode: 'analytical', title: 'The café move',
      scenario: 'A café\u2019s sales fell by 20% in the three months after it moved to a new street. The owner says the new location is the cause.',
      considerations: ['Find out what sales looked like before the move, not only after.',
        'Look at other changes in the same period: season, prices, opening hours, staff.',
        'Check whether the number of customers fell, or the amount each one spent.',
        'Ask whether regular customers knew where the café had moved to.'] }),
    thinkBefore({ id: 'tb-quiet', mode: 'intuitive', title: 'The quiet team member',
      scenario: 'A team member who is normally talkative has said almost nothing in meetings for two weeks. Nobody has mentioned it.',
      considerations: ['Separate what you have observed (quieter in meetings) from what you are inferring (why).',
        'Several explanations fit: workload, a disagreement, personal pressure, unclear role, disengagement.',
        'A first impression is a hypothesis. A private, open conversation tests it.',
        'Notice whether the quiet appears in every setting or only in meetings.'] }),
    thinkBefore({ id: 'tb-parents', mode: 'associative', title: 'Parents\u2019 meetings',
      scenario: 'A primary school holds a monthly meeting for parents. Fewer than 15% attend. The head teacher wants a way to raise attendance.',
      considerations: ['Reconsider the time, place and format, not only the reminders.',
        'Connect the meeting to something parents already come for, such as a class showcase.',
        'Ask a few parents why they do not attend before choosing a fix.',
        'Shorter, themed or online options each suit different parents.'] }),

    challenge({ id: 'ch-hire', mode: 'reflective', title: 'Which candidate?',
      scenario: 'You must choose between two candidates. One interviewed very well but has less experience. The other has more experience but interviewed less well.',
      newInfo: 'A former colleague says the less experienced candidate learns fast but struggled when deadlines were tight. A referee says the experienced candidate is reliable but slow to adopt new methods.',
      considerations: ['The new information supports both candidates in different ways.',
        'Ask which weakness matters more in this particular role.',
        'A strong interview is evidence of interview skill; check what else it predicts.',
        'It is reasonable to keep your choice or change it, if you can say why.'] }),
    challenge({ id: 'ch-advert', mode: 'analytical', title: 'Did the advert work?',
      scenario: 'A shop\u2019s weekend sales rose sharply after a new advert ran. The manager wants to run it again.',
      newInfo: 'A large local event took place that weekend, and the shop\u2019s nearest competitor was closed for repairs.',
      considerations: ['Other causes now compete with the advert as an explanation.',
        'One weekend is a small sample. Comparing similar weekends helps.',
        'The advert may still have helped. The question is how you would tell.',
        'Running it again is a way to gather more evidence.'] }),
    challenge({ id: 'ch-supplier', mode: 'intuitive', title: 'The late supplier',
      scenario: 'A supplier you have used for years has been slightly late three times in a row. Your instinct says they are fine.',
      newInfo: 'You learn the supplier recently changed owners and lost two members of staff.',
      considerations: ['Your instinct was built on past experience, which may no longer describe this supplier.',
        'Three late deliveries plus a change of ownership is a pattern worth checking.',
        'You can keep the relationship and still make a backup plan.',
        'Name what the instinct is based on, and whether that basis still holds.'] }),

    missing({ id: 'mi-invest', mode: 'analytical', title: 'The family business',
      scenario: 'A friend asks whether to put their savings into a business a relative is starting. They say the relative is hardworking and that the product is \u201Cvery popular\u201D.',
      considerations: ['\u201CVery popular\u201D needs a source and numbers.',
        'Missing: how much money is needed, how it will be used, what happens if it fails.',
        'Missing: what the friend can afford to lose.',
        'Deciding later, once the information arrives, is a valid outcome.'] }),
    missing({ id: 'mi-grades', mode: 'intuitive', title: 'The falling grades',
      scenario: 'A student\u2019s grades dropped this term. Their teacher believes the student has lost motivation.',
      considerations: ['\u201CLost motivation\u201D is an interpretation, not an observation.',
        'Missing: which subjects dropped, when it started, what changed at home or school.',
        'Missing: how the student sees it.',
        'Asking the student is one of the cheapest ways to get information.'] }),
    missing({ id: 'mi-deadline', mode: 'reflective', title: 'The missed deadline',
      scenario: 'A team missed a deadline. The project lead says the client changed the requirements late. You have only heard this from the project lead.',
      considerations: ['One account is one perspective, not the full picture.',
        'Missing: when the change was requested, whether it was agreed, what else slowed the work.',
        'Records such as emails or change logs would help.',
        'You can hold the explanation as possible while you check it.'] }),

    reconstruct({ id: 're-morale', mode: 'associative', title: 'Staff morale',
      scenario: '\u201CMorale is low, people are leaving, and we just need better communication.\u201D',
      considerations: ['\u201CBetter communication\u201D is a proposed fix, not yet a diagnosed problem.',
        'Low morale and resignations may be symptoms of workload, pay, management or unclear direction.',
        'Exit conversations or a short anonymous survey are possible first steps.',
        'A good rewrite names who is affected, how you know, and what you do not yet know.'] }),
    reconstruct({ id: 're-website', mode: 'associative', title: 'The website',
      scenario: '\u201COur website is not working. We need a new one.\u201D',
      considerations: ['\u201CNot working\u201D could mean slow, hard to use, not found, or not converting visitors.',
        'A new website is a solution; the problem might be elsewhere.',
        'Look at what visitors actually do before deciding what to change.',
        'Rewrite it so it can be measured.'] }),
    reconstruct({ id: 're-complaints', mode: 'analytical', title: 'Customer complaints',
      scenario: '\u201CCustomers keep complaining. Our service team is not doing its job.\u201D',
      considerations: ['The statement already assigns the cause. Test that before accepting it.',
        'Complaints may come from product issues, delays or unclear promises.',
        'Sort the complaints by type before looking at who handles them.',
        'The first thing to investigate is usually the thing that would change your view the most.'] }),

    decision({ id: 'de-contract', mode: 'analytical', title: 'The large contract',
      scenario: 'You run a small training business. A large client offers a contract worth about 40% of your yearly income. It requires you to drop two smaller clients and commit most of your time for twelve months.',
      options: ['Accept the contract as offered', 'Accept with changes to the terms', 'Decline', 'Ask for time and more information'],
      considerations: ['Each option can be defended. What matters is how well you reasoned about risk.',
        'Think about dependence on one client and what happens if they leave.',
        'Consider what you give up, not only what you gain.',
        'A negotiated option exists between accepting and declining.'] }),
    decision({ id: 'de-intern', mode: 'associative', title: 'Internship or project',
      scenario: 'A final-year student has two options: a paid internship in another city, or staying for a final project with a supervisor they respect. The internship starts before the project would finish.',
      options: ['Take the internship', 'Stay for the project', 'Ask whether both can be combined', 'Defer one of them'],
      considerations: ['There is no single correct choice here.',
        'Ask whether the options are really either/or.',
        'Consider what each leads to in three years, not only this year.',
        'Notice which assumptions about cost and timing you are making.'] }),
    decision({ id: 'de-friend', mode: 'reflective', title: 'The friend you hired',
      scenario: 'Six months ago you hired a friend. Their performance is below what the role needs. You have spoken once, informally, and little has changed.',
      options: ['Keep going without changes', 'Set clear targets with a review date', 'Move them to a different role', 'End the arrangement'],
      considerations: ['Review how the original decision was made, as well as what to do now.',
        'Separate the person from the performance problem.',
        'Clear expectations often come before any other change.',
        'Consider the effect on the rest of the team.'] })
  ];

  // ── Scoring ─────────────────────────────────────────────────────────
  function wordCount(s) { var t = String(s || '').trim(); return t ? t.split(/\s+/).length : 0; }
  function lineCount(s) { return String(s || '').split(/\r?\n/).filter(function (l) { return l.trim().length > 1; }).length; }

  // 0 = not shown, 1 = brief, 2 = developed.
  function scoreField(field, value) {
    if (field.type === 'list') {
      var n = lineCount(value);
      if (field.dim === 'alternatives') return n >= 3 ? 2 : n === 2 ? 1 : 0;
      if (n >= 3 || (n >= 1 && wordCount(value) >= 20)) return 2;
      return n >= 1 && wordCount(value) >= 4 ? 1 : 0;
    }
    if (field.type === 'text') {
      var w = wordCount(value);
      return w >= 20 ? 2 : w >= 5 ? 1 : 0;
    }
    return null;
  }

  function levelName(avg) { return avg >= 1.5 ? 'Well developed' : avg >= 0.75 ? 'Developing' : avg > 0 ? 'Beginning' : 'Not shown'; }

  function isComplete(field, value) {
    if (field.type === 'scale') return typeof value === 'number' && value >= 1 && value <= 5;
    if (field.type === 'choice') return !!value;
    return String(value || '').trim().length >= 3;
  }

  function allFields(ex) { var out = []; ex.stages.forEach(function (s) { s.fields.forEach(function (f) { out.push(f); }); }); return out; }

  function computeFeedback(ex, a) {
    var byDim = {};
    allFields(ex).forEach(function (f) {
      if (!f.dim) return;
      var sc = scoreField(f, a[f.id]);
      if (sc === null) return;
      (byDim[f.dim] = byDim[f.dim] || []).push(sc);
    });
    var dims = Object.keys(byDim).map(function (d) {
      var arr = byDim[d];
      var avg = arr.reduce(function (x, y) { return x + y; }, 0) / arr.length;
      var lvl = avg >= 1.5 ? 2 : avg >= 0.75 ? 1 : 0;
      return { dim: d, label: DIMS[d].label, avg: avg, level: lvl, status: levelName(avg), note: DIMS[d].f[lvl] };
    });

    var notes = []; // specific, rule-based observations
    var conf = typeof a.confidence === 'number' ? a.confidence : null;
    if (ex.category === 'think-before' && conf !== null && conf >= 4 && wordCount(a.evidence) < 5) {
      notes.push('You were quite confident, but you named little evidence. Confidence is easier to trust when you can point to what supports it.');
    }
    if (ex.category === 'decision' && conf !== null && conf >= 4 && !(wordCount(a.assumptions) >= 5)) {
      notes.push('You were very confident without naming what you are assuming. Check which assumption would hurt most if it were wrong.');
    }
    if (conf !== null && conf <= 2 && ex.category !== 'missing' && wordCount(a.answer || a.explain) >= 20) {
      notes.push('You gave a developed answer but rated your confidence low. It helps to say what would raise it.');
    }
    if (ex.category === 'challenge') {
      if (a.changed === 'No, it stands' && wordCount(a.contradiction) < 5) {
        notes.push('You kept your position without addressing the new information. Keeping it is fine if you can say why the new facts do not change it.');
      }
      if (a.changed && a.changed !== 'No, it stands' && wordCount(a.why) < 5) {
        notes.push('You changed your position. Say what moved you, so the change is reasoning and not just a reaction.');
      }
      if (a.changed === 'No, it stands' && wordCount(a.contradiction) >= 5 && wordCount(a.why) >= 20) {
        notes.push('You held your position and gave reasons. That is as valid as changing it.');
      }
      if (a.changed && a.changed !== 'No, it stands' && wordCount(a.why) >= 20) {
        notes.push('You revised your view and explained why. Willingness to reconsider is a skill in its own right.');
      }
    }
    if (ex.category === 'missing' && conf !== null && conf <= 2 && lineCount(a.unknown) >= 2) {
      notes.push('You recognised that you are not ready to decide and named what is missing. That is a sound answer here, not a failure to answer.');
    }
    if (ex.category === 'missing' && conf !== null && conf >= 4 && lineCount(a.unknown) >= 2) {
      notes.push('You listed several unknowns but still feel ready to decide. Ask which of them could change your decision.');
    }
    if (ex.category === 'decision' && lineCount(a.alternatives) < 2) {
      notes.push('Try listing at least one option beyond those offered. Good decisions often come from a third option.');
    }
    if (ex.category === 'reconstruct' && wordCount(a.rewrite) < 5) {
      notes.push('Your rewrite is very short. A usable problem statement says who is affected, what is happening, and what is unknown.');
    }

    var strong = dims.filter(function (d) { return d.level === 2; });
    var weak = dims.slice().sort(function (x, y) { return x.avg - y.avg; }).filter(function (d) { return d.level < 2; }).slice(0, 2);
    return { dims: dims, strong: strong, weak: weak, notes: notes };
  }

  // ── Saving / loading ────────────────────────────────────────────────
  function saveAttempt(sb, userId, ex, answers, fb) {
    var row = {
      user_id: userId, exercise_id: ex.id, category: ex.category, mode: ex.mode,
      responses: answers,
      rubric: fb.dims.map(function (d) { return { dim: d.dim, level: d.level, avg: Math.round(d.avg * 100) / 100 }; }),
      confidence: typeof answers.confidence === 'number' ? answers.confidence : null
    };
    return sb.from('lab_responses').insert(row);
  }
  function loadAttempts(sb, userId) {
    return sb.from('lab_responses').select('exercise_id,category,mode,rubric,created_at')
      .eq('user_id', userId).order('created_at', { ascending: false }).limit(500);
  }

  // ── UI ──────────────────────────────────────────────────────────────
  var COL = { void: '#081A3D', surface: '#0D2757', panel: '#123066', border: 'rgba(232,185,49,0.15)',
    gold: '#E8B931', text: '#FFFFFF', muted: '#D3DCF0', dim: '#A9B8D8' };
  var box = { background: COL.surface, border: '1px solid ' + COL.border, borderRadius: 14, padding: '20px 18px', marginBottom: 16 };
  var h1 = { fontSize: 'clamp(24px,6vw,34px)', fontWeight: 800, color: COL.text, margin: '0 0 8px', lineHeight: 1.2 };
  var h2 = { fontSize: 18, fontWeight: 700, color: COL.text, margin: '0 0 6px' };
  var p = { fontSize: 16, color: COL.muted, lineHeight: 1.65, margin: '0 0 12px' };
  var small = { fontSize: 14, color: COL.dim, lineHeight: 1.6, margin: 0 };
  var tag = { display: 'inline-block', fontSize: 12, letterSpacing: 0.5, color: COL.gold, border: '1px solid ' + COL.border, borderRadius: 20, padding: '3px 10px', marginBottom: 10 };
  var linkBtn = { background: 'none', border: 'none', color: COL.gold, fontSize: 15, cursor: 'pointer', padding: '10px 0', minHeight: 44, textAlign: 'left' };

  function Shell(E, children) {
    return E('div', { style: { paddingTop: 80, paddingBottom: 110 } },
      E('div', { style: { maxWidth: 720, margin: '0 auto', padding: '24px 18px' } }, children));
  }

  function FieldView(props) {
    var E = React.createElement, f = props.field, v = props.value, set = props.onChange;
    var id = 'lab-' + f.id;
    if (f.type === 'scale') {
      var names = ['Not sure', '', 'Fairly sure', '', 'Certain'];
      return E('fieldset', { style: { border: 'none', padding: 0, margin: '0 0 20px' } },
        E('legend', { style: { fontSize: 16, color: COL.text, fontWeight: 600, marginBottom: 10, padding: 0 } }, f.label),
        E('div', { style: { display: 'flex', gap: 8 } }, [1, 2, 3, 4, 5].map(function (n) {
          var on = v === n;
          return E('button', { key: n, type: 'button', 'aria-pressed': on, onClick: function () { set(n); },
            style: { flex: 1, minHeight: 52, borderRadius: 10, cursor: 'pointer', fontSize: 16, fontWeight: 700,
              background: on ? COL.gold : COL.panel, color: on ? '#081A3D' : COL.text,
              border: '1px solid ' + (on ? COL.gold : COL.border) } }, n);
        })),
        E('div', { style: { display: 'flex', justifyContent: 'space-between', marginTop: 6 } },
          E('span', { style: small }, names[0]), E('span', { style: small }, names[4])));
    }
    if (f.type === 'choice') {
      return E('fieldset', { style: { border: 'none', padding: 0, margin: '0 0 20px' } },
        E('legend', { style: { fontSize: 16, color: COL.text, fontWeight: 600, marginBottom: 10, padding: 0 } }, f.label),
        f.options.map(function (o) {
          var on = v === o;
          return E('button', { key: o, type: 'button', 'aria-pressed': on, onClick: function () { set(o); },
            style: { display: 'block', width: '100%', textAlign: 'left', minHeight: 52, marginBottom: 8, padding: '12px 14px',
              borderRadius: 10, cursor: 'pointer', fontSize: 16, lineHeight: 1.4,
              background: on ? 'rgba(232,185,49,0.16)' : COL.panel, color: COL.text,
              border: '1px solid ' + (on ? COL.gold : COL.border) } }, o);
        }));
    }
    return E('div', { style: { margin: '0 0 20px' } },
      E('label', { htmlFor: id, style: { display: 'block', fontSize: 16, color: COL.text, fontWeight: 600, marginBottom: 6 } }, f.label),
      f.type === 'list' && E('div', { style: Object.assign({}, small, { marginBottom: 6 }) }, f.hint),
      E('textarea', { id: id, value: v || '', onChange: function (e) { set(e.target.value); },
        rows: f.type === 'list' ? 4 : 3,
        style: { width: '100%', boxSizing: 'border-box', background: COL.void, color: COL.text, fontSize: 16, lineHeight: 1.5,
          border: '1px solid ' + COL.border, borderRadius: 10, padding: 12, fontFamily: 'inherit', resize: 'vertical', minHeight: 96 } }));
  }

  function LabView(props) {
    var E = React.createElement, useState = React.useState, useEffect = React.useEffect;
    var user = props.user, sb = props.sb, setView = props.setView, setShowAuth = props.setShowAuth;
    var s1 = useState('home'), screen = s1[0], setScreen = s1[1];
    var s2 = useState(null), ex = s2[0], setEx = s2[1];
    var s3 = useState(0), stage = s3[0], setStage = s3[1];
    var s4 = useState({}), ans = s4[0], setAns = s4[1];
    var s5 = useState(null), fb = s5[0], setFb = s5[1];
    var s6 = useState('idle'), save = s6[0], setSave = s6[1]; // idle | saving | saved | error | signin
    var s7 = useState({}), done = s7[0], setDone = s7[1];
    var s8 = useState(null), cat = s8[0], setCat = s8[1];

    function refreshDone() {
      if (!user) { setDone({}); return; }
      loadAttempts(sb, user.id).then(function (r) {
        if (r.error) return;
        var m = {}; (r.data || []).forEach(function (x) { m[x.exercise_id] = true; }); setDone(m);
      });
    }
    useEffect(refreshDone, [user && user.id]);
    useEffect(function () { window.scrollTo(0, 0); }, [screen, stage]);

    function start(e) { setEx(e); setStage(0); setAns({}); setFb(null); setSave('idle'); setScreen('run'); }
    function doSave(exercise, answers, feedback) {
      if (!user) { setSave('signin'); return; }
      setSave('saving');
      saveAttempt(sb, user.id, exercise, answers, feedback).then(function (r) {
        if (r && r.error) { console.error('[LAB SAVE]', r.error); setSave('error'); } else { setSave('saved'); refreshDone(); }
      }, function (err) { console.error('[LAB SAVE]', err); setSave('error'); });
    }

    // ── Home ──
    if (screen === 'home') {
      var linkRow = function (label, sub, go) {
        return E('button', { key: go, type: 'button', onClick: function () { setView(go); },
          style: { display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 'none', borderTop: '1px solid ' + COL.border, padding: '14px 0', minHeight: 56, cursor: 'pointer' } },
          E('div', { style: { fontSize: 16, color: COL.text, fontWeight: 600 } }, label),
          E('div', { style: small }, sub));
      };
      return Shell(E, [
        E('h1', { key: 'h', style: h1 }, 'Practise your thinking'),
        E('p', { key: 'p', style: p }, 'Short exercises where you do the thinking first. You get feedback on how you reasoned, not a single right answer.'),
        E('div', { key: 'cats' }, CATEGORIES.map(function (c) {
          var list = EXERCISES.filter(function (x) { return x.category === c.id; });
          var n = list.filter(function (x) { return done[x.id]; }).length;
          return E('button', { key: c.id, type: 'button', onClick: function () { setCat(c.id); setScreen('cat'); },
            style: Object.assign({}, box, { display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer', minHeight: 72 }) },
            E('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'baseline' } },
              E('span', { style: h2 }, c.name),
              user && E('span', { style: { fontSize: 13, color: COL.gold, whiteSpace: 'nowrap' } }, n + ' of ' + list.length)),
            E('div', { style: small }, c.blurb));
        })),
        E('div', { key: 'more', style: { marginTop: 24 } },
          E('div', { style: { fontSize: 13, letterSpacing: 1, color: COL.gold, textTransform: 'uppercase', marginBottom: 4 } }, 'Also in Practice'),
          linkRow('Decision Room', 'Work through a real decision step by step.', 'protocol'),
          linkRow('Today\u2019s thinking challenge', 'One short scenario a day.', 'feed')),
        !user && E('p', { key: 'si', style: Object.assign({}, small, { marginTop: 18 }) },
          'You can try any exercise without an account. Sign in to save your responses and see your progress.')
      ]);
    }

    // ── Category ──
    if (screen === 'cat') {
      var c = CATEGORIES.filter(function (x) { return x.id === cat; })[0];
      return Shell(E, [
        E('button', { key: 'b', type: 'button', style: linkBtn, onClick: function () { setScreen('home'); } }, '\u2190 Practice'),
        E('h1', { key: 'h', style: h1 }, c.name),
        E('p', { key: 'p', style: p }, c.blurb),
        EXERCISES.filter(function (x) { return x.category === cat; }).map(function (x) {
          return E('button', { key: x.id, type: 'button', onClick: function () { start(x); },
            style: Object.assign({}, box, { display: 'block', width: '100%', textAlign: 'left', cursor: 'pointer', minHeight: 64 }) },
            E('div', { style: tag }, MODES[x.mode]),
            E('div', { style: { display: 'flex', justifyContent: 'space-between', gap: 10 } },
              E('span', { style: h2 }, x.title),
              done[x.id] && E('span', { style: { fontSize: 13, color: COL.gold } }, 'Done \u2713')));
        })
      ]);
    }

    // ── Run ──
    if (screen === 'run' && ex) {
      var st = ex.stages[stage];
      var ok = st.fields.every(function (f) { return isComplete(f, ans[f.id]); });
      var last = stage === ex.stages.length - 1;
      var next = function () {
        if (!last) { setStage(stage + 1); return; }
        var feedback = computeFeedback(ex, ans);
        setFb(feedback); setScreen('done'); doSave(ex, ans, feedback);
      };
      return Shell(E, [
        E('button', { key: 'b', type: 'button', style: linkBtn, onClick: function () { setScreen('cat'); } }, '\u2190 ' + (CATEGORIES.filter(function (x) { return x.id === ex.category; })[0].name)),
        E('div', { key: 't', style: tag }, MODES[ex.mode]),
        E('h1', { key: 'h', style: h1 }, ex.title),
        E('div', { key: 'sc', style: box }, E('p', { style: Object.assign({}, p, { margin: 0, color: COL.text }) }, ex.scenario)),
        ex.stages.length > 1 && E('div', { key: 'st', style: Object.assign({}, small, { marginBottom: 12 }) }, 'Step ' + (stage + 1) + ' of ' + ex.stages.length),
        st.info && E('div', { key: 'info', style: Object.assign({}, box, { borderColor: COL.gold }) },
          E('div', { style: { fontSize: 13, letterSpacing: 1, color: COL.gold, textTransform: 'uppercase', marginBottom: 6 } }, st.title),
          E('p', { style: Object.assign({}, p, { margin: 0, color: COL.text }) }, st.info)),
        stage > 0 && E('details', { key: 'prev', style: { marginBottom: 16 } },
          E('summary', { style: { cursor: 'pointer', color: COL.gold, minHeight: 44, display: 'flex', alignItems: 'center' } }, 'Your first answer'),
          E('p', { style: Object.assign({}, p, { marginTop: 8 }) }, ans.answer)),
        st.fields.map(function (f) {
          return E(FieldView, { key: f.id, field: f, value: ans[f.id], onChange: function (val) { var n = Object.assign({}, ans); n[f.id] = val; setAns(n); } });
        }),
        E('button', { key: 'go', type: 'button', className: 'btn-primary', disabled: !ok, onClick: next,
          style: { width: '100%', minHeight: 52, opacity: ok ? 1 : 0.5, cursor: ok ? 'pointer' : 'not-allowed' } }, last ? 'Submit and see feedback' : 'Continue'),
        !ok && E('p', { key: 'hint', style: Object.assign({}, small, { marginTop: 10 }) }, 'Complete every question to continue.')
      ]);
    }

    // ── Feedback ──
    if (screen === 'done' && ex && fb) {
      var sameCat = EXERCISES.filter(function (x) { return x.category === ex.category; });
      var nextEx = sameCat.filter(function (x) { return x.id !== ex.id && !done[x.id]; })[0] || sameCat.filter(function (x) { return x.id !== ex.id; })[0];
      var saveMsg = { saving: 'Saving\u2026', saved: 'Saved to your progress.', error: 'Your response could not be saved. Check your connection and try again.', signin: 'Sign in to save this response and track your progress.' }[save];
      return Shell(E, [
        E('h1', { key: 'h', style: h1 }, 'Your feedback'),
        E('p', { key: 'p', style: Object.assign({}, small, { marginBottom: 16 }) },
          'This shows how fully you worked through the problem. It cannot tell you whether your conclusion is right, and more than one answer can be reasonable.'),
        fb.strong.length > 0 && E('div', { key: 'good', style: box },
          E('h2', { style: h2 }, 'What you did well'),
          fb.strong.map(function (d) { return E('p', { key: d.dim, style: Object.assign({}, p, { margin: '0 0 8px' }) }, E('strong', { style: { color: COL.text } }, d.label + '. '), d.note); })),
        fb.weak.length > 0 && E('div', { key: 'imp', style: box },
          E('h2', { style: h2 }, 'What to strengthen'),
          fb.weak.map(function (d) { return E('p', { key: d.dim, style: Object.assign({}, p, { margin: '0 0 8px' }) }, E('strong', { style: { color: COL.text } }, d.label + '. '), d.note); })),
        fb.notes.length > 0 && E('div', { key: 'notes', style: box },
          E('h2', { style: h2 }, 'About your answers'),
          fb.notes.map(function (n, i) { return E('p', { key: i, style: Object.assign({}, p, { margin: '0 0 8px' }) }, n); })),
        E('div', { key: 'rub', style: box },
          E('h2', { style: h2 }, 'Rubric'),
          fb.dims.map(function (d) {
            return E('div', { key: d.dim, style: { display: 'flex', justifyContent: 'space-between', gap: 10, padding: '8px 0', borderTop: '1px solid ' + COL.border, fontSize: 15 } },
              E('span', { style: { color: COL.text } }, d.label), E('span', { style: { color: COL.gold } }, d.status));
          })),
        E('div', { key: 'cons', style: box },
          E('h2', { style: h2 }, 'Approaches worth comparing with yours'),
          E('p', { style: small }, 'These are reasonable lines of thinking, not a model answer.'),
          E('ul', { style: { margin: '10px 0 0', paddingLeft: 20, color: COL.muted, lineHeight: 1.65, fontSize: 15 } },
            ex.considerations.map(function (c, i) { return E('li', { key: i, style: { marginBottom: 6 } }, c); }))),
        saveMsg && E('div', { key: 'sv', role: 'status', style: Object.assign({}, small, { marginBottom: 14, color: save === 'error' ? '#FFB4A8' : COL.muted }) }, saveMsg),
        save === 'error' && E('button', { key: 'retry', type: 'button', className: 'btn-outline', style: { width: '100%', minHeight: 48, marginBottom: 10 }, onClick: function () { doSave(ex, ans, fb); } }, 'Try saving again'),
        save === 'signin' && E('button', { key: 'si', type: 'button', className: 'btn-outline', style: { width: '100%', minHeight: 48, marginBottom: 10 }, onClick: function () { setShowAuth(true); } }, 'Sign in to save'),
        nextEx && E('button', { key: 'nx', type: 'button', className: 'btn-primary', style: { width: '100%', minHeight: 52, marginBottom: 10 }, onClick: function () { start(nextEx); } }, 'Next exercise: ' + nextEx.title),
        E('button', { key: 'bk', type: 'button', className: 'btn-outline', style: { width: '100%', minHeight: 48 }, onClick: function () { setScreen('home'); } }, 'Back to Practice')
      ]);
    }
    return null;
  }

  // ── Progress data (used by My Progress) ─────────────────────────────
  // Pure: turns saved attempts into counts and per-dimension averages. No invented metrics.
  function summarise(rows) {
    rows = rows || [];
    var doneIds = {}; rows.forEach(function (r) { doneIds[r.exercise_id] = true; });
    var uniq = EXERCISES.filter(function (x) { return doneIds[x.id]; }).length;
    var sum = {}, cnt = {};
    rows.forEach(function (r) { (r.rubric || []).forEach(function (d) {
      if (!DIMS[d.dim]) return;
      sum[d.dim] = (sum[d.dim] || 0) + (d.avg != null ? d.avg : d.level); cnt[d.dim] = (cnt[d.dim] || 0) + 1; }); });
    var dims = Object.keys(sum).map(function (k) {
      var avg = sum[k] / cnt[k];
      return { dim: k, label: DIMS[k].label, avg: avg, n: cnt[k], status: levelName(avg), hint: DIMS[k].f[1] };
    }).sort(function (x, y) { return x.avg - y.avg; });
    return {
      uniq: uniq, total: EXERCISES.length, attempts: rows.length, enough: rows.length >= 3, dims: dims,
      byCategory: CATEGORIES.map(function (c) {
        var list = EXERCISES.filter(function (x) { return x.category === c.id; });
        return { id: c.id, name: c.name, done: list.filter(function (x) { return doneIds[x.id]; }).length, total: list.length };
      }),
      modes: Object.keys(MODES).map(function (m) {
        var list = EXERCISES.filter(function (x) { return x.mode === m; });
        return { id: m, label: MODES[m], done: list.filter(function (x) { return doneIds[x.id]; }).length, total: list.length };
      })
    };
  }
  function useLabStats(sb, user) {
    var useState = React.useState, useEffect = React.useEffect;
    var s1 = useState(null), rows = s1[0], setRows = s1[1];
    var s2 = useState(false), failed = s2[0], setFailed = s2[1];
    useEffect(function () {
      if (!user) { setRows(null); setFailed(false); return; }
      var dead = false;
      loadAttempts(sb, user.id).then(function (r) { if (dead) return; if (r.error) setFailed(true); else setRows(r.data || []); }, function () { if (!dead) setFailed(true); });
      return function () { dead = true; };
    }, [user && user.id]);
    return { loading: !!user && rows === null && !failed, failed: failed, summary: rows ? summarise(rows) : null };
  }

  var api = { LabView: LabView, summarise: summarise, useLabStats: useLabStats, EXERCISES: EXERCISES, CATEGORIES: CATEGORIES, DIMS: DIMS,
    computeFeedback: computeFeedback, scoreField: scoreField, isComplete: isComplete, allFields: allFields };
  if (typeof window !== 'undefined') window.NF_LAB = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})();
