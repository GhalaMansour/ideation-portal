# Ideation Portal

A working prototype of the idea intake the discussion paper describes in §06,
built to be argued with.

**Nothing here is approved.** The paper is at version 0.2, the Council has not
met, and the department list and the four strategic dimensions are proposals.

```
python -m http.server 8000     # then open http://localhost:8000
node test.js                   # 45 checks on the rules
```

No build step, no dependencies, no backend. The register lives in the browser's
`localStorage`. Nothing is sent anywhere.

---

## Why it is shaped this way

Mohammed Gad's note of ~13 December proposed *"an AI chatbot that interacts with
employees when they submit ideas… challenge and refine the idea, search for
similar submissions."* Three verbs: **interacts**, **challenges and refines**,
**searches for similar**.

The research on why employee idea programmes die adds a fourth, and it outweighs
the other three. The most-cited reason people stop submitting is that an earlier
idea vanished with no answer; programmes that do not close the loop are reported
to lose most of their participation inside six months, and the usual
implementation rate quoted for a suggestion box is 2–3%. Digital portals fail
for the same reason wooden boxes do.

So the portal is three chapters, and the third is the one that decides whether
there is a second year.

---

## Arabic, first

The portal shipped unable to read the language of the country it is for.
Walking it as a technician in Dammam rather than as its author, a complete
Arabic description of a problem — cost, rate, scale, the system it lives in —
produced this against the identical English text:

| | English | Arabic |
|---|---|---|
| completeness | 100% | **0%** |
| department | Service | **not identified** |
| strategic dimension | Customer experience | **none** |
| evidence | 100% Evidenced | **10% Provisional** |
| size | 12 | **0.1** |
| duplicates found | 2 | **none** |

It then asked him to describe the problem he had just spent four lines
describing, directly beneath a line promising that nothing already said would
be asked again. One cause: the tokenizer was `/[a-z]/`.

**The approach is one token space, not two rule sets.** A second set of Arabic
rules drifts from the first, and whichever is used less rots. Instead each
Arabic word is normalised (tashkeel and tatweel stripped, alef/yeh/teh-marbuta
unified, Arabic-Indic digits mapped to ASCII), stripped of its clitics, looked
up in one vocabulary, and its English equivalent appended as a shadow. Every
rule, score, challenge and similarity measure below then works in both
languages from one file.

It buys cross-language duplicate detection for free. An Arabic submission with
**no English words in it at all** now finds its English twin in the register on
`customer · visit · part · before · office · approved`, with no model and no
network.

Questions, challenges and their reasons come back in the language the person
wrote in, right-to-left, and the worker is told the same.

**Honest limits.** This is a vocabulary, not a parser: no grammar, no
morphological analyser. An unusual word or a heavy dialect spelling does not
fold, and the submission degrades to whatever English it contains. Arabizi is
handled only in its commonest forms. Both are arguments for connecting the
model, which reads the sentence. **The page chrome — navigation, headings,
button labels — is still English; full localisation is a named next step, not
something to pretend is done.**

The Arabic pass also found an English defect it was not looking for: `Security`
had no safety vocabulary at all, so *"two safety incidents and a work permit
delay"* routed to IT on the word "access", in either language.

---

## English interface, Arabic answers

These are two decisions, and they are not the same one.

**The interface is English.** That is how the company runs: the
discussion paper, the register a reviewer works through and the
screens the Council is shown are all English, and a bilingual reviewer
switching between an Arabic interface and an English paper is doing
translation nobody asked for.

**The conversation is in whatever the person wrote.** A technician
types Arabic and is answered in Arabic — the questions, what it heard,
the one thing it asks for — with the interface around it unchanged.
No setting to find.

They were briefly wired together, so typing Arabic into the first box
turned the whole page over. Understanding somebody's language is not
the same decision as choosing the product's.

There is no language toggle. The interface is English, full stop.

The line is **where the bubbles are**: inside a bubble the portal is
talking to a person and uses his words; outside one it is the product
labelling itself and uses the product's. So an Arabic submission
comes back as an Arabic thread — what it heard, the question, the
count above it, the one thing it asks for — sitting inside an English
page, under an English heading, with English buttons.

On the reviewer's screens the reader *is* the interface's audience,
so those read English throughout rather than following whatever a
submitter happened to type.

Every word lives in `lang.js`: `T()` for the interface, `S()` for the
portal speaking. A missing key prints as the key rather than falling
back silently.

Department names stay in English: they are the organisation's own
names for itself, and a reviewer and a technician saying "Service"
should be saying the same word. So do `L1/L2/L3`, for the same reason —
the Council's paper calls them that.

## The line between his screen and ours

The submitter's result screen had nine blocks on it. **Six were ours.**

The completeness percentage. The size and worth-doing-first numbers
with their formulas printed underneath. The confidence grade. The
five-item evidence rubric. The paragraph explaining how confidence is
computed. The strategic dimension. The reviewer's own hit rate and
median days. The cosine match score. The list of overlapping tokens.
Which engine read it.

Every one of those is **apparatus** — the machinery the Council needs
to rank a hundred ideas against each other. None of it changes
anything the submitter can do about anything. The score panel was even
labelled *"what a reviewer will see"*, which is the page admitting out
loud that it was showing him somebody else's screen.

Printing a rubric at a man who just described a problem tells him he
is being marked, and the figure cannot be argued with, because nothing
on the page says what it is made of.

**Nothing was deleted.** It is all still computed, all still saved,
and all on the reviewer's record — the screen it was always for, plus
a new "At intake" block carrying the completeness figure, how many
questions were answered, and which engine read it.

What is left on his screen is four things:

| | |
|---|---|
| **Where it went** | so he can tell us if that is wrong |
| **When he will hear back** | and what happens if that date passes |
| **Whether somebody beat him to it** | so he can say "same thing" |
| **The controls to correct any of it** | |

The progress bar changed for the same reason. It read *"73% of what a
reviewer needs"* — our eight-slot rubric, as a grade. It now shows the
one promise the opening box makes: **at most four short questions**,
filling on questions answered. The rubric still chooses every
question and still decides when to stop. It just stopped being shown
to the person it is not for.

Section 13 of the test file reads `app.js` and fails if any of it
reappears in the submission flow, or disappears from the reviewer's.

## What it does not show the submitter

It used to print a verdict at him, with our reasoning underneath:

> **Every word here is a judgement, and none of it is a measurement.**
> Section 01 says no part of the growth target may be attributed to AI
> without evidence.

Both halves were wrong to show. The verdict is a grade, and nobody
asked to be graded for reporting a problem. The reasoning is *our*
criterion — a clause of a paper he has never seen. Explaining the
evidence doctrine to the man who just said his customers are waiting
does not make him more likely to give a number; it makes him feel
audited.

He gets the request and nothing else: *"Put any number on it: minutes,
times a week, people, riyals."* The verdict and the reasoning go onto
the record, where the **reviewer** reads them — that is the person who
has to judge whether this is reviewable at all.

## One thread, start to finish

The verdict used to replace the screen. It does not any more: the
conversation is the container and the result arrives **inside it**, as
messages, the way an answer arrives in a chat rather than by the page
turning into a different page.

The structured card still exists — a decision is a report and you scan
a report — but it is embedded in a message, the way a table is embedded
in a chat answer. Everything said is still above it, so *"where did it
get Service from?"* is answered by scrolling, not by trusting it.

His own message opens the thread. It was missing: the thread began at
the first *question*, so by the result the one part of the conversation
that was entirely his — the paragraph he actually wrote — was the only
part not in it. A chat that drops what you said is not a chat.

The thread survives the send, too. He can scroll back through the whole
exchange afterwards, which is the difference between a conversation and
a wizard that forgets you.

## Conversation for the intake, a report inside it

The submission screen was a chat thread with three panels stacked
around it — a meter, a criticism, duplicate cards and a dropdown —
which is neither a conversation nor a form.

They are split by *time*, not stacked on one screen:

- **Intake is a conversation.** One question, it waits, nothing else
  competing. This is where the research supports a conversation.
- **The result is boxes.** Department, level, dimension, duplicates,
  score. A decision is a report — you scan it, you do not chat it out
  line by line.

Duplicates moved to the result for a second reason: at turn one,
"somebody already submitted this" is an abandonment trigger, and the
match is computed from his first line only. At the result it is
computed from everything he said, and he has already done the work.

## Chapter one — it asks, one thing at a time, and then it stops

It was a page of fields that asked two questions at once. Walking it as the
technician rather than as its author showed what that costs: he presses send
and gets **nine blocks at the same time** — a progress bar, a criticism, two
duplicate cards, a relation dropdown, two labelled questions and two notices —
on a phone, before anything has said it understood him.

The research is consistent on both halves of the fix. A conversation gets
better answers than a form: **48% vs 29%** completion in a randomised
experiment, **54% vs 24.2%** where the questions are open-ended, with fewer
skipped questions, less straightlining and more differentiated answers. But
abandonment concentrates in the **first turns and after a turn that did not
move**. So: a real exchange, bounded, with the cap and the progress in sight
the whole way.

In order:

1. **It says what it heard, first.** Before any question and before any
   criticism, in the person's own words — quoted, not paraphrased. A rules
   engine writing a fluent summary would be fluent and sometimes wrong, and
   being told "so your problem is X" when X is not your problem is the moment
   you stop trusting it. Quoting is checkable: he can see at a glance that it
   picked up `forty`, `كل أسبوع` and `ساب`, or that it did not.
2. **Then one question, and it waits.** Enter sends, because a technician on a
   phone should not hunt for a button after every answer.
3. **It re-reads after every single answer**, so a question the last answer
   already covered is dropped instead of asked.
4. **Then the criticism and the duplicates**, once he has been heard.
5. The cap, the meter and the escape hatch are unchanged.

One box. Then **at most four questions**: four in the worst case, often none.

Eight things make an idea reviewable. Each carries a weight — how much its
absence would change a decision — and they sum to 100:

| | weight | what it decides |
|---|---|---|
| what goes wrong | 26 | everything; this is what is read |
| what it costs | 15 | the baseline, and so whether value can ever be proven |
| how often | 13 | size; an idea with no rate cannot be ranked against another |
| where in the work | 11 | which department owns it |
| who is affected | 11 | reach, and who would have to adopt the change |
| which other teams | 9 | the technical level |
| where the data lives | 8 | whether it is reachable and authorized |
| what they do today | 7 | whether something simpler already exists |

Each turn it re-reads **everything said so far**, scores it, and asks for the
heaviest thing still missing. Asking for the heaviest gap first is how
task-oriented dialogue systems choose a next question.

**It stops at 78%, or after four questions, whichever is first.** The cap is
counted in questions asked, not in turns, because that is the promise the
opening box makes — counting turns would let one turn carrying two questions
quietly spend two of his four. That is the
published heuristic from LLM interview systems — end on a slot-fill rate or a
turn cap — and it is deliberately kept out of the model's hands. A model asked
whether it has heard enough will keep going. The cap is enforced in the page
*and* in the worker, because it is the one promise made to an employee in
writing and a prompt is not a guarantee.

Whatever is still missing is **handed to the department**, named on screen to
both sides. A department is better placed to ask than a form is.

There is also a **"that is enough — send it now"** button on every turn. Taking
it is honest rather than punished: the idea goes through, and its evidence score
simply shows what it shows.

## Chapter two — it pushes back, once

Gad's second verb. Four patterns, most specific first:

- **a solution with no problem** — "we need a dashboard". Counter-tested, so a
  solution offered *with* its problem passes.
- **a judgement with no number** — "slow", "painful", "always", and no figure
  anywhere.
- **blaming people** — a system cannot be built to make somebody care.
- **under ten words** — too short for a reviewer to act on.

One at a time, each a single line plus what would fix it, and all of them
ignorable. A wall of criticism on a first submission teaches people not to send
a second.

## Chapter two, continued — it looks for you in the register

TF–IDF cosine over every idea already submitted, in the page, with no model and
no network. The threshold was **measured, not guessed**:

```
genuinely the same problem   16.8%  ·  24.4%  ·  37.0%
highest unrelated pair        8.9%
threshold                    13%
```

Re-measure when the register grows; the gap is a property of these documents.
`similarTo(text, entries, 0)` returns everything unfiltered, which is how those
numbers were taken.

Two deliberate limits:

- **It surfaces, it never merges.** IdeaScale works the same way and is right: a
  merge is a judgement about two people's work and belongs to a reviewer.
- **It shows the shared words.** A similarity score with no reason is something
  nobody can argue with, which makes it useless to the person it is shown to.

### Two searches, and when each runs

**Words** (`engine.js`, always available). TF–IDF cosine, in the page, with no
model and no network. A small synonym layer — depot→office, components→part,
cleared→approved — bridges the obvious domain equivalences. It is query
expansion, and it is a patch: lexical matching cannot see a true paraphrase.

**Meaning** (`POST /similar`, when the worker is configured). Each text becomes
768 numbers positioned so that things that mean the same land near each other,
and "near" is the angle between two lists. Runs on Cloudflare Workers AI
(`@cf/baai/bge-base-en-v1.5`), so it needs no second API key and no vector
database — the page sends the register, the worker embeds it in one call and
returns the scores.

The difference, measured on the same pair:

| | by words | by meaning |
|---|---|---|
| IDEA-0001 vs a fresh report of the same problem, no shared vocabulary | **15%** | **88%** |

The page says on screen which one ran, and when it is the word search it says
what that cannot do. Scaling note: `/similar` re-embeds the whole register each
call, which is fine to a few hundred ideas. Past that, embed an idea once when
it is written and keep the vector with the record; nothing else changes,
because the comparison is still a dot product.

`EMBED_AT = 0.62` in `app.js` is a **starting point, not a measurement**. The
word threshold was measured against this register; do the same before trusting
this one on real submissions — `window.__embedScores` holds every score from
the last call.

## Chapter three — it comes back

The part nobody builds, and the part that decides everything.

- **A clock, visible at submission.** L1 three days, L2 ten, L3 twenty-one. The
  promise is an *answer*, so the clock stops at the decision, not at the
  outcome.
- **Overdue is public.** Late ideas show as late in the register and on the
  Council view, not only to the person waiting.
- **"My ideas".** Every status change writes a line saying what was decided, by
  whom, and why.
- **A decision cannot be silent.** Rejecting, merging or prioritizing requires a
  name and three lines — *what we decided · why · what happens next* — and the
  portal will not save without them. The worst outcome in every study is not
  rejection; it is rejection with no explanation.

---

## The three gaps the market leaves open

Independent reviews of Brightidea, Sideways 6 and Qmarkets name the same three
things as *not* core capabilities of any of them. All three are what the paper
asks for, and all three are here.

**Strategic alignment, said to the submitter** (§02). Growth · Cost and
productivity · Risk and compliance · Customer experience, with one line on why,
at the moment of submission — not a tag a reviewer applies later.

**Expert routing informed by evaluation history** (§03). The register already
records who decided what and how long they took, so a new idea goes to a named
person with their record printed beside them: *"Nasser has screened 1 Service
idea, 1 of which went forward, in a median of 7 days."* No model needed. A
reviewer whose record is visible has a reason to answer.

**Connected pilot governance** (§08, §09). A pilot carries the baseline captured
at intake, its target, its review date, and afterwards what happened **with its
caveat written in**.

---

## Scoring — confidence is counted, not felt

RICE-shaped. Both ICE and RICE die on the same weakness: the model lives or dies
on Confidence, and Confidence is the number people invent. Two reviewers score
the same idea differently and the ranking means nothing.

So **no one types it**. It is derived from what the intake captured — is there a
figure anywhere, was the cost described, is there a rate, does the data sit in a
system that could be checked later, is anybody named — and it **caps the value**.
The evidence is listed item by item, including what is missing.

Two numbers, never one:

- **Size** = reach × impact × confidence — how big the problem is
- **Worth doing first** = size ÷ effort of its level — what to do about it

One quotient alone lets a cheap L1 outrank a serious L3 with nobody able to see
it happening.

This is what §01 asks for. *No portion of the growth target is attributed to AI
without evidence* — and a high value sitting on low confidence is exactly the
attribution the paper refuses, made visible before anyone acts on it.

---

## Files

| | |
|---|---|
| `engine.js` | all the thinking, no DOM. Slots, stopping rule, challenges, routing, levels, alignment, similarity, scoring, owner-from-history |
| `app.js` | five screens and the register |
| `test.js` | 80 checks. `node test.js` |
| `index.html` · `style.css` | the page |
| `ai-worker/` | Cloudflare Worker. `POST /turn` writes the questions and the routing (needs the Anthropic key); `POST /similar` compares ideas by meaning (needs only the Workers AI binding, no key) |

`config.js` ships with `aiEndpoint: ""` **on purpose**. With it empty every
screen still works, driven by the built-in rules and labelled as such. Point it
at a worker and the model writes the questions and makes the routing call
instead — but the stopping rule and the confidence score stay in the page.

A production endpoint has to be owned by JCA: the key, the account and the bill.
No key belongs in this repository, and the prototype must never run on a
personal one. Note also that `ALLOWED_ORIGINS` is **not** access control —
browsers enforce CORS, a direct POST does not.

---

## Known limits

- **Arabic is a vocabulary, not a parser**, and the page chrome is still
  English. See the section above.

- **The meaning threshold is unmeasured.** 0.62 is a reasonable starting point
  for this embedding model, not a number taken from data. Measure it the way
  `SIMILAR_AT` was measured, on real submissions, before relying on it.
- **With no worker, similarity is lexical** and will miss a true paraphrase.
  The page says so on screen rather than pretending otherwise.
- **The four strategic dimensions are placeholders** until §02's own rows are
  confirmed.
- **The offline rules are keyword rules**, and say so on screen. Rewording a
  single demo line once moved a field-service problem into Sales, because
  "technician" and "spare part" were doing all the work and "depot" and "trip"
  did none. `test.js` now holds every department written the way people write.
- **No authentication, no backend, no notifications off the page.** The clock is
  real; the email it would send is not.

## Not built

- §08 scoring gates and weights beyond the evidence score
- §09 eight-stage lifecycle beyond the eight statuses here
- §11 reporting dimensions
- Clustering across the register, as opposed to pairwise matching
