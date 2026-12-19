# The worker

Two jobs, on two paths. The page works without either of them.

```
 POST /turn      one turn of the conversation      needs the Anthropic key
 POST /similar   "has anybody been here before"    needs only Workers AI
```

```
 browser (public)                  worker (private)             model
 ───────────────                   ────────────────             ─────
 the conversation so far  ──────▶  + system prompt    ──────▶  Opus 5.5
                                   + key (secret)
 questions + routing      ◀──────  validated JSON     ◀──────  strict JSON

 new idea + the register  ──────▶  one batch call     ──────▶  bge-base
 similarity scores        ◀──────  dot products       ◀──────  768 numbers each
```

**If this worker is unreachable, refuses, or is never deployed, the page keeps
working** on its built-in rules and says so on screen. The prototype cannot
break in front of an audience because of this service.

---

## `/turn` — the conversation

Takes everything said so far and returns at most two questions, plus which
department owns it, what technical level it is, and which part of the strategy
it serves — each with a reason written for the submitter.

**It does not decide when the conversation ends.** The page does, on a
completeness score and a hard turn cap, and anything past the cap is discarded
here as well. Two places is deliberate: "at most four questions" is the one
promise made to an employee in writing, and a prompt is not a guarantee.

**It does not decide confidence.** That is counted in the page from what was
actually captured, because the one number people invent in every scoring model
is the one that says how sure they are.

## `/similar` — meaning, not words

The page can already find a near-duplicate by comparing words. That breaks the
moment two people describe one problem without sharing vocabulary.

Embeddings compare meaning: each text becomes 768 numbers positioned so that
things that mean the same land near each other, and "near" is the angle between
two lists. Same pair, two methods:

| | by words | by meaning |
|---|---|---|
| a fresh report of a problem already in the register, no shared vocabulary | 15% | 88% |

It runs on **Cloudflare Workers AI**, so it needs no second API key and no
vector database. It also needs no Anthropic account — deploy with only the AI
binding and the meaning search works while `/turn` returns `not_configured`.

No threshold is applied here; the page owns that and can change it without a
redeploy.

**Scaling.** Every call re-embeds the whole register. That is wasteful and
completely fine to a few hundred ideas. Past that, embed an idea once when it
is written and store the vector with the record — nothing else changes, because
the comparison is still a dot product.

---

## Setup

A Cloudflare account (the free tier is enough). An Anthropic API key from
<https://console.anthropic.com> → API keys is needed only for `/turn`.

```bash
cd ai-worker
npm install
npx wrangler login

# only if you want /turn as well as /similar
npx wrangler secret put ANTHROPIC_API_KEY

npx wrangler deploy
```

Then set `ALLOWED_ORIGINS` in `wrangler.toml` to wherever the page is served
from, and put the deployed URL into `config.js` as `aiEndpoint` — the **base**
URL, with no path. The page appends `/similar` itself.

## Two things to be clear about

**`ALLOWED_ORIGINS` is not access control.** CORS is enforced by browsers. A
direct POST can set any Origin it likes. Anything public needs real
authentication in front of it.

**This must not run on a personal key.** A production endpoint has to be owned
by JCA: the key, the account and the bill. `config.js` ships with an empty
endpoint on purpose.

## Costs

`/turn` is one Opus call per turn, at most three turns per idea, with
`effort: 'low'`. Switch `MODEL` to `claude-haiku-5-5` for a fraction of the
cost — routing is well within what Haiku does well, and only a genuinely
ambiguous idea benefits from Opus.

`/similar` is one Workers AI call per turn, embedding the register. On the
Workers AI free allocation this is effectively free at prototype volumes.

## Errors the page expects

Every one of these makes the page fall back silently and label itself:

```
origin_not_allowed · payload_too_large · invalid_json · empty_problem
not_configured · no_ai_binding · refused · bad_model_output
bad_embedding_output · embedding_failed · rate_limited · auth_failed
upstream_unreachable · upstream_error · unexpected
```
