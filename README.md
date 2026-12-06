# AISB Interactive

Lessons from the [AI Security Bootcamp](https://github.com/AI-Security-Bootcamp/aisb)
repo as interactive web pages, so the concepts can be learned without setting up
VS Code and Python.

**Live site:** https://bigjosh.github.io/aisb-interactive/
(Worker: `https://aisb-interactive.cf8834.workers.dev`)

| Lesson | Page | Source |
| --- | --- | --- |
| 1.2 — Log probabilities | [lessons/1.2-logprobs/](https://bigjosh.github.io/aisb-interactive/lessons/1.2-logprobs/) | [1.2-logprobs/](https://github.com/AI-Security-Bootcamp/aisb/tree/main/1.2-logprobs) |

The pages follow the source lessons word for word. [CHANGES.md](CHANGES.md)
lists every departure and why; [PROPOSALS.md](PROPOSALS.md) lists ideas that
were deliberately not built; [PLAN.md](PLAN.md) is the brief.

## Layout

```
index.html               lesson list
lessons/1.2-logprobs/    one folder per lesson, named as in the source repo
  index.html               the lesson's README.md
  section2_instructions.html   the exercise, interactive
  lesson.js                the exercise's logic
  examples/                recorded real responses + record.mjs
shared/                  styles, config (Worker URL), API client
worker/                  Cloudflare Worker that holds the OpenRouter key
```

Plain HTML and ES modules. There is no build step: GitHub Pages serves the repo
root as it is.

## How a request flows

The page sends `{prompt, max_tokens, top_logprobs}` to the Worker's one
endpoint, `POST /logprobs`. The Worker builds the OpenRouter chat-completions
request itself (model from config, one user message, `logprobs: true`,
`provider.require_parameters: true`, `max_tokens` ≤ 50, `top_logprobs` ≤ 20,
prompt ≤ 500 characters) and returns `{request, response}`: the body it sent and
OpenRouter's raw reply. It is not a proxy.

Abuse limits, weakest to strongest:

1. Origin allowlist (`ALLOWED_ORIGINS` in `worker/wrangler.jsonc`, plus localhost).
2. Per-IP rate limit: 10 requests a minute (Workers rate limiting binding).
3. The OpenRouter key's own credit limit, set on the key in the OpenRouter
   dashboard. This is the real ceiling; the others are speed bumps. The design
   calls for $1 a day with daily reset. **As deployed on 2026-12-06 the key has
   a $100 limit and no reset**; see "Status" in [PLAN.md](PLAN.md).

## Run it locally

```
cd worker
npm install
cp .dev.vars.example .dev.vars     # then paste your OpenRouter key into it
npx wrangler dev                   # Worker on http://127.0.0.1:8787
```

In a second terminal, from the repo root:

```
python -m http.server 8000         # site on http://localhost:8000
```

Served from localhost, the page calls the local Worker. Add `?worker=live` to
the URL to call the deployed one instead.

`worker/.dev.vars` is gitignored. Never commit a key.

## Deploy

The site deploys itself: GitHub Pages serves the `main` branch root.

The Worker:

```
cd worker
npx wrangler login
npx wrangler secret put OPENROUTER_API_KEY
npx wrangler deploy
```

Then set `WORKER_URL` in `shared/config.js` to the deployed URL.

Check the limits on a deployment (see the header of the script for options):

```
node worker/smoke-test.mjs https://aisb-interactive.cf8834.workers.dev https://bigjosh.github.io --live --rate
```

Re-record the examples the page shows on load:

```
node lessons/1.2-logprobs/examples/record.mjs https://aisb-interactive.cf8834.workers.dev https://bigjosh.github.io
```

## Adding a lesson

1. Create `lessons/<folder name from the source repo>/` with the lesson's
   README as `index.html` and its instructions as an `.html` file of the same
   name as the source `.md`.
2. Keep the source wording. Record every departure in `CHANGES.md`; put ideas
   for additions in `PROPOSALS.md` instead of building them.
3. Add the lesson to `index.html` and to the table above.
4. If the lesson needs a different API call, add a new narrow endpoint to the
   Worker rather than widening `/logprobs`.

## Credit and licence

All lesson content is from the
[AI Security Bootcamp](https://github.com/AI-Security-Bootcamp/aisb) repo
([aisb.dev](https://www.aisb.dev/)), by its contributors, licensed
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). This
repo adapts it for the web and is licensed under the same terms; see
[LICENSE](LICENSE). It is not affiliated with or endorsed by the AI Security
Bootcamp.
