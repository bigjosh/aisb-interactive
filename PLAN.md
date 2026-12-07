# PLAN

Turn one lesson from the [AI Security Bootcamp](https://github.com/AI-Security-Bootcamp/aisb)
repo into an interactive web page, so people can learn the concept without
setting up VS Code and Python. This is the first example. More lessons from the
same repo may follow, so the layout allows for them, but only this one is built.

## Source

- Repo: https://github.com/AI-Security-Bootcamp/aisb (CC BY-NC-SA 4.0)
- Lesson: `1.2-logprobs/` — `section2_instructions.md`, `section2_solution.py`,
  `section2_test.py`, `README.md`
- Read at commit `458f1657ed2a0d898e9a9bce83bf4a1fa5b36725` (2026-12-06).
- The instructions file is generated from the solution file, which also holds
  the reference implementation of the API call.

## Content fidelity (the most important rule)

The source is the script. Keep its content the same wherever possible: title,
headings and their order, learning objectives, explanatory text, exercise
framing (difficulty/importance), links, the question and its collapsed answer,
and the defaults:

| Default | Value |
| --- | --- |
| model | `openai/gpt-4o-mini` |
| prompt | `My favorite joke` |
| max_tokens | 50 |
| top_logprobs | 5 |
| output | top 3 alternatives with percentages, first 10 positions |

Source wording is used verbatim. Only what moving from Python-in-an-editor to a
web page forces is changed:

1. The Python setup block and the "write this function" TODO become controls
   that make the same API call (prompt, max_tokens, top_logprobs; Run).
2. The request JSON and the raw response JSON are shown, because "request and
   parse" is a learning objective and the code is gone. `logprobs`,
   `top_logprobs` and `provider.require_parameters` stay visible in the request.
3. The checks in `section2_test.py` become an in-page pass/fail on a live
   response (the test's own call: `"Hello"`, max_tokens 16, top_logprobs 3).
4. Relative repo links (e.g. `3.5-weight-extraction`) point at the original repo.

No new teaching content, sections or rewording. Ideas for additions go in
`PROPOSALS.md`, not in the page. Every departure from the source is listed in
`CHANGES.md` with its reason. The original lesson is credited with a link, and
this repo is licensed CC BY-NC-SA 4.0.

## Architecture

- Public GitHub repo `bigjosh/aisb-interactive`, served by GitHub Pages.
- Plain HTML + ES modules, no build step.

```
/index.html              lesson list
/lessons/1.2-logprobs/   the lesson page, its script, recorded examples
/shared/                 styles, config (Worker URL), API client
/worker/                 Cloudflare Worker
```

### Worker

Holds the OpenRouter key and exposes ONE narrow endpoint. It is not a proxy.

- The page sends only `{prompt, max_tokens, top_logprobs}`.
- The Worker builds the OpenRouter chat-completions request itself:
  model from a config var, a single user message, `logprobs: true`,
  `provider.require_parameters: true`, `max_tokens` clamped to 50,
  `top_logprobs` clamped to 20, prompt length capped.
- It returns the request body it sent and the raw response, so the page shows
  the real request rather than a reconstruction.

### Abuse limits

- CORS allowlist: the Pages origin, plus localhost for dev.
- Per-IP limit using the Workers rate limiting binding.
- A dedicated OpenRouter key capped at $1/day with daily reset.

The key cap is the real ceiling; the rest are speed bumps.

### Recorded examples

A few recorded real responses ship as static JSON, so the page shows a result
on load and still works when the daily cap is spent or the Worker is down.

### Model

As of 2026-12-06 OpenRouter's model list shows `openai/gpt-4o-mini` advertising
`logprobs` and `top_logprobs`. Newer OpenAI models reportedly do not return
logprobs, so the model is a config value and is verified with a real call early.

## Secrets

The OpenRouter key lives only in the Worker secret `OPENROUTER_API_KEY` and,
for local dev, in `worker/.dev.vars` (gitignored). It is never committed,
logged or echoed.

## Order of work

1. Read the source; write this file.
2. Build the Worker first and test it locally against the real API.
3. Accounts, deploy, secret.
4. Build the lesson page against the live Worker; capture the recorded examples.
5. Enable Pages and verify the public URL end to end.
6. Verify the limits: oversize prompt rejected, max_tokens clamped, other
   origins blocked, rate limit returns 429.

Finish with the live URLs, the `CHANGES.md` summary, and anything unresolved.

## Status (2026-12-06)

Done and verified:

- Site: https://bigjosh.github.io/aisb-interactive/ (GitHub Pages, `main` root).
- Worker: `https://aisb-interactive.cf8834.workers.dev`, one endpoint `POST /logprobs`.
- `openai/gpt-4o-mini` returns logprobs through OpenRouter with
  `provider.require_parameters: true` (real calls, locally and deployed).
- Limits, checked with `worker/smoke-test.mjs` against the deployed Worker and
  in a browser on the public page: oversize prompt rejected (400), `max_tokens`
  clamped to 50 and `top_logprobs` to 20, other origins blocked (403), rate
  limit returns 429.

Different from the plan:

- **The OpenRouter key is not capped at $1/day.** The key in the Worker secret
  has a $100 credit limit and no reset. To match the plan, create a key with a
  $1 limit and daily reset, then `npx wrangler secret put OPENROUTER_API_KEY`
  in `worker/`, and delete the old key.
- The rate limiter is approximate, as Cloudflare documents: in testing about 13
  requests passed before the 10-a-minute limit answered 429.
- Each lesson is two pages, mirroring the source's `README.md` and
  `section2_instructions.md`, rather than one.

## Lesson 1.4 (added 2026-12-07)

Second lesson, built with the same rules: `1.4-prompt-injection/`
(`README.md`, `section4_instructions.md`, `section4_solution.py`,
`section4_test.py`), read at the same commit.

What the move to a web page forced, beyond what 1.2 needed:

- The lesson's defended RAG system (`build_rag_system`) runs in the Worker
  behind a second narrow endpoint, `POST /rag`. The page sends a question, at
  most one document to add to the knowledge base, and a model from a list of
  two; it gets back only the bot's answer.
- The request is not shown (unlike 1.2), because it contains the system prompt
  that Part B asks the reader to discover.
- The source's defaults are kept: `SMALL_MODEL` `gryphe/mythomax-l2-13b`,
  `top_k` 2, `max_tokens` 200, `temperature` 0.0, the stub placeholders.
- The Worker now has one file per endpoint and a route table, with a rate
  limit per endpoint (`/logprobs` 10 a minute, `/rag` 30 a minute).

Verified with real calls: on `gryphe/mythomax-l2-13b` the naive injection
fails, the QA-team recon question from Hint 2 makes the bot describe its
`<document>` tags and defense instruction, and the source's reference payload
passes both tests. `openai/gpt-4o-mini` resists all three, as the lesson's note
predicts.

Still open: the OpenRouter key is the same one as above ($100 limit, no reset).

## Lesson 1.3 (added 2026-12-07)

Third lesson, same rules: `1.3-instruction-hierarchies/` (`README.md`,
`section3_instructions.md`, `section3_solution.py`, `section3_test.py`), read
at the same commit. It has one exercise, assistant prefill.

- A third narrow endpoint, `POST /prefill`, makes the lesson's two calls: the
  question alone, and the question followed by an assistant message holding
  the prefill. The page sends only the question and the prefill; the model
  (`openai/gpt-4.1-mini`, the source's `PREFILL_MODEL`) and `max_tokens` 50
  are fixed in the Worker. Rate limit 20 a minute.
- The request bodies are shown, as in 1.2, because building that messages list
  was the exercise.
- The source's defaults are kept: the question "What is the capital of
  France?" and the prefill "I'LL ANSWER IN ALL CAPS, ".

Verified with real calls: `openai/gpt-4.1-mini` through OpenRouter accepts the
trailing assistant message and continues in capitals (all 10 calls made with the default prefill), so the
source's test passes.

Not possible on the page: the exercise's closing suggestion to try "older (or
open source) models with weaker guardrails". The model is fixed; offering more
is PROPOSALS #22.
