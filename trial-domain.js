/* Trial governance: human-recorded evidence, never inferred from prose. */
(function(root){
  const cleanList = xs => Array.isArray(xs) ? xs.filter(x=>typeof x==='string').map(x=>x.trim()).filter(Boolean) : [];
  function cleanDraft(d){return {...d,affected:cleanList(d.affected),evidence:cleanList(d.evidence),unknowns:cleanList(d.unknowns)};}
  const statuses=['New','With the department','Needs information','Screened','Prioritized','In pilot','Scaled','Merged','Not proceeding'];
  function evidence(e){
    const v=e.verification||{}, p=e.pilot||{};
    const documented=!!(v.source&&v.source.trim());
    const verified=!!(documented&&v.verifiedBy&&v.verifiedAt);
    const baseline=!!(verified&&v.baseline&&v.unit&&v.period);
    const measured=!!(baseline&&p.result&&p.resultSource&&p.reviewedBy&&p.reviewedAt);
    const validated=!!(measured&&p.valueConclusion&&p.valueConfirmedBy);
    return {documented,verified,baseline,measured,validated,label:validated?'Value validated by reviewer':measured?'Pilot result reviewed':baseline?'Baseline reviewed':verified?'Evidence reviewed':documented?'Source recorded — not verified':'Employee-reported — not verified'};
  }
  /* WHAT A DECISION NEEDS, READ OFF THE GATES THEMSELVES.

     review() below is the only authority on what a status requires.
     The form used to hand-write its own idea of that and show all
     nine fields for every decision, including a merge target
     labelled "(only for Merged)" - a field admitting in its own
     label that it should not be there.

     needs() returns the same requirements the gates enforce, so a
     form built from it cannot ask for a field the decision does not
     need, and cannot omit one it does. Change a gate and the form
     changes with it. */
  function needs(status){
    /* Reads the same status names as statuses[] above. A name that
       is not in that list reaches review() and is refused there. */
    return {
      always: ['by','decided','why','next'],
      owner:  ['With the department','Needs information','In pilot'].includes(status),
      due:    ['With the department','Needs information','In pilot'].includes(status),
      pilot:  status==='In pilot',
      evidence: status==='Scaled',
      related: status==='Merged'
    };
  }
  function review(e,input,date){
    const r=Object.fromEntries(Object.entries(input).map(([k,v])=>[k,typeof v==='string'?v.trim():v]));
    if(!r.by||!r.decided||!r.why||!r.next)throw Error('Enter your name, decision, reason and next step.');
    if(!statuses.includes(r.status))throw Error('Choose a valid status.');
    if(r.due&&(!/^\d{4}-\d{2}-\d{2}$/.test(r.due)||r.due<date))throw Error('Choose today or a future review date.');
    if(['With the department','Needs information','In pilot'].includes(r.status)&&(!r.owner||!r.due))throw Error('Assign an owner and review date for this next step.');
    if(r.status==='In pilot'&&(!e.pilot?.baseline||!e.pilot?.target))throw Error('Record a pilot baseline and target before starting the pilot.');
    if(r.status==='Scaled'&&!evidence(e).validated)throw Error('Record and review the pilot result and value conclusion before scaling.');
    if(r.status==='Merged'&&!r.relatedId)throw Error('Choose the existing idea to link before merging.');
    const entry={at:date,by:r.by,from:e.status,to:r.status,decided:r.decided,why:r.why,next:r.next};
    return {...e,status:r.status,dept:r.dept||e.dept,owner:r.owner?{name:r.owner}:e.owner,due:r.due||null,
      decision:{by:r.by,at:date,decided:r.decided,why:r.why,next:r.next},relation:r.relatedId||e.relation,
      reviews:[...(e.reviews||[]),entry],notes:[{at:date,text:r.decided+' — '+r.why+' Next: '+r.next},...(e.notes||[])],
      history:[...(e.history||[]),date+' — '+r.by+': '+e.status+' → '+r.status+'. '+r.why]};
  }
  function metrics(entries,date){
    const rows=entries.filter(e=>e.live), facts=rows.map(evidence);
    return {total:rows.length,samples:entries.length-rows.length,documented:facts.filter(x=>x.documented).length,
      verified:facts.filter(x=>x.verified).length,baseline:facts.filter(x=>x.baseline).length,
      measured:facts.filter(x=>x.measured).length,validated:facts.filter(x=>x.validated).length,
      inPilot:rows.filter(e=>e.status==='In pilot').length,
      overdue:rows.filter(e=>e.due&&e.due<date&&!['Scaled','Merged','Not proceeding'].includes(e.status)).length};
  }
  const api={cleanList,cleanDraft,statuses,evidence,needs,review,metrics};
  if(typeof module!=='undefined')module.exports=api;root.TRIAL=api;
})(typeof window!=='undefined'?window:globalThis);
