const test=require('node:test'),assert=require('node:assert/strict'),T=require('./trial-domain.js');
test('blank unknowns and copied empty bullets are not rendered',()=>assert.deepEqual(T.cleanDraft({affected:[],evidence:['  '],unknowns:['','  ','API availability unknown']}).unknowns,['API availability unknown']));
const e={live:true,id:'TEST',status:'New',problem:'100 people save 1000 hours daily in SAP',submitter:'Test',draft:{evidence:['Claimed 1000 hours']},date:'2026-12-21'};
test('AI prose and numbers never become verified evidence',()=>assert.deepEqual(T.evidence(e),{documented:false,verified:false,baseline:false,measured:false,validated:false,label:'Employee-reported — not verified'}));
test('sample pilot is excluded from Council results',()=>{const m=T.metrics([e,{pilot:{verdict:'Scaled',evidence:'fictional'}}],'2026-12-21');assert.equal(m.total,1);assert.equal(m.samples,1);assert.equal(m.validated,0);});
test('a source is not an independent verification',()=>{const s=T.evidence({...e,verification:{source:'TEST document'}});assert.equal(s.documented,true);assert.equal(s.verified,false);});
test('a verified source without measurement is not a baseline',()=>{const s=T.evidence({...e,verification:{source:'TEST',verifiedBy:'Test reviewer',verifiedAt:'2026-12-21'}});assert.equal(s.verified,true);assert.equal(s.baseline,false);});
const r={by:'Test Reviewer',status:'Not proceeding',decided:'Stop',why:'No evidence',next:'Check source'};
test('no unexplained rejection',()=>assert.throws(()=>T.review(e,{...r,why:''},'2026-12-21')));
test('review retains original data and appends audit history',()=>{const x=T.review(e,r,'2026-12-21');assert.equal(x.problem,e.problem);assert.equal(x.notes[0].text,'Stop — No evidence Next: Check source');assert.equal(x.reviews.length,1);assert.equal(e.status,'New');});
test('assignment requires owner and date',()=>assert.throws(()=>T.review(e,{...r,status:'With the department'},'2026-12-21')));
test('pilot requires baseline and target',()=>assert.throws(()=>T.review(e,{...r,status:'In pilot',owner:'Test',due:'2026-12-25'},'2026-12-21')));
test('scaling requires measured reviewed value',()=>assert.throws(()=>T.review(e,{...r,status:'Scaled'},'2026-12-21')));
test('a reply does not stop a later promised review clock',()=>assert.equal(T.metrics([{...e,due:'2026-12-20',decision:{at:'2026-12-19'}}],'2026-12-21').overdue,1));
test('missing date does not become overdue',()=>assert.equal(T.metrics([e],'2026-12-21').overdue,0));

/* ============================================================
   ONE DOOR, NO CODE
   ============================================================
   Whoever opens the link talks to the model. The split into a
   free public door and a gated trial door existed only to keep a
   shared code off the public link; the code is gone, so a second
   door would just serve the weaker rules flow to people who came
   for the real thing.

   These checks guard what is left: no code screen anywhere, no
   host served a dead notice, and no key or token in the files.
   ============================================================ */
const fs = require('node:fs');
function endpointFor(hostname) {
  const sandbox = { window: { location: { hostname, origin: 'https://' + hostname } } };
  new Function('window', fs.readFileSync(__dirname + '/config.js', 'utf8'))(sandbox.window);
  return sandbox.window.DEMO_CONFIG.aiEndpoint;
}
test('every visitor reaches the model', () => {
  for (const h of ['ghalamansour.github.io', 'localhost', '127.0.0.1']) {
    assert.equal(endpointFor(h), 'https://jca-ideation-live.ghalamansour.workers.dev', h);
  }
});
test('a deployment of the worker talks to itself', () => {
  for (const h of ['jca-ideation-live', 'audit-jca-ideation-live']) {
    const host = h + '.ghalamansour.workers.dev';
    assert.equal(endpointFor(host), 'https://' + host);
  }
});
test('nobody is asked for a code', () => {
  const chat = fs.readFileSync(__dirname + '/live-chat.js', 'utf8');
  assert.ok(!/live-access-code|X-Demo-Token|tokenKey/.test(chat), 'no code screen, no token header');
  assert.ok(!/not connected yet/.test(chat), 'no host may be served a dead notice');
});
test('no key and no token are written into the repository', () => {
  for (const f of ['config.js', 'live-chat.js']) {
    const text = fs.readFileSync(__dirname + '/' + f, 'utf8');
    assert.ok(!/sk-ant|ANTHROPIC_API_KEY|DEMO_ACCESS_TOKEN/.test(text), f);
  }
});
test('every linked asset carries the same version', () => {
  const page = fs.readFileSync(__dirname + '/index.html', 'utf8');
  const links = [...page.matchAll(/(?:src|href)="([^"?:]+\.(?:js|css))(\?v=(\d+))?"/g)];
  assert.ok(links.length >= 9, 'expected the page to link at least nine local assets');
  const versions = new Set(links.map(m => m[3]));
  assert.equal(versions.size, 1,
    'assets left on different versions: ' +
    links.filter(m => m[3] !== links[0][3]).map(m => m[1] + '@' + m[3]).join(', '));
  assert.ok(links.every(m => m[2]), 'an unversioned asset will be served from cache');
});

/* ============================================================
   TWO LANGUAGES, ONE LINE BETWEEN THEM
   ============================================================
   The conversation is in the employee's language. The record -
   the draft and the reviewer's assessment - is in English,
   because English is the company's working language and the
   register is read across departments. The interface is always
   English. A prompt that says "the draft is written in the
   employee's language" puts Arabic into the register, which is
   exactly what this guards.
   ============================================================ */
test('the record is English and the conversation is not', () => {
  const prompt = fs.readFileSync(__dirname + '/ai-worker/src/conversation.mjs', 'utf8');
  assert.ok(/draft is written in ENGLISH, always/.test(prompt), 'the draft must be English');
  assert.ok(!/draft is written in the employee's language/.test(prompt),
            'the old rule put Arabic in the register');
  assert.ok(/conversation is in the employee's language/.test(prompt),
            'the conversation must follow the employee');
  assert.ok(/reasons are written in English/.test(prompt),
            'reviewer metadata must be English too');
});
/* No language notice anywhere. English is what the record is in;
   a line explaining that to an Arabic speaker and to nobody else
   treats him as the exception. He cannot put Arabic into the
   record by hand either, and that is the thing worth guarding:
   the draft has no editable fields, so a correction goes back
   through the conversation and the model rewrites it in English. */
test('no language notice is shown to anybody', () => {
  const chat = fs.readFileSync(__dirname + '/live-chat.js', 'utf8');
  assert.ok(!/live-record-note|recordNote/.test(chat), 'no language notice');
});
test('the draft has no editable fields', () => {
  const chat = fs.readFileSync(__dirname + '/live-chat.js', 'utf8');
  const from = chat.indexOf('function draftHTML');
  const draft = chat.slice(from, chat.indexOf('\n  }', from));
  assert.ok(!/contenteditable|<input|<textarea/.test(draft),
    'an editable draft field would let Arabic into the English record');
});

/* The measuring tools must not ask for the code that was removed.
   They are how a prompt change is checked against real behaviour,
   so a stale header turns the next measurement into a 401 and
   whoever runs it concludes the model is broken. */
test('nothing still sends the removed trial code', () => {
  for (const f of ['ai-worker/live-eval.mjs', 'ai-worker/followup-eval.mjs',
                   'ai-worker/live-test.mjs', 'ai-worker/src/live.js',
                   'live-chat.js', 'config.js']) {
    const text = fs.readFileSync(__dirname + '/' + f, 'utf8');
    assert.ok(!/X-Demo-Token|DEMO_ACCESS_TOKEN|IDEATION_TRIAL_TOKEN/.test(text), f);
  }
});

/* Consent must be asked in the page. A native confirm() cannot be
   styled or translated, blocks the tab, and is auto-dismissed by
   anything that suppresses dialogs - which is what happened while
   testing: the browser answered Cancel and the search silently did
   nothing. Consent that can vanish is not consent. */
/* Strip the comments first. The first version of this check read
   the file as text and failed on the word confirm( inside the very
   comment explaining why confirm() was removed. A test that reads
   source has to read the CODE, not the prose around it. */
const codeOf = file => fs.readFileSync(__dirname + '/' + file, 'utf8')
  .replace(/\/\*[\s\S]*?\*\//g, '')
  .replace(/^\s*\/\/.*$/gm, '');
test('consent for the related search is asked in the page', () => {
  const chat = codeOf('live-chat.js');
  const from = chat.indexOf('async function searchRelated');
  assert.ok(from >= 0, 'searchRelated must exist');
  const fn = chat.slice(from, from + 1200);
  assert.ok(!/confirm\(/.test(fn), 'no native dialog in the search path');
  assert.ok(/searchConsent/.test(fn), 'consent is state the page can render');
});
test('a saved record is not labelled as the reader-s draft', () => {
  const chat = fs.readFileSync(__dirname + '/live-chat.js', 'utf8');
  assert.ok(/draftHTML\(e\.draft, /.test(chat),
    'the reviewer-s record must pass its own label, not inherit YOUR PROPOSAL - DRAFT');
});

/* The model's silence on a candidate is its verdict. The prompt
   tells it to exclude unrelated records, so an id it leaves out
   has been judged and rejected - carrying it through as a
   "possible duplicate" sends a reviewer to read a record the
   model already cleared, and made the panel say 3 when it had
   found 2. Raw scores survive only when the whole judgment call
   failed, and are labelled unjudged. */
test('an unjudged candidate is dropped, not shown as a duplicate', () => {
  const chat = codeOf('live-chat.js');
  const from = chat.indexOf('async function judge');
  assert.ok(from >= 0, 'judge must exist');
  const fn = chat.slice(from, from + 1400);
  assert.ok(/return v \? \{ \.\.\.n, relation: v\.relation, reason: v\.reason \} : null/.test(fn),
    'a candidate with no verdict must be dropped');
  assert.ok(/relation: null/.test(chat.slice(from, from + 1800)),
    'a failed judgment still keeps the scores, labelled unjudged');
});
test('duplicate detection compares meaning, not shared words', () => {
  const worker = fs.readFileSync(__dirname + '/ai-worker/src/live.js', 'utf8');
  assert.ok(/bge-m3/.test(worker), 'the multilingual embedding model');
  const chat = codeOf('live-chat.js');
  assert.ok(!/similarTo\(/.test(chat), 'no word-overlap search in the live path');
  assert.ok(/\/similar/.test(chat) && /\/related/.test(chat), 'search then judge');
});

/* record.problem is the English DRAFT, which is the model's reading
   of what somebody said. Two people with the same problem can be
   drafted into different framings, and then the search compares two
   interpretations rather than two accounts. The employee's own words
   go in with it. Measured against the deployed worker: the true
   match rose from 0.834 to 0.863 and the two distractors fell to
   0.573 and 0.451. */
test('the search compares the draft and his own words', () => {
  const chat = codeOf('live-chat.js');
  assert.ok(/const compareText = e =>/.test(chat), 'one place decides what is compared');
  const from = chat.indexOf('const compareText');
  const fn = chat.slice(from, from + 400);
  assert.ok(/e\.problem/.test(fn), 'the English draft');
  assert.ok(/role === 'user'/.test(fn), "and the employee's own messages");
  assert.ok(!/query: record\.problem/.test(chat), 'nothing still sends the draft alone');
});
