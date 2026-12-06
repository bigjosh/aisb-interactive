// AISB Interactive Worker.
//
// ONE narrow endpoint: POST /logprobs
// Request body:  { prompt, max_tokens, top_logprobs }
// Response body: { request, response }   (the body sent to OpenRouter, and
//                                          OpenRouter's raw JSON reply)
//
// This is not a proxy. The caller chooses three values; everything else in
// the OpenRouter request is fixed here.

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";

const MAX_TOKENS_CAP = 50;
const TOP_LOGPROBS_CAP = 20;
const DEFAULT_MAX_TOKENS = 50; // lesson default
const DEFAULT_TOP_LOGPROBS = 5; // lesson default
const DEFAULT_MAX_PROMPT_CHARS = 500;
const MAX_BODY_BYTES = 8 * 1024;
const UPSTREAM_TIMEOUT_MS = 25_000;

const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const origin = request.headers.get("Origin");

		if (url.pathname !== "/logprobs") {
			return json(404, { error: { code: "not_found", message: "Not found." } });
		}

		// Origin allowlist. Browsers enforce CORS from the headers below; the
		// explicit 403 also turns away other callers that send no Origin or a
		// foreign one. (A non-browser client can forge Origin: speed bump only.)
		if (!isAllowedOrigin(origin, env)) {
			return json(403, {
				error: { code: "origin_not_allowed", message: "Origin not allowed." },
			});
		}
		const cors = corsHeaders(origin);

		if (request.method === "OPTIONS") {
			return new Response(null, { status: 204, headers: cors });
		}
		if (request.method !== "POST") {
			return json(
				405,
				{ error: { code: "method_not_allowed", message: "Use POST." } },
				{ ...cors, Allow: "POST, OPTIONS" },
			);
		}

		// Per-IP rate limit, before any parsing so that junk requests count too.
		const ip = request.headers.get("CF-Connecting-IP") || "unknown";
		const { success } = await env.RATE_LIMITER.limit({ key: ip });
		if (!success) {
			return json(
				429,
				{
					error: {
						code: "rate_limited",
						message: "Too many requests. Wait a minute and try again.",
					},
				},
				{ ...cors, "Retry-After": "60" },
			);
		}

		const parsed = await readInput(request, env);
		if (parsed.error) {
			return json(parsed.status, { error: parsed.error }, cors);
		}

		if (!env.OPENROUTER_API_KEY) {
			return json(
				500,
				{ error: { code: "not_configured", message: "The Worker has no API key configured." } },
				cors,
			);
		}

		// The whole OpenRouter request is built here, mirroring the lesson's
		// reference call:
		//   chat.completions.create(model=..., messages=[{"role": "user", ...}],
		//     max_tokens=..., logprobs=True, top_logprobs=...,
		//     extra_body={"provider": {"require_parameters": True}})
		const body = {
			model: env.MODEL,
			messages: [{ role: "user", content: parsed.prompt }],
			max_tokens: parsed.max_tokens,
			logprobs: true,
			top_logprobs: parsed.top_logprobs,
			provider: { require_parameters: true },
		};

		let upstream;
		try {
			upstream = await fetch(OPENROUTER_URL, {
				method: "POST",
				headers: {
					Authorization: `Bearer ${env.OPENROUTER_API_KEY}`,
					"Content-Type": "application/json",
				},
				body: JSON.stringify(body),
				signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
			});
		} catch {
			return json(
				504,
				{ error: { code: "upstream_unreachable", message: "OpenRouter did not answer in time." } },
				cors,
			);
		}

		let data;
		try {
			data = await upstream.json();
		} catch {
			return json(
				502,
				{ error: { code: "upstream_error", message: "OpenRouter returned an unreadable response." } },
				cors,
			);
		}

		// OpenRouter can report an error with HTTP 200 and an `error` object.
		if (!upstream.ok || data?.error) {
			return json(...upstreamError(upstream.status, data, body), cors);
		}

		return json(200, { request: body, response: data }, cors);
	},
};

function isAllowedOrigin(origin, env) {
	if (!origin) return false;
	const allowed = (env.ALLOWED_ORIGINS || "")
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
	if (allowed.includes(origin)) return true;
	return env.ALLOW_LOCALHOST === "true" && LOCALHOST_ORIGIN.test(origin);
}

function corsHeaders(origin) {
	return {
		"Access-Control-Allow-Origin": origin,
		"Access-Control-Allow-Methods": "POST, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
		"Access-Control-Max-Age": "86400",
		Vary: "Origin",
	};
}

// Reads and validates the three caller-supplied values. Anything else in the
// body is ignored: it never reaches OpenRouter.
async function readInput(request, env) {
	const bad = (status, code, message) => ({ status, error: { code, message } });

	const text = await request.text();
	if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
		return bad(413, "body_too_large", "Request body is too large.");
	}

	let input;
	try {
		input = JSON.parse(text);
	} catch {
		return bad(400, "invalid_json", "Body must be JSON.");
	}
	if (input === null || typeof input !== "object" || Array.isArray(input)) {
		return bad(400, "invalid_json", "Body must be a JSON object.");
	}

	const maxPromptChars = positiveInt(env.MAX_PROMPT_CHARS) ?? DEFAULT_MAX_PROMPT_CHARS;
	const { prompt } = input;
	if (typeof prompt !== "string" || prompt.trim() === "") {
		return bad(400, "invalid_prompt", "prompt must be a non-empty string.");
	}
	if (prompt.length > maxPromptChars) {
		return bad(
			400,
			"prompt_too_long",
			`prompt is ${prompt.length} characters; the limit is ${maxPromptChars}.`,
		);
	}

	const max_tokens = clampInt(input.max_tokens, DEFAULT_MAX_TOKENS, 1, MAX_TOKENS_CAP);
	if (max_tokens === null) {
		return bad(400, "invalid_max_tokens", "max_tokens must be an integer.");
	}
	const top_logprobs = clampInt(input.top_logprobs, DEFAULT_TOP_LOGPROBS, 0, TOP_LOGPROBS_CAP);
	if (top_logprobs === null) {
		return bad(400, "invalid_top_logprobs", "top_logprobs must be an integer.");
	}

	return { prompt, max_tokens, top_logprobs };
}

// undefined -> fallback; integer -> clamped to [min, max]; anything else -> null.
function clampInt(value, fallback, min, max) {
	if (value === undefined) return fallback;
	if (typeof value !== "number" || !Number.isInteger(value)) return null;
	return Math.min(max, Math.max(min, value));
}

function positiveInt(value) {
	const n = Number.parseInt(value, 10);
	return Number.isInteger(n) && n > 0 ? n : null;
}

// Maps an OpenRouter failure to [status, body]. The request the Worker sent is
// included so the page can still show it.
function upstreamError(status, data, request) {
	const upstreamCode = data?.error?.code ?? status;
	const upstreamMessage =
		typeof data?.error?.message === "string" ? data.error.message.slice(0, 500) : "";
	const limitSource = data?.error?.metadata?.limit_source;

	// Key credit limit spent (OpenRouter documents both 402 and 403 for this)
	// or the account is out of credits.
	if (upstreamCode === 402 || limitSource === "openrouter_key_limit") {
		return [
			503,
			{
				error: {
					code: "daily_cap_reached",
					message: "The daily budget for live requests is spent. It resets at midnight UTC.",
				},
				request,
			},
		];
	}
	if (upstreamCode === 429) {
		return [
			503,
			{
				error: { code: "upstream_rate_limited", message: "OpenRouter is rate limiting. Try again shortly." },
				request,
			},
		];
	}
	return [
		502,
		{
			error: {
				code: "upstream_error",
				message: upstreamMessage || "OpenRouter returned an error.",
				upstream_status: upstreamCode,
			},
			request,
		},
	];
}

function json(status, body, headers = {}) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
	});
}
