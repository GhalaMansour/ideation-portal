/* ============================================================
   lang.js — every word the page says, in both languages
   ============================================================
   The page was built in English and grew Arabic only where the
   CONVERSATION needed it, because that was the part being walked.
   The result was a portal that would answer a technician in his own
   Arabic and then surround that answer with "Send an idea", "The
   register", "Council view", "Wrong department? Change it." — as
   though the understanding were a translation layer bolted onto an
   English product, which is exactly what it was.

   So the strings live here instead of inline, for three reasons:

     1. Inline ternaries hid the gaps. You cannot audit what you
        cannot list. A missing key is now visible; a missing ternary
        was invisible until somebody read that exact line.
     2. Adding a third language is this file plus nothing.
     3. A translator can be handed one file and no JavaScript.

   The DEFAULT IS ARABIC. This is a Saudi operating company and the
   people with the problems worth hearing are on sites, not at desks
   reading English governance papers. English is one click away for
   anyone who wants it, and the submission conversation still follows
   whatever language the person actually types in, regardless of the
   toggle — the toggle sets the chrome, never overrides the person.
   ============================================================ */

(function () {
  'use strict';

  const STR = {
    /* ---------- chrome: navigation, header, footer ---------- */
    brand:        { en: 'Ideation Portal',            ar: 'بوابة الأفكار' },
    company:      { en: 'JOHNSON CONTROLS ARABIA',    ar: 'جونسون كنترولز العربية' },
    navSubmit:    { en: 'Send an idea',               ar: 'أرسل فكرة' },
    navMine:      { en: 'My ideas',                   ar: 'أفكاري' },
    navRegister:  { en: 'The register',               ar: 'السجل' },
    navBoard:     { en: 'Council view',               ar: 'شاشة المجلس' },
    navHow:       { en: 'How it decides',             ar: 'كيف يقرر' },
    footer:       { en: 'Johnson Controls Arabia · Ideation Portal · concept prototype, not an approved process',
                    ar: 'جونسون كنترولز العربية · بوابة الأفكار · نموذج تجريبي، مو إجراء معتمد' },
    langToggle:   { en: 'العربية',                     ar: 'English' },

    /* ---------- step rail ---------- */
    step1:        { en: 'What goes wrong',            ar: 'وش يصير غلط' },
    step2:        { en: 'A few things back',          ar: 'شوية أسئلة' },
    step3:        { en: 'Where it goes',              ar: 'وين تروح' },
    step4:        { en: 'Sent',                       ar: 'أُرسلت' },

    /* ---------- the opening box ---------- */
    openRole:     { en: 'ONE BOX',                    ar: 'صندوق واحد' },
    openHead:     { en: 'What goes wrong?',           ar: 'وش الي يصير غلط؟' },
    openLede:     { en: 'Say it the way you would say it to a colleague. You choose nothing — not the department, not the system, not the solution. It asks at most four short questions, tells you who owns it and when you will hear back, and then it actually comes back.',
                    ar: 'قلها زي ما تقولها لزميلك. ما تختار أي شي — لا القسم ولا النظام ولا الحل. يسألك على الأكثر أربعة أسئلة قصيرة، ويقول لك مين صاحبها ومتى يجيك رد — ويرجع لك فعلاً.' },
    openPick:     { en: 'You choose nothing here.',   ar: 'ما تختار أي شي هنا.' },
    openPickWhy:  { en: 'Not the department, not the system, not the solution, not how big it is. Write it the way you would say it to a colleague.',
                    ar: 'لا القسم، ولا النظام، ولا الحل، ولا حجمها. اكتبها زي ما تقولها لزميلك.' },
    openField:    { en: 'In your own words',          ar: 'بكلماتك أنت' },
    openPlace:    { en: 'What happens today, and what goes wrong because of it.',
                    ar: 'وش يصير اليوم، ووش الغلط اللي يطلع بسببه.' },
    nameField:    { en: 'Your name and team',         ar: 'اسمك وفريقك' },
    namePlace:    { en: 'So somebody can come back to you', ar: 'عشان أحد يقدر يرجع لك' },
    sendIt:       { en: 'Send it',                    ar: 'أرسل' },

    /* ---------- the conversation ---------- */
    probeRole:    { en: 'IN YOUR OWN WORDS',          ar: 'بكلماتك أنت' },
    probeHead:    { en: 'Right — here is what I heard', ar: 'طيب، فهمت' },
    you:          { en: 'You',                        ar: 'أنت' },
    portal:       { en: 'Portal',                     ar: 'البوابة' },
    answer:       { en: 'Answer',                     ar: 'أرسل' },
    skipOne:      { en: 'Skip this one',              ar: 'تخطّ هذا السؤال' },
    enough:       { en: 'That is enough — send it now', ar: 'كفاية — أرسلها الحين' },
    replyPlace:   { en: 'Type your answer, or leave it blank', ar: 'اكتب ردّك، أو اتركه فاضي' },
    noRepeat:     { en: 'It will not ask about anything you have already said, and a blank answer is fine — it will not stop you sending.',
                    ar: 'ما يسألك عن شي قلته أصلاً، والجواب الفاضي مقبول — ما راح يوقفك.' },

    /* ---------- the result ---------- */
    decideRole:   { en: 'WHAT IT WORKED OUT · YOU CAN CHANGE ANY OF IT',
                    ar: 'الي طلع معه · وتقدر تغيّر أي شي منه' },
    belongsTo:    { en: 'This belongs to ',           ar: 'هذي تخص ' },
    noDept:       { en: 'It could not tell which department owns this', ar: 'ما قدر يحدد القسم صاحب هذي' },
    department:   { en: 'Department',                 ar: 'القسم' },
    notIdent:     { en: 'Not identified',             ar: 'غير محدد' },
    noDeptWhy:    { en: 'Nothing in what you wrote says which part of the business does this work.',
                    ar: 'ما فيه شي في كلامك يبيّن أي جهة في الشركة تسوي هذا الشغل.' },
    rivalWas:     { en: ' was a close second. A reviewer may move it.', ar: ' كان قريب منه. المراجع يمكن ينقلها.' },
    techLevel:    { en: 'Technical level',            ar: 'المستوى التقني' },
    serves:       { en: 'This serves ',               ar: 'هذي تخدم ' },
    noAlign:      { en: 'No clear strategic link yet', ar: 'ما فيه ربط استراتيجي واضح لحد الآن' },
    goesTo:       { en: 'It goes to ',                ar: 'تروح لـ' },
    fromHistory:  { en: 'Taken from who has decided ', ar: 'مأخوذ من مين قرر أفكار ' },
    fromHistory2: { en: ' ideas before, not from a rota.', ar: ' قبل، مو من جدول مناوبة.' },
    noRecord:     { en: ' reviewer has a record yet', ar: ' ما عنده سجل لحد الآن' },
    noRecordWhy:  { en: 'It goes to the department, and whoever answers it becomes its record.',
                    ar: 'تروح للقسم، والي يرد عليها يصير هو سجله.' },
    reviewerSees: { en: 'What a reviewer will see',   ar: 'الي بيشوفه المراجع' },
    sizeOf:       { en: 'Size of the problem',        ar: 'حجم المشكلة' },
    sizeFormula:  { en: 'reach × impact × confidence', ar: 'الانتشار × الأثر × الثقة' },
    worthFirst:   { en: 'Worth doing first',          ar: 'الأولى بالعمل' },
    worthFormula: { en: 'size ÷ effort of an ',       ar: 'الحجم ÷ جهد ' },
    evidence:     { en: 'Evidence',                   ar: 'الدليل' },
    confNote:     { en: 'Confidence is not a judgement anyone made. It is counted from what you actually gave, and it caps the value — so nothing reaches the Council looking more certain than it is.',
                    ar: 'الثقة مو حكم أحد سواه. تُحسب من الي أعطيته فعلاً، وتضع سقفاً للقيمة — فما يوصل المجلس شي يبان أوثق مما هو.' },
    wrongDept:    { en: 'Wrong department? Change it.', ar: 'القسم غلط؟ غيّره.' },
    wrongLevel:   { en: 'Wrong level? Change it.',    ar: 'المستوى غلط؟ غيّره.' },
    notIdentOpt:  { en: '— not identified —',         ar: '— غير محدد —' },
    stoppedAsk:   { en: 'What it stopped asking',     ar: 'الي بطّل يسأل عنه' },
    handedTo:     { en: 'Handed to ',                 ar: 'سُلّم لـ' },
    handedWhy:    { en: ', who are better placed to ask it than a form is.', ar: '، وهم أقدر على السؤال عنه من نموذج.' },
    back:         { en: 'Back',                       ar: 'رجوع' },

    /* ---------- duplicates ---------- */
    maybeBefore:  { en: 'Somebody may have been here before you.', ar: 'يمكن أحد سبقك لهذا.' },
    sameThing:    { en: 'Is yours the same thing?',   ar: 'هل فكرتك نفس الشي؟' },
    relUnsure:    { en: 'Not sure — let a reviewer decide', ar: 'مو متأكد — خلّي المراجع يقرر' },
    relSame:      { en: 'Yes, the same problem',      ar: 'نعم، نفس المشكلة' },
    relBuilds:    { en: 'Related, but mine adds something', ar: 'قريبة، بس فكرتي تضيف شي' },
    relDiff:      { en: 'No, different problem',      ar: 'لا، مشكلة مختلفة' },
    alsoShares:   { en: 'Also shares',                ar: 'تشترك كمان في' },
    sharedWords:  { en: 'Shared words',               ar: 'كلمات مشتركة' },
    noWords:      { en: 'no words in common at all',  ar: 'ما فيه ولا كلمة مشتركة' },

    /* ---------- sent ---------- */
    sentRole:     { en: 'SENT',                       ar: 'أُرسلت' },
    isWith:       { en: ' is with ',                  ar: ' عند ' },
    answerBy:     { en: 'You will get an answer by ', ar: 'بيجيك رد قبل ' },
    thatIs:       { en: 'That is ',                   ar: 'يعني ' },
    daysPromise:  { en: ' days, which is the promise for an ', ar: ' أيام، وهذا الوعد لـ' },
    overdueNote:  { en: '. If it passes, your idea shows as overdue to everyone, not only to you.',
                    ar: '. لو عدّى، فكرتك تبان متأخرة للكل، مو لك بس.' },
    approvesNote: { en: 'Nothing on this page approves anything. ', ar: 'ما فيه شي في هذي الصفحة يعتمد أي شي. ' },
    screensIt:    { en: ' screens it; the Council prioritizes.', ar: ' يفرزها، والمجلس يرتّب الأولويات.' },
    level:        { en: 'Level',                      ar: 'المستوى' },
    qsAsked:      { en: 'Questions asked',            ar: 'الأسئلة المسؤولة' },
    afterFirst:   { en: 'after the first box',        ar: 'بعد الصندوق الأول' },
    sendAnother:  { en: 'Send another',               ar: 'أرسل وحدة ثانية' },
    whatHappens:  { en: 'What happens to it',         ar: 'وش يصير لها' },

    /* ---------- my ideas ---------- */
    mineRole:     { en: 'WHAT HAPPENED TO IT',        ar: 'وش صار لها' },
    mineHead:     { en: 'My ideas',                   ar: 'أفكاري' },
    signedAs:     { en: 'Signed in as',               ar: 'داخل باسم' },
    lookAs:       { en: 'Look as',                    ar: 'اعرض كـ' },
    idea1:        { en: ' idea',                      ar: ' فكرة' },
    ideaN:        { en: ' ideas',                     ar: ' أفكار' },
    noBlackHole:  { en: 'Nobody should have to ask what happened to their idea.',
                    ar: 'ما المفروض أحد يضطر يسأل وش صار لفكرته.' },
    noBlackWhy:   { en: 'Every idea carries a date by which an answer is owed, and every change of status writes a line here saying what was decided and why. A rejection without a reason is not possible: the reviewer cannot save one.',
                    ar: 'كل فكرة عليها تاريخ مستحق للرد، وكل تغيير حالة يكتب سطراً هنا يقول وش تقرر وليش. والرفض بلا سبب مستحيل: المراجع ما يقدر يحفظه.' },

    /* ---------- odds and ends the first pass missed ---------- */
    council:      { en: 'AI & Digital Transformation Council', ar: 'مجلس الذكاء الاصطناعي والتحول الرقمي' },
    nothingYet:   { en: 'Nothing submitted yet',      ar: 'ما أُرسل شي لحد الآن' },
    tellUs:       { en: 'Tell us what goes wrong',    ar: 'قل لنا وش يصير غلط' },
    writing:      { en: 'WRITING',                    ar: 'تكتب الحين' },
    sentTag:      { en: ' · sent',                    ar: ' · أُرسلت' },
    promiseA:     { en: 'It will ask you ',           ar: 'بيسألك ' },
    promiseB:     { en: 'at most 4 short questions',  ar: 'على الأكثر 4 أسئلة قصيرة' },
    promiseC:     { en: ' after this, and fewer if you have already covered them. Then it stops, whether or not it knows everything.',
                    ar: ' بعد هذا، وأقل لو كنت غطّيتها أصلاً. وبعدها يوقف، عرف كل شي أو ما عرف.' },
    pageTitle:    { en: 'Ideation Portal | Johnson Controls Arabia', ar: 'بوابة الأفكار | جونسون كنترولز العربية' },

    /* ---------- the explainer and the demo strip ---------- */
    tourSum:      { en: 'What this does that a form cannot', ar: 'وش يسويه هذا وما يقدر النموذج يسويه' },
    tour1b:       { en: 'It asks, and then it stops',   ar: 'يسأل، وبعدين يوقف' },
    tour1p:       { en: 'One box, then at most four short questions — usually fewer, and often none. It reads everything you have written each time, asks only for what is still missing, and stops at a fixed point whether or not it knows everything. What it never got, it hands to the department, who are better placed to ask than a form is.',
                    ar: 'صندوق واحد، وبعده على الأكثر أربعة أسئلة قصيرة — غالباً أقل، وكثير من المرات ولا سؤال. يقرأ كل الي كتبته كل مرة، ما يسأل إلا عن الناقص، ويوقف عند حد ثابت عرف كل شي أو ما عرف. والي ما وصله، يسلّمه للقسم — وهم أقدر على السؤال عنه من نموذج.' },
    tour2b:       { en: 'It pushes back',               ar: 'يراجعك' },
    tour2p:       { en: 'Describe a solution and it asks for the problem. Say "slow" with no number and it asks for one — submission is the only moment the baseline can still be caught. One question at a time, and you can ignore it.',
                    ar: 'لو وصفت حلاً، يسألك عن المشكلة. ولو قلت "بطيء" بلا رقم، يطلب منك رقماً — لأن لحظة الإرسال هي الوحيدة الي يمكن يُلتقط فيها خط الأساس. سؤال واحد في المرة، وتقدر تتجاهله.' },
    tour3b:       { en: 'It looks for you in the register', ar: 'يدوّر عليك في السجل' },
    tour3p:       { en: 'It searches every idea already submitted and shows anything close, with the words you share. It never merges them: that is a judgement about two people\u2019s work, and it belongs to a reviewer.',
                    ar: 'يبحث في كل فكرة أُرسلت قبل ويعرض أي شي قريب، مع الكلمات المشتركة. وما يدمج أبداً: هذا حكم على شغل شخصين، وهو من حق المراجع.' },
    tour4b:       { en: 'It comes back',                ar: 'يرجع لك' },
    tour4p:       { en: 'Every idea carries a date by which an answer is owed. Every change writes a line saying what was decided and why. A rejection with no reason cannot be saved. This is the part every study says decides whether a programme survives its first year.',
                    ar: 'كل فكرة عليها تاريخ مستحق للرد. وكل تغيير يكتب سطراً يقول وش تقرر وليش. والرفض بلا سبب ما يمكن يُحفظ. وهذا الجزء الي تقول كل الدراسات إنه يقرر هل البرنامج يعيش سنته الأولى أو لا.' },
    proto:        { en: 'Concept prototype · illustrative examples', ar: 'نموذج تجريبي · أمثلة توضيحية' },
    demoLabel:    { en: 'Demo examples',                ar: 'أمثلة للتجربة' },
    case0s:       { en: 'ALREADY IN THE REGISTER',      ar: 'موجودة في السجل' },
    case0b:       { en: 'A wasted trip to site',        ar: 'طلعة ضايعة للموقع' },
    case0p:       { en: 'Watch it find IDEA-0001',      ar: 'شوفه يلقى IDEA-0001' },
    case1s:       { en: 'A SOLUTION, NOT A PROBLEM',    ar: 'حل، مو مشكلة' },
    case1b:       { en: '"We need a dashboard"',        ar: '«نبغا داشبورد»' },
    case1p:       { en: 'Watch it push back',           ar: 'شوفه يراجعك' },
    case2s:       { en: 'CROSSES DEPARTMENTS',          ar: 'تمسّ أكثر من قسم' },
    case2b:       { en: 'Enquiries sitting unread',     ar: 'استفسارات ما أحد قراها' },
    case2p:       { en: 'Answers everything first time', ar: 'يجاوب على كل شي من أول مرة' },

    stWriting:    { en: 'Writing',                    ar: 'تكتب' },
    stTurn:       { en: 'Turn ',                      ar: 'دورة ' },
    stWhere:      { en: 'Where it goes',              ar: 'وين تروح' },
    stSent:       { en: 'Sent',                       ar: 'أُرسلت' },
    overdue:      { en: ' overdue',                   ar: ' متأخرة' },
    onTime:       { en: 'On time',                    ar: 'في الوقت' },

    srcAi:        { en: 'Read by Claude',             ar: 'قرأها Claude' },
    srcFallback:  { en: 'Assistant unreachable — the built-in rules answered',
                    ar: 'المساعد ما كان متاحاً — القواعد المدمجة هي اللي ردّت' },
    srcRules:     { en: 'Read by the built-in rules',  ar: 'قرأتها القواعد المدمجة' },
    qLabel:       { en: 'Question ',                   ar: 'سؤال ' },
    qOf:          { en: ' of at most ',                ar: ' من ' },

    /* ---------- the result, spoken ---------- */
    doneLine:     { en: 'Right — that is enough to route it. Here is where it goes and why.',
                    ar: 'تمام — هذا يكفي عشان أوجّهها. هذي وين تروح وليش.' },
    checkLine:    { en: 'Anything here wrong? Change it below — you have the last word, not me.',
                    ar: 'فيه شي غلط هنا؟ غيّره تحت — الكلمة الأخيرة لك، مو لي.' },
    scoreLine:    { en: 'And this is what the reviewer sees when it lands.',
                    ar: 'وهذا الي بيشوفه المراجع لما توصله.' },
    dupLine:      { en: 'One more thing — somebody may have been here before you.',
                    ar: 'وشي أخير — يمكن أحد سبقك لهذا.' },

    sentLine:     { en: 'Sent. It is with ',           ar: 'انرسلت. هي الحين عند ' },
    sentLine2:    { en: ' now, and the clock has started.', ar: '، والعدّاد بدأ.' },

    reflHas:      { en: 'I have read it. Here is what I picked out — correct me in your next answer if any of it is wrong.',
                    ar: 'قرأت كلامك. هذي اللي التقطتها منه — لو فيه شي غلط، صحّحه في ردّك الجاي.' },
    reflNone:     { en: 'I have read it, but I did not pick up a figure, a system or a rate. That is not a rejection — it means the next answer matters.',
                    ar: 'قرأت كلامك، لكن ما التقطت منه رقم ولا نظام ولا تكرار. هذا مو رفض — بس يعني السؤال الجاي يهم.' },

    willAnswer:   { en: 'You will hear back by ',      ar: 'بيجيك رد قبل ' },
    willAnswer2:  { en: 'If that date passes, your idea shows as overdue to everyone — not only to you.',
                    ar: 'لو عدّى هذا التاريخ، فكرتك تبان متأخرة للكل — مو لك بس.' },
    dupShort:     { en: 'Nothing is merged. You decide, and a reviewer decides again later.',
                    ar: 'ما يندمج شي. أنت تقرر، والمراجع يقرر مرة ثانية بعدين.' },
    answersIt:    { en: 'It is with ',                 ar: 'هي عند ' },

    /* ---------- the reviewer's record ---------- */
    inTheirWords: { en: 'In their own words',         ar: 'بكلماتهم هم' },
    weakAt:       { en: 'What was weak at intake',    ar: 'وش كان ضعيفاً عند الاستلام' },
    weakNote:     { en: 'The submitter was not shown any of this. They were asked the question it leads to, once, and could ignore it.',
                    ar: 'المُرسِل ما شاف أي شي من هذا. انسأل السؤال الي يؤدي له، مرة وحدة، وكان يقدر يتجاهله.' }
  };

  let LOCALE = 'ar';

  function T(key) {
    const row = STR[key];
    /* A missing key is a bug, not a blank: showing the key makes it
       impossible to ship a half-translated screen without noticing. */
    if (!row) return '⟨' + key + '⟩';
    return row[LOCALE] !== undefined ? row[LOCALE] : row.en;
  }

  /* Walk the static HTML. Anything carrying data-t gets its text
     replaced; data-t-ph does placeholders, data-t-al does aria-label. */
  function paintChrome() {
    const ar = LOCALE === 'ar';
    document.documentElement.lang = ar ? 'ar' : 'en';
    document.documentElement.dir = ar ? 'rtl' : 'ltr';
    document.querySelectorAll('[data-t]').forEach(el => { el.textContent = T(el.dataset.t); });
    document.querySelectorAll('[data-t-ph]').forEach(el => { el.placeholder = T(el.dataset.tPh); });
    document.querySelectorAll('[data-t-al]').forEach(el => { el.setAttribute('aria-label', T(el.dataset.tAl)); });
  }

  const API = {
    T: T,
    paintChrome: paintChrome,
    get locale() { return LOCALE; },
    set locale(v) { LOCALE = (v === 'en' ? 'en' : 'ar'); },
    STR: STR
  };

  if (typeof window !== 'undefined') window.I18N = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = { STR, T, I18N: API };
})();
