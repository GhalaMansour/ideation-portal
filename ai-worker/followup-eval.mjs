import fs from 'node:fs';
const base=process.env.IDEATION_ENDPOINT,token=process.env.IDEATION_TRIAL_TOKEN;
if(!base||!token)throw Error('Endpoint and trial code must be provided through the environment.');
const results=[];
async function post(path,body){const start=Date.now();const r=await fetch(base+path,{method:'POST',headers:{'Content-Type':'application/json','X-Demo-Token':token},body:JSON.stringify(body),signal:AbortSignal.timeout(80000)});const out=await r.json();if(!r.ok)throw Error(path+' returned '+r.status);return {status:r.status,ms:Date.now()-start,out};}
let messages=[];
for(const text of [
 'Fictional test: Operations downloads inventory, sales and service SAP reports, combines them in Excel and emails managers. This takes two hours each morning. We want a four-week automation pilot in Operations. IT owns integrations. Cost and API availability are unknown. Measure time saved, accuracy and on-time delivery. Please draft it.',
 'Correction: the pilot should be two weeks, not four. Only inventory reports are in scope. We have not measured any savings yet. Please update the draft.',
 'اكتب النسخة الأخيرة بالعربي، وخلي تكلفة التنفيذ وتوفر واجهات ساب ضمن الأمور غير المعروفة. لا تضيف مميزات جديدة.'
]){messages.push({role:'user',content:text});const r=await post('/turn',{messages,mode:'draft'});messages.push({role:'assistant',content:r.out.message});results.push({id:'refinement-'+results.length,input:text,...r});}
const candidates=[
 {id:'IDEA-0001',text:'Technicians call the office before site visits to check approved spare parts. Outdated information leads to repeat visits. They want current approved parts information before visiting.'},
 {id:'LOCAL-TEST',text:'A recently saved fictional idea: confirm approved parts availability with the office before technicians travel to customer sites to avoid repeat visits.'},
 {id:'UNRELATED',text:'HR wants new starters to watch short leave-system training videos.'}
];
for(const query of ['Before visiting customers technicians call the office about approved spare parts, but wrong information causes repeat visits.','الفني يتصل بالمكتب قبل زيارة العميل عشان يعرف قطع الغيار المسموحة، والمعلومة القديمة تسبب زيارة ثانية.'])results.push({id:'related',input:query,...await post('/related',{fictionalTrial:true,query,candidates})});
const checks={
 correctionRemovesFourWeeks:!(/four.week|4.week/i.test(JSON.stringify(results[1].out.draft))),
 correctionKeepsTwoWeeks:/two.week|2.week/i.test(JSON.stringify(results[1].out.draft)),
 finalArabic:/[\u0621-\u064a]/.test(results[2].out.draft.title),
 relatedSeed:results[3].out.matches.some(x=>x.id==='IDEA-0001'),
 relatedLocal:results[3].out.matches.some(x=>x.id==='LOCAL-TEST'),
 noUnrelated:results.slice(3).every(r=>!r.out.matches.some(x=>x.id==='UNRELATED')),
 noInventedIDs:results.slice(3).every(r=>r.out.matches.every(x=>candidates.some(c=>c.id===x.id)))
};
fs.writeFileSync(new URL('../reports/followup-evaluation.json',import.meta.url),JSON.stringify({timestamp:new Date().toISOString(),endpoint:base,checks,results},null,2));
console.log(JSON.stringify({checks,results:results.map(r=>({id:r.id,status:r.status,ms:r.ms,reply:r.out.message,matches:r.out.matches}))},null,2));
if(Object.values(checks).some(x=>!x))process.exitCode=1;
