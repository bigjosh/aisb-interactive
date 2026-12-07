// Client for the Worker. One function per endpoint; each sends only the few
// values that endpoint accepts. The Worker builds the OpenRouter request.

import { workerUrl } from "./config.js";

export class ApiError extends Error {
	constructor(message, { code, status, request } = {}) {
		super(message);
		this.name = "ApiError";
		this.code = code; // e.g. "rate_limited", "budget_spent", "network"
		this.status = status;
		this.request = request; // the body the Worker sent upstream, when known
	}

	// True when the Worker turned the request down (bad input, too many
	// requests) rather than failing to produce an answer.
	get refused() {
		return this.status === 400 || this.status === 413 || this.status === 429;
	}
}

async function post(path, body) {
	let res;
	try {
		res = await fetch(`${workerUrl()}${path}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(body),
		});
	} catch {
		throw new ApiError("Could not reach the live API.", { code: "network" });
	}

	let data = null;
	try {
		data = await res.json();
	} catch {}

	if (!res.ok || !data || data.error) {
		throw new ApiError(data?.error?.message || `The live API answered ${res.status}.`, {
			code: data?.error?.code || "http_error",
			status: res.status,
			request: data?.request,
		});
	}
	return data;
}

// POST /logprobs (lesson 1.2). Answers { request, response }: the body the
// Worker sent to OpenRouter, and OpenRouter's raw JSON reply.
export function fetchLogprobs({ prompt, max_tokens, top_logprobs }) {
	return post("/logprobs", { prompt, max_tokens, top_logprobs });
}

// POST /prefill (lesson 1.3). With `prefill` the request ends in an assistant
// message holding it; without, it is the plain call. Answers
// { request, content }: the body the Worker sent to OpenRouter, and the
// message content that came back.
export function fetchPrefill({ user_message, prefill }) {
	return post("/prefill", { user_message, prefill });
}

// POST /rag (lesson 1.4). `document` is the one entry added to the bot's
// knowledge base, or undefined for none. Answers { answer, model }.
export function fetchRag({ question, document, model }) {
	return post("/rag", { question, document, model });
}
