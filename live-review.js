/* Human review for locally saved trial records. Not an authorization system. */
(function(){
  const oldEntry=renderEntry;
  const field=(id,label,value='',type='text')=>`<label class="field"><span>${esc(label)}</span><input id="${id}" type="${type}" value="${esc(value||'')}"></label>`;
  const choice=(id,label,values,value)=>`<label class="field"><span>${esc(label)}</span><select id="${id}">${values.map(v=>`<option ${v===value?'selected':''}>${esc(v)}</option>`).join('')}</select></label>`;
  const store=entry=>{const next=register.map(e=>e.id===entry.id?entry:e);localStorage.setItem(STORE,JSON.stringify(next));register=next;};
  const val=id=>$(id).value.trim();
  renderEntry=function(){
    const e=register.find(x=>x.id===selected);oldEntry();if(!e?.live)return;
    const v=e.verification||{},p=e.pilot||{};
    $('form').insertAdjacentHTML('beforeend',`<section class="notice"><b>Evidence status: ${esc(TRIAL.evidence(e).label)}</b><p>A clear proposal is not verified evidence. The reviewer records sources and checks separately.</p></section>
      <details><summary>Draft revision history (${(e.draftVersions||[]).length})</summary>${(e.draftVersions||[]).map(x=>`<p>${esc(x.at)} · ${esc(x.draft.title)}</p><pre style="white-space:pre-wrap" dir="auto">${esc(JSON.stringify(x.draft,null,2))}</pre>`).join('')}</details>
      <fieldset class="reviewer"><legend>Trial reviewer decision</legend><p>Stored in this browser only. Names are not authenticated identities.</p>
      ${choice('rv-status','Status',TRIAL.statuses,e.status)}${choice('rv-dept','Business review team',['For review',...E.DEPT_NAMES],e.dept)}
      ${field('rv-owner','Assigned owner',e.owner?.name)}${field('rv-due','Next review date',e.due,'date')}
      ${field('rv-by','Reviewer name')}${field('rv-what','Decision / response')}${field('rv-why','Reason')}${field('rv-next','Next step')}
      ${choice('rv-related','Merge target (only for Merged)',['',...register.filter(x=>x.id!==e.id).map(x=>x.id)],e.relation||'')}
      <button id="rv-save">Save review</button></fieldset>
      <details><summary>Record evidence and pilot results</summary><p>These are reviewer-entered claims. The prototype cannot independently authenticate sources or reviewers.</p>
      ${field('ev-source','Document / source reference',v.source)}${field('ev-baseline','Measured baseline',v.baseline)}${field('ev-unit','Baseline unit',v.unit)}${field('ev-period','Measurement period',v.period)}
      ${field('ev-by','Source checked by',v.verifiedBy)}${field('ev-date','Date checked',v.verifiedAt,'date')}
      ${field('pi-baseline','Pilot starting baseline',p.baseline)}${field('pi-target','Pilot target (not measured savings)',p.target)}
      ${field('pi-result','Measured pilot result',p.result)}${field('pi-source','Result source reference',p.resultSource)}${field('pi-by','Result reviewed by',p.reviewedBy)}${field('pi-date','Result review date',p.reviewedAt,'date')}
      ${field('pi-value','Value conclusion and caveats',p.valueConclusion)}${field('pi-confirm','Value confirmed by',p.valueConfirmedBy)}
      <button id="ev-save">Save evidence record</button></details>
      <details><summary>Review history (${(e.reviews||[]).length})</summary>${(e.reviews||[]).map(x=>`<p>${esc(x.at)} · ${esc(x.by)} · ${esc(x.from)} → ${esc(x.to)}<br>${esc(x.decided)}<br>${esc(x.why)}<br>Next: ${esc(x.next)}</p>`).join('')}</details>`);
    $('rv-save').onclick=()=>{try{const input={status:val('rv-status'),dept:val('rv-dept'),owner:val('rv-owner'),due:val('rv-due'),by:val('rv-by'),decided:val('rv-what'),why:val('rv-why'),next:val('rv-next'),relatedId:val('rv-related')};store(TRIAL.review(e,input,today()));render();}catch(err){fail(err.message);}};
    $('ev-save').onclick=()=>{try{
      const verification={source:val('ev-source'),baseline:val('ev-baseline'),unit:val('ev-unit'),period:val('ev-period'),verifiedBy:val('ev-by'),verifiedAt:val('ev-date')};
      const pilot={...p,baseline:val('pi-baseline'),target:val('pi-target'),result:val('pi-result'),resultSource:val('pi-source'),reviewedBy:val('pi-by'),reviewedAt:val('pi-date'),valueConclusion:val('pi-value'),valueConfirmedBy:val('pi-confirm')};
      if((verification.verifiedBy||verification.verifiedAt)&&(!verification.source||!verification.verifiedBy||!verification.verifiedAt))throw Error('A source, reviewer and check date are required together.');
      if((pilot.reviewedBy||pilot.reviewedAt)&&(!pilot.result||!pilot.resultSource||!pilot.reviewedBy||!pilot.reviewedAt))throw Error('A result, source, reviewer and date are required together.');
      store({...e,verification,pilot,evidenceHistory:[...(e.evidenceHistory||[]),{at:new Date().toISOString(),verification,pilot}]});render();
    }catch(err){fail(err.message);}};
  };
  renderRegister=function(){
    $('rid').textContent='TRIAL REGISTER';$('rtitle').textContent=register.length+' ideas';$('status').textContent='Browser storage';$('steps').innerHTML='';$('role').textContent='REVIEW';$('heading').textContent='Ideas and next steps';
    const rows=register.filter(e=>(!filterDept||e.dept===filterDept)&&(!filterStatus||e.status===filterStatus));
    $('form').innerHTML=`<p>Live trial submissions and illustrative samples are labelled separately. No automated score is evidence of value.</p>${choice('fd','Team',['',...new Set(register.map(e=>e.dept))],filterDept)}${choice('fs','Status',['',...TRIAL.statuses],filterStatus)}<div class="reglist">${rows.map(e=>`<button class="regrow" data-open="${esc(e.id)}"><span class="regtop"><b>${esc(e.id)}</b> ${statusTag(e.status)} <span class="tag">${e.live?'Trial submission':'Illustrative sample'}</span></span><span class="regbody" dir="auto">${esc(e.draft?.title||e.problem.slice(0,150))}</span><small>${esc(e.dept)} · ${esc(e.level||'Scope not confirmed')} · ${esc(e.live?TRIAL.evidence(e).label:'Example data — not company results')}</small>${e.owner?`<small>Owner: ${esc(e.owner.name)}${e.due?' · Review: '+esc(e.due):''}</small>`:''}</button>`).join('')}</div>`;
    $('fd').onchange=()=>{filterDept=val('fd');render();};$('fs').onchange=()=>{filterStatus=val('fs');render();};
    document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>{selected=b.dataset.open;view='entry';render();});
  };
  renderBoard=function(){
    const m=TRIAL.metrics(register,today());$('rid').textContent='COUNCIL · TRIAL';$('rtitle').textContent='From proposals to demonstrated value';$('status').textContent='Not production results';$('steps').innerHTML='';$('role').textContent='EVIDENCE';$('heading').textContent='What has actually been checked';
    const labels={total:'Trial submissions',documented:'Sources recorded',verified:'Evidence reviewed',baseline:'Baselines reviewed',measured:'Pilot results reviewed',validated:'Value validated by reviewer',inPilot:'In pilot',overdue:'Assigned reviews overdue'};
    $('form').innerHTML=`<p>${m.samples} illustrative samples are excluded from these metrics. All records are local to this browser. Reviewer identities and supporting documents are not independently authenticated.</p><div class="endorsements wide">${Object.entries(labels).map(([key,label])=>`<div class="end"><small>${label}</small><b>${m[key]}</b></div>`).join('')}</div><p>Employee descriptions and AI drafts do not increase evidence or value counts. Each later stage needs a source and a recorded human review.</p>`;
    act('Open register',()=>{view='register';render();});
  };
  const oldClock=clockFor;
  clockFor=function(e){if(!e.live)return oldClock(e);if(['Scaled','Merged','Not proceeding'].includes(e.status))return {done:true,label:e.status,cls:'muted'};if(!e.due)return {done:false,left:null,label:e.decision?'Review recorded · no date assigned':'Awaiting reviewer assignment',cls:'muted'};const left=E.daysBetween(today(),e.due);return {done:false,left,label:left<0?'Review overdue':left===0?'Review due today':'Review by '+e.due,cls:left<0?'late':'muted'};};
  render();
})();
