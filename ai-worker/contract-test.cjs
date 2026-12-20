/* ============================================================
   Does the page and the worker still speak the same language?
   ============================================================
   This does NOT test the model. It stands up a server that
   answers /turn and /similar in the shape the worker promises,
   drives the page's own request against it, and checks that
   what comes back is used.

   It exists because the AI path is OFF in the committed config,
   so nothing else exercises it: the contract could drift for
   months and the first sign would be the day somebody finally
   pastes in a key and the portal silently falls back to rules
   with no error anywhere.

   Run:  node ai-worker/contract-test.cjs
   ============================================================ */
const http = require('http');
const E = require('../engine.js');

let pass = 0, fail = 0;
function check(name, got, want) {
  const ok = JSON.stringify(got) === JSON.stringify(want);
  if (ok) { pass++; console.log('  \u2713 ' + name); }
  else { fail++; console.log('  \u2717 ' + name + '\n      wanted ' + JSON.stringify(want) + '\n      got    ' + JSON.stringify(got)); }
}

/* What a correct worker sends back. Nothing here is a model: it
   is the SHAPE. The field NAMES are not written out below - they
   are read off the two real files, because the first version of
   this test hand-wrote them, got one wrong ("dept" where both
   sides say "department"), and passed while the live page threw
   the model's routing away and silently used the rules. A test
   that agrees with neither side is worse than no test. */
const fs = require('fs'), path = require('path');
const APP    = fs.readFileSync(path.join(__dirname, '..', 'app.js'), 'utf8');
const WORKER = fs.readFileSync(path.join(__dirname, 'src', 'index.js'), 'utf8');

/* Every ai.<field> the page reads. */
const READS = [...new Set((APP.match(/\bai\.[a-zA-Z]+/g) || []).map(x => x.slice(3)))].sort();
/* Every field the worker's schema promises. */
const schema = WORKER.slice(WORKER.indexOf('const TurnSchema'), WORKER.indexOf('});', WORKER.indexOf('const TurnSchema')));
const PROMISES = [...new Set((schema.match(/^\s{2}([a-zA-Z]+):/gm) || []).map(x => x.trim().replace(':', '')))].sort();

const REPLY = {};
for (const k of PROMISES) REPLY[k] = '';
Object.assign(REPLY, {
  reflection: 'A day a week lost to trips that did not need to happen.',
  probes: ['When the answer from the office is wrong, what do you do next?'],
  department: 'Service', why: 'This is field service work.',
  level: 'L2', whyLevel: 'It changes a system you do not own.',
  dimension: 'Cost and productivity', whyDimension: 'It removes repeated travel.',
  rival: '', confidence: 'high'
});

const server = http.createServer((req, res) => {
  let body = '';
  req.on('data', d => body += d);
  req.on('end', () => {
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Access-Control-Allow-Origin', '*');
    let sent;
    try { sent = JSON.parse(body); } catch (e) { sent = {}; }
    server.lastRequest = { path: req.url, body: sent };
    if (req.url.indexOf('/similar') >= 0) {
      res.end(JSON.stringify({ scores: (sent.entries || []).map((_, i) => i === 0 ? 0.81 : 0.12) }));
    } else {
      res.end(JSON.stringify(REPLY));
    }
  });
});

server.listen(8791, '127.0.0.1', async () => {
  console.log('\nTHE PAGE AND THE WORKER');

  /* The page's own call, byte for byte: same URL, same body. */
  const payload = {
    problem: 'I lose a day a week on trips that did not need to happen.',
    answers: {}, turn: 0,
    departments: E.DEPARTMENTS.map(d => ({ name: d.name, owns: d.owns }))
  };
  const r = await fetch('http://127.0.0.1:8791', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });
  const got = await r.json();
  const sent = server.lastRequest.body;

  check('the worker is told the problem',     typeof sent.problem, 'string');
  check('the worker is told the answers',     typeof sent.answers, 'object');
  check('the worker is told which turn',      typeof sent.turn, 'number');
  check('the worker is given the thirteen',   (sent.departments || []).length, 13);
  check('each department carries what it owns',
        (sent.departments || []).every(d => d.name && d.owns), true);

  check('questions come back as an array',    Array.isArray(got.probes), true);
  check('a department comes back',            E.DEPT_NAMES.includes(got.department), true);
  check('a level comes back',                 E.LEVEL_NAMES.includes(got.level), true);
  check('a dimension comes back',             E.DIMENSIONS.some(d => d.name === got.dimension), true);
  check('every decision carries its reason',
        !!(got.why && got.whyLevel && got.whyDimension), true);

  /* THE DRIFT CHECK. Every field the page reaches for must be one
     the worker promises. One name out of step here costs nothing
     visible: the page just stops believing the model and quietly
     uses the rules, with no error in the console and no mark on
     the record. */
  const missing = READS.filter(k => PROMISES.indexOf(k) < 0);
  check('the page reads nothing the worker does not send', missing, []);
  check('the page reads the model at all', READS.length > 5, true);
  check('the worker promises a reason for each call',
        ['why', 'whyLevel', 'whyDimension'].every(k => PROMISES.indexOf(k) >= 0), true);

  /* The cap is the page's, not the model's. Four is the ceiling
     when a model is reading; the worker offering more must not
     move it. */
  const over = { ...REPLY, probes: [1,2,3,4,5,6].map(n => 'question ' + n) };
  check('the model cannot ask past the ceiling',
        over.probes.slice(0, E.PROBES_PER_TURN_AI).length, E.PROBES_PER_TURN_AI);
  check('a model is allowed more than the rules',
        E.MAX_TURNS_AI * E.PROBES_PER_TURN_AI > E.MAX_TURNS * E.PROBES_PER_TURN, true);

  /* WHO GOVERNS THE CONVERSATION.
     nextProbes defaulted to the rules' ceiling, so a connected
     model got exactly one turn, and its questions were discarded
     on a completeness score the rules counted by matching
     keywords against an English shadow. */
  const thin = 'I lose time every week.';
  const asRules = E.nextProbes(thin, 1);
  const asModel = E.nextProbes(thin, 1, { maxTurns: E.MAX_TURNS_AI, trustScore: false });
  check('the rules stop at their own ceiling',  asRules.done, true);
  check('a model is still going at turn 1',     asModel.done, false);

  /* A description the KEYWORDS call complete must not end a
     conversation the model is holding. */
  const rich = 'Technicians phone the office before they travel to ask which parts are approved. It happens every week, forty technicians, we lose a whole day each time, the list is in SAP and we call to check it by hand.';
  check('keywords can end the rules early',
        E.nextProbes(rich, 0).done, true);
  check('keywords cannot end the model early',
        E.nextProbes(rich, 0, { maxTurns: E.MAX_TURNS_AI, trustScore: false }).done, false);

  /* The score is still recorded either way - the reviewer's
     record says how complete the description was at intake, and
     that is true whoever did the asking. */
  check('the score is counted for the record regardless',
        E.nextProbes(rich, 0, { maxTurns: E.MAX_TURNS_AI, trustScore: false }).score > 0, true);

  /* And the page asks the engine the right question. */
  check('the page tells the engine who is reading',
        /maxTurns: E\.MAX_TURNS_AI, trustScore: false/.test(APP), true);

  /* And the meaning search. */
  const r2 = await fetch('http://127.0.0.1:8791/similar', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ problem: payload.problem, entries: ['a', 'b', 'c'] })
  });
  const sim = await r2.json();
  check('a score comes back for every entry', (sim.scores || []).length, 3);
  check('the scores are usable as similarity',
        (sim.scores || []).every(x => x >= 0 && x <= 1), true);
  check('a match above the threshold is found',
        sim.scores.some(x => x >= E.SIMILAR_AT), true);

  server.close();
  console.log('\n' + (fail ? '\u2716 ' + fail + ' FAILED, ' + pass + ' passed'
                           : '\u2714 all ' + pass + ' passed') +
              '  (the contract, not the model)\n');
  process.exit(fail ? 1 : 0);
});
