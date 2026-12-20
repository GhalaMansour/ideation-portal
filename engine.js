/* ============================================================
   engine.js — the thinking parts, with no DOM in them.

   Kept separate from app.js so each piece can be read, argued
   with and replaced on its own:

     1. SLOTS        what a complete idea has to say about itself
     2. readSlots    what the conversation has said so far
     3. nextProbes   what to ask next, and WHEN TO STOP
     4. CHALLENGES   where the portal pushes back
     5. DEPARTMENTS  the thirteen routing destinations
     6. levelOf      L1 / L2 / L3
     7. alignOf      which value dimension this serves
     8. similarTo    "somebody has been here before"
     9. scoreOf      RICE-shaped, with confidence COMPUTED
    10. ownerFor     routing informed by evaluation history

   Nothing here talks to the network. app.js uses the Claude
   worker when one is configured and falls back to all of this
   when it is not, so the same screens work with no model, no
   network and no cost.
   ============================================================ */

/* ============================================================
   1. SLOTS — what a complete idea has to say about itself
   ============================================================

   Drawn from the discussion paper, not invented:
     §06 register fields  — problem, process, value, owner, data
     §08 assessment gates — named owner, purpose, authorized data
     §01 "no portion of that target is attributed to AI without
          evidence" — which is why `cost` carries real weight. It
          is the baseline, and intake is the ONLY moment anyone
          will ever be able to capture it.

   `weight` is how much that slot moves a decision. The weights
   sum to 100, so completeness reads as a percentage. They are
   also the priority order for what to ask next: asking for the
   heaviest unfilled slot is a cheap stand-in for expected
   information gain, which is how task-oriented dialogue systems
   choose their next question.
   ============================================================ */

const SLOTS = [
  { key: 'problem', weight: 26, decides: 'Everything. This is what is read.', decidesAr: 'كل شي. هذا هو الي يُقرأ.',
    probe: 'What happens today, and what goes wrong because of it?', probeAr: 'وش يصير اليوم، ووش الغلط اللي يطلع بسببه؟' },

  { key: 'cost', weight: 15, decides: 'The baseline — and so whether value can ever be proven.', decidesAr: 'خط الأساس — وبالتالي هل يمكن إثبات القيمة أصلاً.',
    probe: 'What does it cost you when it goes wrong — time, a repeat visit, a late payment, a job you did not win?', probeAr: 'وش يكلفك لما يصير غلط — وقت؟ زيارة ثانية؟ دفعة متأخرة؟ شغل ما كسبناه؟' },

  { key: 'frequency', weight: 13, decides: 'Size. An idea with no frequency cannot be ranked against another.', decidesAr: 'الحجم. فكرة بلا تكرار ما تنقارن بغيرها.',
    probe: 'How often does this happen — every day, every week, at month end?', probeAr: 'كم مرة يصير هذا — كل يوم؟ كل أسبوع؟ نهاية الشهر؟' },

  { key: 'where', weight: 11, decides: 'Which department owns it.', decidesAr: 'أي قسم يملكها.',
    probe: 'Where in your work does this happen — at which step?', probeAr: 'وين بالضبط يصير هذا في شغلك — في أي خطوة؟' },

  { key: 'scale', weight: 11, decides: 'Reach, and who would have to adopt the change.', decidesAr: 'الوصول، ومين لازم يتبنى التغيير.',
    probe: 'Who is affected, and roughly how many people?', probeAr: 'مين يتأثر، وكم شخص تقريباً؟' },

  { key: 'others', weight: 9, decides: 'The technical level.', decidesAr: 'المستوى التقني.',
    probe: 'Does any other team touch this, or is it only yours?', probeAr: 'فيه فريق ثاني له علاقة بهذا؟ ولا فقط فريقك؟' },

  { key: 'data', weight: 8, decides: 'Whether the information is reachable and authorized.', decidesAr: 'هل المعلومة متاحة ومصرّح بها.',
    probe: 'Where is the information kept today — a system, a shared file, or in someone\u2019s head?', probeAr: 'وين محفوظة المعلومة اليوم — في نظام؟ في ملف مشترك؟ ولا في رأس شخص؟' },

  { key: 'workaround', weight: 7, decides: 'Whether something simpler already exists.', decidesAr: 'هل فيه شي أبسط موجود أصلاً.',
    probe: 'What do you or your team do about it today instead?', probeAr: 'وش تسوون أنت وفريقك بداله اليوم؟' }
];

const SLOT_TOTAL = SLOTS.reduce((n, s) => n + s.weight, 0);   // 100

/* ---- Stopping rule -------------------------------------------------
   Two conditions, whichever comes first. This is the published
   heuristic from LLM interview systems — end on a slot-filling
   rate, or on a hard turn cap — rather than letting the model
   decide when it has heard enough, which it is bad at.

   COMPLETE_AT is deliberately below 100. Waiting for every slot
   is how an intake turns into an interrogation, and a submission
   form is not an interview. Whatever is still missing after this
   is the receiving department's to ask, and they are better
   placed to ask it.

   MAX_TURNS is the promise the portal makes on screen. With two
   probes a turn, the worst case anyone can ever face is the
   opening box plus four questions. Most ideas finish in one.
   -------------------------------------------------------------------- */
const COMPLETE_AT = 78;
/* ============================================================
   ONE QUESTION, NOT FOUR
   ============================================================
   Four was set when the plan was to fill eight slots. But the
   rules cannot read what somebody wrote - they match keywords
   against an English shadow - so every question they ask is a
   generic one, and asking four generic questions in a row is
   exactly what makes it feel like a form pretending to be a
   chat.

   No platform we looked at interrogates a submitter. Qmarkets
   surfaces related work at submission. Ezassi and Ideyate help
   somebody WRITE their idea. The 2026 write-ups describe turning
   raw input into a business case AFTER it is submitted. Nobody
   asks eight questions at the door.

   So: one. If the rules genuinely cannot route without knowing
   one more thing, they ask for that one thing. Otherwise they
   take what was written and get out of the way.

   The ceiling is higher when a model is reading, because then
   the question is written from what the person actually said.
   ============================================================ */
const MAX_TURNS = 1;
const PROBES_PER_TURN = 1;
const MAX_TURNS_AI = 2;
const PROBES_PER_TURN_AI = 2;

/* ============================================================
   2. readSlots — what has been said so far
   ============================================================
   Runs over the whole conversation, not just the last answer,
   so nothing is ever asked twice. Each test looks for the SHAPE
   of an answer, not for particular words: a list of allowed
   phrasings would be wrong the first time somebody wrote
   normally.
   ============================================================ */


/* ============================================================
   0. ARABIC — the layer that had to exist
   ============================================================
   This portal is for Johnson Controls ARABIA. The people whose
   problems it most needs — technicians, storekeepers, site
   supervisors — write Arabic first.

   Before this layer, every rule below was `\b(english|words)\b`
   against lowercased text, and the tokenizer was /[a-z]/. A
   complete Arabic description of a problem that scored 100% in
   English scored:

       completeness   0%        department   not identified
       evidence      10%        dimension    none
       size         0.1         duplicates   none found

   and the portal then asked the submitter to describe the problem
   he had just spent four lines describing, directly under a line
   promising that nothing already said would be asked again.

   THE APPROACH

   Not a second set of Arabic rules — two rule sets drift, and
   whichever is less used rots. Instead the Arabic is folded into
   the SAME token space the English rules already use: each Arabic
   word is normalised, stripped of its clitics, looked up, and its
   English equivalent appended as a shadow. Every rule, score,
   challenge and similarity measure below then works unchanged, in
   both languages, from one vocabulary kept in one place.

   It also buys cross-language duplicate detection for free: an
   Arabic submission and an English one about the same problem now
   share tokens and meet in the register.

   LIMITS, said plainly: this is a vocabulary, not a parser. It has
   no grammar and no morphological analyser, so an unusual word or
   a heavy dialect spelling simply does not fold and the submission
   degrades to what English it contains. Arabizi (3arabi in Latin
   letters) is handled only for its commonest forms. Both are the
   argument for connecting the model, which reads the sentence.
   ============================================================ */

/* Script normalisation: strip tashkeel and tatweel, unify the alef,
   yeh and teh marbuta, and map Arabic-Indic digits to ASCII so that
   \d and every numeric rule below sees them. */
function normAr(s) {
  return String(s || '')
    .replace(/[\u064B-\u0652\u0670\u0640]/g, '')
    .replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627')
    .replace(/\u0649/g, '\u064A')
    .replace(/\u0629/g, '\u0647')
    .replace(/\u0624/g, '\u0648')
    .replace(/\u0626/g, '\u064A')
    .replace(/[\u0660-\u0669]/g, d => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, d => String(d.charCodeAt(0) - 0x06F0));
}

/* The vocabulary. Keys are NORMALISED Arabic stems without the
   definite article; the lookup strips clitics before matching.
   Values are the English words the rules below already know, so a
   value must stay spelled the way those rules spell it. */
const AR = {
  /* --- the work, and what goes wrong --------------------------- */
  'مشكله':'problem','مشاكل':'problem','خلل':'problem','عطل':'breakdown','اعطال':'breakdown',
  'يتعطل':'breakdown','خربان':'breakdown','تالف':'defect','عيب':'defect','عيوب':'defect',
  'خطا':'error wrong','غلط':'wrong error','اخطاء':'error wrong','صح':'correct',
  'ناقص':'missing','مفقود':'missing','ضايع':'lost','ضاع':'lost','نخسر':'lose','خسرنا':'lost',
  'اضيع':'lose waste','يضيع':'waste lose','هدر':'waste','ضياع':'waste',
  'تاخير':'delay late','متاخر':'late delayed','يتاخر':'delay','انتظار':'wait waiting',
  'ننتظر':'wait','استنى':'wait','وقف':'stopped','توقف':'stopped downtime',
  'اعاده':'repeat again rework','نعيد':'repeat redo again','مكرر':'duplicate repeat',
  'تكرار':'repeat frequency','مرتين':'twice','مرتان':'twice','ثاني':'second again',
  'يدوي':'manual','يدويا':'manually','باليد':'by hand','ندخل':'enter re-enter',
  'ادخال':'enter data entry','نكتب':'type enter','نسخ':'copy','لصق':'paste',

  /* --- cost, money, time --------------------------------------- */
  'تكلفه':'cost','تكاليف':'cost','يكلف':'cost','كلفنا':'cost','خساره':'loss lost',
  'ريال':'sar riyal','ريالات':'sar riyal','الف':'thousand','مليون':'million',
  'غرامه':'penalty fine','غرامات':'penalty fine','مخالفه':'penalty breach',
  'ساعه':'hour','ساعات':'hours','ساعتين':'two hours','دقيقه':'minute','دقائق':'minutes',
  'يوم':'day','ايام':'days','يومين':'two days','اسبوع':'week','اسابيع':'weeks',
  'شهر':'month','شهور':'months','اشهر':'months','سنه':'year','سنوات':'years',
  'اوفرتايم':'overtime','اضافي':'overtime extra','وقت':'time',

  /* --- rate ----------------------------------------------------- */
  'يوميا':'daily every day','كل يوم':'daily every day','اسبوعيا':'weekly every week',
  /* Rate is said as a phrase in Arabic far more often than as one
     word, so the pair lookup needs the phrases themselves. */
  'كل اسبوع':'weekly every week','كل شهر':'monthly every month','كل سنه':'annually',
  'كل ورديه':'every shift','كل زياره':'every visit','كل ساعه':'hourly',
  'في اسبوع':'a week','في يوم':'a day','في شهر':'a month','في سنه':'a year',
  'نهايه شهر':'month-end','بدايه شهر':'month start',
  'شهريا':'monthly every month','سنويا':'annually','دايما':'always constantly',
  'دائما':'always constantly','باستمرار':'constantly','كل مره':'every time',
  'احيانا':'sometimes','نادرا':'rarely','غالبا':'often most','كل':'every each',
  'مره':'time a','مرات':'times','نهايه الشهر':'month-end','نهايه':'end',

  /* --- scale and people ----------------------------------------- */
  'فني':'technician','فنيين':'technicians','فنيه':'technician','مهندس':'engineer',
  'مهندسين':'engineers','موظف':'employee staff','موظفين':'employees staff',
  'عامل':'operator','عمال':'operators','مشرف':'supervisor','مدير':'manager',
  'فريق':'team','فرق':'teams','قسم':'department','اقسام':'departments',
  'ناس':'people','شخص':'person','اشخاص':'people','الجميع':'everyone','كلنا':'we all',
  'كل الفرق':'all teams','المنطقه':'region','منطقه':'region','شركه':'company',

  /* --- Arabic numerals in words --------------------------------- */
  'واحد':'one','اثنين':'two','اثنان':'two','ثلاثه':'three','ثلاث':'three',
  'اربعه':'four','اربع':'four','خمسه':'five','خمس':'five','سته':'six','ست':'six',
  'سبعه':'seven','سبع':'seven','ثمانيه':'eight','ثمان':'eight','تسعه':'nine','تسع':'nine',
  'عشره':'ten','عشر':'ten','عشرين':'twenty','عشرون':'twenty','ثلاثين':'thirty','ثلاثون':'thirty',
  'اربعين':'forty','اربعون':'forty','خمسين':'fifty','خمسون':'fifty','ستين':'sixty',
  'سبعين':'seventy','ثمانين':'eighty','تسعين':'ninety','مايه':'hundred','مئه':'hundred',
  'نص':'half','نصف':'half','ربع':'quarter','بعض':'several few','كثير':'many a lot',
  'قليل':'few','معظم':'most','اغلب':'most','تقريبا':'about roughly',

  /* --- Service --------------------------------------------------- */
  'خدمه':'service','صيانه':'maintenance','موقع':'site','مواقع':'sites','المواقع':'sites',
  'زياره':'visit','زيارات':'visits','زياره ثانيه':'second visit','نروح':'travel go',
  'اروح':'travel go','نسوق':'drive','اسوق':'drive','طلعه':'trip','طلعات':'trips',
  'رحله':'trip','مشوار':'trip','قطع':'parts spare','قطعه':'part','قطع غيار':'spare parts',
  'غيار':'spare','مستودع':'warehouse depot store','مخزن':'warehouse store',
  'عده':'toolkit','سياره':'van vehicle','تصليح':'repair','اصلاح':'repair',
  'تركيب':'installed installation','مكيف':'hvac chiller','تكييف':'hvac','تبريد':'chiller cooling',
  'ضمان':'warranty','بلاغ':'call-out','بلاغات':'call-out','طوارئ':'emergency',

  /* --- Manufacturing ---------------------------------------------- */
  'انتاج':'production','مصنع':'factory plant','تصنيع':'manufacturing','خط':'line',
  'خط الانتاج':'production line','ورديه':'shift','ورديات':'shifts','ماكينه':'machine',
  'مكاين':'machines','تجميع':'assembly','مخرجات':'output',

  /* --- Quality ----------------------------------------------------- */
  'جوده':'quality','فحص':'inspection inspect','تفتيش':'inspection','معاينه':'inspect',
  'مطابقه':'conformance','عدم مطابقه':'non-conformance','مواصفه':'standard',
  'معيار':'standard','ايزو':'iso','تدقيق':'audit','مراجعه':'audit review',
  'معايره':'calibration','اعاده عمل':'rework','خرده':'scrap',

  /* --- Finance ------------------------------------------------------ */
  'فاتوره':'invoice','فواتير':'invoices','محاسبه':'accounting','مالي':'finance',
  'ماليه':'finance','دفع':'payment pay','دفعه':'payment','مدفوعات':'payments',
  'تحصيل':'collection','مستحقات':'receivables','ميزانيه':'budget','تكلفه فعليه':'actual cost',
  'سند':'voucher','امر شراء':'purchase order','طلب شراء':'purchase requisition',
  'مورد':'supplier vendor','موردين':'suppliers','اعتماد':'approval approved',
  'معتمد':'approved','معتمده':'approved','موافقه':'approval','يعتمد':'approve',

  /* --- Strategy / Council -------------------------------------------- */
  'استراتيجيه':'strategy','استراتيجي':'strategic','هدف':'target goal','اهداف':'targets',
  'خطه':'plan','نمو':'growth','توسع':'expansion','مجلس':'council','ادراه عليا':'top management',

  /* --- IT -------------------------------------------------------------- */
  'نظام':'system','انظمه':'systems','برنامج':'application software','تطبيق':'application app',
  'ساب':'sap','اوراكل':'oracle','اكسل':'excel spreadsheet','شيربوينت':'sharepoint',
  'شير بوينت':'sharepoint','قاعده بيانات':'database','سيرفر':'server','شبكه':'network',
  'ايميل':'email mailbox','بريد':'email mailbox','صلاحيه':'access permission login',
  'صلاحيات':'access permissions','دخول':'access entry','كلمه مرور':'password',
  'بيانات':'data','ملف':'file','ملفات':'files','شيت':'sheet spreadsheet',
  'داشبورد':'dashboard','لوحه':'dashboard','تقرير':'report','تقارير':'reports',
  'اتمته':'automation automate','اوتوميشن':'automation','ذكاء اصطناعي':'ai',

  /* --- Sales / commercial ------------------------------------------------ */
  'مبيعات':'sales','بيع':'sell sales','عميل':'customer client','عملاء':'customers',
  'زبون':'customer','عرض سعر':'quote quotation','عرض':'quote proposal','تسعير':'pricing quote',
  'مناقصه':'tender','مناقصات':'tenders','عطاء':'bid tender','استفسار':'enquiry',
  'استفسارات':'enquiries','طلب عرض':'rfq','فرصه':'opportunity','فرص':'opportunities',
  'صفقه':'deal order','عقد':'contract','عقود':'contracts','ايراد':'revenue',

  /* --- HR ------------------------------------------------------------------ */
  'موارد بشريه':'hr human resources','توظيف':'recruitment hiring','تعيين':'hiring',
  'اجازه':'leave vacation','رواتب':'payroll salary','راتب':'salary','دوام':'attendance shift',
  'حضور':'attendance','استقاله':'resignation','ترقيه':'promotion','تقييم':'appraisal evaluation',

  /* --- Security ------------------------------------------------------------- */
  'امن':'security','امني':'security','سلامه':'safety','حادث':'incident accident',
  'حوادث':'incidents','اصابه':'injury','خطر':'risk hazard','مخاطر':'risk',
  'تصريح':'permit','بطاقه':'badge','كاميرا':'camera cctv','اختراق':'breach',

  /* --- Training -------------------------------------------------------------- */
  'تدريب':'training','دوره':'course training','تاهيل':'qualification training',
  'شهاده':'certificate certification','مهاره':'skill','تعلم':'learning',
  'موظف جديد':'new joiner','توعيه':'awareness',

  /* --- Continuous improvement -------------------------------------------------- */
  'تحسين':'improvement improve','تطوير':'development improve','كفاءه':'efficiency',
  'اجراء':'process procedure','اجراءات':'process procedures','عمليه':'process',
  'سير العمل':'workflow','خطوه':'step','خطوات':'steps','مرحله':'stage',

  /* --- Marketing ---------------------------------------------------------------- */
  'تسويق':'marketing','حمله':'campaign','علامه تجاريه':'brand','موقع الكتروني':'website',
  'سوشال':'social media','محتوى':'content',

  /* --- Legal --------------------------------------------------------------------- */
  'قانوني':'legal','قانون':'law legal','بند':'clause','التزام':'obligation compliance',
  'امتثال':'compliance','لائحه':'regulation','نزاع':'dispute','مطالبه':'claim',

  /* --- where / when ------------------------------------------------------------------ */
  'قبل':'before','بعد':'after','عند':'at','اثناء':'during','خلال':'during',
  'مكتب':'office','المكتب':'office','ميدان':'field','ميداني':'field',
  'تسليم':'handover delivery','استلام':'receipt handover','بدايه':'start','نهايه الشهر':'month-end',

  /* --- judgement words the challenge layer looks for ------------------------------------ */
  'بطيء':'slow','بطي':'slow','بطيئه':'slow','ياخذ وقت':'too long','طويل':'too long',
  'صعب':'difficult hard','متعب':'painful tedious','مزعج':'painful','فوضى':'nightmare',
  'سيء':'bad','مره كثير':'a lot','كارثه':'nightmare','مستحيل':'impossible',

  /* --- "we need X" — solution-shaped -------------------------------------------------- */
  'نحتاج':'we need','نبغى':'we need','نبي':'we need','ابغى':'i need','لازم':'must have to',
  'المفروض':'should','يفترض':'should','ضروري':'we need must','اقترح':'propose suggest','فكره':'idea',
  'حل':'solution fix','نسوي':'build make','نبني':'build','ننشئ':'create build',

  /* --- blame --------------------------------------------------------------------------- */
  'ما يهتم':'does not care','مو مهتم':'does not care','مهمل':'careless lazy',
  'ما يسوي شي':'does nothing','كسول':'lazy','يتجاهل':'ignores','ما يرد':'does not reply',
  'ما حد':'nobody','محد':'nobody','احد':'somebody',

  /* --- the customer feels it ------------------------------------------------------------- */
  'شكوى':'complaint complain','شكاوى':'complaints','يشتكي':'complain',
  'تصعيد':'escalation escalate','سمعه':'reputation','رضا':'satisfaction',
  'وعد':'promise','التزام موعد':'sla','موعد':'deadline date'
};

/* The commonest Arabizi forms. Not a transliteration engine: the
   aim is that a phone-typed "ma3 el 3omala" is not simply invisible. */
const ARABIZI = {
  'mushkila':'problem','moshkela':'problem','mushkil':'problem',
  'yom':'day','youm':'day','esboo3':'week','osboo3':'week','shahr':'month',
  'fanni':'technician','fanniyeen':'technicians','mohandis':'engineer',
  '3ameel':'customer','3omala':'customers','zabon':'customer',
  'maw2i3':'site','mawqi3':'site','mawaqi3':'sites','maktab':'office',
  'ziyara':'visit','ziyarat':'visits','qit3a':'part','qita3':'parts',
  'mustawda3':'warehouse','makhzan':'warehouse','fatoora':'invoice','fawateer':'invoices',
  'nizam':'system','taqreer':'report','bayanat':'data','mo3tamad':'approved',
  'ta2kheer':'delay','intizar':'wait','ghalat':'wrong','khata':'error',
  'kteer':'many','katheer':'many','shway':'few','nos':'half',
  'lazem':'we need must','nabi':'we need','nabgha':'we need','ne7taj':'we need',
  'batee2':'slow','batee':'slow','sa3b':'difficult','ta3ban':'painful',
  'shakwa':'complaint','salama':'safety','jawda':'quality','siyana':'maintenance'
};

/* Clitics. Arabic glues the article and single-letter prepositions
   and conjunctions onto the front of a word, and possessives onto
   the back, so the surface form of one stem has many spellings. */
const AR_PRE = ['وال', 'فال', 'بال', 'كال', 'لل', 'ال', 'و', 'ف', 'ب', 'ك', 'ل'];
const AR_SUF = ['هما', 'كما', 'هم', 'هن', 'كم', 'نا', 'ها', 'ات', 'ون', 'ين', 'يه', 'ه', 'ك', 'ي'];

function arLookup(w) {
  if (AR[w]) return AR[w];
  for (const p of AR_PRE) {
    if (w.length > p.length + 1 && w.startsWith(p)) {
      const b = w.slice(p.length);
      if (AR[b]) return AR[b];
      for (const sf of AR_SUF) {
        if (b.length > sf.length + 1 && b.endsWith(sf) && AR[b.slice(0, -sf.length)]) return AR[b.slice(0, -sf.length)];
      }
    }
  }
  for (const sf of AR_SUF) {
    if (w.length > sf.length + 1 && w.endsWith(sf) && AR[w.slice(0, -sf.length)]) return AR[w.slice(0, -sf.length)];
  }
  return '';
}

/* Two-word phrases first ("قطع غيار" is spare parts, not parts and
   a change of clothes), then single words. */
function arShadow(s) {
  const norm = normAr(s).toLowerCase();
  const raw = norm.match(/[\u0621-\u064A]+/g) || [];
  const out = [];
  for (let i = 0; i < raw.length; i++) {
    if (i + 1 < raw.length) {
      const pair = raw[i] + ' ' + raw[i + 1];
      if (AR[pair]) { out.push(AR[pair]); i++; continue; }
      const bare = pair.replace(/^ال/, '').replace(/ ال/g, ' ');
      if (AR[bare]) { out.push(AR[bare]); i++; continue; }
    }
    const hit = arLookup(raw[i]);
    if (hit) out.push(hit);
  }
  (norm.match(/[a-z0-9]{3,}/g) || []).forEach(w => { if (ARABIZI[w]) out.push(ARABIZI[w]); });
  return out.join(' ');
}

function hasArabic(s) { return /[\u0621-\u064A]/.test(String(s || '')); }

/* Everything below reads folded text. The original is kept because
   word counts, quoting and display must use what the person wrote,
   never the shadow. */
function fold(s) {
  const str = normAr(s);
  const sh = arShadow(s);
  return sh ? str + ' \n ' + sh : str;
}

const NUM_WORD = 'one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|dozen';
/* A figure, however it was written. Counting only digits as evidence
   penalised everyone who writes "forty technicians" instead of "40". */
const NUM = new RegExp('\\b(\\d+|' + NUM_WORD + ')\\b', 'i');
const NUMBERISH = new RegExp('\\b(\\d+|' + NUM_WORD + '|few|several|couple|most|every|all|half)\\b', 'i');

function readSlots(text) {
  /* Tests run on the folded text so the Arabic rules fire; the word
     count runs on what the person actually wrote, because the shadow
     would otherwise make every Arabic submission look longer than it
     is and skip the "there is not much here" check. */
  const t = ' ' + fold(text).toLowerCase().replace(/\s+/g, ' ') + ' ';
  const words = String(text || '').trim().split(/\s+/).filter(Boolean).length;
  const has = re => re.test(t);

  return {
    /* Enough said to route on. Eight words is about one real
       sentence; below that there is nothing to read. */
    problem: words >= 8 && /[a-z\u0621-\u064A]/.test(t),

    /* A cost is a consequence with a size, or any figure at all.
       "It is annoying" is not a cost; "we drive back" is. */
    cost: (has(/\b(cost|costs|lose|lost|losing|late|delay|delayed|miss|missed|wast|rework|redo|repeat|again|twice|second (visit|trip|time)|penalt|charge|overtime|idle|stuck|waiting|wait|scrap|write.?off|complain|escalat)/)
           && has(NUMBERISH))
          || has(/\b(\d+\s*(hours?|hrs?|days?|weeks?|months?|minutes?|mins?|%|percent|sar|riyals?|usd|dollars?|k\b|m\b))/)
          || has(/\b(sar|riyal|penalt|write.?off|lost (the )?(job|bid|tender|order|customer))/),

    /* A rate, not a vague "often". */
    frequency: has(/\b(every|each|daily|weekly|monthly|quarterly|annually|hourly|per (day|week|month|year|shift|visit|order|invoice)|a (day|week|month|year)|times a|continuous|constantly|all the time|end of (the )?(month|week|quarter)|month.?end|year.?end|every time|whenever)\b/)
               || has(/\b\d+\s*(times|a day|a week|a month|per)/),

    /* A place in the work: a step, a moment, or a named system. */
    where: has(/\b(when|before|after|during|while|at (the )?(start|end|month|site|gate|desk)|in the (field|office|plant|factory|warehouse|workshop)|on (site|arrival|delivery)|month.?end|hand ?over|at the point|step|stage|process|cycle)\b/),

    /* Who, and how many. "Everyone" counts: it is a real answer. */
    scale: has(/\b(team|teams|people|person|persons|staff|employee|colleague|technician|engineer|operator|supervisor|manager|department|customer|client|supplier|buyer|everyone|everybody|all of us|we all|new joiner|whole)\b/)
           && has(NUMBERISH),

    /* Other teams, or a clear "no". A clear no is an answer. */
    others: has(/\b(procurement|finance|hr|it|legal|quality|sales|service|engineering|production|manufactur|warehouse|logistics|security|training|marketing|strategy|another team|other team|other department|across department|both teams|two teams|downstream|upstream)\b/)
            || has(/\b(only (me|us|mine|ours|my team|our team)|just (me|us|my team|our team)|nobody else|no one else|no other team|only our|within (my|our) team)\b/),

    /* Where the information lives. "In someone's head" is the
       most useful answer this slot can get, so it counts. */
    data: has(/\b(system|sap|erp|crm|excel|spreadsheet|sheet|email|mailbox|outlook|sharepoint|teams|folder|file|drive|database|portal|app|software|paper|printed|notebook|whiteboard|memory|head|remember|nobody (knows|records)|not (recorded|written|logged)|verbal|phone)\b/),

    /* What they do instead — the manual step we would replace. */
    workaround: has(/\b(we (call|phone|email|check|ask|chase|follow|copy|re.?type|re.?enter|print|walk|visit|wait|guess|remember)|by hand|manually|manual|work ?around|double check|second check|chase|follow up|forward|copy and paste|cross.?check|reconcile)\b/)
  };
}

function completeness(filled) {
  return SLOTS.reduce((n, s) => n + (filled[s.key] ? s.weight : 0), 0);
}

/* ============================================================
   3. nextProbes — what to ask next, and when to stop
   ============================================================ */

/* opts.maxTurns  the ceiling for whoever is reading. The rules get
                  one because their questions are generic; a model
                  gets four because its questions are written from
                  what this person actually said. Without this the
                  rules' ceiling silently governed the model too,
                  and a connected model got exactly one turn.

   opts.trustScore  whether the completeness score may END the
                  conversation early. It is counted by matching
                  keywords against an English shadow, which is a
                  fine way to decide what the RULES should ask
                  next and no basis at all for overruling
                  something that actually read the text. When a
                  model is reading, only the ceiling stops it -
                  and the model itself, by returning no questions
                  when it is satisfied.

   The score is still computed either way: the reviewer's record
   says how complete the description was at intake, and that is
   true regardless of who did the asking. */
function nextProbes(text, turn, opts) {
  const maxTurns = (opts && opts.maxTurns) || MAX_TURNS;
  const trustScore = !opts || opts.trustScore !== false;
  const filled = readSlots(text);
  const score = completeness(filled);

  const done = (trustScore && score >= COMPLETE_AT) || turn >= maxTurns;
  const missing = SLOTS.filter(s => !filled[s.key]);          // already in weight order
  const probes = done ? [] : missing.slice(0, PROBES_PER_TURN);

  return {
    filled, score, done, probes,
    /* What the portal gives up on asking, and hands to the
       department instead. Shown to both, so neither is surprised. */
    conceded: done ? missing.map(s => s.key) : []
  };
}

/* ============================================================
   4. CHALLENGES — where the portal pushes back
   ============================================================
   Mohammed Gad's words were "challenge and refine the idea".
   A challenge is NOT another question: it is one line that says
   what is weak and what would make it strong, and the person can
   ignore it. At most one is ever shown, because a wall of
   criticism on a first submission is how you teach people not to
   submit a second one.

   Each test looks for a failure PATTERN, with a counter-test so
   it does not fire on a sentence that merely contains the words.
   ============================================================ */

const CHALLENGES = [
  { id: 'blame',
    test: t => /\b(they (never|always|don'?t|do not|refuse|forget|fail)|nobody (bothers|cares|checks)|lazy|incompetent|useless|careless|their fault|because of (them|him|her)|the (\w+ )?team (never|always|doesn'?t|don'?t))\b/i.test(t),
    line: 'This is written as a problem with people.',
    why: 'A system cannot be built to make somebody care. It can be built to make the right thing the easy thing \u2014 but only if the step that lets the mistake through is described.',
    ask: 'Which step in the process lets this happen \u2014 what would have to be in front of them for it to go right?' ,
    lineAr: 'هذا يقرأ كشكوى على أشخاص، مو كوصف لمشكلة في النظام.',
    whyAr: 'ما نقدر نبني شي يخلي أحداً يهتم. لكن نقدر نبني شي يخلي الخطوة الصح هي الأسهل، أو يخلي الخطوة الناقصة ظاهرة لمن تُنسى.',
    askAr: 'وش الخطوة الي تُنسى أو تنعمل غلط — بغض النظر عن مين سواها؟' },

  { id: 'solution',
    /* "We need a dashboard" tells a reviewer nothing about what
       is wrong. The counter-test lets it pass when the problem
       is described too. */
    test: t => /\b(we need|we should|we want|can we (get|have|build)|i want|please (build|create|make)|implement|install|buy|a new (system|tool|app|dashboard|portal|bot)|an? (ai|chatbot|dashboard|app|automation|power ?bi|portal))\b/i.test(t)
            && !/\b(because|so that|today|currently|at the moment|right now|the problem|goes wrong|we lose|we miss|we have to|ends up)\b/i.test(t),
    line: 'This reads as a solution rather than a problem.',
    why: 'Name the solution and the review can only say yes or no to that one thing. Describe what goes wrong and somebody may know a simpler fix, or spot that four teams have the same problem.',
    ask: 'What goes wrong today, if nobody builds anything?' ,
    lineAr: 'هذا يقرأ كحل، مو كمشكلة.',
    whyAr: 'لو سميت الحل، المراجعة ما تقدر إلا تقول نعم أو لا لذلك الشي بالذات. ولو وصفت الي يطلع غلط، يمكن أحد يعرف حلاً أبسط، أو ينتبه إن أربعة فرق عندهم نفس المشكلة.',
    askAr: 'وش يصير غلط اليوم، لو ما أحد بنى أي شي؟' },

  { id: 'unmeasured',
    /* A RATE is a measurement. Without the second clause this fired at
       somebody who had just answered "a full day every week" — telling
       a person you got nothing measurable immediately after they gave
       you something measurable is the surest way to lose them, and the
       judgement word that triggered it was usually in their FIRST
       message, already answered by their second. */
    test: t => /\b(slow|too long|forever|ages|a lot|lots|huge|massive|always|never|constantly|inefficien|waste|tedious|painful|nightmare|difficult|hard)\b/i.test(t)
            && !NUM.test(t) && !readSlots(t).frequency,
    line: 'Every word here is a judgement, and none of it is a measurement.',
    why: 'Section 01 says no part of the growth target may be attributed to AI without evidence. Evidence means a number taken BEFORE anything changes \u2014 and the only person who can give it is you, now.',
    ask: 'Put any number on it: minutes, times a week, people, riyals. A rough one is worth more than none.' ,
    lineAr: 'كل كلمة هنا حكم، وما فيه ولا قياس واحد.',
    whyAr: 'البند ٠١ يقول ما يُنسب أي جزء من الهدف للذكاء الاصطناعي بلا دليل. والدليل رقم يُؤخذ قبل ما يتغير أي شي — والوحيد الي يقدر يعطيه هو أنت، الحين.',
    askAr: 'حط أي رقم: دقائق، مرات في الأسبوع، أشخاص، ريالات. رقم تقريبي أفضل من لا شي.' },

  /* Last, and short. Where a judgement with no number is also brief,
     "put a number on it" is worth more than "write more", so this only
     catches what is too short to say anything at all. */
  { id: 'thin',
    test: t => String(t).split('\n')[0].trim().split(/\s+/).filter(Boolean).length < 10,
    line: 'There is not much here yet.',
    why: 'Short submissions are the ones closed without a decision, because the reviewer cannot tell what is being asked.',
    ask: 'Two or three sentences is plenty. What happens, and what does it cost when it does?' ,
    lineAr: 'ما فيه كثير هنا لحد الآن.',
    whyAr: 'الإرسالات القصيرة هي الي تُقفل بلا قرار، لأن المراجع ما يقدر يعرف وش المطلوب.',
    askAr: 'جملتين أو ثلاث تكفي. وش يصير، ووش يكلف لما يصير؟' }
];

function challengeFor(text, alreadyShown) {
  /* Folded, so "نحتاج داشبورد" trips the solution-shaped challenge
     exactly as "we need a dashboard" does. The `thin` test below
     measures the original, not the shadow. */
  const t = fold(text);
  return CHALLENGES.find(c => !alreadyShown.includes(c.id) && c.test(t)) || null;
}

/* ============================================================
   5. DEPARTMENTS — the thirteen routing destinations
   ============================================================
   `owns`  explains a routing to the submitter, and is the text
           handed to the model so page and worker cannot drift.
   `ask`   the one thing this department needs that no other does.
   `match` keyword stems for the offline engine. No closing \b,
           on purpose: with one, "invoice" fails to match
           "invoices" and the idea routes nowhere.
   ============================================================ */

const DEPARTMENTS = [
  { name: 'Service', owns: 'field service, installed equipment, customer sites and call-outs', ownsAr: 'الخدمة الميدانية والمعدات المركّبة ومواقع العملاء والبلاغات',
    ask: 'Which sites, customers or equipment does this affect?',
    match: /\b(service|technician|engineer visit|field|site|depot|call ?out|maintenance|spare|parts?\b|breakdown|repair|installed|warranty|chiller|hvac|trip|van|toolkit)/i },

  { name: 'Manufacturing', owns: 'production lines, assembly, plant output and scheduling', ownsAr: 'خطوط الإنتاج والتجميع ومخرجات المصنع والجدولة',
    ask: 'Which production line or stage is affected?',
    match: /\b(production|manufactur|assembly|plant|factory|shop floor|output|shift|machine|downtime|\bwip\b)/i },

  { name: 'Quality', owns: 'standards, inspection, non-conformance and audits', ownsAr: 'المعايير والفحص وحالات عدم المطابقة والتدقيق',
    ask: 'Which standard, control point or inspection does this touch?',
    match: /\b(quality|defect|non.?conformance|\bncr\b|inspect|audit|\biso\b|standard|rework|scrap|calibration|tolerance)/i },

  { name: 'Finance', owns: 'invoicing, payment, costing, budgets and closing', ownsAr: 'الفوترة والدفع والتكاليف والميزانيات والإقفال',
    ask: 'Which financial process and which period does this affect?',
    match: /\b(invoice|payment|costing|budget|finance|accounting|ledger|receivable|payable|margin|month end|cash|reconcil)/i },

  { name: 'Strategy', owns: 'market analysis, planning and corporate initiatives', ownsAr: 'تحليل السوق والتخطيط والمبادرات المؤسسية',
    ask: 'Which decision or planning cycle depends on this?',
    match: /\b(strategy|strategic|market|competitor|planning|forecast|growth|expansion|business case|portfolio)/i },

  { name: 'IT', owns: 'systems, access, infrastructure and integrations', ownsAr: 'الأنظمة والصلاحيات والبنية التحتية والتكاملات',
    ask: 'Which system or application is involved, and who administers it today?',
    match: /\b(software|application|access|login|password|server|network|integration|\bsap\b|\berp\b|licen[cs]e|database|it team|helpdesk|interface)/i },

  { name: 'Sales', owns: 'enquiries, tenders, quotations and customer relationships', ownsAr: 'الاستفسارات والمناقصات وعروض الأسعار وعلاقات العملاء',
    ask: 'Which customers or opportunities are affected, and roughly how many?',
    match: /\b(sales|enquir|inquir|tender|bid\b|quotation|quote|proposal|lead time|sales lead|opportunit|pipeline|customer request|customer enquir|rfq|rfp|win rate|account manager)/i },

  { name: 'HR', owns: 'hiring, employee records, policy and employee services', ownsAr: 'التوظيف وسجلات الموظفين والسياسات وخدمات الموظفين',
    ask: 'Which employee group does this affect?',
    match: /\b(\bhr\b|employee|staff|hiring|recruit|onboard|joiner|leave request|payroll|appraisal|resignation|headcount)/i },

  { name: 'Security', owns: 'site security, safety, access control and incident reporting', ownsAr: 'أمن المواقع والسلامة والتحكم بالدخول والإبلاغ عن الحوادث',
    ask: 'Which site, area or asset does this concern?',
    /* safety|accident|injur|hazard|permit were missing until an Arabic
       test routed two safety incidents and a work-permit delay to IT on
       the word "access". The same sentence in English did the same. */
    match: /\b(security|safety|accident|injur|hazard|\bppe\b|work permit|permit to work|permit|guard|badge|gate pass|cctv|surveillance|incident|intrusion|visitor|access control|patrol)/i },

  { name: 'Training', owns: 'courses, certification and competency', ownsAr: 'الدورات والشهادات والجدارات',
    ask: 'Which role or competency is this training for?',
    match: /\b(training|course|certif|competenc|skill|workshop|induction|learning|qualification|refresher)/i },

  { name: 'Continuous Improvement', owns: 'process mapping, KPIs and improvement projects', ownsAr: 'رسم العمليات ومؤشرات الأداء ومشاريع التحسين',
    ask: 'Has this process been mapped, and what does its KPI say today?',
    match: /\b(improvement|kaizen|lean|six sigma|process map|\bkpi\b|waste|cycle time|bottleneck|standard work|\bvsm\b)/i },

  { name: 'Marketing', owns: 'brand, campaigns and communications', ownsAr: 'العلامة التجارية والحملات والاتصال',
    ask: 'Which audience or channel does this concern?',
    match: /\b(marketing|brand|campaign|advertis|social media|website|content|communication|exhibition|collateral)/i },

  { name: 'Legal', owns: 'contracts, compliance and obligations', ownsAr: 'العقود والامتثال والالتزامات',
    ask: 'Which contract type or obligation is involved?',
    match: /\b(legal|contract|clause|liabilit|complian|regulation|agreement|terms|dispute|penalt|warranty claim)/i }
];

const DEPT_NAMES = DEPARTMENTS.map(d => d.name);
const deptNamed = n => DEPARTMENTS.find(d => d.name === n) || null;

function routeOf(text) {
  const scored = DEPARTMENTS
    .map(d => ({ d, hits: (fold(text).match(new RegExp(d.match.source, 'gi')) || []).length }))
    .filter(x => x.hits > 0)
    .sort((a, b) => b.hits - a.hits);
  if (!scored.length) return { dept: null, why: '', rival: null };
  return {
    dept: scored[0].d,
    /* Both languages are composed here rather than in the page,
       because the sentence is built from the department's own
       description and only the engine holds that. The department
       NAME stays English in both: it is the organisation's own name
       for itself, and a reviewer and a technician discussing
       "Service" should be saying the same word. */
    why: 'This is about ' + scored[0].d.owns + ', which ' + scored[0].d.name + ' owns.',
    whyAr: '\u0647\u0630\u064a \u0639\u0646 ' + (scored[0].d.ownsAr || scored[0].d.owns) + '\u060c \u0648\u0647\u0630\u0627 \u0634\u063a\u0644 ' + scored[0].d.name + '.',
    /* A close second is worth saying out loud. Silent arbitration
       between two plausible owners is how an idea ends up in the
       wrong queue and nobody can see why. */
    /* A genuine rival, not a word that happened to appear. It has to
       stand on at least two hits AND be within a quarter of the
       leader; naming a weak second on one shared word is noise, and
       noise here discredits every routing the page gets right. */
    rival: (scored[1] && scored[1].hits >= 2 && scored[1].hits >= scored[0].hits * 0.75)
      ? scored[1].d.name : null
  };
}

/* ============================================================
   6. levelOf — L1 / L2 / L3
   ============================================================
   Unchanged from the IT request model. Scope and impact, never
   effort. The submitter's own answer about other teams is the
   primary signal, so the reason can quote them back to
   themselves instead of asserting something they cannot check.
   ============================================================ */

/* The level CODE (L1/L2/L3) is the same in both languages on purpose:
   it is what the Council's own paper calls these, and a reviewer and
   a technician discussing "L2" should be saying the same word. Only
   the words around it change. */
const LEVELS = {
  L1: { label: 'L1 · Service request', short: 'Service request',
        labelAr: 'L1 · طلب خدمة', shortAr: 'طلب خدمة',
        blurb: 'An existing service, access or permission. Straight to the queue, no review.',
        blurbAr: 'خدمة موجودة أو صلاحية أو إذن. تروح للطابور مباشرة، بلا مراجعة.', effort: 1 },
  L2: { label: 'L2 · Delivery project', short: 'Delivery project',
        labelAr: 'L2 · مشروع تنفيذ', shortAr: 'مشروع تنفيذ',
        blurb: 'A bounded piece of build work inside one department.',
        blurbAr: 'شغل بناء محدود داخل قسم واحد.', effort: 3 },
  L3: { label: 'L3 · Key project', short: 'Key project',
        labelAr: 'L3 · مشروع رئيسي', shortAr: 'مشروع رئيسي',
        blurb: 'Two or more systems, a shared process, or more than one department. Needs a sponsor.',
        blurbAr: 'نظامين أو أكثر، أو إجراء مشترك، أو أكثر من قسم. يحتاج راعي.', effort: 5 }
};
const LEVEL_NAMES = ['L1', 'L2', 'L3'];

function levelOf(text, ownDept) {
  const t = ' ' + String(text).toLowerCase() + ' ';

  /* The receiving department's own name, and the words that stand in
     for it, are not evidence of a second department. */
  const self = new Set((ownDept || '').toLowerCase().split(/\s+/).filter(Boolean));
  if (ownDept === 'Continuous Improvement') ['improvement', 'continuous'].forEach(w => self.add(w));
  if (ownDept === 'Manufacturing') ['production', 'plant', 'factory'].forEach(w => self.add(w));
  if (ownDept === 'Service') ['service', 'field'].forEach(w => self.add(w));

  const named = (t.match(/\b(procurement|finance|hr|legal|quality|sales|service|engineering|production|warehouse|logistics|security|training|marketing|estimation|receiving|maintenance)\b/g) || [])
    .filter(w => !self.has(w));
  const denied = /\b(only (me|us|mine|ours|my team|our team)|just (me|us|my team|our team)|nobody else|no one else|no other team|within (my|our) team)\b/.test(t);

  if (named.length && !denied) {
    const uniq = [...new Set(named)];
    return { level: 'L3',
      why: 'You named ' + uniq.slice(0, 3).join(', ') + ', so more than one department has to change how it works.',
      whyAr: '\u0630\u0643\u0631\u062a ' + uniq.slice(0, 3).join('\u060c ') + '\u060c \u0641\u0623\u0643\u062b\u0631 \u0645\u0646 \u0642\u0633\u0645 \u0644\u0627\u0632\u0645 \u064a\u063a\u064a\u0631 \u0637\u0631\u064a\u0642\u0629 \u0634\u063a\u0644\u0647.' };
  }
  if (/\b(access|permission|approval to|reset|unlock|add (a )?user|existing report|already exists|already have|an account|licen[cs]e)\b/.test(t)
      && !/\b(build|create|new report|new system|automat|integrat)\b/.test(t)) {
    return { level: 'L1', why: 'An existing service or permission, with no build work described.',
             whyAr: '\u062e\u062f\u0645\u0629 \u0645\u0648\u062c\u0648\u062f\u0629 \u0623\u0648 \u0635\u0644\u0627\u062d\u064a\u0629\u060c \u0648\u0645\u0627 \u0641\u064a\u0647 \u0634\u063a\u0644 \u0628\u0646\u0627\u0621 \u0645\u0648\u0635\u0648\u0641.' };
  }
  return { level: 'L2', why: 'Build work inside one department, on information that department already holds.',
           whyAr: '\u0634\u063a\u0644 \u0628\u0646\u0627\u0621 \u062f\u0627\u062e\u0644 \u0642\u0633\u0645 \u0648\u0627\u062d\u062f\u060c \u0639\u0644\u0649 \u0645\u0639\u0644\u0648\u0645\u0627\u062a \u0627\u0644\u0642\u0633\u0645 \u0639\u0646\u062f\u0647 \u0623\u0635\u0644\u0627\u064b.' };
}

/* ============================================================
   7. alignOf — which value dimension this serves
   ============================================================
   Independent reviews of Brightidea, Sideways 6 and Qmarkets all
   say the same thing: strategic alignment coaching VISIBLE TO
   THE SUBMITTER is not a core capability of any of them. It is
   also exactly what §02 asks for. So the portal tells the person
   which part of the strategy their idea serves, in one line,
   at the moment they submit it.

   >>> PROVISIONAL. These four must be replaced with §02's own
   >>> rows once the Council confirms them. The mechanism is the
   >>> point; the labels are placeholders.
   ============================================================ */

const DIMENSIONS = [
  { name: 'Growth', nameAr: 'النمو', owns: 'winning more work, and winning it faster',
    match: /\b(tender|bid\b|quote|quotation|proposal|enquir|inquir|sales lead|opportunit|sales|win rate|won|lost (the )?(job|bid|order|tender|customer)|market share|revenue|pipeline|rfq|rfp|new business)/i,
    line: 'It touches work we win or lose, which is the side of the target the Council is counting.',
    lineAr: 'تمسّ شغلاً نكسبه أو نخسره، وهذا الجانب اللي يعدّه المجلس من الهدف.' },

  { name: 'Cost and productivity', nameAr: 'التكلفة والإنتاجية', owns: 'the same output with less repeated work',
    match: /\b(time|hours|manual|manually|by hand|re.?type|re.?enter|duplicate|repeat|rework|twice|again|chase|follow up|wait|idle|delay|overtime|efficien|waste|headcount)/i,
    line: 'It removes repeated work, which is the dimension that is easiest to prove and easiest to overstate.',
    lineAr: 'تشيل شغلاً مكرراً، وهذا البعد أسهل شي يُثبت وأسهل شي يُبالغ فيه.' },

  { name: 'Risk and compliance', nameAr: 'المخاطر والالتزام', owns: 'what it costs us when something goes wrong',
    match: /\b(safety|incident|complian|regulat|audit|\biso\b|penalt|liabilit|contract|legal|breach|non.?conformance|\bncr\b|defect|warranty|claim|fine|exposure)/i,
    line: 'It touches an obligation, so the cost of doing nothing is not zero.',
    lineAr: 'تمسّ التزاماً، فتكلفة عدم العمل مو صفر.' },

  { name: 'Customer experience', nameAr: 'تجربة العميل', owns: 'what the customer feels',
    match: /\b(customer|client|complain|response time|sla|late delivery|second visit|call ?out|satisfaction|escalat|reputation|promise)/i,
    line: 'The customer feels this one, which is the hardest value to put a number on and the most expensive to ignore.',
    lineAr: 'العميل يحسّ بهذي، وهي أصعب قيمة يوضع لها رقم وأغلى واحدة تُتجاهل.' }
];

function alignOf(text) {
  const scored = DIMENSIONS
    .map(x => ({ x, hits: (fold(text).match(new RegExp(x.match.source, 'gi')) || []).length }))
    .filter(v => v.hits > 0)
    .sort((a, b) => b.hits - a.hits);
  if (!scored.length) {
    return { name: null,
      line: 'No clear link to a strategic dimension yet. That is not a rejection — it means the case has to be made on the department\u2019s own terms.',
      lineAr: '\u0645\u0627 \u0641\u064a\u0647 \u0631\u0628\u0637 \u0648\u0627\u0636\u062d \u0628\u0628\u0639\u062f \u0627\u0633\u062a\u0631\u0627\u062a\u064a\u062c\u064a \u0644\u062d\u062f \u0627\u0644\u0622\u0646. \u0648\u0647\u0630\u0627 \u0645\u0648 \u0631\u0641\u0636 \u2014 \u064a\u0639\u0646\u064a \u0627\u0644\u062d\u062c\u0629 \u0644\u0627\u0632\u0645 \u062a\u064f\u0628\u0646\u0649 \u0639\u0644\u0649 \u0634\u0631\u0648\u0637 \u0627\u0644\u0642\u0633\u0645 \u0646\u0641\u0633\u0647.' };
  }
  /* The Arabic was being dropped HERE, not missing from the data:
     the dimension carried nameAr and lineAr and this line built a
     fresh object without them, so the one strategic sentence the
     submitter reads came back in English however well the rest of
     the page spoke to him. */
  return { name: scored[0].x.name, nameAr: scored[0].x.nameAr,
           line: scored[0].x.line, lineAr: scored[0].x.lineAr,
           owns: scored[0].x.owns, ownsAr: scored[0].x.ownsAr };
}

/* ============================================================
   8. similarTo — "somebody has been here before"
   ============================================================
   Mohammed Gad's third verb. TF-IDF cosine over the register, in
   the page, with no model and no network — so it keeps working
   when the worker is not configured.

   Two deliberate choices:
     - It surfaces, it does not merge. IdeaScale works the same
       way, and it is right: a merge is a judgement about two
       people's work and belongs to a reviewer, not to a page.
     - It shows the shared terms. A similarity score with no
       reason is something nobody can argue with, which makes it
       useless to the person it is shown to.
   ============================================================ */

const STOPWORDS = new Set(('the and for that this with from have has had are was were our their they them then than when what which who whom why how not but all any can could would should will shall its it is of to in on at by as we us you your i a an be been being do does did done get got make made take takes new one two also some more most other such only very much many about into over under out up down off same each every'
).split(' '));

const SAME = {
  depot: 'office', branch: 'office', desk: 'office',
  component: 'part', spare: 'part', consumable: 'part',
  cleared: 'approved', authorised: 'approved', authorized: 'approved', permitted: 'approved',
  trip: 'visit', journey: 'visit', travel: 'visit', drive: 'visit', driving: 'visit',
  ring: 'call', phone: 'call', telephone: 'call',
  client: 'customer',
  bill: 'invoice',
  stale: 'outdated', outofdate: 'outdated', old: 'outdated',
  wasted: 'wasted', squandered: 'wasted'
};

function terms(s) {
  /* Folded, so an Arabic submission and an English one describing the
     same problem share tokens and meet in the register. The Arabic
     words themselves are kept as tokens as well, so two Arabic
     submissions still match on vocabulary the map does not cover. */
  const src = fold(s).toLowerCase();
  const ar = (src.match(/[\u0621-\u064A]{3,}/g) || [])
    .map(w => { for (const p of AR_PRE) if (w.length > p.length + 2 && w.startsWith(p)) return w.slice(p.length); return w; })
    .filter(w => w.length > 2);
  return (src.match(/[a-z][a-z'-]{2,}/g) || []).concat(ar)
    .map(w => w.replace(/['-]/g, ''))
    .filter(w => w.length > 2 && !STOPWORDS.has(w))
    /* Crude stemming. Without it "invoice" and "invoices" are
       different words and two submissions of the same problem
       never meet. */
    .map(w => w.replace(/(ies)$/, 'y').replace(/(sses|shes|ches|xes)$/, m => m.slice(0, -2)).replace(/([^s])s$/, '$1'))
    .map(w => SAME[w] || w);
}

function vectorOf(text, idf) {
  const tf = {};
  const ws = terms(text);
  ws.forEach(w => { tf[w] = (tf[w] || 0) + 1; });
  const v = {};
  let norm = 0;
  Object.keys(tf).forEach(w => {
    const x = (1 + Math.log(tf[w])) * (idf[w] || Math.log(2));
    v[w] = x; norm += x * x;
  });
  norm = Math.sqrt(norm) || 1;
  Object.keys(v).forEach(w => { v[w] /= norm; });
  return v;
}

function buildIdf(docs) {
  const df = {}, N = Math.max(docs.length, 1);
  docs.forEach(d => { [...new Set(terms(d))].forEach(w => { df[w] = (df[w] || 0) + 1; }); });
  const idf = {};
  Object.keys(df).forEach(w => { idf[w] = Math.log(1 + N / df[w]); });
  return idf;
}

/* Measured, not guessed. Scored every pair in the register plus a
   fresh submission of a problem already in it:

     genuinely the same problem   16.8% · 24.4% · 37.0%
     highest unrelated pair        8.9%   (an invoice problem and a
                                           tender problem, on "email")

   0.13 sits in the gap. It catches the lowest true pair and stays
   half again clear of the worst false one. Re-measure it whenever
   the register grows — the gap is a property of these documents,
   not a constant. `similarTo(text, entries, 0)` returns everything
   unfiltered, which is how the numbers above were taken. */
const SIMILAR_AT = 0.13;

function similarTo(text, entries, floor) {
  if (!entries.length) return [];
  const corpus = entries.map(e => textOf(e));
  const idf = buildIdf(corpus.concat([text]));
  const q = vectorOf(text, idf);

  return entries
    .map((e, i) => {
      const v = vectorOf(corpus[i], idf);
      let dot = 0;
      const shared = [];
      Object.keys(q).forEach(w => { if (v[w]) { dot += q[w] * v[w]; shared.push([w, q[w] * v[w]]); } });
      shared.sort((a, b) => b[1] - a[1]);
      return { entry: e, score: dot, shared: shared.slice(0, 6).map(s => s[0]) };
    })
    .filter(r => r.score >= (floor == null ? SIMILAR_AT : floor))
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
}

function textOf(e) {
  return [e.problem, e.answers && Object.values(e.answers).join(' '), e.dept].filter(Boolean).join(' ');
}

/* ============================================================
   9. scoreOf — RICE-shaped, with confidence COMPUTED
   ============================================================
   The literature on ICE and RICE keeps landing on the same
   weakness: the model lives or dies on Confidence, and
   Confidence is the number people invent. Two reviewers score
   the same idea differently and the ranking means nothing.

   So here confidence is not scored by anybody. It is DERIVED
   from what the intake actually captured — did a number get
   given, is the data in a system or in somebody's head — and the
   portal says what would raise it. A reviewer cannot type it in.

   That is also what §01 asks for. A high value on low confidence
   is exactly the attribution the paper refuses to accept, and it
   is visible here before anyone acts on it.
   ============================================================ */

function scoreOf(idea) {
  const all = textOf(idea);
  const t = ' ' + fold(all).toLowerCase() + ' ';
  const filled = readSlots(all);

  const reach = /\b(everyone|everybody|all (staff|sites|teams|departments)|company|whole|hundred|thousand)\b/.test(t) ? 5
              : new RegExp('\\b(department|all of us|we all|every (team|site)|many|dozens|\\d{2,}|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety)\\b').test(t) ? 4
              : new RegExp('\\b(team|teams|shift|group|several|few|\\d|' + NUM_WORD + ')\\b').test(t) ? 3
              : filled.scale ? 2 : 1;

  const freq = /\b(continuous|constantly|all the time|every time|hourly|several times a day|many times a day)\b/.test(t) ? 5
             : /\b(daily|every day|each day|per day|a day)\b/.test(t) ? 4
             : /\b(weekly|a week|per week|times a week|every week)\b/.test(t) ? 3
             : /\b(monthly|month.?end|a month|per month|quarterly)\b/.test(t) ? 2
             : filled.frequency ? 1 : 1;

  const severity = /\b(safety|injur|penalt|fine|breach|lost (the )?(job|bid|tender|order|customer)|write.?off|sar|riyal|shut ?down|stop(ped)? (the )?line)\b/.test(t) ? 5
                 : /\b(second (visit|trip)|repeat visit|late payment|rework|scrap|escalat|complain|overtime|missed deadline)\b/.test(t) ? 4
                 : /\b(delay|wait|chase|follow up|redo|again|twice|manual)\b/.test(t) ? 3
                 : filled.cost ? 2 : 1;

  const effort = (LEVELS[idea.level] || LEVELS.L2).effort;

  /* Evidence, item by item, so the reviewer sees WHY the
     confidence is what it is and what would move it. */
  const evidence = [
    { got: NUM.test(fold(all)), weight: 0.30,
      have: 'A figure was given at intake.', haveAr: 'فيه رقم مُعطى عند الاستلام.',
      missing: 'No figure anywhere — the baseline is a word, not a number.', missingAr: 'ما فيه ولا رقم — خط الأساس كلمة، مو رقم.' },
    { got: filled.cost, weight: 0.20,
      have: 'The cost of it going wrong was described.', haveAr: 'تكلفة الغلط موصوفة.',
      missing: 'The cost of it going wrong was never described.', missingAr: 'تكلفة الغلط ما انوصفت أبداً.' },
    { got: filled.frequency, weight: 0.20,
      have: 'A rate was given, so the annual size can be worked out.', haveAr: 'فيه معدّل، فالحجم السنوي يُحسب.',
      missing: 'No rate, so the annual size cannot be worked out.', missingAr: 'ما فيه معدّل، فالحجم السنوي ما يُحسب.' },
    { got: /\b(system|sap|erp|crm|excel|spreadsheet|sharepoint|database|portal|mailbox|log|record)\b/.test(t), weight: 0.20,
      have: 'The data sits in a system, so the baseline can be verified later.', haveAr: 'البيانات في نظام، فخط الأساس يمكن التحقق منه بعدين.',
      missing: 'The data is not in a system, so no one can check the baseline afterwards.', missingAr: 'البيانات مو في نظام، فما أحد يقدر يتحقق من خط الأساس بعدين.' },
    { got: !!String(idea.submitter || '').trim(), weight: 0.10,
      have: 'A named person owns the description.', haveAr: 'فيه شخص مسمّى صاحب الوصف.',
      missing: 'Nobody is named, so there is no one to verify it with.', missingAr: 'ما فيه أحد مسمّى، فما فيه مين نتحقق معه.' }
  ];
  const confidence = evidence.reduce((n, e) => n + (e.got ? e.weight : 0), 0);

  const impact = Math.round((freq + severity) / 2);
  const size = reach * impact * confidence;        // how big the problem is
  const raw = size / effort;                       // what to do about it first

  return {
    reach, frequency: freq, severity, impact, effort, confidence,
    size: Math.round(size * 10) / 10,
    value: Math.round(raw * 10) / 10,
    evidence,
    /* Capped by evidence, never by enthusiasm. A reviewer reading
       "provisional" knows not to put it in front of the Council
       as a number. */
    grade:   confidence >= 0.7 ? 'Evidenced' : confidence >= 0.45 ? 'Partial' : 'Provisional',
    gradeAr: confidence >= 0.7 ? '\u0645\u0648\u062b\u0651\u0642' : confidence >= 0.45 ? '\u062c\u0632\u0626\u064a' : '\u0645\u0628\u062f\u0626\u064a'
  };
}

/* ============================================================
   10. ownerFor — routing informed by evaluation history
   ============================================================
   The other capability the independent reviews say none of the
   big platforms ship. It needs no model: the register already
   records who decided what, and how long they took.

   Naming a reviewer with a visible track record does two things
   the status field alone cannot. The submitter can see their
   idea went to a person, not a queue. And a reviewer whose
   record is printed next to their name has a reason to answer.
   ============================================================ */

function ownerFor(dept, entries) {
  const seen = {};
  entries.forEach(e => {
    const by = e.decision && e.decision.by;
    if (!by || e.dept !== dept) return;
    const r = seen[by] || (seen[by] = { name: by, handled: 0, progressed: 0, days: [] });
    r.handled++;
    if (['Prioritized', 'In pilot', 'Scaled'].includes(e.status)) r.progressed++;
    if (typeof e.decidedInDays === 'number') r.days.push(e.decidedInDays);
  });
  const ranked = Object.values(seen).sort((a, b) => b.handled - a.handled);
  if (!ranked.length) return null;
  const r = ranked[0];
  const median = r.days.length ? r.days.slice().sort((a, b) => a - b)[Math.floor(r.days.length / 2)] : null;
  return {
    name: r.name, handled: r.handled, progressed: r.progressed, median,
    line: r.name + ' has screened ' + r.handled + ' ' + dept + ' ' + (r.handled === 1 ? 'idea' : 'ideas')
        + (r.progressed ? ', ' + r.progressed + ' of which went forward' : '')
        + (median != null ? ', in a median of ' + median + ' days' : '') + '.',
    /* Arabic counts in three: one takes the singular, two the dual
       with no numeral, three and up the numeral with a plural. */
    lineAr: r.name + ' \u0641\u0631\u0632 '
        + (r.handled === 1 ? '\u0641\u0643\u0631\u0629 ' + dept + ' \u0648\u0627\u062d\u062f\u0629'
         : r.handled === 2 ? '\u0641\u0643\u0631\u062a\u064a ' + dept
         : r.handled + ' \u0623\u0641\u0643\u0627\u0631 \u0644\u0640' + dept)
        + (r.progressed ? '\u060c \u0645\u0636\u062a \u0645\u0646\u0647\u0627 '
            + (r.progressed === 1 ? '\u0648\u0627\u062d\u062f\u0629'
             : r.progressed === 2 ? '\u062b\u0646\u062a\u064a\u0646' : r.progressed) : '')
        + (median != null ? '\u060c \u0628\u0648\u0633\u064a\u0637 '
            + (median === 1 ? '\u064a\u0648\u0645' : median === 2 ? '\u064a\u0648\u0645\u064a\u0646'
             : median + ' \u0623\u064a\u0627\u0645') : '') + '.'
  };
}

/* ============================================================
   The service promise — chapter three begins here
   ============================================================
   The research on why these programmes die is unanimous and it
   is not about intake. Ideas go in and nothing comes out; the
   top reason people stop submitting is that an earlier idea
   vanished. So the clock starts at submission, it is shown to
   the submitter, and an overdue idea is visible to everyone
   rather than only to the person waiting.
   ============================================================ */

const SLA_DAYS = { L1: 3, L2: 10, L3: 21 };

function dueDate(from, level) {
  const d = new Date(from + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + (SLA_DAYS[level] || 10));
  return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
  return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000);
}

const STATUSES = ['New', 'With the department', 'Screened', 'Prioritized', 'In pilot', 'Scaled', 'Merged', 'Not proceeding'];
/* A status that ends the clock. Everything else is still owed an answer. */
const CLOSED = ['Scaled', 'Merged', 'Not proceeding'];
/* A status a reviewer may not set without writing the three-part
   note. The research is blunt about this one: the worst outcome
   is not rejection, it is rejection with no explanation. */
const NEEDS_NOTE = ['Not proceeding', 'Merged', 'Prioritized'];


/* ============================================================
   11. WHAT IT HEARD — said back before anything is asked
   ============================================================
   Walking the portal as the technician rather than as its author:
   he spends two minutes describing a problem, presses send, and
   the first thing the portal does is criticise him, tell him
   somebody got there first, and ask two more questions. Nine
   blocks at once, on a phone. Nowhere does it say it understood.

   The conversational-survey literature attributes much of its
   advantage over a form to exactly the step missing here: the
   system reflects what it heard, then probes. We took the probing
   and left the reflecting.

   WHY QUOTES AND NOT A PARAPHRASE

   A rules engine writing a fluent summary would be fluent and
   sometimes wrong, which is worse than silence — being told
   "so your problem is X" when X is not your problem is the moment
   you stop trusting it. Quoting back the words that actually
   drove each decision is checkable: the person can see at a
   glance that it picked up "forty" and "كل أسبوع" and "ساب", or
   that it did not.

   When the model is connected it writes a real sentence instead,
   and these stay underneath it as the audit.
   ============================================================ */

/* The word in the person's OWN text that caused a rule to fire.
   For Arabic the rule matched the English shadow, so the Arabic
   word whose lookup produced that shadow is found and quoted
   instead — otherwise the portal would quote English back at
   somebody who wrote none. */
function quoteFor(text, re) {
  const original = String(text || '');
  const direct = original.match(new RegExp(re.source, 'i'));
  if (direct && /[a-z0-9]/i.test(direct[0])) return direct[0].trim();

  const words = normAr(original).match(/[\u0621-\u064A]+/g) || [];
  const rawWords = original.match(/[\u0621-\u064A]+/g) || [];
  for (let i = 0; i < words.length; i++) {
    const shadow = arLookup(words[i]);
    if (shadow && new RegExp(re.source, 'i').test(shadow)) return (rawWords[i] || words[i]);
  }
  for (let i = 0; i + 1 < words.length; i++) {
    const pair = words[i] + ' ' + words[i + 1];
    const shadow = AR[pair] || AR[pair.replace(/^\u0627\u0644/, '').replace(/ \u0627\u0644/g, ' ')];
    if (shadow && new RegExp(re.source, 'i').test(shadow)) return (rawWords[i] || '') + ' ' + (rawWords[i + 1] || '');
  }
  return '';
}

/* standalone: does the matched TOKEN mean anything on its own?

   A figure, a named system and a period do: "Forty", "SAP",
   "every week" each stand up under their label with no sentence
   round them. A cost or a role does not - the token that matches
   them is a verb or a bare noun, and "what it costs: waste" is
   the portal talking nonsense at somebody who just explained
   their problem.

   So when a clause is already spoken for, only a standalone
   token may fall back to itself. The rest are dropped: saying
   nothing about the cost is honest, and saying "waste" is not. */
const HEARD = [
  { key: 'rate', standalone: true,   en: 'how often',      ar: '\u0643\u0645 \u0645\u0631\u0629',
    re: /\b(daily|weekly|monthly|quarterly|every day|every week|every time|each day|a day|a week|a month|month.?end|constantly|hourly)\b/ },
  /* "one" is left out on purpose. A reach of one is not a reach,
     and the word is far more often doing the job of an article -
     "\u0645\u0643\u0627\u0646 \u0648\u0627\u062d\u062f" is "a single place", not a headcount, and
     reading it back as "how many: one" is the portal inventing a
     measurement out of a grammatical particle. */
  { key: 'size', standalone: true,   en: 'how many',       ar: '\u0643\u0645 \u0648\u0627\u062d\u062f',
    re: new RegExp('\\b(\\d{2,}|[2-9]|' + NUM_WORD.replace('one|', '') + ')\\b') },
  { key: 'cost', standalone: false,   en: 'what it costs',  ar: '\u0627\u0644\u062a\u0643\u0644\u0641\u0629',
    re: /\b(lose|lost|wasted|waste|repeat|again|twice|second visit|rework|redo|delay|late|overtime|penalty|sar|riyal)\b/ },
  { key: 'system', standalone: true, en: 'where it lives', ar: '\u0648\u064a\u0646 \u0627\u0644\u0628\u064a\u0627\u0646\u0627\u062a',
    re: /\b(sap|oracle|erp|crm|excel|spreadsheet|sharepoint|database|portal|mailbox|system)\b/ },
  { key: 'who',    en: 'who it affects', ar: '\u0645\u064a\u0646 \u064a\u062a\u0623\u062b\u0631',
    re: /\b(technician|engineer|operator|supervisor|customer|client|team|staff|employee|everyone)\b/ }
];

/* Returns what it picked out, each with the person's own word for it.
   Empty is a real answer and is shown as such: an honest "I did not
   catch much" beats a confident summary of nothing. */
/* ============================================================
   QUOTE THE SENTENCE, NOT THE WORD
   ============================================================
   quoteFor finds the matching TOKEN, which is all a matcher needs
   and nothing like what a person needs to read. It produced:

       what it costs    waste
       who it affects   customer

   from "I lose a full day every week on trips that did not need
   to happen", which is the portal proving it did not understand
   rather than proving it did. A wrong reading shown back is worse
   than no reading at all.

   So take the matched word and open it out to the clause it sits
   in - between punctuation, capped at ten words around the match
   so one long sentence does not come back whole.
   ============================================================ */
const BREAK = /[.،؛,;!?\n—]/;

function clauseAround(text, word) {
  const original = String(text || '');
  const at = original.indexOf(word);
  if (at < 0 || !word) return word || '';

  const before = original.slice(0, at);
  const cut = before.search(new RegExp('[' + BREAK.source.slice(1, -1) + '][^' + BREAK.source.slice(1, -1) + ']*$'));
  const start = cut < 0 ? 0 : cut + 1;
  const rest = original.slice(at);
  const endRel = rest.search(BREAK);
  const end = endRel < 0 ? original.length : at + endRel;

  const clause = original.slice(start, end).trim();
  /* A clause with no punctuation anywhere near it cannot be cut to
     length without ending mid-thought. Reading back
     "...\u0645\u0643\u0627\u0646 \u0648\u0627\u062d\u062f \u064a\u062c\u0645\u0639 \u0627\u0644\u0627\u0641\u0643\u0627\u0631 \u0648\u064a\u0634\u062a\u063a\u0644 \u0639\u0644\u0649 \u0627\u0646\u0647" - a sentence stopped
     on a conjunction - is worse than quoting nothing, so this
     returns nothing and the caller drops the row. People writing
     quickly use almost no punctuation, so this fires often; that
     is the honest outcome, not a gap to paper over. */
  if (clause.split(/\s+/).filter(Boolean).length > 12) return '';
  return clause;
}

function heardIn(text) {
  const taken = [];
  return HEARD
    .map(h => {
      const word = quoteFor(text, h.re);
      if (!word) return null;
      const clause = clauseAround(text, word);
      /* Two things heard in ONE sentence is common - "we are forty
         technicians and the list is in SAP" is the headcount and
         the system at once. Printing that sentence twice under two
         labels reads as padding, and dropping the second loses a
         fact the reviewer needs. So the first label to reach a
         clause keeps it, and the next falls back to its own word,
         which is short enough to stand beside it. */
      const free = taken.indexOf(clause) < 0;
      taken.push(clause);
      /* Clause is free: show it. Taken, and the token stands on
         its own: show the token. Taken, and it does not: drop the
         row. Nothing is better than nonsense under a label. */
      if (free && clause) return { key: h.key, en: h.en, ar: h.ar, word: word, quote: clause };
      /* No usable clause, or the clause belongs to another label:
         the token has to carry the row by itself or there is no
         row. An empty quote under a heading is a blank accusation
         that the portal read something it did not. */
      if (h.standalone) return { key: h.key, en: h.en, ar: h.ar, word: word, quote: word };
      return null;
    })
    .filter(Boolean);
}

/* ============================================================
   ASK IN HIS WORDS, NOT FROM A LIST
   ============================================================
   Every slot carried one fixed sentence, so the third person to
   use the portal got the identical question as the first, with
   nothing of their own in it. That is exactly the fault of the
   IT request demo this was meant to improve on.

   The question a slot needs is still the question it needs - what
   that is, is not a matter of phrasing. What changes is that it
   now opens on something he actually wrote, so he is answering a
   follow-up rather than filling in field six of eight.

   usedLeads is passed in so a lead is never spent twice: hearing
   your own sentence read back a second time is worse than not
   hearing it at all.
   ============================================================ */
function leadFor(heard, usedLeads, lang) {
  if (!heard || !heard.length) return '';
  const fresh = heard.filter(h => (usedLeads || []).indexOf(h.quote) < 0);
  if (!fresh.length) return '';
  /* The longest unused clause: the one carrying the most of what
     he said, and so the one that best shows it was read. */
  const pick = fresh.slice().sort((a, b) => b.quote.length - a.quote.length)[0];
  return lang === 'ar'
    ? { quote: pick.quote, text: '\u0642\u0644\u062A \u00AB' + pick.quote + '\u00BB \u2014 ' }
    : { quote: pick.quote, text: 'You said \u201C' + pick.quote + '\u201D \u2014 ' };
}

if (typeof window !== 'undefined') {
  window.ENGINE = {
    SLOTS, SLOT_TOTAL, COMPLETE_AT, MAX_TURNS, PROBES_PER_TURN, MAX_TURNS_AI, PROBES_PER_TURN_AI,
    readSlots, completeness, nextProbes,
    CHALLENGES, challengeFor,
    DEPARTMENTS, DEPT_NAMES, deptNamed, routeOf,
    LEVELS, LEVEL_NAMES, levelOf,
    DIMENSIONS, alignOf,
    similarTo, textOf, SIMILAR_AT,
    scoreOf, ownerFor,
    hasArabic, fold, arShadow, heardIn, quoteFor, clauseAround, leadFor, HEARD,
    SLA_DAYS, dueDate, daysBetween, STATUSES, CLOSED, NEEDS_NOTE
  };
}
if (typeof module !== 'undefined') module.exports = { hasArabic, fold, arShadow, heardIn, quoteFor, clauseAround, leadFor, HEARD, CHALLENGES, DIMENSIONS, SIMILAR_AT, completeness, readSlots, nextProbes, similarTo, scoreOf, levelOf, routeOf, alignOf, ownerFor, challengeFor, SLOTS, LEVELS, STATUSES, dueDate, daysBetween, CLOSED, NEEDS_NOTE, DEPARTMENTS, DEPT_NAMES, deptNamed, LEVEL_NAMES, COMPLETE_AT, MAX_TURNS, PROBES_PER_TURN, SLOT_TOTAL, textOf, MAX_TURNS_AI, PROBES_PER_TURN_AI };
