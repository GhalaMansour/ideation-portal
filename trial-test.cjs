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
   WHICH FRONT DOOR
   ============================================================
   Two doors that must not behave alike. The public link is free
   and codeless so it can be handed to anybody; the worker's own
   URL is the paid trial and asks for a code. If the public link
   ever points at the worker, every visitor meets a code screen
   where a working demo used to be - and if the gate were removed
   instead, every visitor could spend a personal balance.
   ============================================================ */
const fs = require('node:fs');
function endpointFor(hostname) {
  const sandbox = { window: { location: { hostname, origin: 'https://' + hostname } } };
  new Function('window', fs.readFileSync(__dirname + '/config.js', 'utf8'))(sandbox.window);
  return sandbox.window.DEMO_CONFIG.aiEndpoint;
}
test('the public site stays free and codeless', () => {
  assert.equal(endpointFor('ghalamansour.github.io'), '');
});
test('every deployment of the worker talks to itself', () => {
  assert.equal(endpointFor('jca-ideation-live.ghalamansour.workers.dev'),
               'https://jca-ideation-live.ghalamansour.workers.dev');
  assert.equal(endpointFor('audit-jca-ideation-live.ghalamansour.workers.dev'),
               'https://audit-jca-ideation-live.ghalamansour.workers.dev');
});
test('a lookalike host cannot reach the paid endpoint', () => {
  for (const h of ['notworkers.dev', 'workers.dev.evil.com', 'localhost', '127.0.0.1']) {
    assert.equal(endpointFor(h), '', h + ' must not be paid');
  }
});
test('no endpoint and no key are written into the repository', () => {
  const config = fs.readFileSync(__dirname + '/config.js', 'utf8');
  assert.ok(!/sk-ant|ANTHROPIC_API_KEY/.test(config), 'no key material in config');
  assert.ok(!/aiEndpoint: *['"]http/.test(config), 'no endpoint hardcoded for every host');
});
test('with no endpoint the conversation UI installs nothing', () => {
  const chat = fs.readFileSync(__dirname + '/live-chat.js', 'utf8');
  assert.ok(/if \(!endpoint\) return;/.test(chat),
            'live-chat must stand down so app.js keeps the public flow');
  assert.ok(!/not connected yet/.test(chat),
            'the public link must never show a "not connected" notice');
});
