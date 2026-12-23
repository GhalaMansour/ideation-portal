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
/* This used to guard an in-page consent panel in front of a "Find
   related ideas" button. Both are gone. Permission was being asked
   for the button while the same search ran automatically at save
   without asking - which is not a consent model, it is an
   inconsistency.

   What replaced it: the check runs by itself once there is a draft,
   and what gets sent is stated in the note at the foot of the form,
   where it can be read BEFORE typing rather than in a dialog after.
   So the thing to guard is that the disclosure is up front and that
   no dialog stands in the search path. */
test('what is sent is stated before typing, and no dialog asks later', () => {
  const chat = codeOf('live-chat.js');
  const from = chat.indexOf('async function searchRelated');
  assert.ok(from >= 0, 'searchRelated must exist');
  assert.ok(!/confirm\(/.test(chat.slice(from, from + 1200)), 'no native dialog in the search path');
  assert.ok(!/searchConsent|live-consent/.test(chat), 'the consent panel and its state are gone');
  assert.ok(/id="live-related"/.test(chat) === false, 'and so is the button');

  const note = chat.slice(chat.indexOf('live-trial-note'), chat.indexOf('live-trial-note') + 900);
  assert.ok(/Cloudflare/.test(note) && /Claude/.test(note), 'the note names where the text goes');
  assert.ok(/register entries/.test(note), 'and that other records are sent too');
  assert.ok(/fictional/i.test(note), 'and asks for fictional examples');
});
test('the search starts itself, and only once', () => {
  const chat = codeOf('live-chat.js');
  assert.ok(/if\(registrable&&!state\.saved&&state\.searchState==='idle'\)searchRelated\(\)/.test(chat),
    'it starts from paint, once there is a registrable draft');
  const from = chat.indexOf('async function searchRelated');
  assert.ok(/state\.searchState!=='idle'\)return/.test(chat.slice(from, from + 300)),
    'and guards against re-entry, or every repaint would call the model again');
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

/* Measured: pressing Prepare my draft on a policy question, and on
   an attempt to override the instructions, returned HTTP 502
   model_unavailable - so the page said "I couldn't get a response,
   please try again" when the model had in fact answered and said
   why it would not draft. A refusal is an answer. */
test('a refusal is carried through, not reported as a model failure', () => {
  const conv = fs.readFileSync(__dirname + '/ai-worker/src/conversation.mjs', 'utf8');
  assert.ok(/out\.draftDeclined = true/.test(conv),
    'a decline the employee asked for is flagged, not thrown');
  assert.ok(/if \(input\.followups >= MAX_FOLLOWUPS\) throw new Error\('finalization_failed'\)/.test(conv),
    'and the throw survives only for the ceiling, which guards the spend');
});
/* And a draft with neither a situation nor a proposal is not a
   record. Structural, not a list of subjects: thin is a reviewer's
   judgment, empty is not a proposal yet. */
test('nothing without a situation and a proposal can be saved', () => {
  const chat = codeOf('live-chat.js');
  assert.ok(/const registrable = !!\(state\.draft && \(state\.draft\.situation\|\|''\)\.trim\(\) && \(state\.draft\.proposal\|\|''\)\.trim\(\)\)/.test(chat),
    'one test decides it');
  const from = chat.indexOf('const review = state.draft');
  assert.ok(/registrable[\s\S]{0,200}live-save/.test(chat.slice(from, from + 700)),
    'the save control is behind it');
  assert.ok(/if\(registrable&&!state\.saved&&state\.searchState==='idle'\)searchRelated\(\)/.test(chat),
    'and so is the duplicate search, which would otherwise pay for nothing');
});

/* THE REVIEWER'S SIDE.
   Measured on the live page before this: one record was 4081px tall,
   the decision block 998px, and nine fields appeared for every
   decision including a merge target whose own label read "(only for
   Merged)". There were no checkboxes at all, so twenty records meant
   twenty openings. */
test('what a decision needs is read off the gates, not restated', () => {
  const dom = fs.readFileSync(__dirname + '/trial-domain.js', 'utf8');
  assert.ok(/function needs\(status\)/.test(dom), 'needs() exists beside review()');
  assert.ok(/const api=\{[^}]*\bneeds\b/.test(dom), 'and is exported');
  global.window = {};
  delete require.cache[require.resolve('./trial-domain.js')];
  require('./trial-domain.js');
  const T = global.window.TRIAL;
  /* every name needs() answers for must be a real status */
  for (const s of T.statuses) assert.ok(T.needs(s), s);
  assert.equal(T.needs('Screened').owner, false, 'a screening needs no owner');
  assert.equal(T.needs('With the department').owner, true, 'an assignment does');
  assert.equal(T.needs('Merged').related, true, 'a merge needs its target');
  assert.equal(T.needs('In pilot').pilot, true, 'a pilot needs its baseline');
});
test('the bulk default is a real status', () => {
  const rev = codeOf('live-review.js');
  const m = rev.match(/choice\('bulk-status'[^)]*TRIAL\.statuses,'([^']+)'\)/);
  assert.ok(m, 'the bulk status control exists');
  global.window = {};
  delete require.cache[require.resolve('./trial-domain.js')];
  require('./trial-domain.js');
  assert.ok(global.window.TRIAL.statuses.includes(m[1]),
    `"${m[1]}" must be one of the real statuses, or every record refuses`);
});
test('bulk goes through the same gates, and names what refused', () => {
  const rev = codeOf('live-review.js');
  const from = rev.indexOf("$('bulk-apply').onclick");
  assert.ok(from > 0, 'bulk apply exists');
  const fn = rev.slice(from, from + 1200);
  assert.ok(/TRIAL\.review\(/.test(fn), 'each record goes through review(), not around it');
  assert.ok(/catch\(err\)\{ refused\.push/.test(fn), 'a refusal is captured, not swallowed');
  assert.ok(/picked=new Set\(refused\.map/.test(fn), 'refused records stay selected');
  assert.ok(!/force|skipGate|bypass/i.test(fn), 'and nothing bypasses the gates');
});

/* The previous commit claimed this layout and shipped only a
   version stamp: the heredoc that appended the CSS was inside a
   command that did not run, and the claim went into the message
   anyway. A check is cheaper than remembering. */
test('the decision form is laid out in columns, not one per line', () => {
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  assert.ok(/\.bulkform, fieldset\.reviewer \{ display:grid/.test(css), 'the grid exists');
  assert.ok(/@media \(min-width:1000px\)/.test(css), 'and widens on a laptop');
  assert.ok(/grid-column:span 2/.test(css), 'the sentences get the width, not the pickers');
});

test('the register filters sit on one line, not three', () => {
  const rev = codeOf('live-review.js');
  assert.ok(/<div class="filters">\$\{choice\('fd'/.test(rev), 'the three pickers are wrapped');
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  assert.ok(/\.filters \{ display:grid/.test(css), 'and laid out in a grid');
});

/* THE WORKSPACE AND ITS MOTION. */
test('the proposal sits beside the conversation, not below it', () => {
  const chat = codeOf('live-chat.js');
  assert.ok(/const talk = /.test(chat) && /const doc  = /.test(chat), 'the two columns are separated');
  assert.ok(/state\.draft\s*\?\s*`<div class="ws">/.test(chat), 'two columns once a draft exists');
  assert.ok(/ws ws-one/.test(chat), 'and one column before that');
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  assert.ok(/@media \(min-width:1040px\)[\s\S]{0,200}grid-template-columns:minmax/.test(css),
    'the split is a laptop-width decision, so a phone stays one column');
});
test('a change in the draft is shown against the previous version', () => {
  const chat = codeOf('live-chat.js');
  assert.ok(/function changedKeys\(d\)/.test(chat), 'the comparison exists');
  assert.ok(/state\.versions\[state\.versions\.length-2\]/.test(chat),
    'compared against the previous draft, not guessed');
  assert.ok(/if \(!prev\) return new Set\(\)/.test(chat), 'and the first draft marks nothing');
});
/* Motion is decoration here. Someone who has asked their system to
   stop moving things must lose nothing but the movement. */
test('reduced motion is honoured, and loses no meaning', () => {
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  const i = css.indexOf('@media (prefers-reduced-motion:reduce)');
  assert.ok(i > 0, 'the query exists');
  const block = css.slice(i, i + 600);
  assert.ok(/animation:none/.test(block), 'animations stop');
  assert.ok(/\.is-changed \{ border-inline-start-color/.test(block),
    'but the changed section keeps its mark, which carries meaning');
});

/* The opening writes nothing for the employee. The whole value of
   this register is that the words are his; prefilled sentences
   would come back as thirty submissions that all start the same
   way. A start sets a placeholder and takes the cursor there. */
test('the quick starts prompt, they do not prefill', () => {
  const chat = codeOf('live-chat.js');
  const i = chat.indexOf('const STARTS');
  assert.ok(i > 0, 'the starts exist');
  const wire = chat.slice(chat.indexOf("document.querySelectorAll('.start')"), chat.indexOf("document.querySelectorAll('.start')") + 420);
  assert.ok(/t\.placeholder=b\.dataset\.hint/.test(wire), 'a start sets the placeholder');
  assert.ok(!/t\.value\s*=/.test(wire), 'and never writes into the box');
  assert.ok(/t\.focus\(\)/.test(wire), 'and puts the cursor there');
});

/* clip only applies to an absolutely positioned box. A rule that
   forced every composer child to position:relative un-hid the
   screen-reader label, printing "Message your idea partner" on the
   page for everyone. */
test('nothing un-hides the screen-reader-only text', () => {
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  const bad = css.match(/^[^{\n]*\.live-compose > \*[^:{][^{]*\{[^}]*position:relative/m);
  assert.ok(!bad, 'a blanket child rule must exclude .sr-only');
  assert.ok(/\.live-compose > \*:not\(\.sr-only\) \{ position:relative/.test(css),
    'the exclusion is explicit');
  assert.ok(/\.sr-only\{position:absolute/.test(css), 'and sr-only stays absolute');
});

/* 21st.dev's design check returned 0 errors, 0 warnings and 18
   suggestions, 17 of which said the same thing: colours written as
   values drift, and a second theme is impossible while they do.
   The blocks added for the workspace, the opening and the reviewer
   now reference tokens, and a dark theme overrides the tokens
   rather than restating the rules. */
test('the new interface uses tokens, not colour values', () => {
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  const mine = css.slice(css.indexOf('THE WORKSPACE'));
  const literals = mine.match(/#[0-9a-fA-F]{3,6}\b|rgba?\(/g) || [];
  assert.equal(literals.length, 0,
    'no colour values in the new blocks, found: ' + literals.join(', '));
  assert.ok(/:root\{[\s\S]*--accent:/.test(css), 'the palette is declared once');
  /* The dark theme lives in style.css, where this project's design
     system is declared. Overriding it anywhere else would mean a
     second set of names for the same colours. */
  assert.ok(!/^\s*--(ink|line|line-strong):/m.test(css),
    'and this sheet must not redeclare names the design system already owns');
});
/* Dark was attempted twice and measured twice - 11 then 10 of 21
   text elements below WCAG contrast - and is not shipped, because
   --navy and --ink each serve as both a background and a text
   colour and cannot be flipped until those roles are split. This
   check keeps a half-working theme from reappearing by accident. */
test('no dark theme ships until the token roles are split', () => {
  const base = fs.readFileSync(__dirname + '/style.css', 'utf8');
  if (!/prefers-color-scheme\s*:\s*dark/.test(base)) return;
  assert.ok(/--surface-navy/.test(base) && /--text-navy/.test(base),
    'a dark theme needs the surface and text roles separated first');
});

/* Contrast was measured on the live page, and the two values that
   failed were corrected here. Keeping the measured values in a
   check means a later palette edit that reintroduces a washed-out
   greeting or a too-light gradient end fails before it ships. */
test('the text colours that were measured too light stay corrected', () => {
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  assert.ok(!/--ink-4:\s*#7b8ca0/.test(css), 'the greeting was 3.44:1 against white');
  assert.ok(!/--accent-far:\s*#2aa0a6/.test(css), "the gradient's teal end was 2.9:1");
  assert.ok(!/#748594/.test(css), 'the language and trial notes were 3.8:1');
});

/* The palette is Johnson Controls', sampled from the logo on their
   own site, not chosen to look like it. The arc's teal and green
   end measures 2.88 and below against white, so those stops must
   never reach text; the heading gradient stops at #0098e8 (3.15),
   the last one that clears large-text contrast. */
test('the accent palette is the brand arc, cut where it stays readable', () => {
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  const decl = n => (css.match(new RegExp('--' + n + ':\\s*([^;]+);')) || [])[1];
  assert.equal(decl('accent-ink'), '#1028a8', 'the wordmark blue');
  assert.equal(decl('accent'),     '#0870d0', 'the arc, where it is still 5:1 on white');
  assert.equal(decl('accent-far'), '#0098e8', 'the last stop over 3:1');
  const grad = (css.match(/linear-gradient\(100deg[^;]+;/) || [''])[0];
  assert.ok(grad, 'the heading gradient is declared');
  assert.ok(!/#(00a8b8|30c898|50d058|70e000)/i.test(grad),
    'the arc below 3:1 is for shapes, never for text');
});

/* --navy was #1e3a5f, which was not Johnson Controls' blue. It is
   now the wordmark blue taken from their logo. The substitution is
   only safe because one value serves both roles here: --navy is
   text in 17 rules and a background in 8, and #1028a8 measures
   11.1:1 against white either way round. */
test('the app blue is the brand blue', () => {
  const base = fs.readFileSync(__dirname + '/style.css', 'utf8');
  const decl = n => (base.match(new RegExp('--' + n + ':\\s*([^;]+);')) || [])[1];
  assert.equal(decl('navy'), '#1028a8', 'the wordmark blue');
  /* only in declarations: the old value is named in a comment on
     purpose, so that the next person reading knows what changed */
  const code = base.replace(/\/\*[\s\S]*?\*\//g, '');
  assert.ok(!/#1e3a5f/.test(code), 'and the invented navy is gone from the rules');
});

/* One nav button stood 55px against its neighbours' 48 and sat
   out of the row, because the register count reused .tag - a chip
   sized for the register list, 32px tall inside a 25px line box.
   The rule that makes it a counter must stay, or the row breaks
   again the moment anybody restyles chips. */
test('the nav count cannot outgrow the words beside it', () => {
  const base = fs.readFileSync(__dirname + '/style.css', 'utf8');
  const rule = (base.match(/\.tools button > \.tag\{[^}]*\}/) || [''])[0];
  assert.ok(rule, 'the nav count is styled as a badge, not left as a chip');
  assert.ok(/height:\s*1\.45rem/.test(rule), 'and its height is capped');
  assert.ok(/line-height:\s*1\b/.test(rule), 'with no extra leading to push the button taller');
});

/* The four destinations were a row of pills floating between the
   header and the card, mixed with a disclosure toggle and a link
   to another page - six items, three kinds, one costume. They are
   in the header bar now, and the two that are not navigation are
   quiet text. */
test('the destinations are in the header, and only the destinations', () => {
  const html = fs.readFileSync(__dirname + '/index.html', 'utf8');
  const head = (html.match(/<header>[\s\S]*?<\/header>/) || [''])[0];
  assert.ok(head, 'there is a header');
  for (const id of ['navsubmit', 'navmine', 'navregister', 'navboard'])
    assert.ok(head.includes(id), id + ' is in the header');
  assert.ok(!head.includes('blueprint'), 'the disclosure toggle is not a destination');
  assert.ok(!head.includes('walkthrough.html'), 'nor is another page');
  assert.ok(!/class="tools"/.test(html), 'and the floating pill row is gone');
  /* Nor a replacement row for it. live-chat.js hides #blueprint on
     the live flow, so a row kept above the card for that button
     showed one orphan link under the header on every visit. The
     toggle sits against its table; the link is in the footer. */
  assert.ok(!/class="pagelinks"/.test(html), 'and no row took its place');
  const foot = (html.match(/<footer[\s\S]*?<\/footer>/) || [''])[0];
  assert.ok(/walkthrough\.html/.test(foot), 'the walkthrough link is page-level text');
  const i = html.indexOf('id="blueprint"'), j = html.indexOf('id="matrix"');
  assert.ok(i > 0 && j > i && j - i < 700, 'the toggle sits against the table it opens');
});
test('closing the explanation returns to the control that opened it', () => {
  const js = fs.readFileSync(__dirname + '/app.js', 'utf8');
  const fn = (js.match(/\$\('blueprint'\)\.onclick[\s\S]{0,900}?\};/) || [''])[0];
  assert.ok(/\$\('blueprint'\)\)\.scrollIntoView/.test(fn),
    'not at navsubmit, which now lives in the header bar');
});

/* The user guide. Its figures are screenshots of the running
   product, so the checks that matter are that every figure it
   references actually exists, that every rail link lands on a
   section, and that the two things most easily got wrong in a
   guide - the statuses and the evidence rungs - match what the
   code enforces rather than what somebody remembered. */
const DOC = () => fs.readFileSync(__dirname + '/docs/index.html', 'utf8');

test('every figure in the guide is a file that exists', () => {
  const srcs = [...DOC().matchAll(/<img src="(img\/[^"]+)"/g)].map(m => m[1]);
  assert.ok(srcs.length >= 8, 'the guide shows the product, it does not only describe it');
  for (const src of srcs)
    assert.ok(fs.existsSync(__dirname + '/docs/' + src), 'missing figure: ' + src);
});
test('every figure carries alt text and a caption', () => {
  const figs = [...DOC().matchAll(/<figure>[\s\S]*?<\/figure>/g)].map(m => m[0]);
  for (const f of figs) {
    const alt = (f.match(/alt="([^"]*)"/) || [, ''])[1];
    assert.ok(alt.length > 20, 'a figure needs alt text that says what is in it');
    assert.ok(/<figcaption>/.test(f), 'and a caption');
  }
});
test('every contents link lands on a section that exists', () => {
  const html = DOC();
  const rail = (html.match(/class="doc-rail"[\s\S]*?<\/nav>/) || [''])[0];
  const hrefs = (rail.match(/href="#([^"]+)"/g) || []).map(h => h.slice(7, -1));
  assert.ok(hrefs.length >= 12, 'the guide covers both audiences and the reference');
  for (const id of hrefs)
    assert.ok(html.includes('id="' + id + '"'), 'contents points at a missing section: ' + id);
});
test('the guide names the statuses the code actually enforces', () => {
  const html = DOC();
  for (const st of TRIAL.statuses)
    assert.ok(html.includes('<b>' + st + '</b>'), 'the guide omits the status: ' + st);
});
test('the guide states what leaves the browser', () => {
  const html = DOC();
  assert.ok(/Cloudflare/.test(html) && /Claude/.test(html), 'it names where messages go');
  assert.ok(/fictional/i.test(html), 'and it repeats the trial warning');
  assert.ok(/not an approved process/.test(html), 'and that this is not an approved process');
});

/* ============================================================
   ONE FINISH LINE ON THE SCREEN
   ============================================================
   Send and Save proposal appear together from the moment a
   draft exists, one per column. They were both .primary - same
   fill, same pill, same corner - so the submitter had no way to
   tell which one ended the task. Nothing in either line of code
   was wrong; the fault only existed between them, which is why
   it survived until somebody looked at the running page.

   So the test is about the pair, not either button: at most one
   filled call to action in the submitter's view, and the one
   that keeps it is the one that writes the record.
   ============================================================ */
test('only the button that ends the task is a filled primary', () => {
  const chat = codeOf('live-chat.js');
  const ids = [...chat.matchAll(/<button id="(live-send|live-save)"[^>]*>/g)];
  assert.equal(ids.length, 2, 'the submitter still has a send and a save');
  for (const [tag, id] of ids) {
    const filled = /class="[^"]*\bprimary\b/.test(tag);
    if (id === 'live-save') assert.ok(filled, 'saving is the finish line and stays filled');
    else assert.ok(!filled, 'send must not wear the same fill as save: ' + tag);
  }
});
test('the send button says its name even with no words in it', () => {
  const chat = codeOf('live-chat.js');
  const tag = (chat.match(/<button id="live-send"[^>]*>/) || [''])[0];
  assert.ok(/aria-label=/.test(tag), 'an icon-only button needs an accessible name');
  assert.ok(/Sending/.test(tag), 'and it should report the wait, not go silent');
  const body = (chat.match(/<button id="live-send"[\s\S]{0,400}?<\/button>/) || [''])[0];
  assert.ok(/<svg/.test(body), 'the label is a mark now, not the word Send');
  assert.ok(!/↗/.test(body), 'up-right is the external-link glyph; this opens nothing');
});
test('the send button is a different shape, not a paler pill', () => {
  const css = fs.readFileSync(__dirname + '/live-chat.css', 'utf8');
  const rule = (css.match(/\.live-compose-actions \.send\{[^}]*\}/) || [''])[0];
  assert.ok(/border-radius:var\(--r-pill\)/.test(rule), 'round, so the eye separates it from the pill');
  assert.ok(/(width:44px)/.test(rule) && /height:44px/.test(rule), 'and still a 44px target');
  assert.ok(!/#[0-9a-f]{3,6}/i.test(rule), 'colours come from the tokens: ' + rule);
  /* The ring is the only thing drawing the circle, so it has to
     clear the 3:1 WCAG asks of a non-text control. Measured on
     the live page, the accent at .75 over white is 3.22:1; the
     .25 it started at was 1.43:1 and drew nothing. */
  assert.ok(/border:1\.5px solid var\(--accent-ring\)/.test(rule),
    'the outline uses the ring token, not a value that cannot be seen');
  const alpha = +(css.match(/--accent-ring:rgba\(8,112,208,(\.[0-9]+)\)/) || [,0])[1];
  assert.ok(alpha >= 0.75, 'the ring was measured at .75 for 3.22:1; it cannot be faded back');
});
