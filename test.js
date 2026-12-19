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

/* ------------------------------------------------------------ */
console.log('\n' + (fail ? '\u2716 ' + fail + ' FAILED, ' + pass + ' passed\n' : '\u2714 all ' + pass + ' passed\n'));
if (fail) { console.log(bad.join('\n\n') + '\n'); process.exit(1); }
