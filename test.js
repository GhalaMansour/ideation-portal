/* ============================================================
   test.js — run with:  node test.js

   Not a formality. Rewording one demo line moved a field-service
   problem into Sales, because the words "technician" and "spare
   part" had been doing all the work and "depot", "trip" and
   "parts" did none. Nobody would have seen it: the scripted demo
   used the vocabulary the rules already knew.

   So the rules are held to cases written the way people write,
   not the way the regexes would like them to.
   ============================================================ */

const E = require('./engine.js');

let pass = 0, fail = 0;
const bad = [];

function check(label, got, want) {
  if (String(got) === String(want)) { pass++; return; }
  fail++; bad.push('  ' + label + '\n      wanted ' + want + '\n      got    ' + got);
}

/* ------------------------------------------------------------
   Routing — every department, in ordinary words.
   ------------------------------------------------------------ */
const ROUTING = [
  ['Service · plain words, no jargon',
   'I lose about a day a week to trips that should not have happened. Before heading out I call the depot to check which components are cleared for that client, and the list is out of date so I arrive without the right kit.', 'Service'],
  ['Service · the jargon version',
   'Technicians phone the office before they travel to ask which spare parts are approved for a site, and when the answer is wrong the technician drives back the next day.', 'Service'],
  ['Manufacturing',
   'The production line stops for twenty minutes every shift while somebody walks to the office to get the next batch sheet printed.', 'Manufacturing'],
  ['Quality',
   'Non-conformance reports are free text, so a recurring cause is only spotted if somebody remembers a similar case, and we investigate the same defect twice.', 'Quality'],
  ['Finance',
   'Supplier invoices cannot be matched to their purchase order because the reference is written differently, so payment goes late every month end.', 'Finance'],
  ['Strategy',
   'We have no single view of what our competitors are bidding, so the growth plan for next year is built on whatever each regional manager happens to remember.', 'Strategy'],
  ['IT',
   'New joiners wait days for access to the reporting application because the request goes by email and nobody knows whose approval is needed.', 'IT'],
  ['Sales · enquiries',
   'Customer enquiries arrive in a shared mailbox and one person decides who answers them, so when they are away we answer too late to quote.', 'Sales'],
  ['Sales · tenders',
   'Tender documents arrive as long attachments and somebody reads each one to find the scope and the deadline, so short-notice tenders are noticed too late to bid.', 'Sales'],
  ['HR',
   'Every new joiner asks the same questions about leave policy and payroll, and the answers are spread across several documents and several people.', 'HR'],
  ['Security',
   'Visitors wait at the gate because the guard has to phone three people to find out who approved the gate pass.', 'Security'],
  ['Training',
   'Nobody can tell which technicians hold a current certification, so we send people on a refresher course they did four months ago.', 'Training'],
  ['Continuous Improvement',
   'We mapped the handover process last year but the KPI has not been looked at since, so nobody knows whether the bottleneck moved.', 'Continuous Improvement'],
  ['Marketing',
   'Every region builds its own exhibition collateral from scratch because there is no shared brand library, so the campaign message differs by city.', 'Marketing'],
  ['Legal',
   'A liability clause in a client agreement cannot be found quickly when a dispute starts, so we re-read the whole contract each time.', 'Legal'],

  /* The ones that should be ambiguous, and said to be. */
  ['A customer word alone must not reach Sales',
   'The customer waits on hold because the chiller on their roof has broken down and we cannot tell them when an engineer will arrive.', 'Service']
];

console.log('\nROUTING');
ROUTING.forEach(([label, text, want]) => {
  const r = E.routeOf(text);
  check(label, r.dept ? r.dept.name : 'NONE', want);
});

/* ------------------------------------------------------------
   Levels — scope, never effort. Your own department is not a
   second department.
   ------------------------------------------------------------ */
const LEVELS = [
  ['Naming another team makes it L3',
   'We chase invoices by email. Procurement and site receiving are both involved.', 'Finance', 'L3'],
  ['Naming your OWN department does not',
   'We need a better way to log a quality defect for the quality team.', 'Quality', 'L2'],
  ['An explicit "only us" is an answer, not a gap',
   'We rebuild the same report by hand every month. Only our team touches it.', 'Finance', 'L2'],
  ['Access to a thing that exists is L1',
   'New joiners need access to the existing reporting portal and nobody knows whose approval it is. Only our team.', 'IT', 'L1'],
  ['Access plus build work is not L1',
   'New joiners need access, and we want to build a new onboarding report that creates it automatically. Only our team.', 'IT', 'L2']
];

console.log('LEVELS');
LEVELS.forEach(([label, text, dept, want]) => {
  check(label, E.levelOf(text, dept).level, want);
});

/* ------------------------------------------------------------
   The promise: it asks, and then it stops.
   ------------------------------------------------------------ */
console.log('BOUNDED CONVERSATION');
(function () {
  /* Worst case: the thinnest opening anyone could type, answered as
     briefly as possible each time. */
  let convo = 'The reporting is slow.';
  const canned = {
    problem: 'the monthly report is built by hand from three spreadsheets and it comes out wrong',
    cost: 'we redo it twice a week, about four hours each time',
    frequency: 'every week, worst at month end',
    where: 'at month end',
    scale: 'the whole finance team, six people',
    others: 'only our team',
    data: 'in excel on sharepoint',
    workaround: 'we check the figures by hand'
  };
  let asked = 0, turn = 0, guard = 0;
  while (guard++ < 20) {
    const r = E.nextProbes(convo, turn);
    if (r.done) break;
    asked += r.probes.length;
    convo += ' ' + r.probes.map(p => canned[p.key]).join(' ');
    turn++;
  }
  check('terminates', guard < 20, true);
  check('never asks more than MAX_TURNS × PROBES_PER_TURN', asked <= E.MAX_TURNS * 2, true);
  console.log('      worst case observed: ' + asked + ' questions after the opening box');
})();

(function () {
  /* A complete first description should be asked nothing at all. */
  const full = 'Supplier invoices cannot be matched to their purchase order because the reference is written differently, so we chase each one by email at month end and payment is late. It is daily, accounts payable is four people, and it costs about two days a week. Procurement and site receiving are both involved. The data is in SAP, and today we chase the buyer by hand.';
  const r = E.nextProbes(full, 0);
  check('a complete description is asked nothing', r.done && r.probes.length === 0, true);
  console.log('      completeness of a full description: ' + r.score + '%');
})();

/* ------------------------------------------------------------
   Challenges — the right one, and only one.
   ------------------------------------------------------------ */
const CH = [
  ['a solution with no problem', 'We need a new dashboard for the warehouse.', 'solution'],
  ['a solution WITH a problem is left alone', 'We need a dashboard because today we count stock by hand twice a week and it is wrong by the time it is typed up.', null],
  ['blaming people', 'They never update the system so nobody knows what stock we have.', 'blame'],
  ['a judgement with no number', 'The handover process is painful and takes forever.', 'unmeasured'],
  ['a judgement WITH a number is left alone', 'The handover takes about forty minutes every shift and it is painful.', null],
  ['three words', 'Reporting is bad.', 'thin']
];

console.log('CHALLENGES');
CH.forEach(([label, text, want]) => {
  const c = E.challengeFor(text, []);
  check(label, c ? c.id : null, want);
});

/* ------------------------------------------------------------
   Strategic alignment — the words that mislead it.
   ------------------------------------------------------------ */
const ALIGN = [
  /* A wasted trip is arguably Cost and productivity and arguably
     Customer experience, and both are defensible. What is NOT
     defensible is Growth — which is where the bare word "client" used
     to send it, and that is the thing worth locking down. */
  ['a customer in a service problem is never Growth',
   'I ring the depot to check which parts are cleared for that client and waste the trip when the list is out of date.', true, d => d !== 'Growth'],
  ['a tender is Growth',
   'Short-notice tenders are noticed too late and we never submit a bid.', 'Growth'],
  ['a penalty clause is Risk and compliance',
   'We cannot find the liability clause when a dispute starts, and the penalty exposure is real.', 'Risk and compliance'],
  ['retyping is Cost and productivity',
   'We re-type the same figures by hand into two systems every week.', 'Cost and productivity']
];

console.log('ALIGNMENT');
ALIGN.forEach(([label, text, want, pred]) => {
  const got = E.alignOf(text).name;
  check(label, pred ? pred(got) : got, want);
});

/* ------------------------------------------------------------
   Similarity — the same problem in different words must meet.
   ------------------------------------------------------------ */
console.log('SIMILARITY');
(function () {
  const reg = [
    { id: 'A', dept: 'Service', problem: 'Technicians phone the office before they travel to ask which spare parts are approved for a site, and when the answer is wrong the technician drives back the next day.' },
    { id: 'B', dept: 'Finance', problem: 'Supplier invoices cannot be matched to their purchase order so payment goes late every month end.' },
    { id: 'C', dept: 'HR', problem: 'New joiners ask the same policy questions and the answers are spread across several documents.' }
  ];
  const sameProblemOtherWords = 'I ring the depot before driving out to check which components are cleared for a customer, and when they read me an out of date list I waste the trip and return the next day.';
  const hits = E.similarTo(sameProblemOtherWords, reg);
  check('the same problem in different words finds it', hits.length > 0 && hits[0].entry.id === 'A', true);
  if (hits.length) console.log('      matched ' + hits[0].entry.id + ' at ' + Math.round(hits[0].score * 100) + '% on: ' + hits[0].shared.join(', '));

  const unrelated = 'The canteen menu is never posted before Monday lunchtime.';
  check('an unrelated idea matches nothing', E.similarTo(unrelated, reg).length, 0);
})();

/* ------------------------------------------------------------
   Scoring — confidence is counted, not felt.
   ------------------------------------------------------------ */
console.log('SCORING');
(function () {
  const evidenced = E.scoreOf({ level: 'L2', submitter: 'Hana, AP',
    problem: 'We chase 40 invoices a week by hand, it costs about two days of the team, and the exception log is in SAP.', answers: {} });
  const vague = E.scoreOf({ level: 'L2', submitter: '',
    problem: 'Invoice handling is slow and painful and everyone hates it.', answers: {} });

  check('a described problem scores higher confidence than a felt one', evidenced.confidence > vague.confidence, true);
  check('a vague problem cannot reach Evidenced', vague.grade !== 'Evidenced', true);
  check('confidence caps the value', evidenced.value > vague.value, true);
  console.log('      evidenced ' + Math.round(evidenced.confidence * 100) + '% (' + evidenced.grade + ')  vs  vague ' + Math.round(vague.confidence * 100) + '% (' + vague.grade + ')');

  /* An L1 and an L3 of identical size must not score the same: RICE
     divides by effort. But SIZE must stay identical, or "biggest
     problem" and "cheapest win" collapse into one number again. */
  const base = { submitter: 'X', problem: 'We redo this 40 times a week, it costs four hours each time, the data is in SAP, the whole team of six is affected.', answers: {} };
  const l1 = E.scoreOf({ ...base, level: 'L1' });
  const l3 = E.scoreOf({ ...base, level: 'L3' });
  check('size ignores effort', l1.size, l3.size);
  check('what to do first does not', l1.value > l3.value, true);
})();

/* ------------------------------------------------------------
   The service promise.
   ------------------------------------------------------------ */
console.log('THE CLOCK');
check('L1 is answered fastest', E.daysBetween('2026-12-01', E.dueDate('2026-12-01', 'L1')), 3);
check('L3 gets the longest', E.daysBetween('2026-12-01', E.dueDate('2026-12-01', 'L3')), 21);
check('a rejection cannot be silent', E.NEEDS_NOTE.includes('Not proceeding'), true);
check('so cannot a merge', E.NEEDS_NOTE.includes('Merged'), true);

/* ------------------------------------------------------------
   Arabic.
   ------------------------------------------------------------
   These exist because the portal shipped unable to read the
   language of the country it is for. A complete Arabic
   description that scored 100% in English scored 0%, routed
   nowhere, found no duplicate, and was then asked to describe
   the problem it had just described — directly under a line
   promising nothing already said would be asked again.

   Every case is written the way somebody would type it on a
   phone, not the way the vocabulary file spells things. That is
   the only version of this test worth having.
   ------------------------------------------------------------ */
console.log('\nARABIC');

const arService = '\u0642\u0628\u0644 \u0645\u0627 \u0623\u0631\u0648\u062d \u0644\u0644\u0645\u0648\u0642\u0639 \u0644\u0627\u0632\u0645 \u0623\u062a\u0635\u0644 \u0639\u0644\u0649 \u0627\u0644\u0645\u0643\u062a\u0628 \u0639\u0634\u0627\u0646 \u0623\u0639\u0631\u0641 \u0623\u064a \u0642\u0637\u0639 \u063a\u064a\u0627\u0631 \u0645\u0639\u062a\u0645\u062f\u0629 \u0644\u0644\u0639\u0645\u064a\u0644\u060c \u0648\u0645\u0631\u0629 \u0641\u064a \u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u062c\u0648\u0627\u0628 \u064a\u0637\u0644\u0639 \u063a\u0644\u0637 \u0641\u0623\u0631\u062c\u0639 \u0628\u062f\u0648\u0646 \u0645\u0627 \u0623\u0635\u0644\u062d \u0634\u064a. \u0623\u0636\u064a\u0639 \u064a\u0648\u0645 \u0641\u064a \u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0648\u0627\u0644\u0639\u0645\u064a\u0644 \u064a\u0646\u062a\u0638\u0631 \u0632\u064a\u0627\u0631\u0629 \u062b\u0627\u0646\u064a\u0629. \u0625\u062d\u0646\u0627 \u0623\u0631\u0628\u0639\u064a\u0646 \u0641\u0646\u064a \u0648\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0641\u064a \u0633\u0627\u0628.';
const arSlots = E.readSlots(arService);
const arScore = E.scoreOf({ problem: arService, submitter: 'Majed', level: 'L2', answers: {} });

check('a full Arabic description routes to its department', (E.routeOf(arService).dept || {}).name, 'Service');
check('it is read as a problem at all', arSlots.problem, true);
check('Arabic spelled numbers count as a figure', arScore.confidence >= 0.7, true);
check('a system named in Arabic counts as data in a system', arSlots.data, true);
check('the cost is read', arSlots.cost, true);
check('the rate is read', arSlots.frequency, true);
check('the scale is read', arSlots.scale, true);
check('it earns a strategic dimension', !!E.alignOf(arService).name, true);
check('describing a problem is not challenged as a solution',
      (E.challengeFor(arService, []) || {}).id !== 'solution', true);

check('a solution asked for in Arabic is challenged as one',
      (E.challengeFor('\u0646\u062d\u062a\u0627\u062c \u062f\u0627\u0634\u0628\u0648\u0631\u062f \u0644\u0644\u062c\u0648\u062f\u0629', []) || {}).id, 'solution');
check('a judgement with no number is challenged for a number',
      (E.challengeFor('\u0627\u0644\u0646\u0638\u0627\u0645 \u0628\u0637\u064a\u0621 \u0645\u0631\u0629 \u0648\u0645\u062a\u0639\u0628 \u0648\u064a\u0627\u062e\u0630 \u0648\u0642\u062a \u0637\u0648\u064a\u0644', []) || {}).id, 'unmeasured');

/* Each department as somebody would say it, not as the vocabulary
   spells it. Routing is the one decision an employee cannot correct
   before it is made for them. */
[['Service',      '\u0627\u0644\u0641\u0646\u064a \u064a\u0631\u062c\u0639 \u0645\u0646 \u0627\u0644\u0645\u0648\u0642\u0639 \u0628\u062f\u0648\u0646 \u0645\u0627 \u064a\u0635\u0644\u062d \u0644\u0623\u0646 \u0642\u0637\u0639\u0629 \u0627\u0644\u063a\u064a\u0627\u0631 \u0645\u0648 \u0645\u0639\u062a\u0645\u062f\u0629'],
 ['Manufacturing','\u062e\u0637 \u0627\u0644\u0625\u0646\u062a\u0627\u062c \u064a\u062a\u0648\u0642\u0641 \u0643\u0644 \u0648\u0631\u062f\u064a\u0629 \u0644\u0623\u0646 \u0627\u0644\u0645\u0627\u0643\u064a\u0646\u0629 \u062a\u062d\u062a\u0627\u062c \u0645\u0639\u0627\u064a\u0631\u0629'],
 ['Quality',      '\u0639\u0646\u062f\u0646\u0627 \u0639\u062f\u0645 \u0645\u0637\u0627\u0628\u0642\u0629 \u0641\u064a \u0627\u0644\u0641\u062d\u0635 \u0627\u0644\u0646\u0647\u0627\u0626\u064a \u0648\u0646\u0639\u064a\u062f \u0627\u0644\u0639\u0645\u0644 \u0643\u0644 \u0623\u0633\u0628\u0648\u0639'],
 ['Finance',      '\u0627\u0644\u0641\u0648\u0627\u062a\u064a\u0631 \u062a\u0631\u062c\u0639 \u0645\u0646 \u0627\u0644\u0639\u0645\u064a\u0644 \u0644\u0623\u0646 \u0631\u0642\u0645 \u0623\u0645\u0631 \u0627\u0644\u0634\u0631\u0627\u0621 \u063a\u0644\u0637 \u0641\u0646\u0639\u064a\u062f \u0625\u062f\u062e\u0627\u0644\u0647\u0627'],
 ['Sales',        '\u062e\u0633\u0631\u0646\u0627 \u062b\u0644\u0627\u062b \u0645\u0646\u0627\u0642\u0635\u0627\u062a \u0644\u0623\u0646 \u0639\u0631\u0636 \u0627\u0644\u0633\u0639\u0631 \u062a\u0623\u062e\u0631 \u0623\u0633\u0628\u0648\u0639'],
 ['Security',     '\u0633\u062c\u0644\u0646\u0627 \u062d\u0627\u062f\u062b\u064a\u0646 \u0633\u0644\u0627\u0645\u0629 \u0628\u0633\u0628\u0628 \u0627\u0644\u0639\u0645\u0644 \u0628\u062f\u0648\u0646 \u062a\u0635\u0631\u064a\u062d'],
 ['Training',     '\u0627\u0644\u0641\u0646\u064a\u064a\u0646 \u0627\u0644\u062c\u062f\u062f \u0645\u0627 \u0639\u0646\u062f\u0647\u0645 \u0634\u0647\u0627\u062f\u0629 \u0627\u0644\u062a\u0623\u0647\u064a\u0644 \u0648\u0627\u0644\u062f\u0648\u0631\u0629 \u0643\u0644 \u0633\u062a\u0629 \u0623\u0634\u0647\u0631'],
 ['Marketing',    '\u0627\u0644\u062d\u0645\u0644\u0629 \u0627\u0644\u062a\u0633\u0648\u064a\u0642\u064a\u0629 \u0648\u0627\u0644\u0645\u062d\u062a\u0648\u0649 \u0639\u0644\u0649 \u0627\u0644\u0633\u0648\u0634\u0627\u0644 \u0645\u0627 \u064a\u062a\u062d\u062f\u062b'],
 ['Legal',        '\u0628\u0646\u062f \u0641\u064a \u0627\u0644\u0639\u0642\u062f \u064a\u0633\u0628\u0628 \u0646\u0632\u0627\u0639 \u0645\u0639 \u0627\u0644\u0645\u0648\u0631\u062f \u0648\u0645\u0637\u0627\u0644\u0628\u0629 \u0642\u0627\u0646\u0648\u0646\u064a\u0629']
].forEach(([want, text]) => check('Arabic routes to ' + want, (E.routeOf(text).dept || {}).name, want));

/* An Arabic submission and an English one about the same problem share
   no words at all. Folding both into one token space is what lets them
   meet in the register with no model and no network. */
const twin = [{ id: 'IDEA-0001', problem: 'Technicians phone the office before they travel to ask which spare parts are approved for a site. When the answer is wrong the technician drives back without fixing anything.', answers: {} }];
check('an Arabic idea finds its English twin', E.similarTo(arService, twin, 0)[0].score > E.SIMILAR_AT, true);

check('every slot has an Arabic question', E.SLOTS.every(x => x.probeAr && x.probeAr.length > 8), true);
check('every challenge has Arabic text', E.CHALLENGES.every(c => c.lineAr && c.whyAr && c.askAr), true);

/* Found during the Arabic pass but an English defect: Security's rule
   had no safety vocabulary, so a safety incident routed to IT on the
   word "access". */
check('safety and permits route to Security in English too',
      (E.routeOf('Work permits take two days, and we had two safety incidents from people entering a site without one.').dept || {}).name,
      'Security');

/* ------------------------------------------------------------
   The conversation.
   ------------------------------------------------------------
   It asked two questions at a time on a page of fields. Walking
   it as the technician showed the cost: nine blocks at once
   before anything said it had understood him. These guard the
   redesign — one question at a time, heard before criticised,
   and the cap counted in questions rather than turns.
   ------------------------------------------------------------ */
console.log('\nTHE CONVERSATION');

/* It quotes the person's OWN words back. A paraphrase from a rules
   engine would be fluent and sometimes wrong, which is worse.
   h.word is the token that matched; h.quote is what a person reads,
   and that is the CLAUSE the token sits in - "waste" on its own
   under a label reading "what it costs" is the portal proving it
   did not understand. */
const heardEn = E.heardIn('Technicians phone the office before they travel. About once a week the answer is wrong and we lose a whole day. Forty technicians, and the list is in SAP.');
const en = k => heardEn.find(h => h.key === k) || {};
/* The flags live on the engine's own table, so the test reads
   them from there rather than restating them and drifting. */
const HEARDOF = k => (E.HEARD || []).find(x => x.key === k);
check('it hears a rate',       en('rate').word,   'a week');
check('it hears a figure',     en('size').word,   'Forty');
check('it hears the system',   en('system').word, 'SAP');
/* And what it shows is the sentence, not the token. */
/* The quote is the clause when there is a clean one to cut, and
   the token when there is not. A sentence stopped on a
   conjunction is worse than a bare word, so a clause with no
   punctuation near it is not quoted at all. */
check('a quote is a clean clause or a bare token, never a fragment',
      heardEn.every(h => h.quote.split(/\s+/).length <= 12 && h.quote.includes(h.word)), true);
check('an unpunctuated run-on is not quoted',
      E.clauseAround('one two three four five six seven eight nine ten eleven twelve thirteen', 'seven'), '');
/* Two facts in one sentence: the headcount and the system. The
   first keeps the sentence, the second falls back to its word, so
   neither is lost and the sentence is not printed twice. */
check('both facts in one sentence survive',
      !!en('size').word && !!en('system').word, true);
check('the sentence is not printed twice',
      en('size').quote !== en('system').quote, true);
/* A fallback token has to stand up under its own label. "what it
   costs: waste" is the portal talking nonsense at somebody who
   just explained their problem, so that row is dropped instead. */
const crowded = E.heardIn('\u0623\u0636\u064a\u0639 \u064a\u0648\u0645 \u0643\u0627\u0645\u0644 \u0643\u0644 \u0623\u0633\u0628\u0648\u0639 \u0639\u0644\u0649 \u0637\u0644\u0639\u0627\u062a \u0645\u0627 \u0644\u0647\u0627 \u062f\u0627\u0639\u064a.');
check('no label is left holding a bare verb',
      crowded.every(x => x.quote.split(/\s+/).length > 1 || /\d/.test(x.quote)
                      || (HEARDOF(x.key) || {}).standalone === true), true);
check('a crowded clause drops the weak label, not the strong one',
      crowded.some(x => x.key === 'rate'), true);
check('"what it costs" is not shown as one verb',
      crowded.every(x => !(x.key === 'cost' && x.quote.split(/\s+/).length === 1)), true);

const heardAr = E.heardIn('\u0645\u0631\u0629 \u0641\u064a \u0627\u0644\u0623\u0633\u0628\u0648\u0639 \u0627\u0644\u062c\u0648\u0627\u0628 \u064a\u0637\u0644\u0639 \u063a\u0644\u0637 \u0641\u0623\u0636\u064a\u0639 \u064a\u0648\u0645. \u0625\u062d\u0646\u0627 \u0623\u0631\u0628\u0639\u064a\u0646 \u0641\u0646\u064a \u0648\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0641\u064a \u0633\u0627\u0628.');
/* The rules matched an English shadow, so what is quoted back must
   still be the Arabic the person actually typed. */
check('Arabic is quoted back in Arabic, not in its shadow',
      heardAr.every(h => /[\u0621-\u064A]/.test(h.quote)), true);
const ar = k => heardAr.find(h => h.key === k) || {};
check('it hears the Arabic figure', ar('size').word,   '\u0623\u0631\u0628\u0639\u064a\u0646');
check('it hears the Arabic system', ar('system').word, '\u0633\u0627\u0628');
check('the Arabic quote carries its sentence', ar('size').quote.includes('\u0623\u0631\u0628\u0639\u064a\u0646'), true);
check('a description with nothing concrete is heard as nothing',
      E.heardIn('things are slow and it is annoying').length, 0);

/* A rate is a measurement. Without this, the portal told somebody
   "every word here is a judgement and none of it is a measurement"
   immediately after they answered "a full day every week". */
check('a judgement with no number IS challenged',
      (E.challengeFor('It wastes a lot of time and is always painful', []) || {}).id, 'unmeasured');
check('a judgement with a RATE is not',
      (E.challengeFor('It wastes a lot of time, a whole day every week', []) || {}).id, undefined);
check('same in Arabic',
      (E.challengeFor('\u0623\u0636\u064a\u0639 \u0648\u0642\u062a \u0643\u062b\u064a\u0631 \u0639\u0644\u0649 \u0637\u0644\u0639\u0627\u062a \u0644\u0644\u0645\u0648\u0627\u0642\u0639 \u0645\u0627 \u0644\u0647\u0627 \u062f\u0627\u0639\u064a\u060c \u0648\u0623\u0636\u064a\u0639 \u064a\u0648\u0645 \u0643\u0627\u0645\u0644 \u0643\u0644 \u0623\u0633\u0628\u0648\u0639 \u0648\u0627\u0644\u0639\u0645\u064a\u0644 \u064a\u0646\u062a\u0638\u0631 \u0632\u064a\u0627\u0631\u0629 \u062b\u0627\u0646\u064a\u0629', []) || {}).id, undefined);

/* The promise in the opening box is "at most four short questions".
   Counting turns instead of questions would let one turn carrying
   two questions quietly spend two of his four. */
/* One, while the rules are running. They match keywords against
   an English shadow, so every question they ask is generic, and
   four generic questions in a row is what makes it feel like a
   form. Higher only when a model is reading. */
check('the rules ask one question', E.MAX_TURNS * E.PROBES_PER_TURN, 1);
check('a model may ask more', E.MAX_TURNS_AI * E.PROBES_PER_TURN_AI, 4);

/* ------------------------------------------------------------ */


/* ============================================================
   SECTION 12 — NOTHING LEAKS, AND NOTHING WAS QUIETLY DROPPED
   ============================================================
   Two separate anxieties, both worth a test rather than a promise.

   The first: moving the challenge text off the submitter's screen
   must not mean deleting the criteria. All four still have to fire,
   and all four still have to carry their verdict and reasoning for
   the reviewer's record.

   The second: the submitter must never be shown the governance
   reasoning. The only part of a challenge he sees is the ask.
   ============================================================ */
(function () {
  console.log('\n--- THE CRITERIA ARE STILL THERE ---');
  check('four challenges survive', E.CHALLENGES.length, 4);

  const fires = [
    ['solution',   'We need a dashboard for the service team'],
    ['unmeasured', 'The approval process is always slow and painful'],
    ['blame',      'They never update the file and nobody checks it'],
    ['thin',       'Parts list wrong']
  ];
  for (const [want, text] of fires) {
    const got = E.challengeFor(text, []);
    check(want + ' still fires', got && got.id, want);
  }

  for (const c of E.CHALLENGES) {
    check(c.id + ' keeps its verdict for the record', !!c.line && !!c.why, true);
    check(c.id + ' keeps its Arabic', !!c.lineAr && !!c.whyAr && !!c.askAr, true);
  }

  console.log('\n--- AND NONE OF IT REACHES THE SUBMITTER ---');
  /* The governance citation is the thing that must never be shown.
     Testing for the clause rather than for one sentence means a
     future challenge that cites §04 is caught too. */
  const ch = E.challengeFor('The approval process is always slow and painful', []);
  check('the ask carries no section citation', /section\s*\d/i.test(ch.ask), false);
  check('the ask carries no verdict', /judgement|measurement/i.test(ch.ask), false);
  check('the ask is a request', /number|رقم/i.test(ch.ask + ch.askAr), true);

  console.log('\n--- THE RESULT SPEAKS ARABIC TOO ---');
  const r = E.routeOf('technician drives to a customer site to fix installed equipment');
  check('routing reason has Arabic', /[\u0621-\u064A]/.test(r.whyAr || ''), true);
  check('routing keeps the English department name', /Service/.test(r.whyAr || ''), true);
  check('every department describes itself in Arabic',
        E.DEPARTMENTS.every(d => /[\u0621-\u064A]/.test(d.ownsAr || '')), true);
  check('every level has Arabic',
        Object.values(E.LEVELS).every(l => l.labelAr && l.blurbAr), true);
  check('every dimension has Arabic',
        E.DIMENSIONS.every(d => d.nameAr && d.lineAr), true);
  const sc = E.scoreOf({ problem: 'I lose a day every week, 40 technicians, the list is in SAP',
                         answers: {}, submitter: 'x' });
  check('every evidence item has Arabic',
        sc.evidence.every(x => x.haveAr && x.missingAr), true);
})();

/* ============================================================
   SECTION 13 — THE LINE BETWEEN HIS SCREEN AND OURS
   ============================================================
   The submitter's screen kept drifting back toward the reviewer's,
   a block at a time, because every one of those blocks is genuinely
   interesting - to us. This reads app.js and fails if any of the
   apparatus reappears in the submission flow.

   Reading the source rather than a rendered page is deliberate: the
   failure mode is somebody adding a line, not a render going wrong,
   and a source check catches it the moment it is typed.
   ============================================================ */
(function () {
  const fs = require('fs');
  const src = fs.readFileSync(require('path').join(__dirname, 'app.js'), 'utf8');

  /* The submission flow is everything from the opening box to the
     send; the reviewer's screens are the functions after it. */
  const from = src.indexOf("if (s.step === 'open')");
  const to   = src.indexOf('function renderMine');
  const his  = src.slice(from, to);
  const ours = src.slice(to);

  console.log('\n--- THE APPARATUS IS NOT ON HIS SCREEN ---');
  const banned = [
    ['the completeness percentage', /of what a reviewer needs/],
    ['the score formulas',          /reach .{0,3} impact|sizeFormula|worthFormula/],
    ['the evidence rubric',         /class="ev"/],
    ['the confidence explanation',  /confNote/],
    ['the match percentage',        /% alike/],
    ['the overlapping tokens',      /sharedWords|alsoShares/],
    ['the engine tag',              /engineTag\(/],
    ["the reviewer's hit rate",     /fromHistory/]
  ];
  for (const [what, re] of banned) check(what + ' is gone', re.test(his), false);

  console.log('\n--- BUT NONE OF IT WAS THROWN AWAY ---');
  const kept = [
    ['the score',            /class="notice score"/],
    ['the evidence rubric',  /class="ev"/],
    ['the dimension',        /T\('serves2'\)/],
    ['what was weak',        /weakAt/],
    ['the intake figures',   /T\('atIntake'\)/]
  ];
  for (const [what, re] of kept) check(what + " is on the reviewer's record", re.test(ours), true);

  /* And it must still be SAVED, or the record has nothing to show. */
  check('the entry carries the engine',       /engine: s\.engine/.test(src), true);
  check('the entry carries completeness',     /complete: s\.complete/.test(src), true);
  check('the entry carries what was weak',    /concerns: s\.concerns/.test(src), true);
})();


/* ============================================================
   SECTION 14 — ENGLISH INTERFACE, ARABIC ANSWERS
   ============================================================
   These are two decisions and they were briefly wired together, so
   a technician typing Arabic into the first box turned the entire
   page over. Understanding somebody's language is not the same
   decision as choosing the product's.
   ============================================================ */
(function () {
  const fs = require('fs'), path = require('path');
  const lang = fs.readFileSync(path.join(__dirname, 'lang.js'), 'utf8');
  const STR  = require('./lang.js').STR;
  const app  = fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8');

  console.log('\n--- THE INTERFACE IS ENGLISH ---');
  check('the chrome starts in English', /let LOCALE = 'en'/.test(lang), true);
  check('an unknown locale falls back to English', /LOCALE = \(v === 'ar' \? 'ar' : 'en'\)/.test(lang), true);
  check('typing does not change the chrome', /setLang\(langOf\(said\), true\)/.test(app), false);
  /* There is no toggle at all now: nothing in the page can put the
     interface into Arabic, which is the point. */
  check('there is no language toggle', /langBtn|setUILang|id="lang"/.test(app), false);
  check('the interface language is a constant', /function uiLang\(\) \{ return 'en'; \}/.test(app), true);

  console.log('\n--- BUT THE ANSWERS FOLLOW THE PERSON ---');
  check('the reply language is still detected', /setLang\(langOf\(said\)\)/.test(app), true);
  /* What the portal SAYS inside a bubble has to follow him too, not
     only the questions: an Arabic question wrapped in "I have read
     it" and "Right - that is enough to route it" is half a job. */
  check('the portal speaks his language', /function S\(k\) \{ return window\.I18N \? window\.I18N\.S\(k, LANG\)/.test(app), true);
  /* A refusal is the portal talking to him too, and it is the one
     place with no detected turn to go on - a submission refused at
     the door never produced one. Found by walking the live site in
     Arabic and being turned away in English. */
  /* The opening screen was a form with a chat bolted on after the
     first submit: a card heading, an eyebrow reading ONE BOX, a
     panel of instructions, a labelled textarea and a second
     labelled field for his name. It opens as a conversation now. */
  const openFrom = app.indexOf("if (s.step === 'open')");
  const openTo   = app.indexOf("if (s.step === 'probe')");
  const open     = app.slice(openFrom, openTo);
  check('the opening is a bubble', /says\(/.test(open), true);
  check('the opening has a composer', /class="composer"/.test(open), true);
  check('no instruction panel at the door', /class="notice"/.test(open), false);
  check('no labelled field at the door', /class="field"/.test(open), false);
  /* Asked once, at the end, where he is deciding to send - not as a
     barrier between a person and the one thing he came to say. */
  check('his name is not asked at the door', /data-submitter/.test(open), false);
  check('his name is still asked before sending',
        (app.match(/data-submitter/g) || []).length >= 2, true);

  /* The explanation used to come first: .tour above the header,
     #matrix between the intro and the workspace. That put the box
     you type into 2120px down the page. */
  const html = fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8');
  const posWorkspace = html.indexOf('class="workspace"');
  check('the conversation comes before the tour',  posWorkspace < html.indexOf('class="tour"'), true);
  check('the conversation comes before the table', posWorkspace < html.indexOf('id="matrix"'), true);
  check('nothing sits above the header', html.indexOf('<header>') < html.indexOf('<section'), true);
  check('the table still opens to the reader', /scrollIntoView/.test(app.slice(app.indexOf("$('blueprint')"))), true);

  /* The wizard rail and the two repeated headings go while he is
     talking, and come back on the reviewer's screens where they
     say which idea, what state and what was decided. */
  const css = fs.readFileSync(path.join(__dirname, 'style.css'), 'utf8');
  check('the chat drops the wizard chrome', /\.workspace\.chat .*#heading \{ display: none/s.test(css), true);
  check('only the submission flow is a chat',
        /classList\.toggle\('chat', view === 'submit'\)/.test(app), true);
  for (const sel of ['.record', '.stepsbar', '#role', '#heading']) {
    check('"' + sel + '" is hidden in the chat', css.includes('.workspace.chat ' + sel), true);
  }

    /* The question used to be one fixed sentence per slot, so the
     third person to use the portal got what the first got, with
     nothing of their own in it. */
  const h = E.heardIn('I lose a day every week driving to site. Forty technicians, list is in SAP.');
  const l1 = E.leadFor(h, [], 'en');
  check('a question opens on his own words', !!(l1 && l1.text), true);
  check('the lead is his sentence, not ours', l1.text.includes(l1.quote), true);
  const l2 = E.leadFor(h, [l1.quote], 'en');
  check('a lead is never spent twice', l2 && l2.quote !== l1.quote, true);
  const lAr = E.leadFor(E.heardIn('\u0623\u0636\u064a\u0639 \u064a\u0648\u0645 \u0643\u0644 \u0623\u0633\u0628\u0648\u0639'), [], 'ar');
  check('the lead follows his language', /[\u0621-\u064A]/.test(lAr ? lAr.text : ''), true);
  check('nothing to quote means no lead', E.leadFor([], [], 'en'), '');
  check('the portal re-reads everything every turn',
        /s\.heard = E\.heardIn\(said\)/.test(app), true);

  /* Our bookkeeping, off his screen. "Question 1 of 4" and a
     progress meter tell somebody how long the form is, which is
     only worth knowing when you are filling in a form. The hint
     under each question was the reason the question exists,
     written for us. */
  const probeFrom = app.indexOf("if (s.step === 'probe')");
  const probeTo   = app.indexOf("if (s.step === 'decide')");
  const probe     = app.slice(probeFrom, probeTo > probeFrom ? probeTo : undefined);
  check('no question counter', /S\('qLabel'\)/.test(probe), false);
  check('no progress meter',   /meter\(s\.complete/.test(probe), false);
  check('no reason-for-the-question note', /class="hint"/.test(probe), false);
  check('the question still opens on his words', /class="lead"/.test(probe), true);

  check('refusals are spoken, not furniture', /function failSpoken/.test(app), true);
  check('a refusal reads the box he is looking at', /LANG = langOf\(box\.value\)/.test(app), true);
  for (const k of ['errTooShort', 'errNoName', 'errNoDept']) {
    check('"' + k + '" has both sides', !!(STR[k] && STR[k].en && STR[k].ar), true);
    check('"' + k + '" is spoken', app.includes("failSpoken('" + k + "')"), true);
  }
  for (const k of ['reflHas', 'doneLine', 'portal', 'you', 'dupShort', 'sentLine']) {
    check('"' + k + '" follows the submitter', app.includes("S('" + k + "')"), true);
  }
  check('every slot still has an Arabic question',
        E.SLOTS.every(x => x.probeAr && /[\u0621-\u064A]/.test(x.probeAr)), true);
  check('every challenge still has an Arabic ask',
        E.CHALLENGES.every(c => c.askAr && /[\u0621-\u064A]/.test(c.askAr)), true);
  check('Arabic is still read into one token space',
        E.routeOf('الفني يروح للموقع ويلقى القطعة غلط').dept !== null, true);

  console.log('\n--- AND THE REVIEWER READS IN THE INTERFACE ---');
  /* Not in whatever the submitter happened to type: a reviewer's own
     column headings should not change because somebody wrote Arabic. */
  for (const fn of ['renderMine', 'renderRegister', 'renderEntry', 'renderBoard']) {
    const at = app.indexOf('function ' + fn + '()');
    check(fn + ' follows the interface', at > -1 && /LANG = uiLang\(\);/.test(app.slice(at, at + 400)), true);
  }
})();


console.log('\n' + (fail ? '\u2716 ' + fail + ' FAILED, ' + pass + ' passed\n' : '\u2714 all ' + pass + ' passed\n'));
if (fail) { console.log(bad.join('\n\n') + '\n'); process.exit(1); }
