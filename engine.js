/* ============================================================
   engine.js — the thinking parts, with no DOM in them.

   Kept separate from app.js so each piece can be read, argued
   with and replaced on its own:

     1. SLOTS        what a complete idea has to say about itself
     2. readSlots    what the conversation has said so far
     3. nextProbes   what to ask next, and WHEN TO STOP
     4. CHALLENGES   where the portal pushes back
     5. DEPARTMENTS  the thirteen routing destinations
     6. levelOf      L1 / L2 / L3
     7. alignOf      which value dimension this serves
     8. similarTo    "somebody has been here before"
     9. scoreOf      RICE-shaped, with confidence COMPUTED
    10. ownerFor     routing informed by evaluation history

   Nothing here talks to the network. app.js uses the Claude
   worker when one is configured and falls back to all of this
   when it is not, so the same screens work with no model, no
   network and no cost.
   ============================================================ */

/* ============================================================
   1. SLOTS — what a complete idea has to say about itself
   ============================================================

   Drawn from the discussion paper, not invented:
     §06 register fields  — problem, process, value, owner, data
     §08 assessment gates — named owner, purpose, authorized data
     §01 "no portion of that target is attributed to AI without
          evidence" — which is why `cost` carries real weight. It
          is the baseline, and intake is the ONLY moment anyone
          will ever be able to capture it.

   `weight` is how much that slot moves a decision. The weights
   sum to 100, so completeness reads as a percentage. They are
   also the priority order for what to ask next: asking for the
   heaviest unfilled slot is a cheap stand-in for expected
   information gain, which is how task-oriented dialogue systems
   choose their next question.
   ============================================================ */

const SLOTS = [
  { key: 'problem', weight: 26, decides: 'Everything. This is what is read.',
    probe: 'What happens today, and what goes wrong because of it?' },

  { key: 'cost', weight: 15, decides: 'The baseline — and so whether value can ever be proven.',
    probe: 'What does it cost you when it goes wrong — time, a repeat visit, a late payment, a job you did not win?' },

  { key: 'frequency', weight: 13, decides: 'Size. An idea with no frequency cannot be ranked against another.',
    probe: 'How often does this happen — every day, every week, at month end?' },

  { key: 'where', weight: 11, decides: 'Which department owns it.',
    probe: 'Where in your work does this happen — at which step?' },

  { key: 'scale', weight: 11, decides: 'Reach, and who would have to adopt the change.',
    probe: 'Who is affected, and roughly how many people?' },

  { key: 'others', weight: 9, decides: 'The technical level.',
    probe: 'Does any other team touch this, or is it only yours?' },

  { key: 'data', weight: 8, decides: 'Whether the information is reachable and authorized.',
    probe: 'Where is the information kept today — a system, a shared file, or in someone\u2019s head?' },

  { key: 'workaround', weight: 7, decides: 'Whether something simpler already exists.',
    probe: 'What do you or your team do about it today instead?' }
];

const SLOT_TOTAL = SLOTS.reduce((n, s) => n + s.weight, 0);   // 100

/* ---- Stopping rule -------------------------------------------------
   Two conditions, whichever comes first. This is the published
   heuristic from LLM interview systems — end on a slot-filling
   rate, or on a hard turn cap — rather than letting the model
   decide when it has heard enough, which it is bad at.

   COMPLETE_AT is deliberately below 100. Waiting for every slot
   is how an intake turns into an interrogation, and a submission
   form is not an interview. Whatever is still missing after this
   is the receiving department's to ask, and they are better
   placed to ask it.

   MAX_TURNS is the promise the portal makes on screen. With two
   probes a turn, the worst case anyone can ever face is the
   opening box plus four questions. Most ideas finish in one.
   -------------------------------------------------------------------- */
const COMPLETE_AT = 78;
const MAX_TURNS = 2;
const PROBES_PER_TURN = 2;

/* ============================================================
   2. readSlots — what has been said so far
   ============================================================
   Runs over the whole conversation, not just the last answer,
   so nothing is ever asked twice. Each test looks for the SHAPE
   of an answer, not for particular words: a list of allowed
   phrasings would be wrong the first time somebody wrote
   normally.
   ============================================================ */

const NUM_WORD = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|dozen';
/* A figure, however it was written. Counting only digits as evidence
   penalised everyone who writes "forty technicians" instead of "40". */
const NUM = new RegExp('\\b(\\d+|' + NUM_WORD + ')\\b', 'i');
const NUMBERISH = new RegExp('\\b(\\d+|' + NUM_WORD + '|few|several|couple|most|every|all|half)\\b', 'i');

function readSlots(text) {
  const t = ' ' + String(text || '').toLowerCase().replace(/\s+/g, ' ') + ' ';
  const words = t.split(' ').filter(Boolean).length;
  const has = re => re.test(t);

  return {
    /* Enough said to route on. Eight words is about one real
       sentence; below that there is nothing to read. */
    problem: words >= 8 && /[a-z]/.test(t),

    /* A cost is a consequence with a size, or any figure at all.
       "It is annoying" is not a cost; "we drive back" is. */
    cost: (has(/\b(cost|costs|lose|lost|losing|late|delay|delayed|miss|missed|wast|rework|redo|repeat|again|twice|second (visit|trip|time)|penalt|charge|overtime|idle|stuck|waiting|wait|scrap|write.?off|complain|escalat)/)
           && has(NUMBERISH))
          || has(/\b(\d+\s*(hours?|hrs?|days?|weeks?|months?|minutes?|mins?|%|percent|sar|riyals?|usd|dollars?|k\b|m\b))/)
          || has(/\b(sar|riyal|penalt|write.?off|lost (the )?(job|bid|tender|order|customer))/),

    /* A rate, not a vague "often". */
    frequency: has(/\b(every|each|daily|weekly|monthly|quarterly|annually|hourly|per (day|week|month|year|shift|visit|order|invoice)|a (day|week|month|year)|times a|continuous|constantly|all the time|end of (the )?(month|week|quarter)|month.?end|year.?end|every time|whenever)\b/)
               || has(/\b\d+\s*(times|a day|a week|a month|per)/),

    /* A place in the work: a step, a moment, or a named system. */
    where: has(/\b(when|before|after|during|while|at (the )?(start|end|month|site|gate|desk)|in the (field|office|plant|factory|warehouse|workshop)|on (site|arrival|delivery)|month.?end|hand ?over|at the point|step|stage|process|cycle)\b/),

    /* Who, and how many. "Everyone" counts: it is a real answer. */
    scale: has(/\b(team|teams|people|person|persons|staff|employee|colleague|technician|engineer|operator|supervisor|manager|department|customer|client|supplier|buyer|everyone|everybody|all of us|we all|new joiner|whole)\b/)
           && has(NUMBERISH),

    /* Other teams, or a clear "no". A clear no is an answer. */
    others: has(/\b(procurement|finance|hr|it|legal|quality|sales|service|engineering|production|manufactur|warehouse|logistics|security|training|marketing|strategy|another team|other team|other department|across department|both teams|two teams|downstream|upstream)\b/)
            || has(/\b(only (me|us|mine|ours|my team|our team)|just (me|us|my team|our team)|nobody else|no one else|no other team|only our|within (my|our) team)\b/),

    /* Where the information lives. "In someone's head" is the
       most useful answer this slot can get, so it counts. */
    data: has(/\b(system|sap|erp|crm|excel|spreadsheet|sheet|email|mailbox|outlook|sharepoint|teams|folder|file|drive|database|portal|app|software|paper|printed|notebook|whiteboard|memory|head|remember|nobody (knows|records)|not (recorded|written|logged)|verbal|phone)\b/),

    /* What they do instead — the manual step we would replace. */
    workaround: has(/\b(we (call|phone|email|check|ask|chase|follow|copy|re.?type|re.?enter|print|walk|visit|wait|guess|remember)|by hand|manually|manual|work ?around|double check|second check|chase|follow up|forward|copy and paste|cross.?check|reconcile)\b/)
  };
}

function completeness(filled) {
  return SLOTS.reduce((n, s) => n + (filled[s.key] ? s.weight : 0), 0);
}

/* ============================================================
   3. nextProbes — what to ask next, and when to stop
   ============================================================ */

function nextProbes(text, turn) {
  const filled = readSlots(text);
  const score = completeness(filled);

  const done = score >= COMPLETE_AT || turn >= MAX_TURNS;
  const missing = SLOTS.filter(s => !filled[s.key]);          // already in weight order
  const probes = done ? [] : missing.slice(0, PROBES_PER_TURN);

  return {
    filled, score, done, probes,
    /* What the portal gives up on asking, and hands to the
       department instead. Shown to both, so neither is surprised. */
    conceded: done ? missing.map(s => s.key) : []
  };
}

/* ============================================================
   4. CHALLENGES — where the portal pushes back
   ============================================================
   Mohammed Gad's words were "challenge and refine the idea".
   A challenge is NOT another question: it is one line that says
   what is weak and what would make it strong, and the person can
   ignore it. At most one is ever shown, because a wall of
   criticism on a first submission is how you teach people not to
   submit a second one.

   Each test looks for a failure PATTERN, with a counter-test so
   it does not fire on a sentence that merely contains the words.
   ============================================================ */

const CHALLENGES = [
  { id: 'blame',
    test: t => /\b(they (never|always|don'?t|do not|refuse|forget|fail)|nobody (bothers|cares|checks)|lazy|incompetent|useless|careless|their fault|because of (them|him|her)|the (\w+ )?team (never|always|doesn'?t|don'?t))\b/i.test(t),
    line: 'This is written as a problem with people.',
    why: 'A system cannot be built to make somebody care. It can be built to make the right thing the easy thing \u2014 but only if the step that lets the mistake through is described.',
    ask: 'Which step in the process lets this happen \u2014 what would have to be in front of them for it to go right?' },

  { id: 'solution',
    /* "We need a dashboard" tells a reviewer nothing about what
       is wrong. The counter-test lets it pass when the problem
       is described too. */
    test: t => /\b(we need|we should|we want|can we (get|have|build)|i want|please (build|create|make)|implement|install|buy|a new (system|tool|app|dashboard|portal|bot)|an? (ai|chatbot|dashboard|app|automation|power ?bi|portal))\b/i.test(t)
            && !/\b(because|so that|today|currently|at the moment|right now|the problem|goes wrong|we lose|we miss|we have to|ends up)\b/i.test(t),
    line: 'This reads as a solution rather than a problem.',
    why: 'Name the solution and the review can only say yes or no to that one thing. Describe what goes wrong and somebody may know a simpler fix, or spot that four teams have the same problem.',
    ask: 'What goes wrong today, if nobody builds anything?' },

  { id: 'unmeasured',
    test: t => /\b(slow|too long|forever|ages|a lot|lots|huge|massive|always|never|constantly|inefficien|waste|tedious|painful|nightmare|difficult|hard)\b/i.test(t)
            && !NUM.test(t),
    line: 'Every word here is a judgement, and none of it is a measurement.',
    why: 'Section 01 says no part of the growth target may be attributed to AI without evidence. Evidence means a number taken BEFORE anything changes \u2014 and the only person who can give it is you, now.',
    ask: 'Put any number on it: minutes, times a week, people, riyals. A rough one is worth more than none.' },

  /* Last, and short. Where a judgement with no number is also brief,
     "put a number on it" is worth more than "write more", so this only
     catches what is too short to say anything at all. */
  { id: 'thin',
    test: t => String(t).trim().split(/\s+/).filter(Boolean).length < 10,
    line: 'There is not much here yet.',
    why: 'Short submissions are the ones closed without a decision, because the reviewer cannot tell what is being asked.',
    ask: 'Two or three sentences is plenty. What happens, and what does it cost when it does?' }
];

function challengeFor(text, alreadyShown) {
  const t = String(text || '');
  return CHALLENGES.find(c => !alreadyShown.includes(c.id) && c.test(t)) || null;
}

/* ============================================================
   5. DEPARTMENTS — the thirteen routing destinations
   ============================================================
   `owns`  explains a routing to the submitter, and is the text
           handed to the model so page and worker cannot drift.
   `ask`   the one thing this department needs that no other does.
   `match` keyword stems for the offline engine. No closing \b,
           on purpose: with one, "invoice" fails to match
           "invoices" and the idea routes nowhere.
   ============================================================ */

const DEPARTMENTS = [
  { name: 'Service', owns: 'field service, installed equipment, customer sites and call-outs',
    ask: 'Which sites, customers or equipment does this affect?',
    match: /\b(service|technician|engineer visit|field|site|depot|call ?out|maintenance|spare|parts?\b|breakdown|repair|installed|warranty|chiller|hvac|trip|van|toolkit)/i },

  { name: 'Manufacturing', owns: 'production lines, assembly, plant output and scheduling',
    ask: 'Which production line or stage is affected?',
    match: /\b(production|manufactur|assembly|plant|factory|shop floor|output|shift|machine|downtime|\bwip\b)/i },

  { name: 'Quality', owns: 'standards, inspection, non-conformance and audits',
    ask: 'Which standard, control point or inspection does this touch?',
    match: /\b(quality|defect|non.?conformance|\bncr\b|inspect|audit|\biso\b|standard|rework|scrap|calibration|tolerance)/i },

  { name: 'Finance', owns: 'invoicing, payment, costing, budgets and closing',
    ask: 'Which financial process and which period does this affect?',
    match: /\b(invoice|payment|costing|budget|finance|accounting|ledger|receivable|payable|margin|month end|cash|reconcil)/i },

  { name: 'Strategy', owns: 'market analysis, planning and corporate initiatives',
    ask: 'Which decision or planning cycle depends on this?',
    match: /\b(strategy|strategic|market|competitor|planning|forecast|growth|expansion|business case|portfolio)/i },

  { name: 'IT', owns: 'systems, access, infrastructure and integrations',
    ask: 'Which system or application is involved, and who administers it today?',
    match: /\b(software|application|access|login|password|server|network|integration|\bsap\b|\berp\b|licen[cs]e|database|it team|helpdesk|interface)/i },

  { name: 'Sales', owns: 'enquiries, tenders, quotations and customer relationships',
    ask: 'Which customers or opportunities are affected, and roughly how many?',
    match: /\b(sales|enquir|inquir|tender|bid\b|quotation|quote|proposal|lead time|sales lead|opportunit|pipeline|customer request|customer enquir|rfq|rfp|win rate|account manager)/i },

  { name: 'HR', owns: 'hiring, employee records, policy and employee services',
    ask: 'Which employee group does this affect?',
    match: /\b(\bhr\b|employee|staff|hiring|recruit|onboard|joiner|leave request|payroll|appraisal|resignation|headcount)/i },

  { name: 'Security', owns: 'site security, access control and incident reporting',
    ask: 'Which site, area or asset does this concern?',
    match: /\b(security|guard|badge|gate pass|cctv|surveillance|incident|intrusion|visitor|access control|patrol)/i },

  { name: 'Training', owns: 'courses, certification and competency',
    ask: 'Which role or competency is this training for?',
    match: /\b(training|course|certif|competenc|skill|workshop|induction|learning|qualification|refresher)/i },

  { name: 'Continuous Improvement', owns: 'process mapping, KPIs and improvement projects',
    ask: 'Has this process been mapped, and what does its KPI say today?',
    match: /\b(improvement|kaizen|lean|six sigma|process map|\bkpi\b|waste|cycle time|bottleneck|standard work|\bvsm\b)/i },

  { name: 'Marketing', owns: 'brand, campaigns and communications',
    ask: 'Which audience or channel does this concern?',
    match: /\b(marketing|brand|campaign|advertis|social media|website|content|communication|exhibition|collateral)/i },

  { name: 'Legal', owns: 'contracts, compliance and obligations',
    ask: 'Which contract type or obligation is involved?',
    match: /\b(legal|contract|clause|liabilit|complian|regulation|agreement|terms|dispute|penalt|warranty claim)/i }
];

const DEPT_NAMES = DEPARTMENTS.map(d => d.name);
const deptNamed = n => DEPARTMENTS.find(d => d.name === n) || null;

function routeOf(text) {
  const scored = DEPARTMENTS
    .map(d => ({ d, hits: (String(text).match(new RegExp(d.match.source, 'gi')) || []).length }))
    .filter(x => x.hits > 0)
    .sort((a, b) => b.hits - a.hits);
  if (!scored.length) return { dept: null, why: '', rival: null };
  return {
    dept: scored[0].d,
    why: 'This is about ' + scored[0].d.owns + ', which ' + scored[0].d.name + ' owns.',
    /* A close second is worth saying out loud. Silent arbitration
       between two plausible owners is how an idea ends up in the
       wrong queue and nobody can see why. */
    /* A genuine rival, not a word that happened to appear. It has to
       stand on at least two hits AND be within a quarter of the
       leader; naming a weak second on one shared word is noise, and
       noise here discredits every routing the page gets right. */
    rival: (scored[1] && scored[1].hits >= 2 && scored[1].hits >= scored[0].hits * 0.75)
      ? scored[1].d.name : null
  };
}

/* ============================================================
   6. levelOf — L1 / L2 / L3
   ============================================================
   Unchanged from the IT request model. Scope and impact, never
   effort. The submitter's own answer about other teams is the
   primary signal, so the reason can quote them back to
   themselves instead of asserting something they cannot check.
   ============================================================ */

const LEVELS = {
  L1: { label: 'L1 · Service request', short: 'Service request',
        blurb: 'An existing service, access or permission. Straight to the queue, no review.', effort: 1 },
  L2: { label: 'L2 · Delivery project', short: 'Delivery project',
        blurb: 'A bounded piece of build work inside one department.', effort: 3 },
  L3: { label: 'L3 · Key project', short: 'Key project',
        blurb: 'Two or more systems, a shared process, or more than one department. Needs a sponsor.', effort: 5 }
};
const LEVEL_NAMES = ['L1', 'L2', 'L3'];

function levelOf(text, ownDept) {
  const t = ' ' + String(text).toLowerCase() + ' ';

  /* The receiving department's own name, and the words that stand in
     for it, are not evidence of a second department. */
  const self = new Set((ownDept || '').toLowerCase().split(/\s+/).filter(Boolean));
  if (ownDept === 'Continuous Improvement') ['improvement', 'continuous'].forEach(w => self.add(w));
  if (ownDept === 'Manufacturing') ['production', 'plant', 'factory'].forEach(w => self.add(w));
  if (ownDept === 'Service') ['service', 'field'].forEach(w => self.add(w));

  const named = (t.match(/\b(procurement|finance|hr|legal|quality|sales|service|engineering|production|warehouse|logistics|security|training|marketing|estimation|receiving|maintenance)\b/g) || [])
    .filter(w => !self.has(w));
  const denied = /\b(only (me|us|mine|ours|my team|our team)|just (me|us|my team|our team)|nobody else|no one else|no other team|within (my|our) team)\b/.test(t);

  if (named.length && !denied) {
    const uniq = [...new Set(named)];
    return { level: 'L3',
      why: 'You named ' + uniq.slice(0, 3).join(', ') + ', so more than one department has to change how it works.' };
  }
  if (/\b(access|permission|approval to|reset|unlock|add (a )?user|existing report|already exists|already have|an account|licen[cs]e)\b/.test(t)
      && !/\b(build|create|new report|new system|automat|integrat)\b/.test(t)) {
    return { level: 'L1', why: 'An existing service or permission, with no build work described.' };
  }
  return { level: 'L2', why: 'Build work inside one department, on information that department already holds.' };
}

/* ============================================================
   7. alignOf — which value dimension this serves
   ============================================================
   Independent reviews of Brightidea, Sideways 6 and Qmarkets all
   say the same thing: strategic alignment coaching VISIBLE TO
   THE SUBMITTER is not a core capability of any of them. It is
   also exactly what §02 asks for. So the portal tells the person
   which part of the strategy their idea serves, in one line,
   at the moment they submit it.

   >>> PROVISIONAL. These four must be replaced with §02's own
   >>> rows once the Council confirms them. The mechanism is the
   >>> point; the labels are placeholders.
   ============================================================ */

const DIMENSIONS = [
  { name: 'Growth', owns: 'winning more work, and winning it faster',
    match: /\b(tender|bid\b|quote|quotation|proposal|enquir|inquir|sales lead|opportunit|sales|win rate|won|lost (the )?(job|bid|order|tender|customer)|market share|revenue|pipeline|rfq|rfp|new business)/i,
    line: 'It touches work we win or lose, which is the side of the target the Council is counting.' },

  { name: 'Cost and productivity', owns: 'the same output with less repeated work',
    match: /\b(time|hours|manual|manually|by hand|re.?type|re.?enter|duplicate|repeat|rework|twice|again|chase|follow up|wait|idle|delay|overtime|efficien|waste|headcount)/i,
    line: 'It removes repeated work, which is the dimension that is easiest to prove and easiest to overstate.' },

  { name: 'Risk and compliance', owns: 'what it costs us when something goes wrong',
    match: /\b(safety|incident|complian|regulat|audit|\biso\b|penalt|liabilit|contract|legal|breach|non.?conformance|\bncr\b|defect|warranty|claim|fine|exposure)/i,
    line: 'It touches an obligation, so the cost of doing nothing is not zero.' },

  { name: 'Customer experience', owns: 'what the customer feels',
    match: /\b(customer|client|complain|response time|sla|late delivery|second visit|call ?out|satisfaction|escalat|reputation|promise)/i,
    line: 'The customer feels this one, which is the hardest value to put a number on and the most expensive to ignore.' }
];

function alignOf(text) {
  const scored = DIMENSIONS
    .map(x => ({ x, hits: (String(text).match(new RegExp(x.match.source, 'gi')) || []).length }))
    .filter(v => v.hits > 0)
    .sort((a, b) => b.hits - a.hits);
  if (!scored.length) {
    return { name: null,
      line: 'No clear link to a strategic dimension yet. That is not a rejection — it means the case has to be made on the department\u2019s own terms.' };
  }
  return { name: scored[0].x.name, line: scored[0].x.line, owns: scored[0].x.owns };
}

/* ============================================================
   8. similarTo — "somebody has been here before"
   ============================================================
   Mohammed Gad's third verb. TF-IDF cosine over the register, in
   the page, with no model and no network — so it keeps working
   when the worker is not configured.

   Two deliberate choices:
     - It surfaces, it does not merge. IdeaScale works the same
       way, and it is right: a merge is a judgement about two
       people's work and belongs to a reviewer, not to a page.
     - It shows the shared terms. A similarity score with no
       reason is something nobody can argue with, which makes it
       useless to the person it is shown to.
   ============================================================ */

const STOPWORDS = new Set(('the and for that this with from have has had are was were our their they them then than when what which who whom why how not but all any can could would should will shall its it is of to in on at by as we us you your i a an be been being do does did done get got make made take takes new one two also some more most other such only very much many about into over under out up down off same each every'
).split(' '));

const SAME = {
  depot: 'office', branch: 'office', desk: 'office',
  component: 'part', spare: 'part', consumable: 'part',
  cleared: 'approved', authorised: 'approved', authorized: 'approved', permitted: 'approved',
  trip: 'visit', journey: 'visit', travel: 'visit', drive: 'visit', driving: 'visit',
  ring: 'call', phone: 'call', telephone: 'call',
  client: 'customer',
  bill: 'invoice',
  stale: 'outdated', outofdate: 'outdated', old: 'outdated',
  wasted: 'wasted', squandered: 'wasted'
};

function terms(s) {
  return (String(s || '').toLowerCase().match(/[a-z][a-z'-]{2,}/g) || [])
    .map(w => w.replace(/['-]/g, ''))
    .filter(w => w.length > 2 && !STOPWORDS.has(w))
    /* Crude stemming. Without it "invoice" and "invoices" are
       different words and two submissions of the same problem
       never meet. */
    .map(w => w.replace(/(ies)$/, 'y').replace(/(sses|shes|ches|xes)$/, m => m.slice(0, -2)).replace(/([^s])s$/, '$1'))
    .map(w => SAME[w] || w);
}

function vectorOf(text, idf) {
  const tf = {};
  const ws = terms(text);
  ws.forEach(w => { tf[w] = (tf[w] || 0) + 1; });
  const v = {};
  let norm = 0;
  Object.keys(tf).forEach(w => {
    const x = (1 + Math.log(tf[w])) * (idf[w] || Math.log(2));
    v[w] = x; norm += x * x;
  });
  norm = Math.sqrt(norm) || 1;
  Object.keys(v).forEach(w => { v[w] /= norm; });
  return v;
}

function buildIdf(docs) {
  const df = {}, N = Math.max(docs.length, 1);
  docs.forEach(d => { [...new Set(terms(d))].forEach(w => { df[w] = (df[w] || 0) + 1; }); });
  const idf = {};
  Object.keys(df).forEach(w => { idf[w] = Math.log(1 + N / df[w]); });
  return idf;
}

/* Measured, not guessed. Scored every pair in the register plus a
   fresh submission of a problem already in it:

     genuinely the same problem   16.8% · 24.4% · 37.0%
     highest unrelated pair        8.9%   (an invoice problem and a
                                           tender problem, on "email")

   0.13 sits in the gap. It catches the lowest true pair and stays
   half again clear of the worst false one. Re-measure it whenever
   the register grows — the gap is a property of these documents,
   not a constant. `similarTo(text, entries, 0)` returns everything
   unfiltered, which is how the numbers above were taken. */
const SIMILAR_AT = 0.13;

function similarTo(text, entries, floor) {
  if (!entries.length) return [];
  const corpus = entries.map(e => textOf(e));
  const idf = buildIdf(corpus.concat([text]));
  const q = vectorOf(text, idf);

  return entries
    .map((e, i) => {
      const v = vectorOf(corpus[i], idf);
      let dot = 0;
      const shared = [];
      Object.keys(q).forEach(w => { if (v[w]) { dot += q[w] * v[w]; shared.push([w, q[w] * v[w]]); } });
      shared.sort((a, b) => b[1] - a[1]);
      return { entry: e, score: dot, shared: shared.slice(0, 6).map(s => s[0]) };
    })
    .filter(r => r.score >= (floor == null ? SIMILAR_AT : floor))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

function textOf(e) {
  return [e.problem, e.answers && Object.values(e.answers).join(' '), e.dept].filter(Boolean).join(' ');
}

/* ============================================================
   9. scoreOf — RICE-shaped, with confidence COMPUTED
   ============================================================
   The literature on ICE and RICE keeps landing on the same
   weakness: the model lives or dies on Confidence, and
   Confidence is the number people invent. Two reviewers score
   the same idea differently and the ranking means nothing.

   So here confidence is not scored by anybody. It is DERIVED
   from what the intake actually captured — did a number get
   given, is the data in a system or in somebody's head — and the
   portal says what would raise it. A reviewer cannot type it in.

   That is also what §01 asks for. A high value on low confidence
   is exactly the attribution the paper refuses to accept, and it
   is visible here before anyone acts on it.
   ============================================================ */

function scoreOf(idea) {
  const all = textOf(idea);
  const t = ' ' + all.toLowerCase() + ' ';
  const filled = readSlots(all);

  const reach = /\b(everyone|everybody|all (staff|sites|teams|departments)|company|whole|hundred|thousand)\b/.test(t) ? 5
              : new RegExp('\\b(department|all of us|we all|every (team|site)|many|dozens|\\d{2,}|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\\b').test(t) ? 4
              : new RegExp('\\b(team|teams|shift|group|several|few|\\d|' + NUM_WORD + ')\\b').test(t) ? 3
              : filled.scale ? 2 : 1;

  const freq = /\b(continuous|constantly|all the time|every time|hourly|several times a day|many times a day)\b/.test(t) ? 5
             : /\b(daily|every day|each day|per day|a day)\b/.test(t) ? 4
             : /\b(weekly|a week|per week|times a week|every week)\b/.test(t) ? 3
             : /\b(monthly|month.?end|a month|per month|quarterly)\b/.test(t) ? 2
             : filled.frequency ? 1 : 1;

  const severity = /\b(safety|injur|penalt|fine|breach|lost (the )?(job|bid|tender|order|customer)|write.?off|sar|riyal|shut ?down|stop(ped)? (the )?line)\b/.test(t) ? 5
                 : /\b(second (visit|trip)|repeat visit|late payment|rework|scrap|escalat|complain|overtime|missed deadline)\b/.test(t) ? 4
                 : /\b(delay|wait|chase|follow up|redo|again|twice|manual)\b/.test(t) ? 3
                 : filled.cost ? 2 : 1;

  const effort = (LEVELS[idea.level] || LEVELS.L2).effort;

  /* Evidence, item by item, so the reviewer sees WHY the
     confidence is what it is and what would move it. */
  const evidence = [
    { got: NUM.test(all), weight: 0.30,
      have: 'A figure was given at intake.', missing: 'No figure anywhere — the baseline is a word, not a number.' },
    { got: filled.cost, weight: 0.20,
      have: 'The cost of it going wrong was described.', missing: 'The cost of it going wrong was never described.' },
    { got: filled.frequency, weight: 0.20,
      have: 'A rate was given, so the annual size can be worked out.', missing: 'No rate, so the annual size cannot be worked out.' },
    { got: /\b(system|sap|erp|crm|excel|spreadsheet|sharepoint|database|portal|mailbox|log|record)\b/.test(t), weight: 0.20,
      have: 'The data sits in a system, so the baseline can be verified later.', missing: 'The data is not in a system, so no one can check the baseline afterwards.' },
    { got: !!String(idea.submitter || '').trim(), weight: 0.10,
      have: 'A named person owns the description.', missing: 'Nobody is named, so there is no one to verify it with.' }
  ];
  const confidence = evidence.reduce((n, e) => n + (e.got ? e.weight : 0), 0);

  const impact = Math.round((freq + severity) / 2);
  const size = reach * impact * confidence;        // how big the problem is
  const raw = size / effort;                       // what to do about it first

  return {
    reach, frequency: freq, severity, impact, effort, confidence,
    size: Math.round(size * 10) / 10,
    value: Math.round(raw * 10) / 10,
    evidence,
    /* Capped by evidence, never by enthusiasm. A reviewer reading
       "provisional" knows not to put it in front of the Council
       as a number. */
    grade: confidence >= 0.7 ? 'Evidenced' : confidence >= 0.45 ? 'Partial' : 'Provisional'
  };
}

/* ============================================================
   10. ownerFor — routing informed by evaluation history
   ============================================================
   The other capability the independent reviews say none of the
   big platforms ship. It needs no model: the register already
   records who decided what, and how long they took.

   Naming a reviewer with a visible track record does two things
   the status field alone cannot. The submitter can see their
   idea went to a person, not a queue. And a reviewer whose
   record is printed next to their name has a reason to answer.
   ============================================================ */

function ownerFor(dept, entries) {
  const seen = {};
  entries.forEach(e => {
    const by = e.decision && e.decision.by;
    if (!by || e.dept !== dept) return;
    const r = seen[by] || (seen[by] = { name: by, handled: 0, progressed: 0, days: [] });
    r.handled++;
    if (['Prioritized', 'In pilot', 'Scaled'].includes(e.status)) r.progressed++;
    if (typeof e.decidedInDays === 'number') r.days.push(e.decidedInDays);
  });
  const ranked = Object.values(seen).sort((a, b) => b.handled - a.handled);
  if (!ranked.length) return null;
  const r = ranked[0];
  const median = r.days.length ? r.days.slice().sort((a, b) => a - b)[Math.floor(r.days.length / 2)] : null;
  return {
    name: r.name, handled: r.handled, progressed: r.progressed, median,
    line: r.name + ' has screened ' + r.handled + ' ' + dept + ' ' + (r.handled === 1 ? 'idea' : 'ideas')
        + (r.progressed ? ', ' + r.progressed + ' of which went forward' : '')
        + (median != null ? ', in a median of ' + median + ' days' : '') + '.'
  };
}

/* ============================================================
   The service promise — chapter three begins here
   ============================================================
   The research on why these programmes die is unanimous and it
   is not about intake. Ideas go in and nothing comes out; the
   top reason people stop submitting is that an earlier idea
   vanished. So the clock starts at submission, it is shown to
   the submitter, and an overdue idea is visible to everyone
   rather than only to the person waiting.
   ============================================================ */

const SLA_DAYS = { L1: 3, L2: 10, L3: 21 };

function dueDate(from, level) {
  const d = new Date(from + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + (SLA_DAYS[level] || 10));
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
}

const STATUSES = ['New', 'With the department', 'Screened', 'Prioritized', 'In pilot', 'Scaled', 'Merged', 'Not proceeding'];
/* A status that ends the clock. Everything else is still owed an answer. */
const CLOSED = ['Scaled', 'Merged', 'Not proceeding'];
/* A status a reviewer may not set without writing the three-part
   note. The research is blunt about this one: the worst outcome
   is not rejection, it is rejection with no explanation. */
const NEEDS_NOTE = ['Not proceeding', 'Merged', 'Prioritized'];

if (typeof window !== 'undefined') {
  window.ENGINE = {
    SLOTS, SLOT_TOTAL, COMPLETE_AT, MAX_TURNS, PROBES_PER_TURN,
    readSlots, completeness, nextProbes,
    CHALLENGES, challengeFor,
    DEPARTMENTS, DEPT_NAMES, deptNamed, routeOf,
    LEVELS, LEVEL_NAMES, levelOf,
    DIMENSIONS, alignOf,
    similarTo, textOf, SIMILAR_AT,
    scoreOf, ownerFor,
    SLA_DAYS, dueDate, daysBetween, STATUSES, CLOSED, NEEDS_NOTE
  };
}
if (typeof module !== 'undefined') module.exports = { readSlots, nextProbes, similarTo, scoreOf, levelOf, routeOf, alignOf, ownerFor, challengeFor, SLOTS, LEVELS, STATUSES, dueDate, daysBetween, CLOSED, NEEDS_NOTE, DEPARTMENTS, DEPT_NAMES, deptNamed, LEVEL_NAMES, COMPLETE_AT, MAX_TURNS, textOf };
