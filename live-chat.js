/* Real conversation UI. No keyword fallback or simulated model responses. */
(function () {
  'use strict';
  const endpoint = window.DEMO_CONFIG?.aiEndpoint?.replace(/\/+$/,'') || '';
  /* With no endpoint there is no conversation to hold, so this file
     installs nothing and app.js keeps its own submission flow. The
     public link is served with an empty endpoint on purpose: it runs
     on the built-in rules, free, with no trial code and no spend. If
     this took over regardless it would replace a working demo with a
     notice saying the assistant is not connected - the one thing a
     link you hand to somebody must never do. */
  if (!endpoint) return;
  const tokenKey = 'ideation-trial-access';
  let token = ''; try { token=sessionStorage.getItem(tokenKey)||''; } catch {}
  let state;
  const fresh = () => ({messages:[],draft:null,assessment:null,meta:null,text:'',busy:false,error:'',retryMode:null,saved:null,name:'',similar:[],versions:[],searchState:'idle'});
  state=fresh();
  const ar = () => /[\u0621-\u064a]/.test(state.messages.filter(m=>m.role==='user').at(-1)?.content||state.text);
  const say = (en,arabic) => ar()?arabic:en;
  const html = text => esc(text).replace(/\n/g,'<br>');
  const bubble = (role,text) => `<div class="live-message ${role}"><span class="live-speaker">${role==='user'?'You':'Idea partner'}</span><div dir="auto">${html(text)}</div></div>`;
  const list = items => TRIAL.cleanList(items).length?`<ul>${TRIAL.cleanList(items).map(x=>`<li>${html(x)}</li>`).join('')}</ul>`:'';
  function draftHTML(d) {
    d=TRIAL.cleanDraft(d);
    return `<section class="live-draft" aria-label="Proposal draft"><div class="live-draft-label">YOUR PROPOSAL · DRAFT</div><h3 dir="auto">${html(d.title)}</h3>
      ${[['Current situation',d.situation],['The idea',d.proposal],['Desired outcome',d.outcome]].filter(([,v])=>v).map(([label,v])=>`<div class="live-draft-section"><h4>${label}</h4><p dir="auto">${html(v)}</p></div>`).join('')}
      ${d.affected.length?`<div class="live-draft-section"><h4>People affected</h4><div dir="auto">${list(d.affected)}</div></div>`:''}
      ${d.evidence.length?`<div class="live-draft-section"><h4>Current-state observations you reported</h4><div dir="auto">${list(d.evidence)}</div></div>`:''}
      ${d.unknowns.length?`<details open><summary>Still to clarify (${d.unknowns.length})</summary><div dir="auto">${list(d.unknowns)}</div></details>`:''}
      <p class="live-route">Suggested team: <strong>${esc(state.assessment?.department==='UNCLEAR'?'For review':state.assessment?.department||'For review')}</strong></p></section>`;
  }
  async function call(mode) {
    if(state.busy)return;
    state.busy=true; state.error=''; state.retryMode=mode; paint();
    const messages=state.messages.map(m=>({role:m.role,content:m.content}));
    // Explicit draft request is a user action, not fabricated employee evidence.
    if(messages.at(-1)?.role!=='user')messages.push({role:'user',content:say('Please prepare the draft from what I have shared.','جهّز المسودة من المعلومات اللي قلتها.')});
    try {
      const r=await fetch(endpoint+'/turn',{method:'POST',headers:{'Content-Type':'application/json','X-Demo-Token':token},signal:AbortSignal.timeout(80000),body:JSON.stringify({messages,mode})});
      if(r.status===401){token='';try{sessionStorage.removeItem(tokenKey);}catch{}throw Error('access');}
      if(!r.ok)throw Error('unavailable');
      const result=await r.json();
      if(!['ask','draft'].includes(result.action)||!result.draft||!result.assessment||!result.meta?.model||typeof result.message!=='string')throw Error('invalid_response');
      state.meta=result.meta;state.assessment=result.assessment;
      let text=result.message;
      if(result.action==='ask'){
        state.draft=null;
      }else {state.draft=TRIAL.cleanDraft(result.draft);state.versions.push({at:new Date().toISOString(),draft:state.draft,assessment:result.assessment,requestId:result.meta.requestId});}
      state.messages.push({role:'assistant',content:text||say('Here is a draft for you to review.','هذه مسودة تقدر تراجعها.')});
      state.retryMode=null;
    }catch{
      state.error=say('I couldn’t get a response. Your message is still here. Please try again.','ما قدرت أجيب الرد الآن. كلامك محفوظ هنا؛ جرّب مرة ثانية.');
    }finally{state.busy=false;paint();}
  }
  function sendMessage() {
    const box=document.querySelector('#live-input');const text=(box?.value||state.text).trim();
    if(!text||state.busy)return;
    if(text.length>6000){state.error='Please keep each message under 6,000 characters.';paint();return;}
    state.messages.push({role:'user',content:text});state.text='';state.draft=null;state.similar=[];state.searchState='idle';
    call('conversation');
  }
  async function searchRelated(){
    if(!state.draft||state.busy)return;
    if(!confirm('Trial data only: confirm this idea and the browser register contain fictional examples. Search sends their text to Cloudflare, then up to 3 candidate ideas to Claude for comparison.'))return;
    state.searchState='loading';state.busy=true;paint();
    try{
      const candidates=register.slice(0,96).map(e=>({id:e.id,text:e.problem}));
      const r=await fetch(endpoint+'/related',{method:'POST',headers:{'Content-Type':'application/json','X-Demo-Token':token},signal:AbortSignal.timeout(80000),body:JSON.stringify({fictionalTrial:true,query:[state.draft.situation,state.draft.proposal].join('\n'),candidates})});
      if(!r.ok)throw Error('search');const out=await r.json();if(!Array.isArray(out.matches))throw Error('search');
      state.similar=out.matches.filter(x=>candidates.some(c=>c.id===x.id));state.searchState='done';
    }catch{state.searchState='error';}finally{state.busy=false;paint();}
  }
  function saveProposal(){
    if(!state.draft||state.busy)return;
    state.name=document.querySelector('#live-name')?.value.trim()||state.name;
    if(!state.name){state.error='Add your name and team before saving.';paint();return;}
    const a=state.assessment,d=state.draft;
    const record={id:nextId(),date:today(),submitter:state.name,dept:a.department==='UNCLEAR'?'For review':a.department,level:a.level==='UNCLEAR'?'':a.level,
      problem:[d.title,d.situation,d.proposal,d.outcome].filter(Boolean).join('\n\n'),answers:{},conversation:state.messages.map(m=>({...m})),draft:d,assessment:a,
      model:state.meta?.model,requestId:state.meta?.requestId,engine:'ai',live:true,turns:state.messages.filter(m=>m.role==='user').length,conceded:[],concerns:[],
      why:a.reason,whyLevel:a.levelReason,align:a.dimension==='UNCLEAR'?null:{name:a.dimension,line:a.dimensionReason},owner:null,similar:state.similar,relation:null,draftVersions:state.versions,
      status:'New',due:null,decision:null,pilot:null,notes:[],history:[today()+' — Saved in this browser for trial review. No team notification sent.']};
    const next=[record,...register];
    try{localStorage.setItem(STORE,JSON.stringify(next));}catch{state.error='This browser could not save the proposal. Copy your draft before closing this page.';paint();return;}
    register=next;whoAmI=state.name;state.saved=record.id;state.error='';paint();
  }
  function paint(){ if(view==='submit')render(); }
  renderSubmit=function(){
    document.querySelector('.workspace').classList.add('live-workspace');
    const intro=document.querySelector('.intro');if(intro)intro.hidden=true;
    const scaffold=`<div class="live-top"><div><span class="live-kicker">IDEATION</span><h2>A better way starts here.</h2></div><button id="live-new" class="quiet" type="button">New conversation</button></div>`;
    if(!token){
      $('form').innerHTML=scaffold+`<div class="live-access"><h3>Welcome to the private trial</h3><p>Enter your trial code to start a conversation.</p><label for="live-access-code">Trial code</label><input id="live-access-code" type="password" autocomplete="off"><button id="live-unlock" class="primary">Continue</button><p>This trial saves proposals in your browser. Use fictional examples.</p></div>`;
      $('live-unlock').onclick=()=>{token=$('live-access-code').value.trim();if(!token)return;try{sessionStorage.setItem(tokenKey,token);}catch{}paint();};bindNew();return;
    }
    const welcome=state.messages.length?'':`<div class="live-welcome"><span class="live-avatar" aria-hidden="true">✦</span><h3>What would you like to improve?</h3><p>A problem you’ve noticed. An idea you’d like to explore.<br>Tell me where you’d like to start.</p></div>`;
    const thread=state.messages.map(m=>bubble(m.role,m.content)).join('');
    const pending=state.busy?`<div class="live-pending" role="status">${say('Thinking about your idea…','أراجع فكرتك…')}</div>`:'';
    const error=state.error?`<div class="live-error" role="alert" dir="auto">${html(state.error)}${state.retryMode?'<button id="live-retry">Try again</button>':''}</div>`:'';
    const draft=state.draft?draftHTML(state.draft):'';
    const related=state.draft&&!state.saved?`<section class="live-related"><button id="live-related" ${state.busy?'disabled':''}>${state.searchState==='loading'?'Looking for related ideas…':'Find related ideas'}</button>${state.searchState==='error'?'<p>Search is unavailable. You can still save and try again later.</p>':''}${state.searchState==='done'&&!state.similar.length?'<p>No closely related ideas found in this browser’s register.</p>':''}${state.similar.map(x=>`<div class="notice"><b>${esc(x.id)} · ${x.relation==='same_problem'?'Potentially the same problem':'Related opportunity'}</b><p dir="auto">${html(x.reason)}</p></div>`).join('')}${state.similar.length?'<p>Tell me what is different in your case. Your idea will not be rejected or merged automatically.</p>':''}</section>`:'';
    const saved=state.saved?`<div class="live-saved" role="status"><h3>Saved · ${esc(state.saved)}</h3><p>Your proposal is saved in this browser for the trial. It has not been sent to a team.</p><button id="live-open-record">Open proposal</button></div>`:'';
    const composer=state.saved?'':`<div class="live-compose"><label class="sr-only" for="live-input">Message your idea partner</label><textarea id="live-input" dir="auto" rows="3" maxlength="6000" ${state.busy?'disabled':''} placeholder="${state.draft?'Add a correction or something you want to change…':'Tell me about your idea or what happens today…'}">${esc(state.text)}</textarea><div class="live-compose-actions"><span>English or العربية</span><button id="live-send" class="primary" ${state.busy?'disabled':''}>Send <span aria-hidden="true">↗</span></button></div></div>`;
    const review=state.draft&&!state.saved?`<div class="live-review"><label for="live-name">Your name and team</label><input id="live-name" value="${esc(state.name)}" autocomplete="name"><button id="live-save" class="primary">Save proposal</button></div>`:'';
    $('form').innerHTML=scaffold+`<div class="live-thread" role="log" aria-label="Conversation">${welcome}${thread}</div>`+pending+error+draft+related+saved+composer+review+
      (!state.draft&&state.messages.length&&!state.busy&&!state.saved?'<button id="live-draft" class="quiet">Prepare my draft</button>':'')+
      '<p class="live-trial-note">Private trial · Saved on this device · No team notification is sent</p>';
    bindNew();
    const input=$('live-input');if(input){input.oninput=()=>{state.text=input.value;input.style.height='auto';input.style.height=Math.min(input.scrollHeight,210)+'px';};input.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();sendMessage();}};}
    if($('live-send'))$('live-send').onclick=sendMessage;
    if($('live-retry'))$('live-retry').onclick=()=>call(state.retryMode);
    if($('live-draft'))$('live-draft').onclick=()=>call('draft');
    if($('live-name'))$('live-name').oninput=e=>{state.name=e.target.value;};
    if($('live-save'))$('live-save').onclick=saveProposal;
    if($('live-related'))$('live-related').onclick=searchRelated;
    if($('live-open-record'))$('live-open-record').onclick=()=>{selected=state.saved;view='entry';render();};
  };
  function bindNew(){if($('live-new'))$('live-new').onclick=()=>{if(state.busy)return;if(state.messages.length&&!state.saved&&!confirm('Start a new conversation? Your unsaved draft will be cleared.'))return;state=fresh();paint();};}
  // Reviewer navigation is a demo view, not an authorization boundary.
  const originalEntry=renderEntry;
  renderEntry=function(){const e=register.find(x=>x.id===selected);if(!e?.live)return originalEntry();
    $('rid').textContent=e.id+' · '+e.submitter;$('rtitle').textContent=e.draft.title;$('status').textContent=e.status;$('steps').innerHTML='';$('role').textContent='PROPOSAL REVIEW';$('heading').textContent='Facts, open questions and next steps';
    const previousAssessment=state.assessment;state.assessment=e.assessment;
    $('form').innerHTML=draftHTML(e.draft)+`<div class="notice"><b>Suggested ownership · requires confirmation</b><p>${esc(e.dept)} · ${esc(e.level||'Scope needs review')}</p><p dir="auto">${html(e.why)}</p><p>Model: ${esc(e.model)}. Employee statements have not been independently verified.</p></div><details><summary>Original conversation</summary>${e.conversation.map(m=>bubble(m.role,m.content)).join('')}</details>`;
    state.assessment=previousAssessment;
    act('Back to register',()=>{view='register';render();});
  };
  const originalClock=clockFor;
  clockFor=function(e){return e.live&&!e.due&&!e.decision?{done:false,left:null,label:'Awaiting reviewer assignment',cls:'muted'}:originalClock(e);};
  const originalRender=render;
  render=function(){document.querySelector('.workspace').classList.toggle('live-workspace',view==='submit');const intro=document.querySelector('.intro');if(intro)intro.hidden=view==='submit';originalRender();};
  $('blueprint').hidden=true;$('matrix').hidden=true;
  document.querySelectorAll('.tour,.navlink,.cases,[data-t="proto"]').forEach(el=>el.hidden=true);
  render();
})();
