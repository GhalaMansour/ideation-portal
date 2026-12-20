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

   THE DEFAULT IS ENGLISH. The interface is English because this is
   how the company runs: the Council's discussion paper, the register
   a reviewer reads and the screens the Council is shown are all
   English, and a bilingual reviewer switching between an Arabic
   interface and an English paper is doing translation work nobody
   asked for.

   That is a separate decision from whether the portal UNDERSTANDS
   Arabic, which it must. A technician writes in Arabic and is
   answered in Arabic — inside the conversation — with the interface
   around it unchanged. The chrome and the exchange are two different
   things and only one of them is a product decision about language.

   There is no language toggle. The interface is English, full stop.

   The ar values in here are still live, but only through S() - the
   handful of strings that are the PORTAL SPEAKING to somebody inside
   the conversation, which must come out in whatever language he
   wrote in. Everything reached through T() is interface furniture
   and renders English. Which keys are which is marked below.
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

    /* ---------- the reviewer's and Council's screens ---------- */
    regRole:       { en: 'REGISTER', ar: 'السجل' },
    regTitle:      { en: 'Every idea, wherever it was sent', ar: 'كل فكرة، وين ما انرسلت' },
    orderBy:       { en: 'Order by', ar: 'رتّب حسب' },
    ordNewest:     { en: 'Newest', ar: 'الأحدث' },
    ordValue:      { en: 'Worth doing first', ar: 'الأولى بالعمل' },
    ordDue:        { en: 'Answer due soonest', ar: 'الأقرب استحقاقاً' },
    noMatch:       { en: 'Nothing matches that filter.', ar: 'ما فيه شي يطابق هذا الفلتر.' },
    resetDemo:     { en: 'Reset the demo register', ar: 'صفّر سجل التجربة' },
    resetAsk:      { en: 'Replace the register with the six illustrative ideas?', ar: 'نرجّع السجل للأفكار الست التوضيحية؟' },
    status:        { en: 'Status', ar: 'الحالة' },
    entryRole:     { en: 'REGISTER ENTRY', ar: 'سجل الفكرة' },
    entryTitle:    { en: 'Everything, and who decided what', ar: 'كل شي، ومين قرر وش' },
    atIntake:      { en: 'At intake', ar: 'عند الاستلام' },
    descWas:       { en: 'Description was ', ar: 'الوصف كان ' },
    ofWhatNeeded:  { en: ' of what a reviewer needs. ', ar: ' مما يحتاجه المراجع. ' },
    qsAnsweredOf:  { en: ' of 4 questions were answered. Read by ', ar: ' من 4 أسئلة انجابت. قرأها ' },
    byAssistant:   { en: 'the assistant', ar: 'المساعد' },
    byRules:       { en: 'the built-in rules', ar: 'القواعد المدمجة' },
    byFallback:    { en: 'the built-in rules, after the assistant could not be reached', ar: 'القواعد المدمجة، بعد ما المساعد ما كان متاحاً' },
    askedWhy:      { en: 'What it asked, and why', ar: 'وش سأل، وليش' },
    nothingAsked:  { en: 'Nothing extra was asked', ar: 'ما سأل شي زيادة' },
    nothingAskedWhy: { en: 'The opening description already covered what a reviewer needs.', ar: 'الوصف الأول غطّى الي يحتاجه المراجع أصلاً.' },
    serves2:       { en: 'Serves ', ar: 'تخدم ' },
    score:         { en: 'Score', ar: 'الدرجة' },
    size:          { en: 'Size', ar: 'الحجم' },
    first:         { en: 'First', ar: 'الأولوية' },
    flaggedSame:   { en: 'Flagged as possibly the same as', ar: 'مُعلَّمة كاحتمال تطابق مع' },
    decidedBy:     { en: 'Decision — ', ar: 'القرار — ' },
    whatDecided:   { en: 'What we decided', ar: 'وش قررنا' },
    whatNext:      { en: 'What happens next', ar: 'وش يصير بعدين' },
    moveStatus:    { en: 'Move status', ar: 'غيّر الحالة' },
    yourName:      { en: 'Your name', ar: 'اسمك' },
    saveDecision:  { en: 'Save the decision', ar: 'احفظ القرار' },
    needThree:     { en: 'A decision needs three lines.', ar: 'القرار يحتاج ثلاثة أسطر.' },
    needThreeWhy:  { en: 'Put your name on it. A decision with no name is how ideas go missing.', ar: 'حط اسمك عليه. القرار بلا اسم هو الطريقة الي تضيع فيها الأفكار.' },
    whyShow:       { en: 'Why (at a level you are willing to show the submitter)', ar: 'ليش (بمستوى ترضى تعرضه على المُرسِل)' },
    changeStatus:  { en: 'Change the status, or write a decision.', ar: 'غيّر الحالة، أو اكتب قراراً.' },
    notReviewed:   { en: 'Not reviewed yet.', ar: 'ما انراجعت لحد الآن.' },
    history:       { en: 'History', ar: 'السجل الزمني' },
    movedFrom:     { en: 'Moved from ', ar: 'انتقلت من ' },
    noPilot:       { en: 'No pilot has reported yet.', ar: 'ما فيه تجربة رفعت نتيجة لحد الآن.' },
    baselineBefore: { en: 'Baseline, taken before', ar: 'خط الأساس، مأخوذ قبل' },
    target:        { en: 'Target', ar: 'الهدف' },
    reviewOn:      { en: 'Review on', ar: 'المراجعة في' },
    beforeLbl:     { en: 'Before:', ar: 'قبل:' },
    afterLbl:      { en: 'After:', ar: 'بعد:' },
    running:       { en: 'Running', ar: 'جارية' },
    stillTesting:  { en: 'Still being tested', ar: 'لسا تحت الاختبار' },
    reviewer:      { en: 'Reviewer', ar: 'المراجع' },
    dimension:     { en: 'Dimension', ar: 'البُعد' },
    notLinked:     { en: 'Not linked', ar: 'غير مربوطة' },
    nothingRecorded: { en: 'Nothing recorded yet.', ar: 'ما انسجل شي لحد الآن.' },
    boardRole:     { en: 'THE COUNCIL VIEW', ar: 'شاشة المجلس' },
    boardTitle:    { en: 'Is the promise being kept?', ar: 'هل الوعد ينحفظ؟' },
    notHowMany:    { en: 'Not how many ideas. What is proven.', ar: 'مو كم فكرة. وش الي انثبت.' },
    boardWhy:      { en: 'Section 01 says no portion of the growth target may be attributed to AI without evidence. So the first number here is not how many ideas arrived — it is how many have a baseline somebody could check.', ar: 'البند ٠١ يقول ما يُنسب أي جزء من الهدف للذكاء الاصطناعي بلا دليل. فأول رقم هنا مو كم فكرة وصلت — هو كم وحدة عندها خط أساس يقدر أحد يتحقق منه.' },
    checkable:     { en: 'Ideas with a checkable baseline', ar: 'أفكار عندها خط أساس قابل للتحقق' },
    provenValue:   { en: 'Value actually proven', ar: 'القيمة الي انثبتت فعلاً' },
    totalSize:     { en: 'Total size', ar: 'الحجم الكلي' },
    weightSits:    { en: 'Where the weight sits', ar: 'وين يقع الثقل' },
    medianTime:    { en: 'Median time from submission to a decision: ', ar: 'وسيط الوقت من الإرسال للقرار: ' },
    overdueLbl:    { en: 'Overdue: ', ar: 'متأخرة: ' },
    nothingLate:   { en: 'Nothing is past its date.', ar: 'ما فيه شي عدّى تاريخه.' },
    owedLate:      { en: 'Owed an answer and late', ar: 'مستحقة رد ومتأخرة' },
    provenCaveat:  { en: 'Proven, with its caveat', ar: 'مُثبتة، مع تحفّظها' },
    illustrative:  { en: 'Illustrative · ', ar: 'توضيحي · ' },
    noneYet:       { en: 'Nothing submitted under this name yet.', ar: 'ما انرسل شي بهذا الاسم لحد الآن.' },
    answeredIn:    { en: 'Answered in ', ar: 'انجابت خلال ' },
    slaA:          { en: 'An ', ar: 'الـ' },
    slaB:          { en: ' is answered within ', ar: ' يُجاب خلال ' },
    slaC:          { en: ' days. Due ', ar: ' أيام. مستحقة ' },

    whatHappened: { en: 'What happened',              ar: 'وش صار' },

    /* The opening. One thing the portal says, then a box - because
       a chat opens with somebody talking, not with a labelled form
       and a page of instructions above it. */
    openSay1:     { en: 'Tell me what goes wrong — the way you would say it to a colleague.',
                    ar: 'قل لي وش يصير غلط — زي ما تقولها لزميلك.' },
    openSay2:     { en: 'You choose nothing here: not the department, not the system, not the solution, not how big it is.',
                    ar: 'ما تختار شي هنا: لا القسم، ولا النظام، ولا الحل، ولا الحجم.' },
    openSay3:     { en: 'I will ask at most four short questions after this, then stop — whether or not I know everything.',
                    ar: 'بسألك على الأكثر أربعة أسئلة قصيرة بعدها، وبعدين أوقف — سواء عرفت كل شي أو لا.' },
    openRole2:    { en: 'In your own words',           ar: 'بكلماتك أنت' },

    /* Spoken, not furniture: these are the portal telling a person
       his submission cannot go through, so they go through S(). */
    errTooShort:  { en: 'Write a sentence or two first — what happens, and what goes wrong because of it.',
                    ar: 'اكتب جملة أو جملتين أول — وش يصير، ووش يروح غلط بسببه.' },
    errNoName:    { en: 'Put your name in, so somebody can come back to you.',
                    ar: 'حط اسمك، عشان أحد يقدر يرجع لك.' },
    errNoDept:    { en: 'Pick a department — the assistant could not tell, and a reviewer needs one.',
                    ar: 'اختر قسماً — المساعد ما قدر يحدده، والمراجع يحتاج واحداً.' },

    /* The statuses. Keyed by their English value, which is what is
       stored on every entry: translating the DATA would break every
       record saved before today, so only the label is translated. */
    'st.New':                 { en: 'New',                 ar: 'جديدة' },
    'st.With the department': { en: 'With the department', ar: 'عند القسم' },
    'st.Screened':            { en: 'Screened',            ar: 'مفروزة' },
    'st.Prioritized':         { en: 'Prioritized',         ar: 'مرتَّبة بالأولوية' },
    'st.In pilot':            { en: 'In pilot',            ar: 'في تجربة' },
    'st.Scaled':              { en: 'Scaled',              ar: 'مُعمَّمة' },
    'st.Merged':              { en: 'Merged',              ar: 'مدموجة' },
    'st.Not proceeding':      { en: 'Not proceeding',      ar: 'ما راح تمشي' },
    countNotResult:{ en: 'A count of submissions is not a result.', ar: 'عدّ الإرسالات مو نتيجة.' },
    evAt70:       { en: 'evidence at 70% or above',    ar: 'الدليل 70٪ أو فوق' },
    pilotDone:    { en: 'pilot finished, measured against its own baseline',
                    ar: 'التجربة خلصت، ومقيسة على خط أساسها هي' },
    baselineNoRes:{ en: 'baseline set, result not in',  ar: 'خط الأساس محدد، والنتيجة ما وصلت' },
    stillOpen:    { en: ' still open',                  ar: ' لسا مفتوحة' },
    ofLbl:        { en: ' of ',                         ar: ' من ' },
    ideasCol:     { en: 'Ideas',                        ar: 'الأفكار' },
    evidencedCol: { en: 'Evidenced',                    ar: 'موثّقة' },
    sizeNote:     { en: 'Size is reach × impact × evidence. An idea nobody measured contributes almost nothing, which is the point.',
                    ar: 'الحجم = الانتشار × الأثر × الدليل. والفكرة الي ما أحد قاسها ما تضيف تقريباً شي — وهذا المقصود.' },
    nothingDecided:{ en: 'nothing decided yet',         ar: 'ما انقرر شي لحد الآن' },
    participation:{ en: 'Participation collapses when ideas go unanswered, so this is the number that predicts whether there will be a second year of submissions.',
                    ar: 'المشاركة تنهار لما الأفكار تبقى بلا رد، فهذا الرقم هو الي يتنبأ هل بيكون فيه سنة ثانية من الإرسالات.' },
    caveatNote:   { en: 'The caveat is written into the record on purpose. A before-and-after is not proof of cause, and a claim that hides that is the kind the paper refuses.',
                    ar: 'التحفّظ مكتوب في السجل عن قصد. المقارنة قبل وبعد مو إثبات سببية، والادعاء الي يخفي هذا هو الي ترفضه الورقة.' },
    reading:      { en: 'READING',                     ar: 'يقرأ' },
    oneMoment:    { en: 'One moment',                  ar: 'لحظة' },
    regEyebrow:   { en: 'ONE REGISTER · THIRTEEN DESTINATIONS', ar: 'سجل واحد · ثلاث عشرة جهة' },
    boardEyebrow: { en: 'WHAT WOULD GO IN FRONT OF THE COUNCIL', ar: 'الي بيوصل للمجلس' },
    allStatuses:  { en: 'All',                         ar: 'الكل' },
    clkClosed:    { en: 'Closed',                      ar: 'مقفلة' },
    clkDueToday:  { en: 'Answer due today',            ar: 'الرد مستحق اليوم' },
    overdueBy:    { en: ' overdue',                    ar: ' تأخير' },
    dueIn:        { en: 'Answer due in ',              ar: 'الرد مستحق خلال ' },
    histTo:       { en: ' to ',                        ar: ' إلى ' },
    histBy:       { en: ' by ',                        ar: ' بواسطة ' },
    histWhy:      { en: ' Why: ',                      ar: ' ليش: ' },
    histNext:     { en: ' Next: ',                     ar: ' بعدين: ' },

    /* ---------- the "how it decides" table ---------- */
    mH1:           { en: 'Step', ar: 'الخطوة' },
    mH2:           { en: 'What happens', ar: 'وش يصير' },
    mH3:           { en: 'Why it is built that way', ar: 'ليش مبنية كذا' },
    m1a:           { en: '1 · One box', ar: '١ · صندوق واحد' },
    m1b:           { en: 'What goes wrong, in their words. No department, no category, no solution, no size.', ar: 'وش يصير غلط، بكلماتهم هم. لا قسم، ولا تصنيف، ولا حل، ولا حجم.' },
    m1c:           { en: 'Every choice put in front of someone at this moment is a reason to close the tab.', ar: 'كل خيار يُوضع قدّام أحد في هذي اللحظة هو سبب يقفل الصفحة.' },
    m2a:           { en: '2 · It reads, and decides whether to ask', ar: '٢ · يقرأ، ويقرر هل يسأل' },
    m2b:           { en: 'Eight things make an idea reviewable, weighted by how much each moves a decision. It re-reads everything after every answer and asks for the heaviest thing still missing — one question at a time, four at most. It stops early at 78%.', ar: 'ثمانية أشياء تخلي الفكرة قابلة للمراجعة، موزونة بقدر ما يحرّك كل واحد منها القرار. يعيد القراءة كاملة بعد كل جواب، ويطلب أثقل شي ناقص — سؤال واحد في المرة، وأربعة على الأكثر. ويوقف مبكراً عند ٧٨٪.' },
    m2c:           { en: 'Asking for the heaviest gap first is how task-oriented dialogue systems choose a question. Stopping on a fill rate or a turn cap is the published heuristic, and it is kept out of the model\'s hands: a model asked when it has heard enough will keep going.', ar: 'طلب أكبر فجوة أولاً هو كيف تختار أنظمة الحوار الموجّهة سؤالها. والتوقف على نسبة امتلاء أو سقف دورات هو القاعدة المنشورة، ومتروكة خارج يد النموذج: نموذج يُسأل متى سمع كفاية بيستمر.' },
    m3a:           { en: '3 · It pushes back — once', ar: '٣ · يراجعك — مرة وحدة' },
    m3b:           { en: 'A solution with no problem, a judgement with no number, a complaint about people, or three words. The submitter is asked for the one thing that would fix it; the judgement itself goes on the reviewer\'s record, not on his screen.', ar: 'حل بلا مشكلة، أو حكم بلا رقم، أو شكوى على أشخاص، أو ثلاث كلمات. يُطلب من المُرسِل الشي الواحد الي يصلحها؛ والحكم نفسه يروح لسجل المراجع، مو لشاشته هو.' },
    m3c:           { en: 'Mohammed Gad\'s words were “challenge and refine”. A wall of criticism on a first submission teaches people not to send a second — and printing our own review criteria at somebody tells them they are being marked.', ar: 'كلمات محمد جاد كانت «يتحدّى ويصقل». وجدار من النقد على أول إرسال يعلّم الناس إنهم ما يرسلون ثانية — وطبع معايير مراجعتنا في وجه أحد يقول له إنه يُقيَّم.' },
    m4a:           { en: '4 · It searches the register', ar: '٤ · يبحث في السجل' },
    m4b:           { en: 'TF–IDF cosine over every idea already submitted, in the page, with no model and no network — or by meaning, when the assistant is connected. It never merges.', ar: 'تشابه TF–IDF على كل فكرة أُرسلت قبل، داخل الصفحة، بلا نموذج وبلا شبكة — أو بالمعنى، لما يكون المساعد موصولاً. وما يدمج أبداً.' },
    m4c:           { en: 'Gad\'s third verb. A similarity score with no reason is something nobody can argue with; a merge is a judgement about two people\'s work.', ar: 'الفعل الثالث عند جاد. ودرجة تشابه بلا سبب ما أحد يقدر يجادلها؛ والدمج حكم على شغل شخصين.' },
    m5aa:          { en: '5a · Which department', ar: '٥أ · أي قسم' },
    m5ab:          { en: 'One of thirteen, with its reason. A close second is named out loud.', ar: 'واحد من ثلاثة عشر، مع سببه. والثاني القريب يُسمّى بصوت عالٍ.' },
    m5ac:          { en: 'Silent arbitration between two plausible owners is how an idea lands in the wrong queue and nobody can see why.', ar: 'التحكيم الصامت بين مالكين محتملين هو كيف تقع الفكرة في الطابور الغلط وما أحد يشوف ليش.' },
    m5ba:          { en: '5b · Which technical level', ar: '٥ب · أي مستوى تقني' },
    m5bb:          { en: 'L1 · L2 · L3, unchanged from the IT request model. Scope and impact, never effort. Naming another team makes it an L3 — naming your own does not.', ar: 'L1 · L2 · L3، زي ما هي من نموذج طلبات الآي تي. النطاق والأثر، مو الجهد أبداً. وذكر فريق ثاني يخليها L3 — وذكر فريقك أنت لا.' },
    m5bc:          { en: 'The submitter wrote it, so the reason can quote them back to themselves instead of asserting something they cannot check.', ar: 'المُرسِل هو الي كتبها، فالسبب يقدر يقتبس كلامه له بدل ما يدّعي شيئاً ما يقدر يتحقق منه.' },
    m5ca:          { en: '5c · Which part of the strategy', ar: '٥ج · أي جزء من الاستراتيجية' },
    m5cb:          { en: 'Growth · Cost and productivity · Risk and compliance · Customer experience — recorded at submission, and read by the reviewer.', ar: 'النمو · التكلفة والإنتاجية · المخاطر والالتزام · تجربة العميل — تُسجّل عند الإرسال، ويقرأها المراجع.' },
    m5cc:          { en: 'Independent reviews of Brightidea, Sideways 6 and Qmarkets all say alignment visible at submission is not a core capability of any of them. §02 asks for it.', ar: 'المراجعات المستقلة لـ Brightidea وSideways 6 وQmarkets كلها تقول إن ربط الفكرة بالاستراتيجية عند الإرسال مو قدرة أساسية في أي منها. والبند ٠٢ يطلبها.' },
    m5da:          { en: '5d · Which reviewer', ar: '٥د · أي مراجع' },
    m5db:          { en: 'The person who has decided ideas in that department before, with their record: how many, how many went forward, how fast.', ar: 'الشخص الي قرر أفكاراً في ذلك القسم قبل، مع سجله: كم، وكم مضت، وبأي سرعة.' },
    m5dc:          { en: 'The same reviews say expert routing informed by evaluation history is missing everywhere. A reviewer whose record is printed next to their name has a reason to answer.', ar: 'نفس المراجعات تقول إن التوجيه للخبير بناءً على سجل التقييم مفقود في كل مكان. والمراجع الي سجله مطبوع جنب اسمه عنده سبب يرد.' },
    m6a:           { en: '6 · The score', ar: '٦ · الدرجة' },
    m6b:           { en: 'RICE-shaped, but confidence is computed, not scored — counted from what was captured, and it caps the value. Two numbers: size of the problem, and worth doing first. Both are for the reviewer, not the submitter.', ar: 'على شكل RICE، لكن الثقة تُحسب ولا تُقدَّر — معدودة من الي انلتقط، وتضع سقفاً للقيمة. رقمان: حجم المشكلة، والأولى بالعمل. وكلاهما للمراجع، مو للمُرسِل.' },
    m6c:           { en: 'Both ICE and RICE die on Confidence, the one number people invent. And one quotient lets a cheap fix outrank a serious problem with nobody able to see it happen.', ar: 'ICE وRICE الاثنان يموتان عند الثقة، وهي الرقم الوحيد الي يخترعه الناس. وخارج قسمة واحد يخلي إصلاحاً رخيصاً يسبق مشكلة جدية وما أحد يشوف كيف صار.' },
    m7a:           { en: '7 · The clock starts', ar: '٧ · العدّاد يبدأ' },
    m7b:           { en: 'L1 three days, L2 ten, L3 twenty-one. Shown to the submitter at submission, and an overdue idea is visible to everyone.', ar: 'L1 ثلاثة أيام، وL2 عشرة، وL3 واحد وعشرون. تُعرض على المُرسِل عند الإرسال، والفكرة المتأخرة ظاهرة للكل.' },
    m7c:           { en: 'The most-cited reason people stop submitting is that an earlier idea vanished.', ar: 'أكثر سبب مذكور لتوقف الناس عن الإرسال هو إن فكرة سابقة اختفت.' },
    m8a:           { en: '8 · The decision cannot be silent', ar: '٨ · القرار ما يمكن يكون صامتاً' },
    m8b:           { en: 'Rejecting, merging or prioritizing requires three lines — what we decided, why, what happens next — and a name. The portal will not save without them.', ar: 'الرفض أو الدمج أو ترتيب الأولوية يحتاج ثلاثة أسطر — وش قررنا، وليش، ووش يصير بعدين — واسم. والبوابة ما تحفظ بدونها.' },
    m8c:           { en: 'The worst outcome in every study is not rejection. It is rejection with no explanation.', ar: 'أسوأ نتيجة في كل الدراسات مو الرفض. هي الرفض بلا تفسير.' },
    m9a:           { en: '9 · The pilot carries its baseline', ar: '٩ · التجربة تحمل خط أساسها' },
    m9b:           { en: 'What was true before, taken at intake; the target; the review date; and afterwards what happened, with its caveat written in.', ar: 'وش كان صحيحاً قبل، مأخوذ عند الاستلام؛ والهدف؛ وتاريخ المراجعة؛ وبعدين وش صار، مع تحفّظه مكتوباً.' },
    m9c:           { en: '§01: no portion of the growth target attributed to AI without evidence. A baseline cannot be reconstructed after the fact, and a before-and-after is not proof of cause.', ar: 'البند ٠١: ما يُنسب أي جزء من هدف النمو للذكاء الاصطناعي بلا دليل. وخط الأساس ما يمكن يُعاد بناؤه بعد الواقعة، والمقارنة قبل وبعد مو إثبات سببية.' },
    mTitle:        { en: 'How it decides, step by step', ar: 'كيف يقرر، خطوة خطوة' },
    mFoot:         { en: 'Adding a department is one line — what it owns, and the one thing it needs. Nothing here is approved: the discussion paper is at version 0.2 and the Council has not met.', ar: 'إضافة قسم سطر واحد — وش يملك، والشي الواحد الي يحتاجه. وما فيه شي هنا معتمد: ورقة النقاش في النسخة ٠٫٢ والمجلس ما اجتمع.' },

    /* ---------- the reviewer's record ---------- */
    inTheirWords: { en: 'In their own words',         ar: 'بكلماتهم هم' },
    weakAt:       { en: 'What was weak at intake',    ar: 'وش كان ضعيفاً عند الاستلام' },
    weakNote:     { en: 'The submitter was not shown any of this. They were asked the question it leads to, once, and could ignore it.',
                    ar: 'المُرسِل ما شاف أي شي من هذا. انسأل السؤال الي يؤدي له، مرة وحدة، وكان يقدر يتجاهله.' }
  };

  let LOCALE = 'en';

  /* T() is the interface: always English.
     S() is the portal speaking to a person: his language. */
  function T(key) { return pick(key, 'en'); }
  function S(key, lang) { return pick(key, lang === 'ar' ? 'ar' : 'en'); }

  function pick(key, which) {
    const row = STR[key];
    /* A missing key is a bug, not a blank: showing the key makes it
       impossible to ship a half-translated screen without noticing. */
    if (!row) return '⟨' + key + '⟩';
    return row[which] !== undefined ? row[which] : row.en;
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
    S: S,
    paintChrome: paintChrome,
    get locale() { return LOCALE; },
    set locale(v) { LOCALE = (v === 'ar' ? 'ar' : 'en'); },
    STR: STR
  };

  if (typeof window !== 'undefined') window.I18N = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = { STR, T, I18N: API };
})();
