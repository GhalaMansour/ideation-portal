/* ============================================================
   Ideation Portal — the worker

   Two jobs, on two paths:

     POST /turn     one turn of the conversation
     POST /similar  "has anybody been here before", done on
                    MEANING instead of on shared words

   Holds the Anthropic key server-side so the page never sees it.
   Takes one turn of the conversation and returns:

     - the next one or two questions, written for this person
       about this problem;
     - which department owns it, which technical level it is,
       and which part of the strategy it serves, each with a
       reason addressed to the submitter.

   WHAT IT IS NOT ALLOWED TO DECIDE

   It does not decide when the conversation ends. The page does,
   on a completeness score and a hard turn cap, and it discards
   anything past the cap. A model asked whether it has heard
   enough will keep going, and "at most four questions" is a
   promise the portal makes to an employee, not a preference it
   expresses to a model.

   It also does not decide confidence. That is counted in the
   page from what was actually captured, because the one number
   people invent in every scoring model is the one that says how
   sure they are.

   The page treats every failure here as "use the built-in
   rules", so the prototype cannot break in front of an audience
   and never needs this worker to work.

   WHY /similar EXISTS

   The page can already find a near-duplicate on its own, by
   comparing words (TF-IDF). That breaks the moment two people
   describe one problem without sharing vocabulary — "I ring the
   depot about components" and "technicians phone the office
   about spare parts" are the same problem and have almost no
   words in common.

   Embeddings compare MEANING. Each text becomes a list of
   numbers positioned so that things that mean the same land
   near each other, and "near" is then just the angle between
   two lists. The depot sentence and the office sentence land
   next to each other even though they share almost nothing.

   This runs on Cloudflare Workers AI, so it needs no second API
   key and no vector database: the page sends the new idea plus
   the register, the worker embeds them in one call and returns
   the scores. That is fine to a few hundred ideas. Past that,
   store each idea's vector when it is first written — see the
   note at embedSimilar().

   A production endpoint must be owned by JCA — the key, the
   account and the bill. See README.md.
   ============================================================ */

import Anthropic from '@anthropic-ai/sdk';
import { z } from 'zod/v4';
import { zodOutputFormat } from '@anthropic-ai/sdk/helpers/zod';

/* Haiku is enough for a routing decision and far cheaper per
   submission; Opus is the better judge of an ambiguous one. */
const MODEL = 'claude-opus-5-5';

const MAX_BODY_BYTES = 262144;  // /similar carries the register
const MAX_FIELD_CHARS = 900;
const MAX_ANSWERS = 8;

const DEPARTMENTS = [
  'Service', 'Manufacturing', 'Quality', 'Finance', 'Strategy', 'IT', 'Sales',
  'HR', 'Security', 'Training', 'Continuous Improvement', 'Marketing', 'Legal'
];
const DIMENSIONS = ['Growth', 'Cost and productivity', 'Risk and compliance', 'Customer experience'];

const TurnSchema = z.object({
  /* First in the object because it is first on the screen: the
     submitter is told what was understood before he is asked
     anything or told anything is wrong with how he wrote it. */
  reflection: z.string(),
  probes: z.array(z.string()),
  department: z.enum([...DEPARTMENTS, 'UNCLEAR']),
  why: z.string(),
  level: z.enum(['L1', 'L2', 'L3', 'UNCLEAR']),
  whyLevel: z.string(),
  dimension: z.enum([...DIMENSIONS, 'UNCLEAR']),
  whyDimension: z.string(),
  rival: z.string(),
  confidence: z.enum(['low', 'medium', 'high'])
});

/* The reflection is the first thing the submitter sees, before any
   question and before any criticism. The page can build one offline
   from the words it matched; the model writes a real sentence. */
const SYSTEM = `WRITE BACK IN THE LANGUAGE THE EMPLOYEE WROTE IN. If they wrote Arabic, every question and every reason you give is in Arabic, in the plain spoken register a colleague would use \u2014 not formal written Arabic, and not a translation of an English sentence. If they mixed Arabic and English, follow whichever carries the description. Keep system names, codes and figures as they wrote them.

This is a Saudi company. Most of the people whose problems matter most \u2014 technicians, storekeepers, site supervisors \u2014 write Arabic first, often on a phone, often in dialect. Read dialect as readily as formal Arabic.

You read problems submitted by employees of Johnson Controls Arabia and route them. You are a proposal step: the submitter sees everything you produce and can change any of it, and a reviewer decides afterwards.

FIRST, "reflection": one short sentence saying back what you understood the problem to be, in their words, before any question. Not a greeting, not praise, not a restatement of their whole text \u2014 the thing that goes wrong and what it costs, so they can see at once whether you read it right. If you are unsure, say what you are unsure about. Never guess a figure they did not give.

The employee was asked one open question — what goes wrong — and then, at most twice, a couple of follow-ups. They did not choose a department, a system, a level or a solution. Nothing in their wording is a decision, and the words they happened to use are not evidence of who owns the work.

You are given the whole conversation so far. Read all of it.

== THE QUESTIONS ==

Write at most TWO, and often the right answer is NONE.

The portal already knows what a reviewer needs: what goes wrong, what it costs, how often, where in the work, who is affected, which other teams are involved, where the information lives, and what they do about it today. Return an empty list when the conversation already covers enough of that to route and rank it.

When you do ask:
- Ask for the thing whose absence would most change a decision. Cost and frequency usually matter more than anything else, because without them nothing can be compared or proven later.
- NEVER ask for something they have already told you, in any wording.
- One sentence each, plain business English, answerable from their own work with no system access and no technical knowledge.
- Never ask them to propose a solution, name a technology, or estimate hours or money for building anything.
- Ask about THEIR work, in their vocabulary. A technician is not asked about "stakeholders"; somebody in Finance is not asked which "site" this affects.

Asking nothing is a good outcome. It means the person wrote something complete, and making them answer anyway is how you teach people not to submit again.

== DEPARTMENT ==

One from the list in the user message, each with what it is accountable for. Choose by what the work IS ABOUT, not by which words appear. An invoice problem raised by a technician is Finance if the work is invoice matching. The word "customer" appears in a service problem, a legal problem and a finance problem alike, and settles nothing.

If a second department is genuinely close, put its name in "rival"; otherwise "". A weak second named out loud is noise, and noise discredits the routings you get right.

Return "UNCLEAR" only when you truly cannot tell which part of the business does this work.

== TECHNICAL LEVEL ==

L1: an existing service, access or permission, or a routine change to something that already runs. Straight to the queue, no review.
L2: a bounded piece of build work that does not change how another department operates.
L3: two or more systems, a shared business process, or more than one department; needs a sponsor and managed dependencies.

Scope and impact, never effort. You are not told how long anything takes and hours do not decide the level.

If they named another team, it is an L3, and your reason should quote what they named. Naming their OWN department is not a second department. If they said it is only theirs, that is an answer and not a gap.

== STRATEGIC DIMENSION ==

Which part of the strategy this serves, said to the submitter: Growth (work we win or lose), Cost and productivity (the same output with less repeated work), Risk and compliance (what it costs when something goes wrong), Customer experience (what the customer feels). "UNCLEAR" is allowed and is not a rejection.

== THE REASONS ==

"why", "whyLevel" and "whyDimension" are each ONE sentence under 25 words, addressed to the submitter, in plain English. Say what in THEIR words led you there. No jargon, no restating these instructions, no hedging.

"confidence" is how sure you are of the department, not of anything else.`;

/* bge-base is small, fast and free on the Workers AI plan. It returns
   768 numbers per text, already unit-length, so cosine similarity is
   just the dot product. */
const EMBED_MODEL = '@cf/baai/bge-base-en-v1.5';
const MAX_CANDIDATES = 96;      // one batch; the model takes 100
const MAX_EMBED_CHARS = 1200;   // bge truncates at 512 tokens anyway

function dot(a, b) {
  let n = 0;
  for (let i = 0; i < a.length && i < b.length; i++) n += a[i] * b[i];
  return n;
}

async function embedSimilar(env, input, cors) {
  if (!env.AI) return json({ error: 'no_ai_binding' }, 501, cors);

  const query = clean(input && input.query).slice(0, MAX_EMBED_CHARS);
  if (!query) return json({ error: 'empty_query' }, 400, cors);

  const candidates = (Array.isArray(input && input.candidates) ? input.candidates : [])
    .slice(0, MAX_CANDIDATES)
    .map(c => ({ id: String(c && c.id || '').slice(0, 40), text: clean(c && c.text).slice(0, MAX_EMBED_CHARS) }))
    .filter(c => c.id && c.text);
  if (!candidates.length) return json({ matches: [], model: EMBED_MODEL }, 200, cors);

  /* One call for the query and the whole register. It re-embeds the
     register every time, which is wasteful and completely fine at this
     size. When the register outgrows it, embed an idea once as it is
     written and keep the vector with the record; nothing else here
     changes, because the comparison is still a dot product. */
  let vectors;
  try {
    const out = await env.AI.run(EMBED_MODEL, { text: [query, ...candidates.map(c => c.text)] });
    vectors = out && out.data;
    if (!Array.isArray(vectors) || vectors.length !== candidates.length + 1) {
      return json({ error: 'bad_embedding_output' }, 502, cors);
    }
  } catch (err) {
    return json({ error: 'embedding_failed', detail: String(err && err.message || err).slice(0, 300) }, 502, cors);
  }

  const q = vectors[0];
  const matches = candidates
    .map((c, i) => ({ id: c.id, score: Math.round(dot(q, vectors[i + 1]) * 1000) / 1000 }))
    .sort((a, b) => b.score - a.score);

  /* No threshold is applied here. Where the line falls is a property
     of this register and has to be measured against it, the same way
     the word-matching threshold was. The page owns that decision and
     can change it without redeploying anything. */
  return json({ matches, model: EMBED_MODEL }, 200, cors);
}

function corsHeaders(origin, allowed) {
  const ok = origin && allowed.includes(origin);
  return {
    'Access-Control-Allow-Origin': ok ? origin : (allowed[0] || ''),
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
}

function json(body, status, headers) {
  return new Response(JSON.stringify(body), {
    status, headers: { 'Content-Type': 'application/json', ...headers }
  });
}

const clean = v => String(v == null ? '' : v).replace(/\s+/g, ' ').trim().slice(0, MAX_FIELD_CHARS);

export default {
  async fetch(request, env) {
    const allowed = (env.ALLOWED_ORIGINS || '').split(',').map(x => x.trim()).filter(Boolean);
    const origin = request.headers.get('Origin');
    const cors = corsHeaders(origin, allowed);

    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors });
    if (request.method !== 'POST') return json({ error: 'method_not_allowed' }, 405, cors);

    /* CORS is enforced by browsers, not by servers: a direct POST can
       set any Origin it likes. This check keeps honest pages out of
       each other's way; it is not the access control. A production
       endpoint needs real authentication in front of it. */
    if (allowed.length && (!origin || !allowed.includes(origin))) {
      return json({ error: 'origin_not_allowed' }, 403, cors);
    }

    if (Number(request.headers.get('Content-Length') || 0) > MAX_BODY_BYTES) {
      return json({ error: 'payload_too_large' }, 413, cors);
    }

    let input;
    try {
      const text = await request.text();
      if (text.length > MAX_BODY_BYTES) return json({ error: 'payload_too_large' }, 413, cors);
      input = JSON.parse(text);
    } catch { return json({ error: 'invalid_json' }, 400, cors); }

    /* Two jobs, one worker. The page calls whichever it needs and
       falls back to its own rules if either is unavailable, so a
       deployment with no AI binding still serves /turn. */
    if (new URL(request.url).pathname.replace(/\/+$/, '').endsWith('/similar')) {
      return embedSimilar(env, input, cors);
    }

    const problem = clean(input && input.problem);
    if (!problem) return json({ error: 'empty_problem' }, 400, cors);

    const answers = Object.entries((input && input.answers) || {})
      .slice(0, MAX_ANSWERS)
      .map(([q, a]) => [clean(q), clean(a)])
      .filter(([q, a]) => q && a);

    const turn = Math.max(0, Math.min(5, Number(input && input.turn) || 0));

    /* The page sends what each department owns, so the vocabulary
       lives in one place and the worker cannot drift out of step with
       it. Only names the worker already knows are accepted. */
    const sent = Array.isArray(input && input.departments) ? input.departments : [];
    const roster = sent
      .filter(d => d && DEPARTMENTS.includes(d.name))
      .map(d => `- ${d.name}: ${clean(d.owns).slice(0, 200)}`);
    const list = roster.length ? roster.join('\n') : DEPARTMENTS.map(n => `- ${n}`).join('\n');

    if (!env.ANTHROPIC_API_KEY) return json({ error: 'not_configured' }, 503, cors);
    const client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });

    const conversation = [`They wrote:\n${problem}`]
      .concat(answers.map(([q, a]) => `\nIt asked: ${q}\nThey answered: ${a}`))
      .join('\n');

    try {
      const response = await client.beta.messages.create({
        model: MODEL,
        max_tokens: 2048,
        system: SYSTEM,
        betas: ['server-side-fallback-2026-07-01'],
        fallbacks: 'default',
        output_config: { effort: 'low', format: zodOutputFormat(TurnSchema) },
        messages: [{
          role: 'user',
          content:
            `Departments, and what each is accountable for:\n${list}\n\n` +
            `This is turn ${turn} of at most 2. ` +
            (turn >= 2
              ? 'This is the LAST turn: return an empty "probes" list whatever is missing. Anything you ask now is discarded.'
              : 'Return an empty "probes" list if they have already said enough.') +
            `\n\nThe conversation so far:\n${conversation}`
        }]
      });

      if (response.stop_reason === 'refusal') return json({ error: 'refused' }, 502, cors);

      const text = response.content.filter(b => b.type === 'text').map(b => b.text).join('');
      const parsed = TurnSchema.safeParse(JSON.parse(text));
      if (!parsed.success) return json({ error: 'bad_model_output' }, 502, cors);

      const out = parsed.data;
      if (out.department === 'UNCLEAR') out.department = null;
      if (out.level === 'UNCLEAR') out.level = null;
      if (out.dimension === 'UNCLEAR') out.dimension = null;
      if (!DEPARTMENTS.includes(out.rival) || out.rival === out.department) out.rival = null;

      /* The cap is enforced here as well as in the page. Two places is
         deliberate: it is the one promise an employee is given in
         writing, and a prompt is not a guarantee. */
      out.probes = (out.probes || []).map(clean).filter(Boolean).slice(0, turn >= 2 ? 0 : 2);
      /* Capped hard. A reflection is one sentence; a model that writes
         six paragraphs back is not reflecting, it is lecturing, and the
         submitter stops reading. */
      out.reflection = clean(out.reflection || '').slice(0, 320);

      return json({ ...out, model: response.model }, 200, cors);

    } catch (err) {
      if (err instanceof Anthropic.RateLimitError) return json({ error: 'rate_limited' }, 429, cors);
      if (err instanceof Anthropic.AuthenticationError) return json({ error: 'auth_failed' }, 502, cors);
      if (err instanceof Anthropic.APIConnectionError) return json({ error: 'upstream_unreachable' }, 504, cors);
      if (err instanceof Anthropic.APIError) return json({ error: 'upstream_error', detail: String(err && err.message || err).slice(0, 300) }, 502, cors);
      return json({ error: 'unexpected', detail: String(err && err.message || err).slice(0, 300) }, 500, cors);
    }
  }
};
