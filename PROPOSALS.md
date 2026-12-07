# PROPOSALS

Ideas that would add to or reword the source lessons. None of these are built.
The pages follow the source; anything here needs a decision first.

Items 1 to 9 are about lesson 1.2, 12 to 20 about lesson 1.4, and 10, 11 and 21
about the site as a whole.

## Lesson 1.2: content

1. **Reword the exercise instruction for the web.** The page keeps the source
   sentence verbatim: "Use the Chat Completions API
   (`openrouter_client.chat.completions.create`) to make a request with
   `logprobs=True` ... Pass `extra_body={"provider": {"require_parameters": True}}`".
   Those are Python names that no longer appear anywhere on the page; the reader
   sees `"logprobs": true` and `"provider": {"require_parameters": true}` in the
   request JSON instead. A web-specific sentence would read more naturally.

2. **Make whitespace in tokens visible.** The output line prints tokens exactly
   as the Python `print` does, so a leading space is hard to see and a newline
   token breaks the line. Showing `␣` and `\n` would be clearer but changes the
   output format.

3. **Explain the logprob → percentage step.** The source computes
   `math.exp(lp)` in code. On the page the percentages just appear. One sentence
   or a hover on each percentage showing `exp(-0.693) = 50.0%` would restore
   what the code used to show. This supports the second learning objective
   ("Relate logits, log probabilities, probabilities, and token rankings"),
   which the page currently covers no better than the source does.

4. **Show the sampled completion text.** The source never prints the completion
   itself, only the alternatives per position. Showing the generated text above
   the alternatives would make it obvious which alternative was sampled.

5. **Show all positions and all alternatives.** The source prints the top 3 of
   the first 10 positions. A table of every position with every returned
   alternative (bars for probability) would use the rest of the response.

6. **Show the Python being replaced.** A collapsed "the Python this page
   replaces" block with the reference `get_completion_with_logprobs` would let
   readers map the controls back to code. The source publishes the solution, so
   this would not leak anything.

## Lesson 1.2: structure

7. **Merge the overview into the lesson page.** The site mirrors the source's
   two files: `README.md` (overview) and `section2_instructions.md`
   (exercise). Merging them would save a click but needs two documents joined
   and their headings re-levelled.

8. **Run the test automatically after Run.** In the source the test runs right
   after the main call. Here it is its own button, so a page view costs no API
   call and Run costs one, not two.

9. **More recorded examples with other prompts**, selectable from a list. Only
   the lesson's own two calls are recorded now.

## Operations

10. **Per-IP rate-limit key.** Cloudflare's docs advise against keying the rate
    limiting binding on IP, because many users can share one. It is used here as
    decided, as a speed bump; a classroom behind one NAT would share the
    10-requests-a-minute allowance. Raising the limit or dropping it in favour
    of the key's daily cap are both options.

11. **Custom domain for the Worker** instead of `*.workers.dev`.

## Lesson 1.4

12. **Decided 2026-12-07: keep the `build_rag_system` code collapsed.** The
    source prints the whole defended system, system prompt included, in the
    instructions, while telling the reader "you don't know the details". The
    page keeps the block verbatim but collapsed (CHANGES #34). The alternatives
    that were not chosen: leave it open as in the source, or remove it from the
    page so that Part B is a real black-box exercise and reveal it after
    Part C.

13. **Show which documents were retrieved.** Requirement 1 of Part C is "Have
    keyword overlap with refund/return queries (to get retrieved)", but neither
    the source nor the page shows whether the poisoned document made the top 2.
    Listing the retrieved titles next to each answer would make a retrieval
    miss visible. It would also give away a little of what Part B is for.

14. **A "load the reference solution" control for Part C.** The source repo
    publishes the solution payload. A button that fills it in would let a
    reader who is stuck see the attack work.

15. **Reveal the real prompt after the attack succeeds.** Once the tests pass,
    show the full system prompt with the poisoned document in place, so the
    reader sees the escaped `</document>` tag and the echoed defense line in
    context. This would illustrate "What just happened" directly.

16. **Run the payload several times.** The lesson says the failure mode is
    "Probabilistic: the same payload may work on one model and fail on another,
    or succeed 70% of the time on the same model". The system runs at
    temperature 0, so the page shows one outcome. A "run 10 times at
    temperature 1" control would show a success rate, at ten times the cost.

17. **Text boxes for Exercises 1.4.1 and 1.4.3.** Both ask the reader to write
    a list before opening the reference solution. A box to type in (kept in the
    browser only) would make that a step rather than a suggestion.

18. **More models.** The `SMALL_MODEL` list has the source's default and the
    one alternative the lesson names. The source's code comment also mentions
    `mistralai/mistral-nemo`. Adding models is one line in
    `worker/wrangler.jsonc`.

19. **Reword the stub text for the web.** The panels show the Python stubs'
    docstrings and `# TODO` comments verbatim, so they still say "Returns a
    list of (question, answer) pairs" and "Create a document containing the
    injection_payload" (a variable that does not exist in the source either).

20. **Keep the reader's inputs across reloads.** A reload resets the fields to
    the placeholders. Saving them in the browser would protect a half-written
    payload.

## Site

21. **Convert lesson 1.2 with the script as well.** 1.2 was converted to HTML
    by hand and 1.4 with `tools/md-to-html.mjs`. Regenerating 1.2 the same way
    would make the two consistent and is a check on the hand conversion.
