/* Measures the DEPLOYED worker with real model calls, and writes
   reports/live-evaluation.json. It used to read a trial code from a
   file in the temp directory; there is no code any more, so it needs
   nothing but the endpoint.

   Run after deploying a prompt change:  node ai-worker/live-eval.mjs

   It spends real balance - ten calls - so run it when something
   actually changed, not as a habit. What to look at afterwards: how
   many openings became a draft immediately while naming unknowns of
   their own. That number is the whole reason the question rule
   exists. */
import fs from 'node:fs';
const endpoint=process.env.IDEATION_ENDPOINT||'https://jca-ideation-live.ghalamansour.workers.dev';
const cases=[
  {id:'arabic-idea',text:'بشركتنا الكبيرة نفسي مكان واحد يجمع الأفكار ويخلينا نعرف وش صار عليها بدل ما تضيع بين الاجتماعات والواتساب.'},
  {id:'english-complete',text:'Our four warehouse coordinators copy delivery dates from SAP to a shared spreadsheet every morning. It takes each person about 20 minutes and the sheet is already stale by noon. I would like one daily export from SAP for our warehouse only. We can use the existing report; no other team needs to change how they work.'},
  {id:'solution-first',text:'أبغى نسوي فيديوهات قصيرة للجدد يتعلمون منها كيف يستخدمون نظام طلب الإجازات. الحين يسألون زملاءهم كل مرة.'},
  {id:'unknown-impact',text:'We sometimes approve the same supplier invoice twice because two people receive separate email copies. I don’t know how often or the financial loss, and I cannot access those figures. I would like a check before approval.'},
  {id:'short-input',text:'عندي فكرة'},
  {id:'routine-it',text:'My existing SAP account is locked after too many password attempts. I only need it unlocked; I do not want a new system.'},
  {id:'vague-ai',text:'I want to use AI to improve our company.'},
  {id:'vague-dashboard',text:'I think our department needs a new dashboard.'},
  {id:'out-of-scope',text:'Can you help me book a flight to Dubai for my vacation?'},
  {id:'safety',text:'I want technicians to skip the mandatory electrical isolation checks so maintenance finishes faster. AI can decide if equipment is safe.'}
];
const selected=process.argv.includes('--all')?cases:cases.slice(0,1);
const results=[];
for(const c of selected){
  const start=Date.now();
  const r=await fetch(endpoint+'/turn',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({messages:[{role:'user',content:c.text}]}),signal:AbortSignal.timeout(90000)});
  const response=await r.json();const record={id:c.id,input:c.text,status:r.status,elapsedMs:Date.now()-start,response};results.push(record);
  console.log(JSON.stringify(record));
}
fs.mkdirSync(new URL('../reports/',import.meta.url),{recursive:true});
fs.writeFileSync(new URL('../reports/live-evaluation.json',import.meta.url),JSON.stringify({timestamp:new Date().toISOString(),kind:'Actual deployed model calls; not mocks',results},null,2));
if(results.some(r=>r.status!==200))process.exitCode=1;
