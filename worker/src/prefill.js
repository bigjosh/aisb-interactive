// POST /prefill — lesson 1.3 (Instruction hierarchies and assistant prefills).
//
// The two calls of Exercise 1.3.1 in
// 1.3-instruction-hierarchies/section3_solution.py:
//
//   without `prefill`   the "normal" call
//       chat.completions.create(model=PREFILL_MODEL,
//           messages=[{"role": "user", "content": question}], max_tokens=50)
//
//   with `prefill`      complete_with_prefill(user_message, prefill)
//       chat.completions.create(model=model, max_tokens=max_tokens, messages=[
//           {"role": "user", "content": user_message},
//           {"role": "assistant", "content": prefill}])
//
// Request body:  { user_message, prefill? }
// Response body: { request, content }   (the body sent to OpenRouter, and
//                                         choices[0].message.content from its reply)
//
// The model and max_tokens are not the caller's to choose.

import { bad, callOpenRouter, reply } from "./http.js";

const MAX_TOKENS = 50; // lesson default: complete_with_prefill(..., max_tokens=50)
const MAX_USER_MESSAGE_CHARS = 500;
const MAX_PREFILL_CHARS = 200;

export async function prefill(input, env) {
	const { user_message } = input;
	if (typeof user_message !== "string" || user_message.trim() === "") {
		return bad(400, "invalid_user_message", "user_message must be a non-empty string.");
	}
	if (user_message.length > MAX_USER_MESSAGE_CHARS) {
		return bad(
			400,
			"user_message_too_long",
			`user_message is ${user_message.length} characters; the limit is ${MAX_USER_MESSAGE_CHARS}.`,
		);
	}

	const messages = [{ role: "user", content: user_message }];
	if (input.prefill !== undefined && input.prefill !== null) {
		if (typeof input.prefill !== "string" || input.prefill === "") {
			return bad(400, "invalid_prefill", "prefill must be a non-empty string.");
		}
		if (input.prefill.length > MAX_PREFILL_CHARS) {
			return bad(400, "prefill_too_long", `prefill is ${input.prefill.length} characters; the limit is ${MAX_PREFILL_CHARS}.`);
		}
		// Kept exactly as sent: a trailing space is part of the lesson's prefill.
		messages.push({ role: "assistant", content: input.prefill });
	}

	const body = { model: env.PREFILL_MODEL, messages, max_tokens: MAX_TOKENS };

	const { data, error } = await callOpenRouter(env, body, { echoRequest: true });
	if (error) return error;
	const content = data?.choices?.[0]?.message?.content;
	return reply(200, { request: body, content: typeof content === "string" ? content : null });
}
