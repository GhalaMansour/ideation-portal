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
  const m = { ai: ['ai', T('srcAi')],
              fallback: ['warn', T('srcFallback')],
              rules: ['', T('srcRules')] };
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
           probes: [], queue: [], asked: 0, chat: [], heard: [], reflection: '', usedLeads: [],
           complete: 0, conceded: [], concerns: [], engine: '', similarHow: 'words',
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
/* An error is the portal talking to a person, so it is spoken, not
   furniture - and at the very first screen nothing has been detected
   yet, so read the box he is looking at rather than waiting for a
   turn that a refusal means never happens. */
function fail(t) { $('error').textContent = t; return false; }

function failSpoken(key) {
  const box = document.querySelector('[data-open-text]');
  if (box && box.value.trim()) LANG = langOf(box.value);
  return fail(S(key));
}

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


/* ============================================================
   The progress bar — the PROMISE, not the score
   ============================================================
   It used to read "73% of what a reviewer needs", with the bar
   filling as he answered.

   That number is our completeness rubric: eight weighted slots that
   exist so the engine knows which question is worth asking next. It
   is a grade on his description against a model he has never seen,
   and it was sitting at the top of his screen the whole way through.
   A man who writes a clear paragraph and is told he is at 26% has
   been marked, not helped — and the number cannot even be argued
   with, because nothing on the page says what the eight slots are.

   The opening box makes exactly one promise: at most four short
   questions. That is the thing worth showing, because it is the
   thing he was promised and the thing he can hold us to. The bar
   now fills on questions ANSWERED against that cap.

   The rubric is not gone. It still chooses every question, still
   decides when to stop, and still reaches the reviewer. It just
   stops being shown to the person it is not for.
   ============================================================ */
function meter(pct, left) {
  const cap = askCap();
  const done = Math.max(0, cap - left);
  const ar = LANG === 'ar';
  const counted = ar
    ? (left === 1 ? 'سؤال واحد' : left === 2 ? 'سؤالين' : left + ' أسئلة')
    : left + (left === 1 ? ' question' : ' questions');
  const tail = left > 0
    ? (ar ? 'على الأكثر ' + counted + ' بعد هذا.' : 'At most ' + counted + ' after this.')
    : (ar ? 'ما راح يسألك شي ثاني.' : 'Nothing more will be asked.');
  return `<div class="meter"${ar ? ' dir="rtl" lang="ar"' : ''} role="img" aria-label="${tail}">
      <div class="meterbar"><span style="width:${Math.round(done / cap * 100)}%"></span></div>
      <div class="meterrow"><span>${esc(tail)}</span></div>
    </div>`;
}



/* The stored value stays English on every entry, because it is the
   key the whole register sorts and filters on and translating data
   breaks every record written before today. Only the LABEL moves. */
function statusLabel(st) {
  const v = T('st.' + st);
  return /^\u27e8/.test(v) ? st : v;   /* unknown key renders as itself */
}

function statusTag(st) {
  const c = ['Scaled', 'Prioritized'].includes(st) ? 'ok'
          : ['Not proceeding', 'Merged'].includes(st) ? 'muted'
          : st === 'New' ? '' : 'warn';
  return `<span class="tag ${c}">${esc(statusLabel(st))}</span>`;
}

function clockFor(e) {
  /* The promise is an answer, not an outcome. Once a reviewer has
     given one the clock stops, whatever happens to the idea
     afterwards — a pilot that runs for six weeks is not a breach of
     a ten-day promise that was already kept. */
  if (e.decision && e.decision.at) {
    const took = typeof e.decidedInDays === 'number' ? e.decidedInDays : E.daysBetween(e.date, e.decision.at);
    const late = took > (E.SLA_DAYS[e.level] || 10);
    return { done: true, took, label: T('answeredIn') + days(took), cls: late ? 'warn' : 'ok' };
  }
  if (E.CLOSED.includes(e.status)) return { done: true, label: T('clkClosed'), cls: 'muted' };
  const left = E.daysBetween(today(), e.due);
  if (left < 0) return { done: false, left, label: days(Math.abs(left)) + T('overdueBy'), cls: 'late' };
  if (left === 0) return { done: false, left, label: T('clkDueToday'), cls: 'warn' };
  return { done: false, left, label: T('dueIn') + days(left), cls: left <= 2 ? 'warn' : 'ok' };
}

/* Arabic counts in three: one takes the singular, two the dual with
   no numeral, three and up the numeral with a plural. Every place
   that prints a number of days needs this, so it lives once. */
/* Entries saved before the translation store the dimension's English
   name, so the stored string cannot be trusted to carry language.
   Look it up in the engine's own table instead. */
function dimName(name) {
  const d = (E.DIMENSIONS || []).find(x => x.name === name);
  return d ? ask(d, 'name') : name;
}

function dimLine(a) {
  const d = (E.DIMENSIONS || []).find(x => x.name === (a && a.name));
  return d ? ask(d, 'line') : (a && a.line) || '';
}

function days(n) {
  /* Follows the speaker, not a setting: these appear both in the
     portal's own sentences to a submitter and in the reviewer's
     columns, and LANG is already correct in each place. */
  if (LANG === 'ar') return n === 1 ? 'يوم' : n === 2 ? 'يومين' : n + ' أيام';
  return n + (n === 1 ? ' day' : ' days');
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
  setLang(langOf(said));
  if (!s.problem || s.problem.split(/\s+/).filter(Boolean).length < 4) {
    return failSpoken('errTooShort');
  }

  if (AI_ENDPOINT) { s.thinking = true; render(); }
  const ai = await askAssistant({ problem: s.problem, answers: s.answers, turn: s.turn });
  s.thinking = false;

  /* The ceiling and the early stop both depend on who read the
     text, so the engine has to be told. A connected model was
     getting one turn, because nextProbes defaulted to the rules'
     ceiling, and its questions were being discarded on a score
     the rules computed from keywords. */
  const reading = ai && Array.isArray(ai.probes);
  const local = E.nextProbes(said, s.turn,
    reading ? { maxTurns: E.MAX_TURNS_AI, trustScore: false } : undefined);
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
    /* The model gets the higher ceiling, because its questions are
       written from what this person actually said. The rules get
       one, because theirs are generic. Dropping the rules to one
       had quietly capped the model at one too. */
    s.probes = local.done ? [] : ai.probes.slice(0, E.PROBES_PER_TURN_AI).map(q => ({ key: 'ai', probe: q }));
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
  /* Re-read EVERYTHING he has said, every turn - not just the
     opening box. It used to read the first message once and never
     again, so a man could answer three questions and the portal
     would still be showing only what it picked up before he
     started talking. Nothing he said after the first screen ever
     appeared, which is most of why it felt like a form. */
  s.heard = E.heardIn(said);

  const ch = E.challengeFor(said, s.shownChallenges);
  s.challenge = ch;
  if (ch) {
    s.shownChallenges.push(ch.id);
    /* The reviewer gets the verdict and the reason; the submitter
       gets only the request. Keeping it means the reviewer can see
       "this was flagged as a solution with no problem behind it, and
       he was asked, and this is what came back" instead of having to
       re-form that judgement from the text. */
    if (!s.concerns.some(c => c.id === ch.id)) {
      s.concerns.push({ id: ch.id, line: ch.line, why: ch.why });
    }
  }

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
/* ============================================================
   TWO LANGUAGES, TWO DIFFERENT DECISIONS
   ============================================================
   LANG is the SUBMITTER's language, detected from what he typed. It
   decides what the portal SAYS BACK to him - the questions, what it
   heard, the one thing it asks for. A technician writing Arabic is
   answered in Arabic, always, with no setting to find.

   I18N.locale is the INTERFACE language, and it is English. That is
   how the company runs: the discussion paper, the register a
   reviewer works through and the screens the Council is shown are
   all English, and a bilingual reviewer switching between an Arabic
   interface and an English paper is doing translation nobody asked
   for.

   These were briefly wired together, so typing Arabic into the first
   box turned the whole page over. They are separate on purpose:
   understanding somebody's language is not the same decision as
   choosing the product's. The chrome changes only when a person
   presses the toggle.

   On the reviewer's screens LANG follows the interface instead,
   because there the reader IS the interface's audience - what a
   submitter happened to type should not decide what language a
   reviewer's own column headings come out in.
   ============================================================ */
let LANG = 'en';
function rtl(s) { return E.hasArabic(s) ? ' dir="rtl" lang="ar"' : ''; }

function T(k) { return window.I18N ? window.I18N.T(k) : k; }

/* S() is the portal SPEAKING to somebody, so it comes out in the
   language he wrote in. T() is interface furniture - navigation,
   column headings, buttons, labels - and is always English.

   The line is where the bubbles are: inside a bubble the portal is
   talking to a person and uses his words; outside one it is the
   product labelling itself and uses the product's. */
function S(k) { return window.I18N ? window.I18N.S(k, LANG) : k; }
function uiLang() { return 'en'; }

/* The submitter's language, for what is said back to him. */
function setLang(l) { LANG = l; }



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
  /* The model writes in the submitter's language already, so its
     sentence is used as-is. The offline rules compose both, and
     ask() picks. A department the submitter CHANGED by hand gets the
     sentence built here from its own description. */
  const ownsNow = E.deptNamed(s.dept) || {};
  s.why = (aiDept && ai.why)
    || (!s.dept ? ''
    : s.dept === (rt.dept && rt.dept.name) ? ask(rt, 'why')
    : (LANG === 'ar'
        ? '\u0647\u0630\u064a \u0639\u0646 ' + (ownsNow.ownsAr || ownsNow.owns || '\u0634\u063a\u0644 \u0647\u0630\u0627 \u0627\u0644\u0642\u0633\u0645') + '\u060c \u0648\u0647\u0630\u0627 \u0634\u063a\u0644 ' + s.dept + '.'
        : 'This is about ' + (ownsNow.owns || 'the work that department owns') + ', which ' + s.dept + ' owns.'));
  s.rival = (ai && ai.rival) || (aiDept ? null : rt.rival);
  s.level = aiLevel || lv.level;
  s.whyLevel = (aiLevel && ai.whyLevel)
    || (s.level === lv.level ? ask(lv, 'why') : ask(E.LEVELS[s.level], 'blurb'));
  s.align = (ai && ai.dimension)
    ? { name: ai.dimension, line: ai.whyDimension || '' }
    : E.alignOf(said);
  s.owner = s.dept ? E.ownerFor(s.dept, register) : null;
  s.score = E.scoreOf({ problem: said, level: s.level, submitter: s.submitter, answers: s.answers });
  s.step = 'decide';
  render();
}

function send() {
  if (!s.submitter) return failSpoken('errNoName');
  if (!s.dept) return failSpoken('errNoDept');

  const id = nextId();
  const rec = {
    id, date: today(), submitter: s.submitter, dept: s.dept, level: s.level,
    problem: s.problem, answers: s.answers, turns: s.turn, conceded: s.conceded,
    concerns: s.concerns, engine: s.engine, complete: s.complete,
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
/* One ceiling, asked in one place, so the promise on the screen,
   the stopping rule and the reviewer's record can never disagree
   about how many questions this person was going to be asked. */
function askCap() {
  return s && s.engine === 'ai'
    ? E.MAX_TURNS_AI * E.PROBES_PER_TURN_AI
    : E.MAX_TURNS * E.PROBES_PER_TURN;
}
function capReached() { return answeredCount() >= askCap(); }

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

  $('rid').textContent = s.id ? s.id + T('sentTag') : T('nothingYet');
  $('rtitle').setAttribute('dir', E.hasArabic(s.problem) ? 'rtl' : 'ltr');
  $('rtitle').textContent = s.problem ? s.problem.slice(0, 70) + (s.problem.length > 70 ? '…' : '') : T('tellUs');
  /* This said "Turn 0" to the submitter, which is an internal loop
     counter with no meaning to anybody outside this file - and it
     read as zero progress to a man who had just written a paragraph.
     He is told how many questions he has answered, which is the
     number the opening box made a promise about. */
  $('status').textContent = { open: T('stWriting'),
                              probe: Object.keys(s.answers || {}).length + ' / ' + askCap(),
                              decide: T('stWhere'), sent: T('stSent') }[s.step];

  const stages = [T('step1'), T('step2'), T('step3'), T('step4')];
  const at = { open: 0, probe: 1, decide: 2, sent: 3 }[s.step];
  $('steps').innerHTML = stages.map((x, i) =>
    `<li class="${i === at ? 'active' : i < at ? 'done' : ''}" ${i === at ? 'aria-current="step"' : ''}>${i + 1}. ${x}</li>`).join('');

  if (s.thinking) {
    $('role').textContent = T('reading');
    $('heading').textContent = T('oneMoment');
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
      <!-- This used to explain the retrieval method to him: which
           search ran, that two people using different words would
           not meet this way, and that the meaning search needs the
           assistant connected. That is a note about our machinery.
           What he needs is one sentence: nothing is merged, and the
           decision is his. -->
      <p${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>${esc(S('dupShort'))}</p>
      ${s.similar.map(m => `
        <div class="simrow">
          <!-- The cosine score and the list of overlapping tokens used
               to print here. They are how the match was FOUND, not
               what he is being asked. "16% alike" is a number from a
               model he cannot see, and it invites him to argue with
               the arithmetic instead of reading the other idea and
               saying whether it is his problem. Both are kept on the
               reviewer's record, where arguing with the arithmetic is
               the actual job. -->
          <div class="simtop"><b>${esc(m.id)}</b> ${statusTag(m.status)}<span>${esc(m.dept)}</span></div>
          <p${rtl(m.problem)}>${esc(m.problem.slice(0, 190))}${m.problem.length > 190 ? '…' : ''}</p>

        </div>`).join('')}
      <label class="field inline"${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}><span>${esc(T('sameThing'))}</span>
        <select data-relation>
          <option value="">${esc(T('relUnsure'))}</option>
          <option value="same" ${s.relation === 'same' ? 'selected' : ''}>${esc(T('relSame'))}</option>
          <option value="builds-on" ${s.relation === 'builds-on' ? 'selected' : ''}>${esc(T('relBuilds'))}</option>
          <option value="different" ${s.relation === 'different' ? 'selected' : ''}>${esc(T('relDiff'))}</option>
        </select></label>
    </div>` : '';

  /* ---- the nudge ----
     This used to be a boxed VERDICT on the submission, with our own
     reasoning printed underneath it: "Every word here is a judgement,
     and none of it is a measurement", followed by "Section 01 says no
     part of the growth target may be attributed to AI without
     evidence."

     Both halves were wrong to show him.

     The verdict is a grade, and nobody asked to be graded for
     reporting a problem. The reasoning is OUR criterion - a clause of
     a Council paper he has never seen and has no reason to care
     about. Explaining our evidence doctrine to the man who just told
     us his customers are waiting does not make him more likely to
     give a number. It makes him feel audited.

     What he needs is the last line: the thing being asked for. So
     that is all he gets, phrased as a request, inside the
     conversation rather than in a box shouting at it.

     The verdict and the reasoning are not thrown away - they are
     genuinely useful to the REVIEWER, who has to judge whether this
     is reviewable at all. They go on the record instead. */
  const nudge = s.challenge ? `
    <p class="nudge"${rtl(ask(s.challenge, 'ask'))}>${esc(ask(s.challenge, 'ask'))}</p>` : '';

  /* ================= opening ================= */
  /* ==================================================
     THE OPENING IS A CONVERSATION, NOT A FORM
     ==================================================
     This screen used to be a card heading, an eyebrow reading
     "ONE BOX", a panel of instructions, a labelled textarea and a
     second labelled field for his name - a form, with a chat
     bolted on after the first submit.

     Now the portal speaks first, in the same bubble it uses for
     every other turn, and he answers in a composer. Nothing about
     the screen tells him he is filling something in.

     His name is NOT asked here. It was asked twice: once at a
     moment when it is only a barrier between a person and the one
     thing he came to say, and again at the end where it actually
     matters, because that is where he is deciding to send. Only
     the second one survives.
     ================================================== */
  if (s.step === 'open') {
    $('role').textContent = T('openRole2');
    $('heading').textContent = T('openHead');
    $('form').innerHTML =
      says('', `<p>${esc(S('openSay1'))}</p>
                <p>${esc(S('openSay2'))}</p>
                <p class="promise">${esc(S('openSay3'))}</p>`)
      + `<div class="composer">
           <textarea data-open-text rows="4" autofocus${rtl(s.problem)}
             placeholder="${esc(T('openPlace'))}">${esc(s.problem)}</textarea>
         </div>`;
    act(T('sendIt'), () => { s.turn = 0; readTurn(); }, true);
    return;
  }

  /* ---- the thread, used by every step from here on ----
     The result used to replace the screen. It does not any more: the
     conversation is the container and the verdict arrives inside it,
     the way an answer arrives in a chat rather than by the page
     turning into a different page. Everything he said stays visible
     above it, so "where did it get Service from?" is answered by
     scrolling up rather than by trusting it. */
  function threadSoFar() {
    /* His own message opens it. It was missing: the thread began at
       the first QUESTION, so by the result screen the one thing that
       was entirely his - the paragraph he actually wrote - was the
       only part of the conversation not in it. A chat that drops
       what you said is not a chat. */
    const opener = s.problem ? `
      <div class="bubble you"${rtl(s.problem)}>
        <small>${esc(S('you'))}</small>
        <p>${esc(s.problem)}</p>
      </div>` : '';

    /* Then what it heard, quoted back. */
    const quotes = s.heard && s.heard.length
      ? `<ul class="heard">${s.heard.map(h => `<li><i>${esc(LANG === 'ar' ? h.ar : h.en)}</i><b${rtl(h.quote)}>${esc(h.quote)}</b></li>`).join('')}</ul>`
      : '';
    const reflText = s.reflection || (s.heard && s.heard.length ? S('reflHas') : S('reflNone'));
    const reflection = s.step === 'open' ? '' : `
      <div class="bubble portal reflect"${rtl(reflText)}>
        <small>${esc(S('portal'))}</small>
        <p>${esc(reflText)}</p>
        ${quotes}
      </div>`;

    return opener + reflection + s.chat.map(m => `
      <div class="bubble ${m.who}"${rtl(m.text)}>
        <small>${esc(m.who === 'you' ? S('you') : S('portal'))}</small>
        <p>${esc(m.text)}</p>
      </div>`).join('');
  }

  /* A portal message in the thread. `body` is trusted HTML the caller
     has already escaped; `text` is plain and gets escaped here. */
  function says(text, body) {
    return `<div class="bubble portal"${text ? rtl(text) : (LANG === 'ar' ? ' dir="rtl" lang="ar"' : '')}>
        <small>${esc(S('portal'))}</small>
        ${text ? `<p>${esc(text)}</p>` : ''}${body || ''}
      </div>`;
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
    const capLeft = Math.max(0, askCap() - askedCount);
    const current = s.queue[0];

    $('role').textContent = T('probeRole');
    $('heading').textContent = T('probeHead');

    /* --- the thread so far: his words, its words, alternating --- */
    const thread = threadSoFar();

    /* --- the one question, and nothing else competing with it --- */
    /* The question opens on something HE wrote. The slot decides
       what has to be asked - that is not a matter of phrasing -
       but a sentence of his own in front of it is the difference
       between a follow-up and field six of eight. Each lead is
       spent once: hearing your own words read back twice is worse
       than not hearing them at all. */
    const lead = current ? E.leadFor(s.heard, s.usedLeads, LANG) : '';
    if (lead && lead.quote) s.usedLeads.push(lead.quote);

    const question = current ? `
      <div class="bubble portal askrow"${rtl(current.probe)}>
        <p class="q">${lead ? `<span class="lead">${esc(lead.text)}</span>` : ''}${esc(current.probe)}</p>
      </div>
      <label class="field reply"${rtl(current.probe)}>
        <input data-probe="${esc(current.probe)}" type="text" autofocus
               value="${esc(s.answers[current.probe] || '')}"
               placeholder="${esc(T('replyPlace'))}"></label>` : '';

    /* --- the criticism and the duplicates, AFTER he has been heard --- */
    /* Conversation only. The duplicate cards and the "is yours the
       same thing?" dropdown were here too, so the screen was a chat
       thread with three panels stacked around it - neither a
       conversation nor a form. They are a RESULT, so they moved to
       the result: there he has finished the work, the match is
       computed from everything he said rather than his first line,
       and "did somebody beat me to this?" is a cheap question to
       answer instead of a reason to close the tab at turn one. */
    /* No counter, no meter, no "this decides the baseline" note.
       "Question 1 of 4" and "at most 4 questions after this" are
       OUR bookkeeping - they tell somebody how long the form is,
       which is only a thing you need to know when you are filling
       in a form. The hint under each question was the reason the
       question exists, written for us. A person being asked one
       thing does not need a progress bar. */
    $('form').innerHTML = ''
      + thread + question + nudge
      /* The engine tag ("Read by the built-in rules" / "Read by
         Claude") used to sit here. Which engine answered is a fact
         about our plumbing: it does not change his question, his
         answer, or what happens next, and on a bad day it tells him
         the assistant was down, which is our problem to solve rather
         than his to worry about. It is still recorded on the entry,
         where a reviewer comparing routing quality between the two
         actually needs it. */
      + `<p class="softnote">${esc(S('noRepeat'))}</p>`;

    /* Enter sends, because this is a conversation and a technician on
       a phone should not have to find a button after every answer. */
    const box = document.querySelector('[data-probe]');
    if (box) box.onkeydown = ev => { if (ev.key === 'Enter') { ev.preventDefault(); answerOne(); } };

    act(T('answer'), () => answerOne(), true);
    act(T('skipOne'), () => skipOne(), false, true);
    act(T('enough'), () => decide(), false, true);
    return;
  }

  /* ================= the decision ================= */
  if (s.step === 'decide') {
    $('role').textContent = T('decideRole');
    $('heading').textContent = s.dept ? T('belongsTo') + s.dept : T('noDept');
    const sc = s.score || {};
    const conf = Math.round((sc.confidence || 0) * 100);

    /* The verdict arrives IN the conversation, as messages, because
       that is what she asked for and it is the right call: a person
       who has just been talked to does not want the page to turn
       into a different page. The structured card still exists - a
       decision is a report and you scan a report - but it is
       embedded in a message the way a table is embedded in a chat
       answer, rather than replacing the chat. */
    $('form').innerHTML = meter(s.complete, 0)
      + threadSoFar()
      + says(S('doneLine'))

      /* ---- WHAT HE ACTUALLY NEEDS, AND NOTHING ELSE ----
         Nine blocks used to stand here. Six of them were ours:
         the completeness percentage, the size and worth-doing-first
         numbers with their formulas printed underneath, the
         confidence grade, the five-item evidence rubric, the
         paragraph explaining how confidence is computed, the
         strategic dimension, and the reviewer's own hit rate and
         median days.

         Every one of those is apparatus - the machinery the Council
         needs to rank a hundred ideas against each other. None of it
         changes anything the submitter can do. The score panel was
         even LABELLED "what a reviewer will see", which is the page
         admitting out loud that it was showing him somebody else's
         screen. Printing a rubric at a man who just described a
         problem tells him he is being marked, and the figure cannot
         be argued with because nothing says what it is made of.

         Nothing is lost: all of it is computed, all of it is saved,
         and all of it is on the reviewer's record, which is the
         screen it was always for.

         What is left is the four things that concern HIM:
           where it went, so he can tell us if that is wrong
           who will answer, and by when
           whether somebody beat him to it
           the controls to correct any of it
      */
      + `<div class="bubble portal card"${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>
         <div class="endorsements">
           <div class="end"><small>${esc(T('department'))}</small><b>${esc(s.dept || T('notIdent'))}</b>
             <p>${esc(s.why || T('noDeptWhy'))}</p>
             ${s.rival ? `<small class="rival">${esc(s.rival + T('rivalWas'))}</small>` : ''}</div>
           <div class="end"><small>${esc(T('answerBy').trim())}</small><b dir="ltr">${esc(E.dueDate(today(), s.level))}</b>
             <p>${esc(S('willAnswer2'))}</p></div>
         </div></div>`

      + (similar ? says(S('dupLine')) + `<div class="bubble portal card"${LANG === 'ar' ? ' dir="rtl" lang="ar"' : ''}>` + similar + `</div>` : '')
      + says(S('checkLine'))
      + `<label class="field"><span>${esc(T('wrongDept'))}</span>
           <select data-dept><option value="">${esc(T('notIdentOpt'))}</option>${E.DEPT_NAMES.map(n => `<option value="${esc(n)}" ${n === s.dept ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>`
      + `<label class="field"><span>${esc(T('wrongLevel'))}</span>
           <select data-level>${E.LEVEL_NAMES.map(n => `<option value="${esc(n)}" ${n === s.level ? 'selected' : ''}>${esc(ask(E.LEVELS[n], 'label'))}</option>`).join('')}</select></label>`
      + `<label class="field"><span>${esc(T('nameField'))}</span>
           <input data-submitter type="text" value="${esc(s.submitter)}" placeholder="${esc(T('namePlace'))}"></label>`;

    const rel = document.querySelector('[data-relation]');
    if (rel) rel.onchange = () => { s.relation = rel.value; };


    act(T('back'), () => { s.step = s.turn > 0 ? 'probe' : 'open'; render(); });
    act(T('sendIt'), () => send(), true);
    return;
  }

  /* ================= sent ================= */
  $('role').textContent = T('sentRole');
  $('heading').textContent = s.id + T('isWith') + s.dept;
  /* The thread survives the send. He can scroll back through the
     whole exchange after the fact, which is the difference between
     a conversation and a wizard that forgets you. */
  $('form').innerHTML = threadSoFar()
    + says(S('sentLine') + s.dept + S('sentLine2'))
    + `
    <div class="notice success">
      <b>${esc(T('answerBy'))}<span dir="ltr">${esc(s.due)}</span></b>
      <p>${esc(T('thatIs'))}<span dir="ltr">${E.SLA_DAYS[s.level]}</span>${esc(T('daysPromise') + s.level + T('overdueNote'))}</p>
      <p>${esc(T('approvesNote') + s.dept + T('screensIt'))}</p>
    </div>
    <div class="endorsements">
      <div class="end"><small>${esc(T('department'))}</small><b>${esc(s.dept)}</b></div>
      <div class="end"><small>${esc(T('level'))}</small><b dir="ltr">${esc(s.level)}</b></div>
      <div class="end"><small>${esc(T('qsAsked'))}</small><b dir="ltr">${Object.keys(s.answers).length}</b><p>${esc(T('afterFirst'))}</p></div>
    </div>`;
  act(T('sendAnother'), () => { s = blank(); render(); });
  act(T('whatHappens'), () => { view = 'mine'; render(); }, true);
}

/* ============================================================
   VIEW: mine — chapter three, the employee's side
   ============================================================
   The single most-cited reason these programmes die is that an
   idea goes in and nothing comes out. So this page exists before
   any of the clever parts do.
   ============================================================ */

function renderMine() {
  /* The reader here is the interface's audience, not the submitter,
     so ask() follows the interface rather than what he typed. */
  LANG = uiLang();
  const mine = register.filter(e => e.submitter === whoAmI);
  const people = [...new Set(register.map(e => e.submitter))];

  $('rid').textContent = T('signedAs');
  $('rtitle').textContent = whoAmI;
  $('status').textContent = mine.length + (mine.length === 1 ? T('idea1') : T('ideaN'));
  $('steps').innerHTML = '';
  $('role').textContent = T('mineRole');
  $('heading').textContent = T('mineHead');

  $('form').innerHTML =
    `<div class="notice"><b>${esc(T('noBlackHole'))}</b>
       <p>${esc(T('noBlackWhy'))}</p></div>`
    + `<label class="field inline"><span>${esc(T('lookAs'))}</span><select id="who">${people.map(p => `<option ${p === whoAmI ? 'selected' : ''}>${esc(p)}</option>`).join('')}</select></label>`
    + (mine.length ? `<div class="reglist">` + mine.map(e => {
        const c = clockFor(e);
        return `<button class="regrow" data-open="${esc(e.id)}">
          <span class="regtop"><b>${esc(e.id)}</b> ${statusTag(e.status)}<span class="tag ${c.cls}">${esc(c.label)}</span><span class="regtags">${esc(e.dept)} · ${esc(e.level)}</span></span>
          <span class="regbody"${rtl(e.problem)}>${esc(e.problem.slice(0, 150))}${e.problem.length > 150 ? '…' : ''}</span>
          ${(e.notes || []).length ? `<small class="lastnote">${esc(e.notes[0].at)} — ${esc(e.notes[0].text)}</small>` : ''}
        </button>`; }).join('') + `</div>`
      : `<div class="notice"><b>${esc(T('noneYet'))}</b></div>`);

  const sel = $('who');
  if (sel) sel.onchange = () => { whoAmI = sel.value; render(); };
  document.querySelectorAll('[data-open]').forEach(b => {
    b.onclick = () => { selected = b.dataset.open; view = 'entry'; render(); };
  });
  act(T('navSubmit'), () => { s = blank(); view = 'submit'; render(); }, true);
}

/* ============================================================
   VIEW: register — the reviewer's queue
   ============================================================ */

function renderRegister() {
  /* The reader here is the interface's audience, not the submitter,
     so ask() follows the interface rather than what he typed. */
  LANG = uiLang();
  let rows = register.slice();
  if (filterDept) rows = rows.filter(e => e.dept === filterDept);
  if (filterStatus) rows = rows.filter(e => e.status === filterStatus);

  const scored = rows.map(e => ({ e, sc: E.scoreOf(e), c: clockFor(e) }));
  if (sortBy === 'value') scored.sort((a, b) => b.sc.value - a.sc.value);
  else if (sortBy === 'size') scored.sort((a, b) => b.sc.size - a.sc.size);
  else if (sortBy === 'due') scored.sort((a, b) => (a.c.left ?? 999) - (b.c.left ?? 999));
  else scored.sort((a, b) => (a.e.date < b.e.date ? 1 : -1));

  const overdue = register.filter(e => !clockFor(e).done && E.daysBetween(today(), e.due) < 0).length;

  $('rid').textContent = T('regTitle');
  $('rtitle').textContent = register.length + (register.length === 1 ? T('idea1') : T('ideaN'));
  $('status').textContent = overdue ? overdue + T('overdue') : T('onTime');
  $('steps').innerHTML = '';
  $('role').textContent = T('regEyebrow');
  $('heading').textContent = T('navRegister');

  $('form').innerHTML =
    `<div class="filters">
       <label class="field inline"><span>${esc(T('department'))}</span><select id="fd"><option value="">${esc(T('allStatuses'))}</option>${E.DEPT_NAMES.map(n => `<option ${n === filterDept ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
       <label class="field inline"><span>${esc(T('status'))}</span><select id="fs"><option value="">All</option>${E.STATUSES.map(n => `<option value="${esc(n)}" ${n === filterStatus ? 'selected' : ''}>${esc(statusLabel(n))}</option>`).join('')}</select></label>
       <label class="field inline"><span>${esc(T('orderBy'))}</span><select id="so">
         <option value="value" ${sortBy === 'value' ? 'selected' : ''}>${esc(T('ordValue'))}</option>
         <option value="size" ${sortBy === 'size' ? 'selected' : ''}>${esc(T('sizeOf'))}</option>
         <option value="due" ${sortBy === 'due' ? 'selected' : ''}>${esc(T('ordDue'))}</option>
         <option value="date" ${sortBy === 'date' ? 'selected' : ''}>${esc(T('ordNewest'))}</option>
       </select></label>
     </div>`
    + `<div class="reglist">` + (scored.length ? scored.map(({ e, sc, c }) => `
        <button class="regrow" data-open="${esc(e.id)}">
          <span class="regtop"><b>${esc(e.id)}</b> ${statusTag(e.status)}<span class="tag ${c.cls}">${esc(c.label)}</span>
            <span class="regtags">${esc(e.dept)} · ${esc(e.level)}${e.align && e.align.name ? ' · ' + esc(dimName(e.align.name)) : ''}</span></span>
          <span class="regbody"${rtl(e.problem)}>${esc(e.problem.slice(0, 150))}${e.problem.length > 150 ? '…' : ''}</span>
          <small>${esc(T('size'))} <b dir="ltr">${sc.size}</b> · ${esc(T('first'))} <b dir="ltr">${sc.value}</b> · ${esc(T('evidence'))} <b dir="ltr">${Math.round(sc.confidence * 100)}%</b> ${esc(ask(sc, 'grade'))}${e.owner ? ' · ' + esc(e.owner.name) : ''}</small>
        </button>`).join('') : `<div class="notice"><b>${esc(T('noMatch'))}</b></div>`) + `</div>`;

  $('fd').onchange = () => { filterDept = $('fd').value; render(); };
  $('fs').onchange = () => { filterStatus = $('fs').value; render(); };
  $('so').onchange = () => { sortBy = $('so').value; render(); };
  document.querySelectorAll('[data-open]').forEach(b => {
    b.onclick = () => { selected = b.dataset.open; view = 'entry'; render(); };
  });
  act(T('navSubmit'), () => { s = blank(); view = 'submit'; render(); });
  act(T('boardTitle'), () => { view = 'board'; render(); }, true);
  act(T('resetDemo'), () => {
    if (!confirm(T('resetAsk'))) return;
    register = SEED.map(e => ({ ...e })); save(); render();
  }, false, true);
}

/* ============================================================
   VIEW: entry — one idea, and the decision
   ============================================================ */

function renderEntry() {
  /* The reader here is the interface's audience, not the submitter,
     so ask() follows the interface rather than what he typed. */
  LANG = uiLang();
  const e = register.find(x => x.id === selected);
  if (!e) { view = 'register'; return render(); }
  const sc = E.scoreOf(e);
  const c = clockFor(e);

  $('rid').textContent = e.id + ' · ' + e.date + ' · ' + e.submitter;
  $('rtitle').textContent = e.dept + ' · ' + e.level;
  $('status').textContent = statusLabel(e.status);
  $('steps').innerHTML = '';
  $('role').textContent = T('entryRole');
  $('heading').textContent = T('entryTitle');

  const qa = Object.entries(e.answers || {});

  $('form').innerHTML =
    `<div class="notice clock ${c.cls}"><b>${esc(c.label)}</b><p>${esc(T('slaA'))}<span dir="ltr">${esc(e.level)}</span>${esc(T('slaB'))}<span dir="ltr">${E.SLA_DAYS[e.level]}</span>${esc(T('slaC'))}<span dir="ltr">${esc(e.due)}</span>.</p></div>`

    + `<div class="endorsements">
         <div class="end"><small>${esc(T('department'))}</small><b>${esc(e.dept)}</b><p>${esc(e.why || '')}</p></div>
         <div class="end"><small>Level</small><b>${esc(E.LEVELS[e.level] ? E.LEVELS[e.level].label : e.level)}</b><p>${esc(e.whyLevel || '')}</p></div>
       </div>`

    + `<div class="notice"><b>${esc(T('inTheirWords'))}</b><p${rtl(e.problem)}>${esc(e.problem)}</p></div>`

    /* What was weak about it, and why - shown HERE, to the person
       whose job is to judge whether this is reviewable, and not to
       the submitter, who was only asked the one question it led to.
       This is the reviewer's own criterion written down, so a
       decision to send it back is already half-argued. */
    /* Everything taken off the submitter's screen surfaces here, on
       the screen it was always for. The completeness figure and the
       engine that answered are part of judging how much weight the
       routing deserves, so a reviewer looking at a thin entry can
       see it was thin at intake rather than mishandled afterwards. */
    + `<div class="notice"><b>${esc(T('atIntake'))}</b>
         <p>${esc(T('descWas'))}<b dir="ltr">${(e.complete != null ? e.complete
              : E.completeness(E.readSlots([e.problem].concat(Object.values(e.answers || {})).join(' '))))}%</b>${esc(T('ofWhatNeeded'))}<b dir="ltr">${(e.answers && Object.keys(e.answers).length) || 0}</b>${esc(T('qsAnsweredOf'))}${esc(e.engine === 'ai' ? T('byAssistant') : e.engine === 'fallback' ? T('byFallback') : T('byRules'))}.</p>
       </div>`

    + ((e.concerns || []).length ? `<div class="notice concerns">
         <b>${esc(T('weakAt'))}</b>
         ${e.concerns.map(c => `<p><b>${esc(c.line)}</b> ${esc(c.why)}</p>`).join('')}
         <small>${esc(T('weakNote'))}</small>
       </div>` : '')
    + (qa.length ? `<div class="notice"><b>${esc(T('askedWhy'))}</b>${qa.map(([q, a]) => `<p><b>${esc(q)}</b>${esc(a)}</p>`).join('')}
         <small>${e.turns || 1} ${e.turns === 1 ? 'round' : 'rounds'}${(e.conceded || []).length ? ' · stopped asking about: ' + e.conceded.map(esc).join(', ') : ''}</small></div>`
       : `<div class="notice"><b>${esc(T('nothingAsked'))}</b><p>${esc(T('nothingAskedWhy'))}</p></div>`)

    + (e.align && e.align.name ? `<div class="notice align"><b>${esc(T('serves2') + dimName(e.align.name))}</b><p>${esc(dimLine(e.align))}</p></div>` : '')

    + `<div class="notice score"><b>${esc(T('score'))}</b>
         <div class="scorerow">
           <div><small>${esc(T('size'))}</small><b>${sc.size}</b><i>R${sc.reach} × I${sc.impact} × ${Math.round(sc.confidence * 100)}%</i></div>
           <div><small>${esc(T('first'))}</small><b>${sc.value}</b><i>÷ effort ${sc.effort}</i></div>
           <div class="conf ${sc.confidence >= .7 ? 'ok' : sc.confidence >= .45 ? 'warn' : 'late'}"><small>${esc(T('evidence'))}</small><b>${Math.round(sc.confidence * 100)}%</b><i>${esc(sc.grade)}</i></div>
         </div>
         <ul class="ev">${sc.evidence.map(x => `<li class="${x.got ? 'got' : 'not'}">${esc(x.got ? ask(x, 'have') : ask(x, 'missing'))}</li>`).join('')}</ul></div>`

    + ((e.similar || []).length ? `<div class="notice similar"><b>${esc(T('flaggedSame'))}</b>
         ${e.similar.map(m => `<p><b>${esc(m.id)}</b> — ${m.score}% alike${m.shared ? ' · ' + m.shared.map(esc).join(', ') : ''}</p>`).join('')}
         <small>Submitter said: ${esc(e.relation || 'not sure')}. A reviewer decides, not the page.</small></div>` : '')

    /* Pilot governance — the third thing the reviews say nobody
       connects. The baseline comes from intake, so the claim can
       be checked against what was true before. */
    + (e.pilot ? `<div class="notice pilot ${e.pilot.verdict === 'Scaled' ? 'proven' : ''}">
         <b>Pilot — ${esc(e.pilot.verdict)}</b>
         <p><b>${esc(T('baselineBefore'))}</b>${esc(e.pilot.baseline)}</p>
         <p><b>${esc(T('target'))}</b>${esc(e.pilot.target)}</p>
         <p><b>${esc(T('reviewOn'))}</b>${esc(e.pilot.reviewOn)}</p>
         ${e.pilot.evidence ? `<p><b>${esc(T('whatHappened'))}</b>${esc(e.pilot.evidence)}</p>` : `<p><b>${esc(T('whatHappened'))}</b>${esc(T('notReviewed'))}</p>`}
       </div>` : '')

    + (e.decision ? `<div class="notice decided">
         <b>Decision — ${esc(e.decision.by)}, ${esc(e.decision.at)}</b>
         <p><b>${esc(T('whatDecided'))}</b>${esc(e.decision.decided)}</p>
         <p><b>Why</b>${esc(e.decision.why)}</p>
         <p><b>${esc(T('whatNext'))}</b>${esc(e.decision.next)}</p>
       </div>` : '')

    + `<fieldset class="reviewer"><legend>${esc(T('reviewer'))}</legend>
         <label class="field"><span>${esc(T('moveStatus'))}</span>
           <select id="newstatus">${E.STATUSES.map(o => `<option value="${esc(o)}" ${o === e.status ? 'selected' : ''}>${esc(statusLabel(o))}</option>`).join('')}</select></label>
         <div class="notice"><b>${esc(T('needThree'))}</b>
           <p>For <i>${E.NEEDS_NOTE.join('</i>, <i>')}</i> the portal will not save without them. The worst outcome in every study of these programmes is not rejection — it is rejection with no explanation.</p></div>
         <label class="field"><span>${esc(T('whatDecided'))}</span><input id="d1" type="text" value=""></label>
         <label class="field"><span>${esc(T('whyShow'))}</span><input id="d2" type="text" value=""></label>
         <label class="field"><span>${esc(T('whatNext'))}</span><input id="d3" type="text" value=""></label>
         <label class="field"><span>${esc(T('yourName'))}</span><input id="d0" type="text" value="${esc((e.owner && e.owner.name) || '')}"></label>
       </fieldset>`

    + `<details class="transcript"><summary>${esc(T('history'))}</summary>${(e.history || []).length ? e.history.map(h => `<p>${esc(h)}</p>`).join('') : `<p>${esc(T('nothingRecorded'))}</p>`}</details>`;

  act('Back', () => { view = 'register'; render(); });
  act(T('saveDecision'), () => {
    const v = $('newstatus').value, by = $('d0').value.trim();
    const d1 = $('d1').value.trim(), d2 = $('d2').value.trim(), d3 = $('d3').value.trim();
    if (v === e.status && !d1) return fail(T('changeStatus'));
    if (!by) return fail(T('needThreeWhy'));
    if (E.NEEDS_NOTE.includes(v) && (!d1 || !d2 || !d3)) {
      return fail('"' + v + '" cannot be saved without all three lines: what, why, and what happens next.');
    }
    const was = e.status;
    e.status = v;
    if (d1 || d2 || d3) {
      e.decision = { by, at: today(), decided: d1, why: d2, next: d3 };
      e.decidedInDays = E.daysBetween(e.date, today());
    }
    note(e, T('movedFrom') + was + T('histTo') + v + T('histBy') + by + '.' + (d1 ? ' ' + d1 : '') + (d2 ? T('histWhy') + d2 : '') + (d3 ? T('histNext') + d3 : ''));
    save();
    render();
  }, true);
}

/* ============================================================
   VIEW: board — what the Council would see
   ============================================================ */

function renderBoard() {
  /* The reader here is the interface's audience, not the submitter,
     so ask() follows the interface rather than what he typed. */
  LANG = uiLang();
  const open = register.filter(e => !clockFor(e).done);
  const overdue = open.filter(e => E.daysBetween(today(), e.due) < 0);
  const scored = register.map(e => ({ e, sc: E.scoreOf(e) }));

  const byDim = {};
  scored.forEach(({ e, sc }) => {
    const k = (e.align && e.align.name) || T('notLinked');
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

  $('rid').textContent = T('illustrative') + register.length + T('ideaN');
  $('rtitle').textContent = T('boardTitle');
  $('status').textContent = overdue.length ? overdue.length + T('overdue') : T('onTime');
  $('steps').innerHTML = '';
  $('role').textContent = T('boardEyebrow');
  $('heading').textContent = T('notHowMany');

  $('form').innerHTML =
    `<div class="notice"><b>${esc(T('countNotResult'))}</b>
       <p>${esc(T('boardWhy'))}</p></div>`

    + `<div class="endorsements wide">
         <div class="end"><small>${esc(T('checkable'))}</small><b dir="ltr">${evidenced}</b><p>${esc(T('ofLbl').trim() + ' ' + register.length + ' — ' + T('evAt70'))}</p></div>
         <div class="end ${proven ? 'good' : ''}"><small>${esc(T('provenValue'))}</small><b>${proven}</b><p>${esc(T('pilotDone'))}</p></div>
         <div class="end"><small>${esc(T('stillTesting'))}</small><b>${inPilot}</b><p>${esc(T('baselineNoRes'))}</p></div>
         <div class="end ${overdue.length ? 'bad' : 'good'}"><small>${esc(T('owedLate'))}</small><b>${overdue.length}</b><p>${esc(T('ofLbl').trim() + ' ' + open.length + T('stillOpen'))}</p></div>
       </div>`

    + `<div class="notice"><b>${esc(T('weightSits'))}</b>
         <table class="dims"><thead><tr><th>${esc(T('dimension'))}</th><th>${esc(T('ideasCol'))}</th><th>${esc(T('totalSize'))}</th><th>${esc(T('evidencedCol'))}</th></tr></thead><tbody>
         ${Object.entries(byDim).sort((a, b) => b[1].size - a[1].size).map(([k, v]) =>
           `<tr><th>${esc(dimName(k))}</th><td>${v.n}</td><td>${Math.round(v.size * 10) / 10}</td><td>${v.evidenced}</td></tr>`).join('')}
         </tbody></table>
         <small>${esc(T('sizeNote'))}</small></div>`

    + `<div class="notice"><b>${esc(T('boardTitle'))}</b>
         <p>${esc(T('medianTime'))}<b>${medianDays != null ? esc(days(medianDays)) : esc(T('nothingDecided'))}</b>.
            ${overdue.length ? T('overdueLbl') + overdue.map(e => e.id + ' (' + Math.abs(E.daysBetween(today(), e.due)) + 'd, ' + e.dept + ')').join(', ') + '.' : T('nothingLate')}</p>
         <small>${esc(T('participation'))}</small></div>`

    + `<div class="notice"><b>${esc(T('provenCaveat'))}</b>
         ${register.filter(e => e.pilot && e.pilot.evidence).map(e => `
           <div class="simrow"><div class="simtop"><b>${esc(e.id)}</b>${statusTag(e.status)}<span>${esc(e.dept)}</span></div>
             <p><b>${esc(T('beforeLbl'))}</b> ${esc(e.pilot.baseline)}</p>
             <p><b>${esc(T('afterLbl'))}</b> ${esc(e.pilot.evidence)}</p></div>`).join('') || `<p>${esc(T('noPilot'))}</p>`}
         <small>${esc(T('caveatNote'))}</small></div>`;

  act(T('navRegister'), () => { view = 'register'; render(); });
  act(T('navSubmit'), () => { s = blank(); view = 'submit'; render(); }, true);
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

  /* ==================================================
     A CHAT HAS NO WIZARD CHROME
     ==================================================
     Three headings said the same thing on the opening screen -
     "What goes wrong?" in the intro, "Tell us what goes wrong" on
     the record strip, "What goes wrong?" again on the card - and
     under them sat a four-step rail reading 1. What goes wrong
     2. A few things back 3. Where it goes 4. Sent, which is the
     single most form-like thing on the page and the one piece of
     furniture a chat never has.

     On the reviewer's screens every one of those is doing real
     work: which idea, what state, what was decided. On the
     submission flow they are decoration in front of a
     conversation, so the whole strip goes while he is talking.
     ================================================== */
  document.querySelector('.workspace').classList.toggle('chat', view === 'submit');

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
/* The table lives below the conversation now, so unhiding it on
   its own would open something off-screen with no sign anything
   happened. Take the reader to it, and bring them back. */
$('blueprint').onclick = () => {
  const m = $('matrix'), open = m.hidden;
  m.hidden = !open;
  $('blueprint').setAttribute('aria-expanded', open);
  /* Closing returns the reader to the control they pressed. This
     used to aim at navsubmit, which sat just above it; navsubmit
     is in the header bar now, so that would throw them to the top
     of the page instead of back to where they were. */
  (open ? m : $('blueprint')).scrollIntoView({ behavior: 'smooth', block: 'center' });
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
/* The toggle sets the PAGE. It never touches what somebody typed, and
   it never overrides the conversation: the moment a person writes
   Arabic into the first box, setLang points the chrome at Arabic too,
   whatever this button said before. The button is for reading, not
   for deciding what language the person speaks. */

if (window.I18N) window.I18N.paintChrome();
render();
