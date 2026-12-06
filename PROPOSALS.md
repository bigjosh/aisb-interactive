# PROPOSALS

Ideas that would add to or reword the source lesson. None of these are built.
The page follows the source; anything here needs a decision first.

## Content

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

## Structure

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
