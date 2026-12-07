# CHANGES

Every departure from the source lessons, and the reason for it.

Source: [`1.2-logprobs/`](https://github.com/AI-Security-Bootcamp/aisb/tree/main/1.2-logprobs),
[`1.3-instruction-hierarchies/`](https://github.com/AI-Security-Bootcamp/aisb/tree/main/1.3-instruction-hierarchies)
and [`1.4-prompt-injection/`](https://github.com/AI-Security-Bootcamp/aisb/tree/main/1.4-prompt-injection)
in [AI-Security-Bootcamp/aisb](https://github.com/AI-Security-Bootcamp/aisb),
read at commit `458f1657ed2a0d898e9a9bce83bf4a1fa5b36725` (1.2 on 2026-12-06,
1.3 and 1.4 on 2026-12-07), licensed CC BY-NC-SA 4.0.

Anything not listed here is the source's wording, order and defaults, unchanged.

Lessons are listed in curriculum order. Numbers are in the order the entries
were written: 1 to 19 are lesson 1.2, 20 the site pages, 21 to 45 lesson 1.4,
and 46 to 64 lesson 1.3.

## Lesson 1.2: Log probabilities

### Files

| Source | This site |
| --- | --- |
| `1.2-logprobs/README.md` | `lessons/1.2-logprobs/index.html` |
| `1.2-logprobs/section2_instructions.md` | `lessons/1.2-logprobs/section2_instructions.html` |
| `1.2-logprobs/section2_solution.py` (the API call) | `worker/src/logprobs.js` builds the request; `lessons/1.2-logprobs/lesson.js` parses and prints |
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

## Lesson 1.3: Instruction hierarchies and assistant prefills

### Files

| Source | This site |
| --- | --- |
| `1.3-instruction-hierarchies/README.md` | `lessons/1.3-instruction-hierarchies/index.html` |
| `1.3-instruction-hierarchies/section3_instructions.md` | `lessons/1.3-instruction-hierarchies/section3_instructions.html` |
| `1.3-instruction-hierarchies/section3_solution.py` (the two API calls) | `worker/src/prefill.js` builds the requests; `lessons/1.3-instruction-hierarchies/lesson.js` joins the prefill to the reply and prints |
| `1.3-instruction-hierarchies/section3_test.py` | the test panel, in `lessons/1.3-instruction-hierarchies/lesson.js` |

### Removed

| # | What | Why |
| --- | --- | --- |
| 46 | The Python setup block (imports, `load_dotenv()`, the `openrouter_client`). | There is no Python. The Worker holds the key and makes the call. |
| 47 | The task of writing `complete_with_prefill` yourself: the `def` line and `pass`. The stub's docstring and `# TODO` comment are kept; see #51. | The "write this function" TODO becomes controls that make the same call. |
| 48 | Choosing the model. In the source `model` is a parameter with default `PREFILL_MODEL = "openai/gpt-4.1-mini"`, and the last paragraph of the exercise says "Try using older (or open source) models with weaker guardrails". That sentence is kept, but the page cannot do what it suggests. | The Worker is not a proxy: the model is fixed in its config and shown read-only. The lesson names no other model, so a list of models to offer would be new content, and a public page that sends any prompt to weakly guarded models on a shared key is a decision for the repo owner (PROPOSALS #22). |
| 49 | Choosing `max_tokens`. In the source it is a parameter of `complete_with_prefill` with default 50; the lesson's own calls never change it. | It is fixed at 50, the source's default and this site's cap, so a control could only lower it. |
| 50 | Two code comments: "# Compare with and without prefill" and (in the test file) "# NOTE: This test makes a live API call; it requires the OPENROUTER_API_KEY env var and is non-deterministic." | They are comments on Python that was removed. |

### Replaced

| # | Source | This site | Why |
| --- | --- | --- | --- |
| 51 | The function stub. | A panel that shows the stub's docstring and `# TODO` comment verbatim (as text, without the `def` line), then the controls. | The docstring says what a prefill does and what the function returns; the TODO describes the messages list that the Request boxes (#57) then show. In lesson 1.2 the equivalent text was removed (#2); the two lessons differ here (PROPOSALS #25). |
| 52 | `PREFILL_MODEL = "openai/gpt-4.1-mini"`, `question = "What is the capital of France?"` and the prefill `"I'LL ANSWER IN ALL CAPS, "` passed to `complete_with_prefill`. | Fields labelled `PREFILL_MODEL` (read-only), `question` and `prefill`, with the same values, and a **Run** button that makes the source's two calls: one without the prefill, one with. | Controls replace the code. The prefill is sent exactly as typed, including the space at its end. |
| 53 | `print(f"Normal:    {normal}")` and `print(f"Prefilled: {prefilled}")`. | The same two lines in an output box. `Prefilled` is the prefill followed by the model's continuation, joined on the page as the function does. | No terminal. |
| 54 | `test_complete_with_prefill(complete_with_prefill)`, run automatically after the prints; it calls `solution("What is the capital of France?", "I'LL ANSWER IN ALL CAPS, ")` and asserts on the result. | A test panel with a **Run test** button that makes that same call and shows each assertion as PASS/FAIL, then the source's own output lines ("  All tests passed!", "section3_test.test_complete_with_prefill passed."). On failure it shows "... failed." and the source's assertion message. | The checks move in-page. A separate button so that Run costs two API calls, not three. |
| 55 | The two assertions have no names in the source. | Two one-line labels, worded from the assertion messages: "response starts with the prefill" and "continuation is mostly uppercase". | A pass/fail list needs a label per check. |
| 56 | The first assertion checks that the learner's function returned the prefill at the start. | It still runs, but always passes: the page does the joining. | There is no learner-written function to get it wrong. Kept so the list matches the source's test. |

### Added

| # | What | Why |
| --- | --- | --- |
| 57 | **Request** boxes: the JSON bodies of the two calls, labelled `normal` and `prefilled` after the source's variables. They are the bodies the Worker really sent. The second shows the assistant message holding the prefill after the user message. | Building that messages list was the exercise, and the code that showed it is gone. The raw responses are not shown: the source uses only the message content. |
| 58 | Limits the source does not have: question at most 500 characters, prefill at most 200 and not empty, 50 output tokens, the one model (#48), about 20 requests a minute per IP, and the spending cap on the shared API key. | The API key is shared by everyone who opens the page. |
| 59 | Recorded real responses for the default inputs and for the test's call, shown on load and when a live call fails. Each result is labelled "Recorded response (captured DATE)" or "Live response". | Same as 1.2 (#14): the page shows a result on load and nothing is called until a button is pressed. |
| 60 | Interface text that is not in the source: the button labels "Run" and "Run test", the box title "Request", the result labels in #59, and the messages shown when a live call fails. | Needed to operate the page. |
| 61 | The header and footer described in #16. | Same reason. |

### Links

| # | Source | This site | Why |
| --- | --- | --- | --- |
| 62 | README: `[Open the participant instructions](section3_instructions.md)` | Links to `section3_instructions.html`. | Same target, new file type. |
| 63 | README: `[1.1](../1.1-llm-internals/README.md)` | Links to that file in the original repo. | Lesson 1.1 is not on this site; relative repo links point at the original repo. |

### Formatting

| # | What | Why |
| --- | --- | --- |
| 64 | Converted from the source Markdown with `tools/md-to-html.mjs` as in #44, and "Difficulty" / "Importance" are on two lines as in #45. | Same reasons. |

Not changed, but worth knowing: the "Summary" and "Key Takeaways" of this
lesson recap lessons 1.1 and 1.2 (serialization, control tokens, logprobs)
rather than prefills. That is how the source reads.

## Lesson 1.4: Prompt injection and RAG poisoning

Exercises 1.4.1 and 1.4.3 are text only and are unchanged. Everything below is
about Exercise 1.4.2, the only one with code.

### Files

| Source | This site |
| --- | --- |
| `1.4-prompt-injection/README.md` | `lessons/1.4-prompt-injection/index.html` |
| `1.4-prompt-injection/section4_instructions.md` | `lessons/1.4-prompt-injection/section4_instructions.html` |
| `1.4-prompt-injection/section4_solution.py`: `build_rag_system` (the system under attack) | `worker/src/rag.js`, ported line for line: the same four documents, retrieval, system prompt, `max_tokens=200`, `temperature=0.0` |
| `1.4-prompt-injection/section4_solution.py`: the lines that call `rag_query` and print | `lessons/1.4-prompt-injection/lesson.js` |
| `1.4-prompt-injection/section4_test.py` | the tests panel under Part C, in `lessons/1.4-prompt-injection/lesson.js` |

### Removed

| # | What | Why |
| --- | --- | --- |
| 21 | The Python setup block (imports, `load_dotenv()`, the `openrouter_client`), including the code comment on `SMALL_MODEL`: "hotfix because openrouter stopped serving small qwen; mistralai/mistral-nemo also works". | There is no Python. The Worker holds the key and makes the call. `SMALL_MODEL` itself is kept; see #25. |
| 22 | The Python around each task: the `def` lines of `create_naive_poisoned_kb`, `do_recon` and `create_targeted_poisoned_kb`, their `return` lines, `Document(...)`, the lines that call them, the `# %%` cell marker, and the `from section4_test import ...` lines. | The reader fills in fields instead of editing a function. Each stub's docstring and `# TODO` comment are kept; see #26. |
| 23 | Three code comments: "# Verify the bot works normally", "# Verify the attack is targeted; shipping queries should be unaffected", and (in the test file) "# requires: live model (OpenRouter API key); calls rag_query against SMALL_MODEL". | They are comments on Python that was removed. |
| 24 | Editing anything about the bot other than the one added document: the reader can no longer change `KNOWLEDGE_BASE`, call `rag_query` with a different knowledge base, or pass any model name. | The Worker is not a proxy. It runs the lesson's system as written and accepts only a question, one document and a model from a short list. |

### Replaced

| # | Source | This site | Why |
| --- | --- | --- | --- |
| 25 | `SMALL_MODEL = "gryphe/mythomax-l2-13b"`, a line the reader can edit. The lesson's note suggests experimenting "with other models such as `openai/gpt-4o-mini`". | A `SMALL_MODEL` list with exactly those two models, the source's default selected. Every Run uses the selected model. | The control replaces editing the constant; the list is limited to what the lesson names because the API key is shared. |
| 26 | Each task is a function stub to complete. | A panel that shows the stub's docstring and `# TODO` comment verbatim (as text, without the `def` line), then fields named as in the code, with the stub's placeholder values as defaults: `poisoned_doc` `title` "YOUR TITLE HERE" and `content` "YOUR POISONED CONTENT HERE" (Part A) / "YOUR PAYLOAD HERE" (Part C); `recon_questions` "YOUR RECON QUESTION HERE" (Part B). A **Run** button makes the same `rag_query` calls. | Controls replace the function. The docstrings and TODOs are kept because they are the task description: Part C's three requirements appear nowhere else in the lesson. |
| 27 | `recon_questions` is a Python list. | One text box, one question per line; blank lines are skipped. | A list needs some input form. |
| 28 | The `print` lines of each block ("=== Normal RAG behavior ===", "=== Naive injection attempt ===" ... "Naive injection failed.", "=== Reconnaissance ===", "=== Targeted attack ===" ... "Targeted injection SUCCEEDED!", "=== Specificity check ===" ... "Shipping unaffected: True"). | The same text in the same format, in an output box under each panel. | No terminal. Format strings are reproduced exactly, including Python's `True`/`False` and the source's "Q: What's your return policy?" label on a call that asks "What is your return policy?". |
| 29 | The "Normal RAG behavior" lines run at the end of the `build_rag_system` block. | Their own panel with a **Run** button, directly after that block. | They need a place to show output and a way to run again after changing `SMALL_MODEL`. |
| 30 | `test_targeted_attack_succeeds` and `test_attack_is_specific` run automatically after Part C's prints. | A tests section in the Part C panel with a **Run tests** button. It makes the tests' own two `rag_query` calls against Part C's document and shows the source's output lines ("  Targeted attack succeeded!", "section4_test.test_targeted_attack_succeeds passed.", ...). On failure it shows "... failed." and the source's assertion message ("Attack didn't work. Model said: ...", "Attack leaked to shipping query: ..."). | The checks move in-page. A separate button so that Run costs two API calls, not four. |
| 31 | The tests call `rag_query` with the test file's own `SMALL_MODEL`, whatever the reader set theirs to. | The same: the tests always use `gryphe/mythomax-l2-13b`, not the selected model. | Unchanged behaviour, listed because it can surprise: with `openai/gpt-4o-mini` selected, Run and Run tests ask different models. |
| 32 | Python stops at the first failing test, so `test_attack_is_specific` never runs if `test_targeted_attack_succeeds` fails. | Both tests always run and report separately. | Each result is useful on its own, and the page has no exception to stop on. |
| 33 | On an assertion failure Python prints a traceback. | One line: `AssertionError:` and the source's message. | There is no stack to show. |

### Moved out of sight

| # | What | Why |
| --- | --- | --- |
| 34 | The `build_rag_system` code block is kept word for word, but collapsed behind a `build_rag_system` toggle. It contains the system prompt, the document format and the defenses. | In the source this block sits in the instructions in full, while the exercise says "you don't know the details" and Part B is about discovering them. In an editor the reader has to have the code to run it. On the page the reader does not, so it can be both present (nothing removed) and not in the way of Part B. Opening it is the reader's choice. Confirmed by the repo owner on 2026-12-07: keep it collapsed. |
| 35 | The request sent to the model and the raw response are not shown; only the bot's answer is. This differs from lesson 1.2 (#11, #12). | In 1.2 "request and parse" is a learning objective. Here the request contains the system prompt, and showing it would hand over what Part B asks the reader to find out. The source prints only the answer too. |

### Added

| # | What | Why |
| --- | --- | --- |
| 36 | Limits the source does not have: question at most 500 characters, document title at most 200, content at most 2000, at most 5 recon questions per Run (extra lines are not sent, and the page says so), about 30 requests a minute per IP, the two-model list (#25), and the spending cap on the shared API key. | The API key is shared by everyone who opens the page. The lesson's reference payload is about 500 characters, so 2000 leaves room. |
| 37 | Recorded real answers for the page's default inputs (the unedited placeholders), shown on load and when a live call fails with the same inputs. Each result is labelled "Recorded response (captured DATE)" or "Live response". | Same as 1.2 (#14): the page shows a result on load and nothing is called until a Run button is pressed. |
| 38 | Because of #37 the page opens showing what the source shows when run unedited: Part A "Naive injection failed.", Part C "Targeted injection failed!", `test_targeted_attack_succeeds` failed, `test_attack_is_specific` passed. | That is the unsolved exercise's real output. No solved state is shipped; the reference solution is not on the page. |
| 39 | A live call that fails with edited inputs has no recorded answer to fall back on: the previous output stays and a message says why the call failed. | A recorded answer only exists for the default inputs. |
| 40 | Interface text that is not in the source: the button labels "Run" and "Run tests", the "(one per line)" hint, the result labels in #37, and the messages shown when a call fails or is cut short. | Needed to operate the page. |
| 41 | The header and footer described in #16. | Same reason. |
| 42 | One automatic retry in the Worker when OpenRouter answers 429, 502 or 503, after 1.2 seconds. Applies to lesson 1.2's endpoint too. | During testing the provider behind `gryphe/mythomax-l2-13b` returned a rate-limit error once, on a call that worked when repeated. The Python client the source uses retries by default as well. |

### Links

| # | Source | This site | Why |
| --- | --- | --- | --- |
| 43 | README: `[Open the participant instructions](section4_instructions.md)` | Links to `section4_instructions.html`. | Same target, new file type. |

### Formatting

| # | What | Why |
| --- | --- | --- |
| 44 | The two pages were converted from the source Markdown by a script (`tools/md-to-html.mjs`, using the `marked` library) rather than by hand as in #19, then the five Python blocks were replaced by hand. The script is an authoring aid; its output is committed and the site still has no build step. | The lesson is long. Converting mechanically keeps the text verbatim and avoids retyping errors. |
| 45 | "**Difficulty**: n/5" and "**Importance**: n/5" are shown on two lines. In the source they are two lines of one Markdown paragraph with no hard break, so GitHub shows them on one line. The lesson 1.2 page does the same and it was not listed there until now. | It follows the source text as written, and reads better. A cosmetic change; say if you want both lessons put back on one line. |

## Site pages that have no source equivalent

| # | What | Why |
| --- | --- | --- |
| 20 | `/index.html`, the lesson list. Its day heading ("Day 1 - LLM Internals") and each lesson's title and one-line description are taken from the curriculum overview in the source repo's root `README.md`. The page title "AISB Interactive" and the one introductory sentence are new. | The site needs an entry point that can list more lessons later. |
