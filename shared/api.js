// Client for the Worker's one endpoint: POST /logprobs.
//
// Sends only { prompt, max_tokens, top_logprobs }. The Worker builds the
// OpenRouter request itself and answers { request, response }: the body it
// sent, and OpenRouter's raw JSON reply.

import { workerUrl } from "./config.js";

export class ApiError extends Error {
	constructor(message, { code, status, request } = {}) {
		super(message);
		this.name = "ApiError";
		this.code = code; // e.g. "rate_limited", "daily_cap_reached", "network"
		this.status = status;
		this.request = request; // the body the Worker sent upstream, when known
	}
}

export async function fetchLogprobs({ prompt, max_tokens, top_logprobs }) {
	let res;
	try {
		res = await fetch(`${workerUrl()}/logprobs`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ prompt, max_tokens, top_logprobs }),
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
	return data; // { request, response }
}
