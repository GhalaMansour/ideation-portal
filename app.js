/* ============================================================
   app.js — the screens.

   All of the thinking is in engine.js. This file renders it and
   keeps the register. Five views:

     submit    the conversation            (chapters one and two)
     mine      what happened to my idea    (chapter three)
     register  the reviewer's queue
     entry     one idea, and the decision
     board     what the Council would see

   Storage is this browser only. Nothing is sent anywhere.
   ============================================================ */

const E = window.ENGINE;
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* The local calendar date, not the UTC one. toISOString() is UTC, so
   for anyone east of Greenwich an idea submitted before 3am in Riyadh
   would be dated yesterday and its deadline would be a day short. */
const today = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/* ============================================================
   The register
   ============================================================ */

const STORE = 'jca_ideation_v4';

const SEED = [
  { id: 'IDEA-0001', date: '2026-10-06', submitter: 'Nasser, service coordination',
    dept: 'Service', level: 'L2',
    problem: 'Technicians phone the office before they travel to ask which spare parts are approved for a site. We answer from a shared file or from memory, and when the answer is wrong the technician drives back the next day. It happens several times a day across about forty technicians, and we lose roughly one full second visit a week per region.',
    answers: { 'Where is the information kept today — a system, a shared file, or in someone\u2019s head?': 'A shared file, and whatever the coordinator remembers' },
    turns: 1, conceded: [],
    why: 'This is about field service, installed equipment, customer sites and call-outs, which Service owns.',
    whyLevel: 'Build work inside one department, on information that department already holds.',
    align: { name: 'Customer experience', line: 'The customer feels this one, which is the hardest value to put a number on and the most expensive to ignore.' },
    status: 'Scaled', due: '2026-10-16',
    decision: { by: 'Nasser, service coordination', at: '2026-10-13',
      decided: 'Taken forward as a pilot in the Eastern region.',
      why: 'Clear baseline, one owner, and the parts list already exists in a file we control.',
      next: 'Four-week pilot, then a decision on the other regions.' },
    decidedInDays: 7,
    pilot: { baseline: 'Approx. 4 repeat visits per region per month, logged for 6 weeks before the change.',
      target: 'Fewer than 1 per region per month.',
      reviewOn: '2026-11-24', verdict: 'Scaled',
      evidence: 'Repeat visits in the pilot region fell from 4.2 to 0.8 a month over 6 weeks. Measured from the same call-out log used for the baseline. Two other regions changed shift patterns in the same period, so the figure is indicative, not clean.' },
    notes: [], history: [] },

  { id: 'IDEA-0002', date: '2026-11-03', submitter: 'Hana, accounts payable',
    dept: 'Finance', level: 'L3',
    problem: 'Supplier invoices cannot be matched to their purchase order because the reference is missing or written differently, so someone chases each one by email and payment goes late. It happens daily, accounts payable is four people, and it costs about two days of our week. Procurement and site receiving are both involved. The data is in SAP and the invoice mailbox.',
    answers: { 'Which financial process and which period does this affect?': 'Procure to pay, worst at every month end' },
    turns: 1, conceded: [],
    why: 'This is about invoicing, payment, costing, budgets and closing, which Finance owns.',
    whyLevel: 'You named procurement, receiving, so more than one department has to change how it works.',
    align: { name: 'Cost and productivity', line: 'It removes repeated work, which is the dimension that is easiest to prove and easiest to overstate.' },
    status: 'In pilot', due: '2026-11-24',
    decision: { by: 'Hana, accounts payable', at: '2026-11-19',
      decided: 'Prioritized, with Procurement as joint owner.',
      why: 'Highest evidenced size in the register, and the baseline is auditable from SAP.',
      next: 'Six-week pilot on one supplier group. Review on 15 January.' },
    decidedInDays: 16,
    pilot: { baseline: '31% of invoices needed a manual chase in October, from the SAP exception log.',
      target: 'Under 10%, without new headcount.',
      reviewOn: '2027-01-15', verdict: 'Running', evidence: '' },
    notes: [], history: [] },

  { id: 'IDEA-0003', date: '2026-11-21', submitter: 'Rami, plant quality',
    dept: 'Quality', level: 'L2',
    problem: 'Non-conformance reports are written in free text, so a recurring cause is only spotted when somebody happens to remember a similar case. We investigate the same fault twice. It happens a few times a week and ties up two engineers for a day each time.',
    answers: { 'Which standard, control point or inspection does this touch?': 'NCR handling under ISO 9001' },
    turns: 2, conceded: ['data'],
    why: 'This is about standards, inspection, non-conformance and audits, which Quality owns.',
    whyLevel: 'Build work inside one department, on information that department already holds.',
    align: { name: 'Risk and compliance', line: 'It touches an obligation, so the cost of doing nothing is not zero.' },
    status: 'Prioritized', due: '2026-12-01',
    decision: { by: 'Rami, plant quality', at: '2026-11-30',
      decided: 'Prioritized for the first quarter.',
      why: 'Repeat investigations are measurable from the NCR records themselves, so the baseline is already there.',
      next: 'Scoping with Continuous Improvement in January.' },
    decidedInDays: 9,
    pilot: null, notes: [], history: [] },

  { id: 'IDEA-0004', date: '2026-12-01', submitter: 'Dana, proposals',
    dept: 'Sales', level: 'L3',
    problem: 'Tender documents arrive as long attachments and someone reads each one to find the scope, the deadline and the mandatory forms. Short-notice tenders are sometimes noticed too late and we never bid. It is daily, the proposals team is five people, and estimation and legal both need the same document.',
    answers: {}, turns: 1, conceded: ['workaround'],
    why: 'This is about enquiries, tenders, quotations and customer relationships, which Sales owns.',
    whyLevel: 'You named estimation, legal, so more than one department has to change how it works.',
    align: { name: 'Growth', line: 'It touches work we win or lose, which is the side of the target the Council is counting.' },
    status: 'With the department', due: '2026-12-22',
    decision: null, pilot: null, notes: [], history: [] },

  { id: 'IDEA-0005', date: '2026-12-08', submitter: 'Mona, reporting',
    dept: 'IT', level: 'L1',
    problem: 'New joiners wait days for access to the reporting portal because the request goes by email and nobody knows whose approval is needed. It happens weekly, a few new joiners a month, and each of them loses two or three days. It sits in the helpdesk queue.',
    answers: {}, turns: 1, conceded: [],
    why: 'This is about systems, access, infrastructure and integrations, which IT owns.',
    whyLevel: 'An existing service or permission, with no build work described.',
    align: { name: 'Cost and productivity', line: 'It removes repeated work, which is the dimension that is easiest to prove and easiest to overstate.' },
    status: 'Screened', due: '2026-12-11',
    decision: { by: 'Mona, reporting', at: '2026-12-10',
      decided: 'Handled as a standing service request, not a project.',
      why: 'The approval route exists; it is written down nowhere. No build work is needed.',
      next: 'IT to publish the approval route. Closing this as an L1.' },
    decidedInDays: 2,
    pilot: null, notes: [], history: [] },

  { id: 'IDEA-0006', date: '2026-12-14', submitter: 'Yousef, field service',
    dept: 'Service', level: 'L2',
    problem: 'Before I drive to a site I have to ring the office to find out which parts are approved for that customer, and about once a week the answer turns out to be wrong so the whole trip is wasted.',
    answers: {}, turns: 2, conceded: ['data', 'workaround'],
    why: 'This is about field service, installed equipment, customer sites and call-outs, which Service owns.',
    whyLevel: 'Build work inside one department, on information that department already holds.',
    align: { name: 'Customer experience', line: 'The customer feels this one, which is the hardest value to put a number on and the most expensive to ignore.' },
    status: 'New', due: '2026-12-24',
    decision: null, pilot: null, notes: [], history: [],
    /* Deliberately a near-duplicate of IDEA-0001, written by a
       different person in different words, so the similarity
       search has something real to find. */
    relation: null }
];

function load() {
  try { const r = localStorage.getItem(STORE); if (r) { const v = JSON.parse(r); if (Array.isArray(v) && v.length) return v; } }
  catch (e) { /* storage unavailable or corrupt */ }
  return SEED.map(e => ({ ...e }));
}
function save() { try { localStorage.setItem(STORE, JSON.stringify(register)); } catch (e) { /* private mode */ } }
let register = load();

function nextId() {
  const n = register.reduce((m, e) => Math.max(m, Number(String(e.id).replace(/\D/g, '')) || 0), 0);
  return 'IDEA-' + String(n + 1).padStart(4, '0');
}

/* ============================================================
   The assistant
   ============================================================ */

const AI_ENDPOINT = (window.DEMO_CONFIG && window.DEMO_CONFIG.aiEndpoint) || '';

/* ---- Meaning search --------------------------------------------------
   The page can find a near-duplicate by itself, by comparing words.
   That fails the moment two people describe one problem without
   sharing vocabulary. Embeddings compare meaning instead, so the
   depot sentence and the office sentence meet.

   If the worker is not configured, or is unreachable, or has no AI
   binding, this returns null and the word search runs instead. The
   feature degrades; it never breaks.

   0.62 is a STARTING POINT, not a measured threshold. The word
   search's 0.13 was measured against this register (see engine.js);
   do the same here before trusting it on real submissions:
     ENGINE.similarTo(text, register, 0)   — every word score
     window.__embedScores                  — every meaning score
   -------------------------------------------------------------------- */
const EMBED_AT = 0.62;

async function similarByMeaning(query, entries) {
  if (!AI_ENDPOINT || !entries.length) return null;
  const url = AI_ENDPOINT.replace(/\/+$/, '') + '/similar';
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 15000);
  try {
    const r = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
      body: JSON.stringify({ query, candidates: entries.map(e => ({ id: e.id, text: E.textOf(e) })) })
    });
    if (!r.ok) return null;
    const v = await r.json();
    if (!v || v.error || !Array.isArray(v.matches)) return null;
    window.__embedScores = v.matches;            // for measuring the threshold
    const byId = {};
    entries.forEach(e => { byId[e.id] = e; });
    return v.matches
      .filter(m => m.score >= EMBED_AT && byId[m.id])
      .slice(0, 3)
      .map(m => ({ entry: byId[m.id], score: m.score, shared: [], how: 'meaning' }));
  } catch (e) { return null; }
  finally { clearTimeout(timer); }
}

async function askAssistant(payload) {
  if (!AI_ENDPOINT) return null;
  const ctrl = new AbortController(), timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    const r = await fetch(AI_ENDPOINT, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: ctrl.signal,
      body: JSON.stringify({ ...payload, departments: E.DEPARTMENTS.map(d => ({ name: d.name, owns: d.owns })) })
    });
    if (!r.ok) return null;
    const v = await r.json();
    return v && !v.error ? v : null;
  } catch (e) { return null; }
  finally { clearTimeout(timer); }
}

function engineTag(kind) {
  const m = { ai: ['ai', 'Read by Claude'],
              fallback: ['warn', 'Assistant unreachable — the built-in rules answered'],
              rules: ['', 'Read by the built-in rules'] };
  const v = m[kind] || m.rules;
  return `<span class="src ${v[0]}">${esc(v[1])}</span>`;
}

/* ============================================================
   State
   ============================================================ */

let view = 'submit';
let s = null;
let selected = null;
let whoAmI = 'Yousef, field service';   /* which submitter "My ideas" shows */
let filterDept = '', filterStatus = '', sortBy = 'value';

function blank() {
  return { id: '', date: today(), submitter: '', problem: '', answers: {},
           turn: 0, transcript: [], shownChallenges: [], challenge: null,
           probes: [], queue: [], asked: 0, chat: [], heard: [], reflection: '',
           complete: 0, conceded: [], engine: '', similarHow: 'words',
           dept: '', level: '', why: '', whyLevel: '', align: null, owner: null,
           similar: [], relation: null, score: null,
           step: 'open', thinking: false };
}

/* Everything the person has said, which is what the engine reads. */
function saidSoFar(x) {
  return [x.problem, ...Object.values(x.answers || {})].filter(Boolean).join(' ');
}

/* ============================================================
   Shared bits
   ============================================================ */

function act(label, fn, primary = false, quiet = false) {
  const b = document.createElement('button');
  b.textContent = label;
  if (primary) b.className = 'primary';
  if (quiet) b.className = 'quiet';
  b.onclick = () => { collect(); $('error').textContent = ''; fn(); };
  $('actions').appendChild(b);
}
function fail(t) { $('error').textContent = t; return false; }

function collect() {
  if (!s) return;
  const open = document.querySelector('[data-open-text]');
  if (open) s.problem = open.value.trim();
  const who = document.querySelector('[data-submitter]');
  if (who) s.submitter = who.value.trim();
  document.querySelectorAll('[data-probe]').forEach(el => {
    const v = el.value.trim();
    if (v) s.answers[el.dataset.probe] = v; else delete s.answers[el.dataset.probe];
  });
  const d = document.querySelector('[data-dept]'); if (d) s.dept = d.value;
  const l = document.querySelector('[data-level]'); if (l) s.level = l.value;
}


/* The meter, the duplicate card and the relation question sit INSIDE
   the conversation, so they follow the person's language. Navigation,
   headings and the reviewer's screens stay English until the whole
   page is localised — a named next step, not a claim. */
function meterAr(pct, left) {
  /* Arabic counts in three, not two: one takes the singular with no
     numeral, two takes the dual with no numeral (سؤالين, never
     "2 سؤالين"), three and up take the numeral with a plural.
     Pluralising it the English way printed "على الأكثر 2 سؤالين",
     which reads the way "at most 2 two-questions" reads in English. */
  const counted = left === 1 ? 'سؤال واحد'
                : left === 2 ? 'سؤالين'
                : left + ' أسئلة';
  const tail = left > 0
    ? 'على الأكثر ' + counted + ' بعد هذا.'
    : 'ما راح يسألك شي ثاني.';
  return `<div class="meter" dir="rtl" lang="ar" role="img" aria-label="${pct}%">
      <div class="meterbar"><span style="width:${Math.min(100, pct)}%"></span></div>
      <div class="meterrow"><b dir="ltr">${pct}%</b> مما يحتاجه المراجع
        <span>${tail}</span></div>
    </div>`;
}
function meter(pct, left) {
  if (LANG === 'ar') return meterAr(pct, left);
  return `<div class="meter" role="img" aria-label="${pct}% of what a reviewer needs">
      <div class="meterbar"><span style="width:${Math.min(100, pct)}%"></span></div>
      <div class="meterrow"><b>${pct}%</b> of what a reviewer needs
        <span>${left > 0 ? 'At most ' + left + ' more ' + (left === 1 ? 'question' : 'questions') + ' after this.' : 'Nothing more will be asked.'}</span></div>
    </div>`;
}

function statusTag(st) {
  const c = ['Scaled', 'Prioritized'].includes(st) ? 'ok'
          : ['Not proceeding', 'Merged'].includes(st) ? 'muted'
          : st === 'New' ? '' : 'warn';
  return `<span class="tag ${c}">${esc(st)}</span>`;
}

function clockFor(e) {
  /* The promise is an answer, not an outcome. Once a reviewer has
     given one the clock stops, whatever happens to the idea
     afterwards — a pilot that runs for six weeks is not a breach of
     a ten-day promise that was already kept. */
  if (e.decision && e.decision.at) {
    const took = typeof e.decidedInDays === 'number' ? e.decidedInDays : E.daysBetween(e.date, e.decision.at);
    const late = took > (E.SLA_DAYS[e.level] || 10);
    return { done: true, took, label: 'Answered in ' + took + (took === 1 ? ' day' : ' days'), cls: late ? 'warn' : 'ok' };
  }
  if (E.CLOSED.includes(e.status)) return { done: true, label: 'Closed', cls: 'muted' };
  const left = E.daysBetween(today(), e.due);
  if (left < 0) return { done: false, left, label: Math.abs(left) + ' days overdue', cls: 'late' };
  if (left === 0) return { done: false, left, label: 'Answer due today', cls: 'warn' };
  return { done: false, left, label: 'Answer due in ' + left + (left === 1 ? ' day' : ' days'), cls: left <= 2 ? 'warn' : 'ok' };
}

function note(e, text) {
  e.notes = e.notes || [];
  e.notes.unshift({ at: today(), text, read: false });
  e.history = e.history || [];
  e.history.push(today() + ' — ' + text);
}

/* ============================================================
   VIEW: submit — the conversation
   ============================================================ */

async function readTurn() {
  const said = saidSoFar(s);
  /* Set before anything is composed. It was set further down at first,
     after the probes had already been built, so the first turn came
     back in English to somebody writing Arabic — the exact failure
     this was meant to fix. */
  LANG = langOf(said);
  if (!s.problem || s.problem.split(/\s+/).filter(Boolean).length < 4) {
    return fail('Write a sentence or two first — what happens, and what goes wrong because of it.');
  }

  if (AI_ENDPOINT) { s.thinking = true; render(); }
  const ai = await askAssistant({ problem: s.problem, answers: s.answers, turn: s.turn });
  s.thinking = false;

  const local = E.nextProbes(said, s.turn);
  s.complete = local.score;
  s.conceded = local.conceded;

  if (ai && Array.isArray(ai.probes)) {
    /* The model writes the better questions and makes the better
       routing call. The STOPPING RULE stays here: a model asked
       whether it has heard enough will keep going, and "at most four
       questions" is a promise the portal makes to an employee, not a
       preference it expresses to a model. Anything past the cap is
       discarded, whatever the model returned. */
    s.engine = 'ai';
    s.ai = ai;
    s.probes = local.done ? [] : ai.probes.slice(0, E.PROBES_PER_TURN).map(q => ({ key: 'ai', probe: q }));
    s.reflection = (typeof ai.reflection === 'string' && ai.reflection.trim()) ? ai.reflection.trim() : '';
    /* The model saying "nothing more to ask" ends it early. The model
       saying "ask more" past the cap does not extend it. */
    if (!s.probes.length) local.done = true;
  } else {
    s.engine = AI_ENDPOINT ? 'fallback' : 'rules';
    s.ai = null;
    s.probes = local.probes.map(p => ({ key: p.key, probe: ask(p, 'probe'), decides: ask(p, 'decides') }));
  }

  /* One at a time. The engine still hands over a turn's worth; the
     page asks them singly and re-reads after each answer, so a second
     question that the first answer has already covered is dropped
     rather than asked. */
  s.queue = s.probes.slice();

  /* Said back before anything is asked. The quotes are the person's
     own words, so a wrong reading is visible at a glance instead of
     hidden inside a fluent paraphrase. */
  if (!s.chat.length) s.heard = E.heardIn(s.problem);

  const ch = E.challengeFor(said, s.shownChallenges);
  s.challenge = ch;
  if (ch) s.shownChallenges.push(ch.id);

  /* Chapter two: look for it in the register before anyone reads it.
     Meaning first; words if the worker is not there. Either way the
     shared words are computed locally, because a match with no reason
     is one nobody can argue with. */
  const byMeaning = await similarByMeaning(said, register);
  const hits = byMeaning || E.similarTo(said, register);
  s.similarHow = byMeaning ? 'meaning' : 'words';
  s.similar = hits.map(r => ({
    id: r.entry.id, dept: r.entry.dept, status: r.entry.status,
    problem: r.entry.problem, score: Math.round(r.score * 100),
    /* For a meaning match the overlap is often tiny, which is the
       point — so it is labelled as "also shares", not as the reason. */
    shared: (r.shared && r.shared.length) ? r.shared
          : (E.similarTo(said, [r.entry], 0)[0] || {}).shared || []
  }));

  s.step = local.done ? 'decide' : 'probe';
  if (local.done) decide();
  else render();
}

/* The submitter writes in their own language; the questions come back
   in it. Johnson Controls ARABIA — a technician in Dammam writing
   Arabic was, until this, asked everything in English, and scored as
   if he had written nothing at all.

   The page chrome stays English for now. Full localisation of every
   label is a named next step, not something to pretend is done. */
function langOf(s) { return E.hasArabic(s) ? 'ar' : 'en'; }
function ask(obj, field) {
  return (LANG === 'ar' && obj[field + 'Ar']) ? obj[field + 'Ar'] : obj[field];
}
let LANG = 'en';
function rtl(s) { return E.hasArabic(s) ? ' dir="rtl" lang="ar"' : ''; }

function decide() {
  const said = saidSoFar(s);
  const rt = E.routeOf(said);
  const lv = E.levelOf(said, rt.dept && rt.dept.name);

  /* Prefer the model's reading where there is one, and fall back
     field by field rather than all at once — a model that got the
     department right and the dimension wrong should not cost us the
     department. */
  const ai = s.ai;
  const aiDept = ai && E.DEPT_NAMES.includes(ai.department) ? ai.department : null;
  const aiLevel = ai && E.LEVEL_NAMES.includes(ai.level) ? ai.level : null;

  s.dept = aiDept || (rt.dept ? rt.dept.name : '');
  /* With no department the old fallback built "This is about work this
     department owns, which  owns." — a broken sentence shown to the one
     submitter the portal had already failed. */
  s.why = (aiDept && ai.why)
    || (!s.dept ? ''
    : s.dept === (rt.dept && rt.dept.name) ? rt.why
    : 'This is about ' + ((E.deptNamed(s.dept) || {}).owns || 'the work that department owns') + ', which ' + s.dept + ' owns.');
  s.rival = (ai && ai.rival) || (aiDept ? null : rt.rival);
  s.level = aiLevel || lv.level;
  s.whyLevel = (aiLevel && ai.whyLevel) || (s.level === lv.level ? lv.why : E.LEVELS[s.level].blurb);
  s.align = (ai && ai.dimension)
    ? { name: ai.dimension, line: ai.whyDimension || '' }
    : E.alignOf(said);
  s.owner = s.dept ? E.ownerFor(s.dept, register) : null;
  s.score = E.scoreOf({ problem: said, level: s.level, submitter: s.submitter, answers: s.answers });
  s.step = 'decide';
  render();
}

function send() {
  if (!s.submitter) return fail('Put your name in, so somebody can come back to you.');
  if (!s.dept) return fail('Pick a department — the assistant could not tell, and a reviewer needs one.');

  const id = nextId();
  const rec = {
    id, date: today(), submitter: s.submitter, dept: s.dept, level: s.level,
    problem: s.problem, answers: s.answers, turns: s.turn, conceded: s.conceded,
    why: s.why, whyLevel: s.whyLevel, align: s.align, owner: s.owner,
    similar: s.similar, relation: s.relation,
    status: 'New', due: E.dueDate(today(), s.level),
    decision: null, pilot: null, notes: [], history: []
  };
  note(rec, 'Received. It is with ' + s.dept + (s.owner ? ' — ' + s.owner.name : '') +
            ', and you will have an answer by ' + rec.due + '.');
  register.unshift(rec);
  save();
  whoAmI = s.submitter;
  s.id = id; s.due = rec.due; s.step = 'sent';
  render();
}

/* ============================================================
   One answer at a time
   ============================================================
   The cap is counted in QUESTIONS ASKED, not in turns, because
   that is the promise the opening box makes: "at most four short
   questions". Counting turns would let a turn carrying two
   questions quietly spend two of his four.

   After every answer it re-reads everything. A question the last
   answer has already covered is dropped instead of asked, which
   is the whole reason for asking singly: a page of fields cannot
   do that, and asking something already answered is the surest
   way to make somebody stop.
   ============================================================ */

function answeredCount() { return Object.keys(s.answers).length; }
function capReached() { return answeredCount() >= E.MAX_TURNS * E.PROBES_PER_TURN; }

async function advance() {
  if (capReached()) return decide();
  /* The turn number is DERIVED from how many questions have been
     answered, not incremented per exchange. The engine's cap is in
     turns; the promise on the opening box is in questions. Deriving
     it keeps both true at once, and lets the page re-read after
     every single answer without burning through the cap twice as
     fast. */
  s.turn = Math.floor(answeredCount() / E.PROBES_PER_TURN);
  await readTurn();
  /* Never ask again what has already been asked. The offline rules
     will not repeat a filled slot, but a model might. */
  const asked = new Set(s.chat.filter(m => m.who === 'portal').map(m => m.text));
  s.queue = (s.queue || []).filter(q => !asked.has(q.probe));
  if (!s.queue.length && s.step === 'probe') return decide();
  render();
}

function answerOne() {
  collect();
  const current = s.queue[0];
  if (!current) return decide();
  const given = (s.answers[current.probe] || '').trim();
  /* A blank answer is a deliberate answer and is recorded as one.
     It is not a reason to ask again. */
  if (!given) return skipOne();

  s.chat.push({ who: 'portal', text: current.probe });
  s.chat.push({ who: 'you', text: given });
  s.queue.shift();

  if (capReached()) return decide();
  /* Re-read after EVERY answer, not only when the queue empties.
     Leaving it until the queue emptied was the whole bug: the second
     question, the completeness figure and the criticism were all
     computed before the first answer existed, so the portal told
     somebody "every word here is a judgement and none of it is a
     measurement" in the same breath as showing their answer of
     "a full day every week" above it. Asking one at a time is
     pointless if nothing is re-read in between. */
  advance();
}

function skipOne() {
  collect();
  const current = s.queue[0];
  if (!current) return decide();
  delete s.answers[current.probe];
  s.conceded = (s.conceded || []).concat(current.key);
  s.chat.push({ who: 'portal', text: current.probe });
  s.chat.push({ who: 'you', text: LANG === 'ar' ? '(\u062a\u062e\u0637\u0651\u0627\u0647)' : '(skipped)' });
  s.queue.shift();

  if (s.queue.length) return render();
  /* Skipping everything on offer ends it. Re-reading would hand back
     the same unanswered questions and the conversation would not
     move — the pattern abandonment concentrates around. */
  if (!Object.keys(s.answers).length && s.turn >= 1) return decide();
  advance();
}

function renderSubmit() {
  const left = Math.max(0, (E.MAX_TURNS - s.turn)) * E.PROBES_PER_TURN;

  $('rid').textContent = s.id ? s.id + ' · sent' : 'Nothing submitted yet';
  $('rtitle').setAttribute('dir', E.hasArabic(s.problem) ? 'rtl' : 'ltr');
  $('rtitle').textContent = s.problem ? s.problem.slice(0, 70) + (s.problem.length > 70 ? '…' : '') : 'Tell us what goes wrong';
  $('status').textContent = { open: 'Writing', probe: 'Turn ' + s.turn, decide: 'Where it goes', sent: 'Sent' }[s.step];

  const stages = ['What goes wrong', 'A few things back', 'Where it goes', 'Sent'];
  const at = { open: 0, probe: 1, decide: 2, sent: 3 }[s.step];
  $('steps').innerHTML = stages.map((x, i) =>
    `<li class="${i === at ? 'active' : i < at ? 'done' : ''}" ${i === at ? 'aria-current="step"' : ''}>${i + 1}. ${x}</li>`).join('');

  if (s.thinking) {
    $('role').textContent = 'READING';
    $('heading').textContent = 'One moment';
    $('form').innerHTML = '<div class="thinking">Reading what you wrote, and checking whether anyone has been here before…</div>';
    return;
  }

  /* ---- the transcript so far ---- */
  const said = [];
  if (s.problem) said.push({ who: 'you', text: s.problem });
  Object.entries(s.answers).forEach(([q, a]) => { said.push({ who: 'portal', text: q }); said.push({ who: 'you', text: a }); });
  const transcript = said.length > 1
    ? `<details class="transcript" ${s.step === 'decide' ? '' : 'open'}><summary>What you have told it so far</summary>`
      + said.map(l => `<p class="${l.who}"><small>${l.who === 'you' ? 'You' : 'Portal'}</small>${esc(l.text)}</p>`).join('')
      + `</details>` : '';

  /* ---- similar ideas, chapter two ---- */
  const similar = s.similar.length ? `
    <div class="notice similar">
      <b${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>${LANG === 'ar' ? '\u064a\u0645\u0643\u0646 \u0623\u062d\u062f \u0633\u0628\u0642\u0643 \u0644\u0647\u0630\u0627.' : 'Somebody may have been here before.'}</b>
      <p${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>${LANG === 'ar'
          ? (s.similarHow === 'meaning'
              ? '\u0644\u0642\u064a\u062a\u0647\u0627 \u0628\u0645\u0642\u0627\u0631\u0646\u0629 <b>\u0627\u0644\u0645\u0639\u0646\u0649</b>\u060c \u0645\u0648 \u0627\u0644\u0643\u0644\u0645\u0627\u062a \u2014 \u0641\u0645\u0634\u0643\u0644\u0629 \u0645\u0648\u0635\u0648\u0641\u0629 \u0628\u0637\u0631\u064a\u0642\u0629 \u062b\u0627\u0646\u064a\u0629 \u062a\u0644\u0627\u0642\u064a \u062a\u0648\u0623\u0645\u0647\u0627.'
              : '\u0644\u0642\u064a\u062a\u0647\u0627 \u0628\u0645\u0642\u0627\u0631\u0646\u0629 <b>\u0643\u0644\u0645\u0627\u062a\u0643</b> \u0645\u0639 \u0643\u0644 \u0641\u0643\u0631\u0629 \u0645\u0631\u0633\u0644\u0629 \u0642\u0628\u0644. \u0634\u062e\u0635\u0627\u0646 \u064a\u0648\u0635\u0641\u0627\u0646 \u0646\u0641\u0633 \u0627\u0644\u0645\u0634\u0643\u0644\u0629 \u0628\u0643\u0644\u0645\u0627\u062a \u0645\u062e\u062a\u0644\u0641\u0629 \u0645\u0627 \u064a\u0644\u062a\u0642\u064a\u0627\u0646 \u0643\u0630\u0627 \u2014 \u0630\u0627\u0643 \u064a\u062d\u062a\u0627\u062c \u0627\u0644\u0628\u062d\u062b \u0628\u0627\u0644\u0645\u0639\u0646\u0649.')
            + ' \u0645\u0627 \u064a\u0646\u062f\u0645\u062c \u0634\u064a \u2014 \u0623\u0646\u062a \u062a\u0642\u0631\u0631\u060c \u0648\u0627\u0644\u0645\u0631\u0627\u062c\u0639 \u064a\u0642\u0631\u0631 \u0645\u0631\u0629 \u062b\u0627\u0646\u064a\u0629 \u0628\u0639\u062f\u064a\u0646.'
          : (s.similarHow === 'meaning'
          ? 'Found by comparing <b>what these ideas mean</b>, not the words they use &mdash; so a problem described differently still meets its twin.'
          : 'Found by comparing <b>the words you used</b> against every idea already submitted. Two people describing one problem in different vocabulary will not meet this way; that needs the meaning search, which runs when the assistant is connected.')
            + ' Nothing is merged &mdash; you decide, and a reviewer decides again later.'}</p>
      ${s.similar.map(m => `
        <div class="simrow">
          <div class="simtop"><b>${esc(m.id)}</b> ${statusTag(m.status)}<span>${esc(m.dept)}</span><i>${m.score}% alike</i></div>
          <p${rtl(m.problem)}>${esc(m.problem.slice(0, 190))}${m.problem.length > 190 ? '…' : ''}</p>
          <small${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>${LANG === 'ar'
              ? (s.similarHow === 'meaning' ? '\u062a\u0634\u062a\u0631\u0643 \u0643\u0645\u0627\u0646 \u0641\u064a' : '\u0643\u0644\u0645\u0627\u062a \u0645\u0634\u062a\u0631\u0643\u0629')
              : (s.similarHow === 'meaning' ? 'Also shares' : 'Shared words')}: ${m.shared.length ? m.shared.map(w => `<code>${esc(w)}</code>`).join(' ') : '<i>no words in common at all</i>'}</small>
        </div>`).join('')}
      <label class="field inline"${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}><span>${LANG === 'ar' ? '\u0647\u0644 \u0641\u0643\u0631\u062a\u0643 \u0646\u0641\u0633 \u0627\u0644\u0634\u064a\u061f' : 'Is yours the same thing?'}</span>
        <select data-relation>
          <option value="">${LANG === 'ar' ? '\u0645\u0648 \u0645\u062a\u0623\u0643\u062f \u2014 \u062e\u0644\u0651\u064a \u0627\u0644\u0645\u0631\u0627\u062c\u0639 \u064a\u0642\u0631\u0631' : 'Not sure \u2014 let a reviewer decide'}</option>
          <option value="same" ${s.relation === 'same' ? 'selected' : ''}>${LANG === 'ar' ? '\u0646\u0639\u0645\u060c \u0646\u0641\u0633 \u0627\u0644\u0645\u0634\u0643\u0644\u0629' : 'Yes, the same problem'}</option>
          <option value="builds-on" ${s.relation === 'builds-on' ? 'selected' : ''}>${LANG === 'ar' ? '\u0642\u0631\u064a\u0628\u0629\u060c \u0628\u0633 \u0641\u0643\u0631\u062a\u064a \u062a\u0636\u064a\u0641 \u0634\u064a' : 'Related, but mine adds something'}</option>
          <option value="different" ${s.relation === 'different' ? 'selected' : ''}>${LANG === 'ar' ? '\u0644\u0627\u060c \u0645\u0634\u0643\u0644\u0629 \u0645\u062e\u062a\u0644\u0641\u0629' : 'No, different problem'}</option>
        </select></label>
    </div>` : '';

  /* ---- the challenge, chapter one's second verb ---- */
  const challenge = s.challenge ? `
    <div class="notice challenge">
      <b${rtl(ask(s.challenge, 'line'))}>${esc(ask(s.challenge, 'line'))}</b>
      <p${rtl(ask(s.challenge, 'why'))}>${esc(ask(s.challenge, 'why'))}</p>
      <p class="ask"${rtl(ask(s.challenge, 'ask'))}>${esc(ask(s.challenge, 'ask'))}</p>
      <small${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>${LANG === 'ar' ? '\u062a\u0642\u062f\u0631 \u062a\u062a\u062c\u0627\u0647\u0644 \u0647\u0630\u0627 \u0648\u062a\u0631\u0633\u0644\u0647\u0627 \u0632\u064a \u0645\u0627 \u0647\u064a.' : 'You can ignore this and send it anyway.'}</small>
    </div>` : '';

  /* ================= opening ================= */
  if (s.step === 'open') {
    $('role').textContent = 'ONE BOX';
    $('heading').textContent = 'What goes wrong?';
    $('form').innerHTML = `
      <div class="notice"><b>You choose nothing here.</b>
        <p>Not the department, not the system, not the solution, not how big it is. Write it the way you would say it to a colleague.</p>
        <p class="promise">It will ask you <b>at most ${E.MAX_TURNS * E.PROBES_PER_TURN} short questions</b> after this, and fewer if you have already covered them. Then it stops, whether or not it knows everything.</p>
      </div>
      <label class="field"><span>In your own words</span>
        <textarea data-open-text rows="6"${rtl(s.problem)} placeholder="What happens today, and what goes wrong because of it.">${esc(s.problem)}</textarea></label>
      <label class="field"><span>Your name and team</span>
        <input data-submitter type="text" value="${esc(s.submitter)}" placeholder="So somebody can come back to you"></label>`;
    act('Send it', () => { s.turn = 0; readTurn(); }, true);
    return;
  }

  /* ================= the conversation =================
     It was a form that asked two questions at a time, and walking it
     as the technician showed what that costs: he presses send and
     gets nine blocks at once — a progress bar, a criticism, two
     duplicate cards, a relation dropdown, two labelled questions and
     two notices — before anything has said it understood him.

     The conversational-survey work is consistent on both halves of
     the fix: one question at a time gets better answers than a page
     of fields (48% vs 29% completion; 54% vs 24.2% where the
     questions are open-ended), and abandonment concentrates in the
     first turns and after a turn that did not move. So: a real
     exchange, but a bounded one, with the cap and the progress in
     plain sight the whole way.

     What actually changed, in order:
       1. it says what it heard, in the person's own words, first
       2. then one question, and it waits
       3. the criticism and the duplicates come after that, not before
       4. the cap, the meter and the escape hatch are unchanged
     ================================================== */
  if (s.step === 'probe') {
    const askedCount = Object.keys(s.answers).length;
    const capLeft = Math.max(0, E.MAX_TURNS * E.PROBES_PER_TURN - askedCount);
    const current = s.queue[0];

    $('role').textContent = 'IN YOUR OWN WORDS';
    $('heading').textContent = LANG === 'ar' ? '\u0637\u064a\u0628\u060c \u0641\u0647\u0645\u062a' : 'Right \u2014 here is what I heard';

    /* --- the thread so far: his words, its words, alternating --- */
    const thread = s.chat.map(m => `
      <div class="bubble ${m.who}"${rtl(m.text)}>
        <small>${m.who === 'you' ? (LANG === 'ar' ? '\u0623\u0646\u062a' : 'You') : (LANG === 'ar' ? '\u0627\u0644\u0628\u0648\u0627\u0628\u0629' : 'Portal')}</small>
        <p>${esc(m.text)}</p>
      </div>`).join('');

    /* --- what it heard, quoted --- */
    const heard = s.reflection
      ? `<div class="bubble portal reflect"${rtl(s.reflection)}>
           <small>${LANG === 'ar' ? '\u0627\u0644\u0628\u0648\u0627\u0628\u0629' : 'Portal'}</small>
           <p>${esc(s.reflection)}</p>
           ${s.heard.length ? `<ul class="heard">${s.heard.map(h => `<li><i>${esc(LANG === 'ar' ? h.ar : h.en)}</i><b${rtl(h.quote)}>${esc(h.quote)}</b></li>`).join('')}</ul>` : ''}
         </div>`
      : `<div class="bubble portal reflect"${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>
           <small>${LANG === 'ar' ? '\u0627\u0644\u0628\u0648\u0627\u0628\u0629' : 'Portal'}</small>
           <p>${s.heard.length
                ? (LANG === 'ar'
                    ? '\u0642\u0631\u0623\u062a \u0643\u0644\u0627\u0645\u0643. \u0647\u0630\u064a \u0627\u0644\u0644\u064a \u0627\u0644\u062a\u0642\u0637\u062a\u0647\u0627 \u0645\u0646\u0647 \u2014 \u0644\u0648 \u0641\u064a\u0647 \u0634\u064a \u063a\u0644\u0637\u060c \u0635\u062d\u0651\u062d\u0647 \u0641\u064a \u0631\u062f\u0651\u0643 \u0627\u0644\u062c\u0627\u064a.'
                    : 'I have read it. Here is what I picked out \u2014 correct me in your next answer if any of it is wrong.')
                : (LANG === 'ar'
                    ? '\u0642\u0631\u0623\u062a \u0643\u0644\u0627\u0645\u0643\u060c \u0644\u0643\u0646 \u0645\u0627 \u0627\u0644\u062a\u0642\u0637\u062a \u0645\u0646\u0647 \u0631\u0642\u0645 \u0648\u0644\u0627 \u0646\u0638\u0627\u0645 \u0648\u0644\u0627 \u062a\u0643\u0631\u0627\u0631. \u0647\u0630\u0627 \u0645\u0648 \u0631\u0641\u0636 \u2014 \u0628\u0633 \u064a\u0639\u0646\u064a \u0627\u0644\u0633\u0624\u0627\u0644 \u0627\u0644\u062c\u0627\u064a \u064a\u0647\u0645.'
                    : 'I have read it, but I did not pick up a figure, a system or a rate. That is not a rejection \u2014 it means the next answer matters.')}</p>
           ${s.heard.length ? `<ul class="heard">${s.heard.map(h => `<li><i>${esc(LANG === 'ar' ? h.ar : h.en)}</i><b${rtl(h.quote)}>${esc(h.quote)}</b></li>`).join('')}</ul>` : ''}
         </div>`;

    /* --- the one question, and nothing else competing with it --- */
    const question = current ? `
      <div class="bubble portal askrow"${rtl(current.probe)}>
        <small>${LANG === 'ar' ? '\u0633\u0624\u0627\u0644 ' : 'Question '}${askedCount + 1}${LANG === 'ar' ? '' : ' of at most ' + (E.MAX_TURNS * E.PROBES_PER_TURN)}</small>
        <p class="q">${esc(current.probe)}</p>
        ${current.decides ? `<small class="hint"${rtl(current.decides) || ' dir="ltr"'}>${esc(current.decides)}</small>` : ''}
      </div>
      <label class="field reply"${rtl(current.probe)}>
        <input data-probe="${esc(current.probe)}" type="text" autofocus
               value="${esc(s.answers[current.probe] || '')}"
               placeholder="${LANG === 'ar' ? '\u0627\u0643\u062a\u0628 \u0631\u062f\u0651\u0643\u060c \u0623\u0648 \u0627\u062a\u0631\u0643\u0647 \u0641\u0627\u0636\u064a' : 'Type your answer, or leave it blank'}"></label>` : '';

    /* --- the criticism and the duplicates, AFTER he has been heard --- */
    $('form').innerHTML = meter(s.complete, capLeft)
      + heard + thread + challenge + similar + question
      + `<p class="softnote">${engineTag(s.engine)} ${LANG === 'ar'
            ? '\u0645\u0627 \u064a\u0633\u0623\u0644\u0643 \u0639\u0646 \u0634\u064a \u0642\u0644\u062a\u0647 \u0623\u0635\u0644\u0627\u064b\u060c \u0648\u0627\u0644\u062c\u0648\u0627\u0628 \u0627\u0644\u0641\u0627\u0636\u064a \u0645\u0642\u0628\u0648\u0644 \u2014 \u0645\u0627 \u0631\u0627\u062d \u064a\u0648\u0642\u0641\u0643.'
            : 'It will not ask about anything you have already said, and a blank answer is fine \u2014 it will not stop you sending.'}</p>`;

    /* Enter sends, because this is a conversation and a technician on
       a phone should not have to find a button after every answer. */
    const box = document.querySelector('[data-probe]');
    if (box) box.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); answerOne(); } };

    act(LANG === 'ar' ? '\u0623\u0631\u0633\u0644' : 'Answer', () => answerOne(), true);
    act(LANG === 'ar' ? '\u062a\u062e\u0637\u0651 \u0647\u0630\u0627 \u0627\u0644\u0633\u0624\u0627\u0644' : 'Skip this one', () => skipOne(), false, true);
    act(LANG === 'ar' ? '\u0643\u0641\u0627\u064a\u0629 \u2014 \u0623\u0631\u0633\u0644\u0647\u0627 \u0627\u0644\u062d\u064a\u0646' : 'That is enough \u2014 send it now', () => decide(), false, true);
    return;
  }

  /* ================= the decision ================= */
  if (s.step === 'decide') {
    $('role').textContent = 'WHAT IT WORKED OUT · YOU CAN CHANGE ANY OF IT';
    $('heading').textContent = s.dept ? 'This belongs to ' + s.dept : 'It could not tell which department owns this';
    const sc = s.score || {};
    const conf = Math.round((sc.confidence || 0) * 100);

    $('form').innerHTML = meter(s.complete, 0)
      + challenge + similar
      + `<div class="endorsements">
           <div class="end"><small>Department</small><b>${esc(s.dept || 'Not identified')}</b><p>${esc(s.why || 'Nothing in what you wrote says which part of the business does this work.')}</p>
             ${s.rival ? `<small class="rival">${esc(s.rival)} was a close second. A reviewer may move it.</small>` : ''}</div>
           <div class="end"><small>Technical level</small><b>${esc(E.LEVELS[s.level] ? E.LEVELS[s.level].label : s.level)}</b><p>${esc(s.whyLevel)}</p></div>
         </div>`

      /* Strategic alignment, said to the submitter. The reviews say
         no major platform does this; §02 asks for it. */
      + `<div class="notice align"><b>${s.align && s.align.name ? 'This serves ' + esc(s.align.name) : 'No clear strategic link yet'}</b>
           <p>${esc(s.align ? s.align.line : '')}</p></div>`

      /* Expert routing from evaluation history. Also absent from the
         platforms; also what §03 asks for. */
      + (s.owner ? `<div class="notice owner"><b>It goes to ${esc(s.owner.name)}</b><p>${esc(s.owner.line)}</p>
           <small>Taken from who has decided ${esc(s.dept)} ideas before, not from a rota.</small></div>`
         : `<div class="notice"><b>No ${esc(s.dept || 'department')} reviewer has a record yet</b><p>It goes to the department, and whoever answers it becomes its record.</p></div>`)

      /* The score, with confidence computed rather than guessed. */
      + `<div class="notice score">
           <b>What a reviewer will see</b>
           <div class="scorerow">
             <div><small>Size of the problem</small><b>${sc.size ?? '—'}</b><i>reach × impact × confidence</i></div>
             <div><small>Worth doing first</small><b>${sc.value ?? '—'}</b><i>size ÷ effort of an ${esc(s.level)}</i></div>
             <div class="conf ${conf >= 70 ? 'ok' : conf >= 45 ? 'warn' : 'late'}"><small>Evidence</small><b>${conf}%</b><i>${esc(sc.grade || '')}</i></div>
           </div>
           <p>Confidence is not a judgement anyone made. It is counted from what you actually gave, and it caps the value — so nothing reaches the Council looking more certain than it is.</p>
           <ul class="ev">${(sc.evidence || []).map(x => `<li class="${x.got ? 'got' : 'not'}">${esc(x.got ? x.have : x.missing)}</li>`).join('')}</ul>
         </div>`

      + `<label class="field"><span>Wrong department? Change it.</span>
           <select data-dept><option value="">— not identified —</option>${E.DEPT_NAMES.map(n => `<option value="${esc(n)}" ${n === s.dept ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`
      + `<label class="field"><span>Wrong level? Change it.</span>
           <select data-level>${E.LEVEL_NAMES.map(n => `<option value="${esc(n)}" ${n === s.level ? 'selected' : ''}>${esc(E.LEVELS[n].label)}</option>`).join('')}</select></label>`
      + `<label class="field"><span>Your name and team</span>
           <input data-submitter type="text" value="${esc(s.submitter)}" placeholder="So somebody can come back to you"></label>`
      + (s.conceded.length ? `<div class="notice"><b>What it stopped asking</b>
           <p${rtl(LANG === 'ar' ? 'ا' : '')}>${s.conceded.map(k => esc(ask(E.SLOTS.find(x => x.key === k) || {}, 'probe') || k)).join(' ')}</p>
           <small>Handed to ${esc(s.dept || 'the department')}, who are better placed to ask it than a form is.</small></div>` : '');

    const rel = document.querySelector('[data-relation]');
    if (rel) rel.onchange = () => { s.relation = rel.value; };

    act('Back', () => { s.step = s.turn > 0 ? 'probe' : 'open'; render(); });
    act('Send it', () => send(), true);
    return;
  }

  /* ================= sent ================= */
  $('role').textContent = 'SENT';
  $('heading').textContent = s.id + ' is with ' + s.dept;
  $('form').innerHTML = `
    <div class="notice success">
      <b>You will get an answer by ${esc(s.due)}.</b>
      <p>That is ${E.SLA_DAYS[s.level]} days, which is the promise for an ${esc(s.level)}. If it passes, your idea shows as overdue to everyone, not only to you.</p>
      <p>Nothing on this page approves anything. ${esc(s.dept)} screens it; the Council prioritizes.</p>
    </div>
    <div class="endorsements">
      <div class="end"><small>Department</small><b>${esc(s.dept)}</b></div>
      <div class="end"><small>Level</small><b>${esc(s.level)}</b></div>
      <div class="end"><small>Questions asked</small><b>${Object.keys(s.answers).length}</b><p>after the first box</p></div>
    </div>`;
  act('Send another', () => { s = blank(); render(); });
  act('What happens to it', () => { view = 'mine'; render(); }, true);
}

/* ============================================================
   VIEW: mine — chapter three, the employee's side
   ============================================================
   The single most-cited reason these programmes die is that an
   idea goes in and nothing comes out. So this page exists before
   any of the clever parts do.
   ============================================================ */

function renderMine() {
  const mine = register.filter(e => e.submitter === whoAmI);
  const people = [...new Set(register.map(e => e.submitter))];

  $('rid').textContent = 'Signed in as';
  $('rtitle').textContent = whoAmI;
  $('status').textContent = mine.length + (mine.length === 1 ? ' idea' : ' ideas');
  $('steps').innerHTML = '';
  $('role').textContent = 'WHAT HAPPENED TO IT';
  $('heading').textContent = 'My ideas';

  $('form').innerHTML =
    `<div class="notice"><b>Nobody should have to ask what happened to their idea.</b>
       <p>Every idea carries a date by which an answer is owed, and every change of status writes a line here saying what was decided and why. A rejection without a reason is not possible: the reviewer cannot save one.</p></div>`
    + `<label class="field inline"><span>Look as</span><select id="who">${people.map(p => `<option ${p === whoAmI ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>`
    + (mine.length ? `<div class="reglist">` + mine.map(e => {
        const c = clockFor(e);
        return `<button class="regrow" data-open="${esc(e.id)}">
          <span class="regtop"><b>${esc(e.id)}</b> ${statusTag(e.status)}<span class="tag ${c.cls}">${esc(c.label)}</span><span class="regtags">${esc(e.dept)} · ${esc(e.level)}</span></span>
          <span class="regbody"${rtl(e.problem)}>${esc(e.problem.slice(0, 150))}${e.problem.length > 150 ? '…' : ''}</span>
          ${(e.notes || []).length ? `<small class="lastnote">${esc(e.notes[0].at)} — ${esc(e.notes[0].text)}</small>` : ''}
        </button>`; }).join('') + `</div>`
      : `<div class="notice"><b>Nothing submitted under this name yet.</b></div>`);

  const sel = $('who');
  if (sel) sel.onchange = () => { whoAmI = sel.value; render(); };
  document.querySelectorAll('[data-open]').forEach(b => {
    b.onclick = () => { selected = b.dataset.open; view = 'entry'; render(); };
  });
  act('Send an idea', () => { s = blank(); view = 'submit'; render(); }, true);
}

/* ============================================================
   VIEW: register — the reviewer's queue
   ============================================================ */

function renderRegister() {
  let rows = register.slice();
  if (filterDept) rows = rows.filter(e => e.dept === filterDept);
  if (filterStatus) rows = rows.filter(e => e.status === filterStatus);

  const scored = rows.map(e => ({ e, sc: E.scoreOf(e), c: clockFor(e) }));
  if (sortBy === 'value') scored.sort((a, b) => b.sc.value - a.sc.value);
  else if (sortBy === 'size') scored.sort((a, b) => b.sc.size - a.sc.size);
  else if (sortBy === 'due') scored.sort((a, b) => (a.c.left ?? 999) - (b.c.left ?? 999));
  else scored.sort((a, b) => (a.e.date < b.e.date ? 1 : -1));

  const overdue = register.filter(e => !clockFor(e).done && E.daysBetween(today(), e.due) < 0).length;

  $('rid').textContent = 'Every idea, wherever it was sent';
  $('rtitle').textContent = register.length + (register.length === 1 ? ' idea' : ' ideas');
  $('status').textContent = overdue ? overdue + ' overdue' : 'On time';
  $('steps').innerHTML = '';
  $('role').textContent = 'ONE REGISTER · THIRTEEN DESTINATIONS';
  $('heading').textContent = 'The register';

  $('form').innerHTML =
    `<div class="filters">
       <label class="field inline"><span>Department</span><select id="fd"><option value="">All</option>${E.DEPT_NAMES.map(n => `<option ${n === filterDept ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
       <label class="field inline"><span>Status</span><select id="fs"><option value="">All</option>${E.STATUSES.map(n => `<option ${n === filterStatus ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
       <label class="field inline"><span>Order by</span><select id="so">
         <option value="value" ${sortBy === 'value' ? 'selected' : ''}>Worth doing first</option>
         <option value="size" ${sortBy === 'size' ? 'selected' : ''}>Size of the problem</option>
         <option value="due" ${sortBy === 'due' ? 'selected' : ''}>Answer due soonest</option>
         <option value="date" ${sortBy === 'date' ? 'selected' : ''}>Newest</option>
       </select></label>
     </div>`
    + `<div class="reglist">` + (scored.length ? scored.map(({ e, sc, c }) => `
        <button class="regrow" data-open="${esc(e.id)}">
          <span class="regtop"><b>${esc(e.id)}</b> ${statusTag(e.status)}<span class="tag ${c.cls}">${esc(c.label)}</span>
            <span class="regtags">${esc(e.dept)} · ${esc(e.level)}${e.align && e.align.name ? ' · ' + esc(e.align.name) : ''}</span></span>
          <span class="regbody"${rtl(e.problem)}>${esc(e.problem.slice(0, 150))}${e.problem.length > 150 ? '…' : ''}</span>
          <small>Size ${sc.size} · first ${sc.value} · evidence ${Math.round(sc.confidence * 100)}% <b>${esc(sc.grade)}</b>${e.owner ? ' · ' + esc(e.owner.name) : ''}</small>
        </button>`).join('') : `<div class="notice"><b>Nothing matches that filter.</b></div>`) + `</div>`;

  $('fd').onchange = () => { filterDept = $('fd').value; render(); };
  $('fs').onchange = () => { filterStatus = $('fs').value; render(); };
  $('so').onchange = () => { sortBy = $('so').value; render(); };
  document.querySelectorAll('[data-open]').forEach(b => {
    b.onclick = () => { selected = b.dataset.open; view = 'entry'; render(); };
  });
  act('Send an idea', () => { s = blank(); view = 'submit'; render(); });
  act('The Council view', () => { view = 'board'; render(); }, true);
  act('Reset the demo register', () => {
    if (!confirm('Replace the register with the six illustrative ideas?')) return;
    register = SEED.map(e => ({ ...e })); save(); render();
  }, false, true);
}

/* ============================================================
   VIEW: entry — one idea, and the decision
   ============================================================ */

function renderEntry() {
  const e = register.find(x => x.id === selected);
  if (!e) { view = 'register'; return render(); }
  const sc = E.scoreOf(e);
  const c = clockFor(e);

  $('rid').textContent = e.id + ' · ' + e.date + ' · ' + e.submitter;
  $('rtitle').textContent = e.dept + ' · ' + e.level;
  $('status').textContent = e.status;
  $('steps').innerHTML = '';
  $('role').textContent = 'REGISTER ENTRY';
  $('heading').textContent = 'Everything, and who decided what';

  const qa = Object.entries(e.answers || {});

  $('form').innerHTML =
    `<div class="notice clock ${c.cls}"><b>${esc(c.label)}</b><p>An ${esc(e.level)} is answered within ${E.SLA_DAYS[e.level]} days. Due ${esc(e.due)}.</p></div>`

    + `<div class="endorsements">
         <div class="end"><small>Department</small><b>${esc(e.dept)}</b><p>${esc(e.why || '')}</p></div>
         <div class="end"><small>Level</small><b>${esc(E.LEVELS[e.level] ? E.LEVELS[e.level].label : e.level)}</b><p>${esc(e.whyLevel || '')}</p></div>
       </div>`

    + `<div class="notice"><b>In their own words</b><p${rtl(e.problem)}>${esc(e.problem)}</p></div>`
    + (qa.length ? `<div class="notice"><b>What it asked, and why</b>${qa.map(([q, a]) => `<p><b>${esc(q)}</b>${esc(a)}</p>`).join('')}
         <small>${e.turns || 1} ${e.turns === 1 ? 'round' : 'rounds'}${(e.conceded || []).length ? ' · stopped asking about: ' + e.conceded.map(esc).join(', ') : ''}</small></div>`
       : `<div class="notice"><b>Nothing extra was asked</b><p>The opening description already covered what a reviewer needs.</p></div>`)

    + (e.align && e.align.name ? `<div class="notice align"><b>Serves ${esc(e.align.name)}</b><p>${esc(e.align.line)}</p></div>` : '')

    + `<div class="notice score"><b>Score</b>
         <div class="scorerow">
           <div><small>Size</small><b>${sc.size}</b><i>R${sc.reach} × I${sc.impact} × ${Math.round(sc.confidence * 100)}%</i></div>
           <div><small>First</small><b>${sc.value}</b><i>÷ effort ${sc.effort}</i></div>
           <div class="conf ${sc.confidence >= .7 ? 'ok' : sc.confidence >= .45 ? 'warn' : 'late'}"><small>Evidence</small><b>${Math.round(sc.confidence * 100)}%</b><i>${esc(sc.grade)}</i></div>
         </div>
         <ul class="ev">${sc.evidence.map(x => `<li class="${x.got ? 'got' : 'not'}">${esc(x.got ? x.have : x.missing)}</li>`).join('')}</ul></div>`

    + ((e.similar || []).length ? `<div class="notice similar"><b>Flagged as possibly the same as</b>
         ${e.similar.map(m => `<p><b>${esc(m.id)}</b> — ${m.score}% alike${m.shared ? ' · ' + m.shared.map(esc).join(', ') : ''}</p>`).join('')}
         <small>Submitter said: ${esc(e.relation || 'not sure')}. A reviewer decides, not the page.</small></div>` : '')

    /* Pilot governance — the third thing the reviews say nobody
       connects. The baseline comes from intake, so the claim can
       be checked against what was true before. */
    + (e.pilot ? `<div class="notice pilot ${e.pilot.verdict === 'Scaled' ? 'proven' : ''}">
         <b>Pilot — ${esc(e.pilot.verdict)}</b>
         <p><b>Baseline, taken before</b>${esc(e.pilot.baseline)}</p>
         <p><b>Target</b>${esc(e.pilot.target)}</p>
         <p><b>Review on</b>${esc(e.pilot.reviewOn)}</p>
         ${e.pilot.evidence ? `<p><b>What happened</b>${esc(e.pilot.evidence)}</p>` : '<p><b>What happened</b>Not reviewed yet.</p>'}
       </div>` : '')

    + (e.decision ? `<div class="notice decided">
         <b>Decision — ${esc(e.decision.by)}, ${esc(e.decision.at)}</b>
         <p><b>What we decided</b>${esc(e.decision.decided)}</p>
         <p><b>Why</b>${esc(e.decision.why)}</p>
         <p><b>What happens next</b>${esc(e.decision.next)}</p>
       </div>` : '')

    + `<fieldset class="reviewer"><legend>Reviewer</legend>
         <label class="field"><span>Move status</span>
           <select id="newstatus">${E.STATUSES.map(o => `<option ${o === e.status ? 'selected' : ''}>${esc(o)}</option>`).join('')}</select></label>
         <div class="notice"><b>A decision needs three lines.</b>
           <p>For <i>${E.NEEDS_NOTE.join('</i>, <i>')}</i> the portal will not save without them. The worst outcome in every study of these programmes is not rejection — it is rejection with no explanation.</p></div>
         <label class="field"><span>What we decided</span><input id="d1" type="text" value=""></label>
         <label class="field"><span>Why (at a level you are willing to show the submitter)</span><input id="d2" type="text" value=""></label>
         <label class="field"><span>What happens next</span><input id="d3" type="text" value=""></label>
         <label class="field"><span>Your name</span><input id="d0" type="text" value="${esc((e.owner && e.owner.name) || '')}"></label>
       </fieldset>`

    + `<details class="transcript"><summary>History</summary>${(e.history || []).length ? e.history.map(h => `<p>${esc(h)}</p>`).join('') : '<p>Nothing recorded yet.</p>'}</details>`;

  act('Back', () => { view = 'register'; render(); });
  act('Save the decision', () => {
    const v = $('newstatus').value, by = $('d0').value.trim();
    const d1 = $('d1').value.trim(), d2 = $('d2').value.trim(), d3 = $('d3').value.trim();
    if (v === e.status && !d1) return fail('Change the status, or write a decision.');
    if (!by) return fail('Put your name on it. A decision with no name is how ideas go missing.');
    if (E.NEEDS_NOTE.includes(v) && (!d1 || !d2 || !d3)) {
      return fail('"' + v + '" cannot be saved without all three lines: what, why, and what happens next.');
    }
    const was = e.status;
    e.status = v;
    if (d1 || d2 || d3) {
      e.decision = { by, at: today(), decided: d1, why: d2, next: d3 };
      e.decidedInDays = E.daysBetween(e.date, today());
    }
    note(e, 'Moved from ' + was + ' to ' + v + ' by ' + by + '.' + (d1 ? ' ' + d1 : '') + (d2 ? ' Why: ' + d2 : '') + (d3 ? ' Next: ' + d3 : ''));
    save();
    render();
  }, true);
}

/* ============================================================
   VIEW: board — what the Council would see
   ============================================================ */

function renderBoard() {
  const open = register.filter(e => !clockFor(e).done);
  const overdue = open.filter(e => E.daysBetween(today(), e.due) < 0);
  const scored = register.map(e => ({ e, sc: E.scoreOf(e) }));

  const byDim = {};
  scored.forEach(({ e, sc }) => {
    const k = (e.align && e.align.name) || 'Not linked';
    (byDim[k] = byDim[k] || { n: 0, size: 0, evidenced: 0 });
    byDim[k].n++; byDim[k].size += sc.size;
    if (sc.confidence >= 0.7) byDim[k].evidenced++;
  });

  const evidenced = scored.filter(x => x.sc.confidence >= 0.7).length;
  const proven = register.filter(e => e.pilot && e.pilot.verdict === 'Scaled' && e.pilot.evidence).length;
  const inPilot = register.filter(e => e.pilot && e.pilot.verdict === 'Running').length;
  const decided = register.filter(e => typeof e.decidedInDays === 'number');
  const medianDays = decided.length
    ? decided.map(e => e.decidedInDays).sort((a, b) => a - b)[Math.floor(decided.length / 2)] : null;

  $('rid').textContent = 'Illustrative · ' + register.length + ' ideas';
  $('rtitle').textContent = 'The Council view';
  $('status').textContent = overdue.length ? overdue.length + ' overdue' : 'On time';
  $('steps').innerHTML = '';
  $('role').textContent = 'WHAT WOULD GO IN FRONT OF THE COUNCIL';
  $('heading').textContent = 'Not how many ideas. What is proven.';

  $('form').innerHTML =
    `<div class="notice"><b>A count of submissions is not a result.</b>
       <p>Section 01 says no portion of the growth target may be attributed to AI without evidence. So the first number here is not how many ideas arrived — it is how many have a baseline somebody could check.</p></div>`

    + `<div class="endorsements wide">
         <div class="end"><small>Ideas with a checkable baseline</small><b>${evidenced} of ${register.length}</b><p>evidence at 70% or above</p></div>
         <div class="end ${proven ? 'good' : ''}"><small>Value actually proven</small><b>${proven}</b><p>pilot finished, measured against its own baseline</p></div>
         <div class="end"><small>Still being tested</small><b>${inPilot}</b><p>baseline set, result not in</p></div>
         <div class="end ${overdue.length ? 'bad' : 'good'}"><small>Owed an answer and late</small><b>${overdue.length}</b><p>of ${open.length} still open</p></div>
       </div>`

    + `<div class="notice"><b>Where the weight sits</b>
         <table class="dims"><thead><tr><th>Dimension</th><th>Ideas</th><th>Total size</th><th>Evidenced</th></tr></thead><tbody>
         ${Object.entries(byDim).sort((a, b) => b[1].size - a[1].size).map(([k, v]) =>
           `<tr><th>${esc(k)}</th><td>${v.n}</td><td>${Math.round(v.size * 10) / 10}</td><td>${v.evidenced}</td></tr>`).join('')}
         </tbody></table>
         <small>Size is reach × impact × evidence. An idea nobody measured contributes almost nothing, which is the point.</small></div>`

    + `<div class="notice"><b>Is the promise being kept?</b>
         <p>Median time from submission to a decision: <b>${medianDays != null ? medianDays + ' days' : 'nothing decided yet'}</b>.
            ${overdue.length ? 'Overdue: ' + overdue.map(e => e.id + ' (' + Math.abs(E.daysBetween(today(), e.due)) + 'd, ' + e.dept + ')').join(', ') + '.' : 'Nothing is past its date.'}</p>
         <small>Participation collapses when ideas go unanswered, so this is the number that predicts whether there will be a second year of submissions.</small></div>`

    + `<div class="notice"><b>Proven, with its caveat</b>
         ${register.filter(e => e.pilot && e.pilot.evidence).map(e => `
           <div class="simrow"><div class="simtop"><b>${esc(e.id)}</b>${statusTag(e.status)}<span>${esc(e.dept)}</span></div>
             <p><b>Before:</b> ${esc(e.pilot.baseline)}</p>
             <p><b>After:</b> ${esc(e.pilot.evidence)}</p></div>`).join('') || '<p>No pilot has reported yet.</p>'}
         <small>The caveat is written into the record on purpose. A before-and-after is not proof of cause, and a claim that hides that is the kind the paper refuses.</small></div>`;

  act('The register', () => { view = 'register'; render(); });
  act('Send an idea', () => { s = blank(); view = 'submit'; render(); }, true);
}

/* ============================================================
   Wiring
   ============================================================ */

function render() {
  $('error').textContent = '';
  $('actions').replaceChildren();
  ['navsubmit', 'navmine', 'navregister', 'navboard'].forEach(id => {
    const want = { navsubmit: 'submit', navmine: 'mine', navregister: 'register', navboard: 'board' }[id];
    const on = view === want || (want === 'register' && view === 'entry');
    $(id).setAttribute('aria-pressed', on);
  });
  $('regcount').textContent = register.length;

  if (view === 'submit') return renderSubmit();
  if (view === 'mine') return renderMine();
  if (view === 'entry') return renderEntry();
  if (view === 'board') return renderBoard();
  return renderRegister();
}

$('navsubmit').onclick = () => { if (!s) s = blank(); view = 'submit'; render(); };
$('navmine').onclick = () => { view = 'mine'; render(); };
$('navregister').onclick = () => { view = 'register'; render(); };
$('navboard').onclick = () => { view = 'board'; render(); };
$('blueprint').onclick = () => {
  const m = $('matrix'), open = m.hidden;
  m.hidden = !open;
  $('blueprint').setAttribute('aria-expanded', open);
};

const EXAMPLES = [
  'I lose about a day a week to trips that should not have happened. Before heading out I call the depot to check which components are cleared for that client, and the list they read me is sometimes out of date, so I arrive without the right kit and have to return the following morning.',
  'We need a dashboard for the quality team.',
  'Customer enquiries arrive in a shared mailbox and one person decides who answers them. If that person is away they sit unread for days and we answer too late to quote. It is daily, there are eight of us, and we lose a handful of quotes a month. Estimation needs the same emails.'
];
document.querySelectorAll('[data-case]').forEach(b => {
  b.onclick = () => {
    s = blank();
    s.problem = EXAMPLES[Number(b.dataset.case)];
    s.submitter = ['Majed, field service east', 'Sara, quality', 'Dana, commercial'][Number(b.dataset.case)];
    document.querySelectorAll('[data-case]').forEach(x => x.setAttribute('aria-pressed', x === b));
    view = 'submit'; render();
  };
});

s = blank();
render();
