// POST /logprobs — lesson 1.2 (Log probabilities).
//
// Request body:  { prompt, max_tokens, top_logprobs }
// Response body: { request, response }   (the body sent to OpenRouter, and
//                                          OpenRouter's raw JSON reply)

import { bad, callOpenRouter, clampInt, positiveInt, reply } from "./http.js";

const MAX_TOKENS_CAP = 50;
const TOP_LOGPROBS_CAP = 20;
const DEFAULT_MAX_TOKENS = 50; // lesson default
const DEFAULT_TOP_LOGPROBS = 5; // lesson default
const DEFAULT_MAX_PROMPT_CHARS = 500;

export async function logprobs(input, env) {
	const maxPromptChars = positiveInt(env.MAX_PROMPT_CHARS) ?? DEFAULT_MAX_PROMPT_CHARS;
	const { prompt } = input;
	if (typeof prompt !== "string" || prompt.trim() === "") {
		return bad(400, "invalid_prompt", "prompt must be a non-empty string.");
	}
	if (prompt.length > maxPromptChars) {
		return bad(400, "prompt_too_long", `prompt is ${prompt.length} characters; the limit is ${maxPromptChars}.`);
	}

	const max_tokens = clampInt(input.max_tokens, DEFAULT_MAX_TOKENS, 1, MAX_TOKENS_CAP);
	if (max_tokens === null) {
		return bad(400, "invalid_max_tokens", "max_tokens must be an integer.");
	}
	const top_logprobs = clampInt(input.top_logprobs, DEFAULT_TOP_LOGPROBS, 0, TOP_LOGPROBS_CAP);
	if (top_logprobs === null) {
		return bad(400, "invalid_top_logprobs", "top_logprobs must be an integer.");
	}

	// The whole OpenRouter request is built here, mirroring the lesson's
	// reference call (1.2-logprobs/section2_solution.py):
	//   chat.completions.create(model=..., messages=[{"role": "user", ...}],
	//     max_tokens=..., logprobs=True, top_logprobs=...,
	//     extra_body={"provider": {"require_parameters": True}})
	const body = {
		model: env.MODEL,
		messages: [{ role: "user", content: prompt }],
		max_tokens,
		logprobs: true,
		top_logprobs,
		provider: { require_parameters: true },
	};

	const { data, error } = await callOpenRouter(env, body, { echoRequest: true });
	if (error) return error;
	return reply(200, { request: body, response: data });
}
