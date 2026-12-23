/* Real conversation UI. No keyword fallback or simulated model
   responses, and no code at the door: whoever opens the link talks
   to the model. */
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
  let state;
  const fresh = () => ({messages:[],draft:null,assessment:null,meta:null,text:'',busy:false,error:'',retryMode:null,saved:null,name:'',similar:[],versions:[],searchState:'idle',stale:false});
  state=fresh();
  const ar = () => /[\u0621-\u064a]/.test(state.messages.filter(m=>m.role==='user').at(-1)?.content||state.text);
  const say = (en,arabic) => ar()?arabic:en;
  const html = text => esc(text).replace(/\n/g,'<br>');
  const bubble = (role,text) => `<div class="live-message ${role}"><span class="live-speaker">${role==='user'?'You':'Idea partner'}</span><div dir="auto">${html(text)}</div></div>`;
  const list = items => TRIAL.cleanList(items).length?`<ul>${TRIAL.cleanList(items).map(x=>`<li>${html(x)}</li>`).join('')}</ul>`:'';
  /* `label` because a reviewer opening a saved record was shown
     "YOUR PROPOSAL · DRAFT". It is not theirs and it is not a draft
     once it has an id - the reviewer's screen reused the submitter's
     renderer and inherited its heading. */
  /* A saved record is not a draft and is not the reader's. */
  const statusOf = e => (e && e.status) || 'Submitted';
  /* WHAT CHANGED, SINCE THE LAST TIME HE LOOKED.

     The draft rewrites itself every turn. Without a mark, a
     correction he just made - the department was Training, not HR -
     lands silently in a block of text he has already read, and the
     only way to find it is to read the whole thing again. The one
     moment worth showing is the moment his words took effect.

     Compared against the previous version, not against a guess. */
  function changedKeys(d) {
    const prev = state.versions.length > 1 ? state.versions[state.versions.length-2].draft : null;
    if (!prev) return new Set();
    const out = new Set();
    for (const k of ['title','situation','proposal','outcome'])
      if ((prev[k]||'') !== (d[k]||'')) out.add(k);
    for (const k of ['affected','evidence','unknowns'])
      if ((prev[k]||[]).join('\u0000') !== (d[k]||[]).join('\u0000')) out.add(k);
    return out;
  }

  function draftHTML(d, label, changed) {
    d=TRIAL.cleanDraft(d);
    const ch = k => changed && changed.has(k) ? ' is-changed' : '';
    /* No note about the language. English is simply what the
       record is in, and a line explaining that to an Arabic speaker
       and not to anybody else treats him as the exception. He cannot
       put Arabic in the record by hand in any case: there are no
       editable draft fields, so a correction goes back through the
       conversation and the model rewrites the draft in English. */
    return `<section class="live-draft" aria-label="Proposal draft"><div class="live-draft-label">${esc(label || 'YOUR PROPOSAL · DRAFT')}</div><h3 dir="auto">${html(d.title)}</h3>
      ${[['Current situation',d.situation,'situation'],['The idea',d.proposal,'proposal'],['Desired outcome',d.outcome,'outcome']].filter(([,v])=>v).map(([label,v,key])=>`<div class="live-draft-section${ch(key)}"><h4>${label}</h4><p dir="auto">${html(v)}</p></div>`).join('')}
      ${d.affected.length?`<div class="live-draft-section${ch('affected')}"><h4>People affected</h4><div dir="auto">${list(d.affected)}</div></div>`:''}
      ${d.evidence.length?`<div class="live-draft-section${ch('evidence')}"><h4>Current-state observations you reported</h4><div dir="auto">${list(d.evidence)}</div></div>`:''}
      ${d.unknowns.length?`<details open class="live-draft-section${ch('unknowns')}"><summary>Still to clarify (${d.unknowns.length})</summary><ul>${
        /* Each gap with who would know. A reviewer reading "how
           often duplicates happen" had to work out who to ask; the
           model has just decided who owns the work and is better
           placed to say. */
        d.unknowns.map((gap,i)=>`<li dir="auto">${esc(gap)}${
          (d.unknownOwners||[])[i]?` <span class="asker">\u2014 ${esc(d.unknownOwners[i])}</span>`:''
        }</li>`).join('')}</ul></details>`:''}
      <p class="live-route">Suggested team: <strong>${esc(state.assessment?.department==='UNCLEAR'?'For review':state.assessment?.department||'For review')}</strong></p></section>`;
  }
  async function call(mode) {
    if(state.busy)return;
    state.busy=true; state.error=''; state.retryMode=mode; paint();
    const messages=state.messages.map(m=>({role:m.role,content:m.content}));
    // Explicit draft request is a user action, not fabricated employee evidence.
    if(messages.at(-1)?.role!=='user')messages.push({role:'user',content:say('Please prepare the draft from what I have shared.','جهّز المسودة من المعلومات اللي قلتها.')});
    try {
      const r=await fetch(endpoint+'/turn',{method:'POST',headers:{'Content-Type':'application/json'},signal:AbortSignal.timeout(80000),body:JSON.stringify({messages,mode})});
      if(!r.ok)throw Error('unavailable');
      const result=await r.json();
      if(!['ask','draft'].includes(result.action)||!result.draft||!result.assessment||!result.meta?.model||typeof result.message!=='string')throw Error('invalid_response');
      state.meta=result.meta;state.assessment=result.assessment;
      let text=result.message;
      state.stale=false;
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
    /* THE DRAFT STAYS ON SCREEN WHILE HE WAITS.

       It used to be cleared the moment he pressed Send, so the
       proposal vanished, the workspace collapsed back to one
       column, and it all reappeared when the model answered. Every
       correction cost him the thing he was correcting - which is
       the opposite of building something where he can watch it.

       The previous draft is held and shown dimmed until the new one
       replaces it. It is marked stale so nothing reads it as
       current. */
    state.messages.push({role:'user',content:text});state.text='';
    state.stale=!!state.draft;state.similar=[];state.searchState='idle';
    call('conversation');
  }
  /* ONE SEARCH, RUN FOR BOTH SIDES, PRESSED BY NEITHER.

     There used to be a button here and a consent panel in front of
     it, while the same search also ran automatically when a record
     was saved. Two paths doing one job, and permission asked for
     the one while the other went ahead silently - which is not a
     consent model, it is an inconsistency.

     It runs as soon as there is a draft. The submitter sees a match
     before he saves, which is the one thing the search can usefully
     tell HIM - your idea may already be here, say what is different
     or leave it. The reviewer gets the same finding on the record.
     What is sent is stated in the note at the foot of the page,
     where somebody can read it before typing, instead of in a
     dialog after they already have. */
  async function searchRelated(){
    if(!state.draft||state.busy||state.searchState!=='idle')return;
    state.searchState='loading';paint();
    try{
      const probe={problem:[state.draft.title,state.draft.situation,state.draft.proposal,state.draft.outcome].filter(Boolean).join('\n\n'),
                   conversation:state.messages};
      const found=await findNeighbours({...probe,id:''});
      state.similar=found;state.searchState='done';
    }catch{state.searchState='error';}finally{paint();}
  }
  /* Near-duplicate detection runs when the idea is SAVED, for
     everybody, without being asked for.

     It used to be a button the submitter could press. He had no
     reason to: the only thing it can tell him is that his idea
     already exists. The people who pay for duplicates are the
     reviewers, across thirteen departments, and they were the ones
     who never got the answer.

     This uses /similar - Cloudflare embeddings, cheap, no Claude
     call - so running it on every save costs almost nothing. The
     expensive part, Claude explaining HOW two ideas overlap, stays
     a button, pressed by the reviewer who is actually deciding. */
  /* WHAT GETS COMPARED.

     record.problem is the English draft - title, situation,
     proposal, outcome. Comparing drafts to drafts is consistent,
     and both sides are in the record language.

     But a draft is the MODEL'S reading of what somebody said. Two
     people with the same problem can be drafted into different
     framings, and then the search compares two interpretations
     rather than two accounts. So the employee's own words go in
     too, underneath: they are what he actually wrote, and they
     catch the case where the drafting drifted.

     This is why bge-m3 and not bge-base-en-v1.5, which is what the
     older worker used: one query now holds an English draft and
     Arabic sentences together, and only a multilingual model places
     them in the same space. */
  const compareText = e => {
    const own = (e.conversation || [])
      .filter(m => m.role === 'user').map(m => m.content).join(' ');
    return [e.problem || '', own].filter(Boolean).join('\n\n').slice(0, 3800);
  };

  async function findNeighbours(record) {
    const others = register.filter(e => e.id !== record.id && (e.problem || '').trim());
    if (!endpoint || !others.length) return [];
    try {
      const r = await fetch(endpoint + '/similar', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(30000),
        body: JSON.stringify({ query: compareText(record),
          candidates: others.slice(0, 96).map(e => ({ id: e.id, text: compareText(e) })) })
      });
      if (!r.ok) return [];
      const out = await r.json();
      /* Above the threshold only, and never more than three. A long
         list of weak matches is how a reviewer learns to ignore
         this panel. */
      const near = (out.matches || []).filter(m => m.score >= 0.62).slice(0, 3);
      return near.length ? await judge(record, near, others) : [];
    } catch { return []; }
  }

  /* EMBEDDINGS FIND, THE MODEL JUDGES.

     A similarity score is not a verdict. 81% cannot tell a reviewer
     whether two records are the same operational problem or merely
     the same subject area, and a reviewer handed a percentage has
     to open both and read them anyway - which is the work the panel
     was supposed to save.

     So the cheap search narrows the register to at most three, and
     then Claude reads those three against the new idea and says
     which are the same problem and which are merely adjacent, with
     a reason. One model call, only when the search actually found
     something, and the reviewer gets a sentence instead of a
     number.

     If the judgment fails the scores still stand: a weaker panel is
     better than none, and it is labelled as unjudged so nobody
     reads a percentage as a conclusion. */
  async function judge(record, near, others) {
    const ids = near.map(n => n.id);
    const candidates = others.filter(e => ids.includes(e.id))
      .map(e => ({ id: e.id, text: compareText(e) }));
    try {
      const r = await fetch(endpoint + '/related', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(60000),
        body: JSON.stringify({ fictionalTrial: true, query: compareText(record), candidates })
      });
      if (!r.ok) throw Error('judge');
      const out = await r.json();
      const verdicts = Array.isArray(out.matches) ? out.matches : [];
      /* An id the model LEFT OUT has been judged and rejected - the
         prompt tells it to exclude unrelated records, so silence is
         the verdict, not the absence of one. Keeping those as
         "possible duplicates" is how the panel said 3 when the model
         had found 2 and declined the third, which sends a reviewer
         to read a record the model already cleared.

         Only when the whole call fails do the raw scores stand, and
         then every row is labelled as unjudged. */
      return near
        .map(n => {
          const v = verdicts.find(x => x.id === n.id);
          return v ? { ...n, relation: v.relation, reason: v.reason } : null;
        })
        .filter(Boolean);
    } catch {
      return near.map(n => ({ ...n, relation: null }));
    }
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
    /* After the save, never blocking it: the proposal is already
       safe, and a slow or failed search must not cost somebody
       their submission. */
    findNeighbours(record).then(matches => {
      if (!matches.length) return;
      const withNeighbours = register.map(e =>
        e.id === record.id ? { ...e, neighbours: matches, neighboursAt: today() } : e);
      try { localStorage.setItem(STORE, JSON.stringify(withNeighbours)); register = withNeighbours; }
      catch { return; }
      paint();
    });
  }
  function paint(){ if(view==='submit')render(); }
  renderSubmit=function(){
    document.querySelector('.workspace').classList.add('live-workspace');
    const intro=document.querySelector('.intro');if(intro)intro.hidden=true;
    const scaffold=`<div class="live-top"><div><span class="live-kicker">IDEATION</span><h2>A better way starts here.</h2></div><button id="live-new" class="quiet" type="button">New conversation</button></div>`;
    /* THE OPENING.

       It used to be a heading and two lines of instruction above a
       box. The box is the only thing on this screen that does
       anything, so the box is the screen.

       The four starts do NOT write his idea for him. Each one sets
       the placeholder and puts the cursor in the box: it kills the
       blank page without putting words in his mouth, which matters
       in a register where the whole value is that the words are
       his. Prefilled sentences would come back as thirty
       submissions that all start the same way. */
    const hour = new Date().getHours();
    const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
    const STARTS = [
      ['Something that wastes time',   'What takes longer than it should, and how often does it happen?'],
      ['Something that goes wrong',    'What goes wrong, how often, and who has to fix it afterwards?'],
      ['An idea you have had',         'What would you change, and what makes you think it would work?'],
      ['Something you need',           'What do you need, what for, and what are you doing instead today?']
    ];
    const welcome=state.messages.length?'':`<div class="live-welcome">
      <p class="live-greet">${greet}.</p>
      <h3>What could we do better?</h3>
      <p class="live-sub">Describe it the way you would to a colleague. I will ask what I need and write it up for the review team.</p>
      <div class="starts">${STARTS.map(([label,hint],i)=>
        `<button type="button" class="start" data-hint="${esc(hint)}">${esc(label)}</button>`).join('')}</div>
    </div>`;
    const thread=state.messages.map(m=>bubble(m.role,m.content)).join('');
    const pending=state.busy?`<div class="live-pending" role="status">${say('Thinking about your idea…','أراجع فكرتك…')}</div>`:'';
    const error=state.error?`<div class="live-error" role="alert" dir="auto">${html(state.error)}${state.retryMode?'<button id="live-retry">Try again</button>':''}</div>`:'';
    const draft=state.draft?draftHTML(state.draft, null, changedKeys(state.draft)):'';
    /* The result panel. No button and no dialog: the check starts
       itself as soon as there is a draft, and says plainly when it
       found nothing. */
    const sameTxt = say('Possibly the same problem','\u0631\u0628\u0645\u0627 \u0646\u0641\u0633 \u0627\u0644\u0645\u0634\u0643\u0644\u0629');
    const relTxt  = say('Related','\u0642\u0631\u064a\u0628\u0629');
    const related = state.draft && !state.saved
      ? '<section class="live-related">'
        + (state.searchState==='loading'
            ? `<p role="status">${esc(say('Checking whether this is already in the register\u2026','\u0623\u062a\u062d\u0642\u0642 \u0625\u0646 \u0643\u0627\u0646\u062a \u0645\u0648\u062c\u0648\u062f\u0629 \u0641\u064a \u0627\u0644\u0633\u062c\u0644\u2026'))}</p>` : '')
        + (state.searchState==='error'
            ? `<p>${esc(say('The register could not be checked. You can still save.','\u0645\u0627 \u0642\u062f\u0631\u062a \u0623\u062a\u062d\u0642\u0642 \u0645\u0646 \u0627\u0644\u0633\u062c\u0644. \u062a\u0642\u062f\u0631 \u062a\u062d\u0641\u0638 \u0639\u0644\u0649 \u0643\u0644 \u062d\u0627\u0644.'))}</p>` : '')
        + (state.searchState==='done' && !state.similar.length
            ? `<p>${esc(say('Nothing like this in the register yet.','\u0645\u0627 \u0641\u064a\u0647 \u0634\u064a \u0645\u062b\u0644\u0647\u0627 \u0641\u064a \u0627\u0644\u0633\u062c\u0644 \u0644\u0644\u062d\u064a\u0646.'))}</p>` : '')
        + state.similar.map(x => `<div class="notice"><b>${esc(x.id)} \u00b7 ${esc(x.relation==='same_problem'?sameTxt:relTxt)}</b><p dir="auto">${html(x.reason||'')}</p></div>`).join('')
        + (state.similar.length
            ? `<p>${esc(say('Tell me what is different in your case. Your idea will not be rejected or merged automatically.','\u0642\u0648\u0644\u064a \u0648\u0634 \u0627\u0644\u0641\u0631\u0642 \u0641\u064a \u062d\u0627\u0644\u062a\u0643. \u0641\u0643\u0631\u062a\u0643 \u0645\u0627 \u0631\u0627\u062d \u062a\u0646\u0631\u0641\u0636 \u0648\u0644\u0627 \u062a\u0646\u062f\u0645\u062c \u062a\u0644\u0642\u0627\u0626\u064a\u0627\u064b.'))}</p>` : '')
        + '</section>'
      : '';
    const saved=state.saved?`<div class="live-saved" role="status"><h3>Saved · ${esc(state.saved)}</h3><p>Your proposal is saved in this browser for the trial. It has not been sent to a team.</p><button id="live-open-record">Open proposal</button></div>`:'';
    const composer=state.saved?'':`<div class="live-compose"><label class="sr-only" for="live-input">Message your idea partner</label><textarea id="live-input" dir="auto" rows="3" maxlength="6000" ${state.busy?'disabled':''} placeholder="${state.draft?'Add a correction or something you want to change…':'Tell me about your idea or what happens today…'}">${esc(state.text)}</textarea><div class="live-compose-actions"><span>English or العربية</span><button id="live-send" class="send" aria-label="${state.busy?'Sending':'Send'}" title="${state.busy?'Sending':'Send'}" ${state.busy?'disabled':''}><svg viewBox="0 0 24 24" fill="none" aria-hidden="true" focusable="false"><path d="M12 19.5V5M12 5l-6.5 6.5M12 5l6.5 6.5" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"/></svg></button></div></div>`;
    /* A RECORD NEEDS SOMETHING TO BE A RECORD.

       Pressing Prepare my draft on a request for a colleague's sick
       leave produced a draft titled "No proposal described", with
       department UNCLEAR and nothing in it - and it could be saved.
       The register would then hold an entry that says a proposal was
       not described, which costs a reviewer a read to learn nothing.

       The test is structural, not a list of subjects: a record needs
       a situation AND a proposal. Anything with both is registrable,
       however thin or badly framed, because thin is a reviewer's
       judgment to make. Anything with neither is not a proposal yet,
       whatever it is about. The conversation stays open, so he can
       keep going and save once there is something. */
    const registrable = !!(state.draft && (state.draft.situation||'').trim() && (state.draft.proposal||'').trim());
    const review = state.draft && !state.saved
      ? (registrable
          ? `<div class="live-review"><label for="live-name">Your name and team</label><input id="live-name" value="${esc(state.name)}" autocomplete="name"><button id="live-save" class="primary">Save proposal</button></div>`
          : `<div class="live-review"><p dir="auto">${esc(say(
              'There is not a proposal here yet - no situation and no change to make. Keep going in the conversation and this will become saveable.',
              '\u0644\u0633\u0647 \u0645\u0627 \u0641\u064a\u0647 \u0645\u0642\u062a\u0631\u062d \u0647\u0646\u0627 - \u0644\u0627 \u0648\u0636\u0639 \u0648\u0644\u0627 \u062a\u063a\u064a\u064a\u0631 \u0645\u0642\u062a\u0631\u062d. \u0643\u0645\u0651\u0644 \u0641\u064a \u0627\u0644\u0645\u062d\u0627\u062f\u062b\u0629 \u0648\u0628\u064a\u0635\u064a\u0631 \u0642\u0627\u0628\u0644 \u0644\u0644\u062d\u0641\u0638.'))}</p></div>`)
      : '';
    /* TWO COLUMNS ONCE THERE IS SOMETHING TO PUT IN THE SECOND.

       Everything used to stack: the whole conversation, then the
       draft, then the box you type in. So the draft sat below the
       conversation that produced it, and the composer below that -
       to correct a line you had just read, you scrolled past the
       draft to reach the box, typed, and scrolled back down to see
       whether it had worked.

       Conversation on the left, the proposal beside it, so the
       thing being built stays in view while it is being built. One
       column until the first draft exists, because an empty panel
       beside a blank conversation is furniture. One column on a
       phone, always. */
    const talk = `<div class="live-thread" role="log" aria-label="Conversation">${welcome}${thread}</div>`+pending+error+composer;
    const doc  = draft+related+saved+review;
    const workspace = state.draft
      ? `<div class="ws"><div class="ws-talk">${talk}</div><div class="ws-doc${state.stale?' is-stale':''}" ${state.stale?'aria-busy="true"':''}>${doc}</div></div>`
      : `<div class="ws ws-one${state.messages.length?'':' is-opening'}"><div class="ws-talk">${talk}</div>${doc}</div>`;
    $('form').innerHTML=scaffold+workspace+
      (!state.draft&&state.messages.length&&!state.busy&&!state.saved?'<button id="live-draft" class="quiet">Prepare my draft</button>':'')+
      `<p class="live-trial-note">${esc(say(
        'Private trial \u00b7 Saved on this device \u00b7 No team notification is sent \u00b7 Your message, and other register entries it is compared against, are sent to Cloudflare and Claude. Use fictional examples.',
        '\u062a\u062c\u0631\u0628\u0629 \u062e\u0627\u0635\u0629 \u00b7 \u0645\u062d\u0641\u0648\u0638\u0629 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062c\u0647\u0627\u0632 \u00b7 \u0645\u0627 \u064a\u0648\u0635\u0644 \u0625\u0634\u0639\u0627\u0631 \u0644\u0623\u064a \u0642\u0633\u0645 \u00b7 \u0643\u0644\u0627\u0645\u0643\u060c \u0648\u0623\u0641\u0643\u0627\u0631 \u0627\u0644\u0633\u062c\u0644 \u0627\u0644\u0644\u064a \u064a\u0646\u0642\u0627\u0631\u0646 \u0641\u064a\u0647\u0627\u060c \u062a\u0646\u0631\u0633\u0644 \u0644\u0640Cloudflare \u0648Claude. \u0627\u0633\u062a\u062e\u062f\u0645 \u0623\u0645\u062b\u0644\u0629 \u063a\u064a\u0631 \u062d\u0642\u064a\u0642\u064a\u0629.'))}</p>`;
    bindNew();
    const input=$('live-input');if(input){input.oninput=()=>{state.text=input.value;input.style.height='auto';input.style.height=Math.min(input.scrollHeight,210)+'px';};input.onkeydown=ev=>{if(ev.key==='Enter'&&!ev.shiftKey&&!ev.isComposing){ev.preventDefault();sendMessage();}};}
    if($('live-send'))$('live-send').onclick=sendMessage;
    /* A start sets the placeholder and takes the cursor there. It
       writes nothing, so what ends up in the register is his. */
    document.querySelectorAll('.start').forEach(b=>b.onclick=()=>{
      const t=$('live-input'); if(!t)return;
      t.placeholder=b.dataset.hint;
      document.querySelectorAll('.start').forEach(x=>x.classList.toggle('on',x===b));
      t.focus();
    });
    if($('live-retry'))$('live-retry').onclick=()=>call(state.retryMode);
    if($('live-draft'))$('live-draft').onclick=()=>call('draft');
    if($('live-name'))$('live-name').oninput=e=>{state.name=e.target.value;};
    if($('live-save'))$('live-save').onclick=saveProposal;
    /* No button: the check starts itself once a draft exists. */
    if(registrable&&!state.saved&&state.searchState==='idle')searchRelated();
    if($('live-open-record'))$('live-open-record').onclick=()=>{selected=state.saved;view='entry';render();};
  };
  function bindNew(){if($('live-new'))$('live-new').onclick=()=>{if(state.busy)return;if(state.messages.length&&!state.saved&&!confirm('Start a new conversation? Your unsaved draft will be cleared.'))return;state=fresh();paint();};}
  // Reviewer navigation is a demo view, not an authorization boundary.
  const originalEntry=renderEntry;
  renderEntry=function(){const e=register.find(x=>x.id===selected);if(!e?.live)return originalEntry();
    $('rid').textContent=e.id+' · '+e.submitter;$('rtitle').textContent=e.draft.title;$('status').textContent=e.status;$('steps').innerHTML='';$('role').textContent='PROPOSAL REVIEW';$('heading').textContent='Facts, open questions and next steps';
    const previousAssessment=state.assessment;state.assessment=e.assessment;
    $('form').innerHTML=draftHTML(e.draft, esc(e.id)+' \u00b7 '+String(statusOf(e)).toUpperCase())+`<div class="notice"><b>Suggested ownership · requires confirmation</b><p>${esc(e.dept)} · ${esc(e.level||'Scope needs review')}</p><p dir="auto">${html(e.why)}</p><p>Model: ${esc(e.model)}. Employee statements have not been independently verified.</p></div><details><summary>Original conversation</summary>${e.conversation.map(m=>bubble(m.role,m.content)).join('')}</details>`;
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
