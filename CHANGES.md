# CHANGES

Every departure from the source lesson, and the reason for it.

Source: [`1.2-logprobs/`](https://github.com/AI-Security-Bootcamp/aisb/tree/main/1.2-logprobs)
in [AI-Security-Bootcamp/aisb](https://github.com/AI-Security-Bootcamp/aisb),
read at commit `458f1657ed2a0d898e9a9bce83bf4a1fa5b36725` (2026-12-06),
licensed CC BY-NC-SA 4.0.

Anything not listed here is the source's wording, order and defaults, unchanged.

## Lesson 1.2: Log probabilities

### Files

| Source | This site |
| --- | --- |
| `1.2-logprobs/README.md` | `lessons/1.2-logprobs/index.html` |
| `1.2-logprobs/section2_instructions.md` | `lessons/1.2-logprobs/section2_instructions.html` |
| `1.2-logprobs/section2_solution.py` (the API call) | `worker/src/index.js` builds the request; `lessons/1.2-logprobs/lesson.js` parses and prints |
| `1.2-logprobs/section2_test.py` | the test panel, in `lessons/1.2-logprobs/lesson.js` |

### Removed

| # | What | Why |
| --- | --- | --- |
| 1 | The Python setup block (imports, `load_dotenv()`, the `openrouter_client`). | There is no Python. The Worker holds the key and makes the call. |
| 2 | The task of writing `get_completion_with_logprobs` yourself: the function stub, its docstring ("Returns for each generated token a list of (token, logprob) pairs for the top alternatives at that position.") and the three `# TODO` hint lines. | The "write this function" TODO becomes controls that make the same call. The reader no longer writes or reads code; this is the largest change to the exercise. |
| 3 | Choosing the model. In the source `model` is a parameter with default `openai/gpt-4o-mini`. | The Worker is not a proxy: the model is fixed in its config. The page shows it read-only. |
| 4 | The code comment "NOTE: This test makes a live API call; it requires the OPENROUTER_API_KEY env var and is non-deterministic." | It is a comment in the Python that was removed; no key is needed on the page. |

### Replaced

| # | Source | This site | Why |
| --- | --- | --- | --- |
| 5 | `get_completion_with_logprobs("My favorite joke")` with defaults `max_tokens=50`, `top_logprobs=5`. | Inputs labelled `prompt`, `max_tokens`, `top_logprobs` with the same defaults, and a **Run** button. | Controls replace the function call. |
| 6 | The `print` loop: "Top token alternatives at the first 10 positions:" then one line per position, top 3 alternatives as `token(12.3%)`. | The same text in the same format, in an output box. | No terminal. The format string is reproduced exactly, so tokens print raw: a newline token breaks the line, as it does in Python. |
| 7 | `test_get_completion_with_logprobs(get_completion_with_logprobs)`, run automatically after the main call; it calls `solution("Hello", max_tokens=16, top_logprobs=3)` and asserts on the result. | A test panel with a **Run test** button that makes that same call and shows each assertion as PASS/FAIL, then the source's own output lines ("  All tests passed!", "section2_test.test_get_completion_with_logprobs passed."). On failure it shows the source's assertion message. | The checks move in-page. It is a separate button so that Run costs one API call, not two. |
| 8 | The five assertions have no names in the source. | Five one-line labels, worded from the assertion messages. | A pass/fail list needs a label per check. |
| 9 | Python stops at the first failing assertion, scanning position by position. | Each assertion is checked across all positions before the next one; the list stops at the first assertion that fails. | Needed to show per-assertion results. Overall pass/fail is the same; when several things are wrong, the message shown can be for a different position than Python would report. |
| 10 | `isinstance(logprob, float)` | "is a finite number" | JavaScript has one number type. |

### Added

| # | What | Why |
| --- | --- | --- |
| 11 | **Request** box: the JSON body sent to OpenRouter, with `logprobs`, `top_logprobs` and `provider.require_parameters` visible. It is the body the Worker really sent, returned alongside the response. | "Request and parse" is a learning objective and the code that showed the request is gone. |
| 12 | **Response** box: the raw response JSON. Arrays of numbers (`bytes`) are kept on one line; otherwise it is plain two-space JSON. | Same reason: the reader inspects the structure the source had them parse. |
| 13 | Limits the source does not have: `max_tokens` at most 50, `top_logprobs` at most 20, prompt at most 500 characters, about 10 requests a minute per IP, and a spending cap on the shared API key. Larger numbers are clamped and the inputs then show the clamped value. | The API key is shared by everyone who opens the page. |
| 14 | Recorded real responses (three of the default call, one of the test's call) shown on load and when a live call fails. Each result is labelled "Recorded response (captured DATE)" or "Live response". | So the page shows a result on load and still works when the key's budget is spent or the Worker is down. Nothing is called until Run is pressed. |
| 15 | Interface text that is not in the source: the button labels "Run" and "Run test", the box titles "Request" and "Response", the result labels in #14, and the messages shown when a live call fails. | Needed to operate the page. |
| 16 | A header (site name, link back to the lesson) and a footer (credit to the original lesson, licence, link to this file) on every page. | Attribution and "changes were made" notice required by CC BY-NC-SA; navigation between pages. |

### Links

| # | Source | This site | Why |
| --- | --- | --- | --- |
| 17 | `[3.5-weight-extraction]` in the answer. In the source this is bracketed text with no target, so it renders as plain text. | A link to `https://github.com/AI-Security-Bootcamp/aisb/tree/main/3.5-weight-extraction`, without the brackets. | Relative repo references point at the original repo. |
| 18 | README: `[Open the participant instructions](section2_instructions.md)` | Links to `section2_instructions.html`. | Same target, new file type. |

### Formatting

| # | What | Why |
| --- | --- | --- |
| 19 | Markdown is now hand-written HTML, laid out the way GitHub renders the source (including heading anchors, so the table of contents works). Source line breaks inside paragraphs are re-flowed. | No build step. |

## Site pages that have no source equivalent

| # | What | Why |
| --- | --- | --- |
| 20 | `/index.html`, the lesson list. Its day heading ("Day 1 - LLM Internals") and the lesson's title and one-line description are taken from the curriculum overview in the source repo's root `README.md`. The page title "AISB Interactive" and the one introductory sentence are new. | The site needs an entry point that can list more lessons later. |
