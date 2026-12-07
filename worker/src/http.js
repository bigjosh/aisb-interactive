// Helpers shared by every endpoint: responses, the origin allowlist, input
// reading, and the one place that talks to OpenRouter.

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const MAX_BODY_BYTES = 8 * 1024;
const UPSTREAM_TIMEOUT_MS = 25_000;
const LOCALHOST_ORIGIN = /^http:\/\/(localhost|127\.0\.0\.1)(:\d{1,5})?$/;

export function json(status, body, headers = {}) {
	return new Response(JSON.stringify(body), {
		status,
		headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
	});
}

// An endpoint's answer: a status and a JSON body.
export const reply = (status, body) => ({ status, body });
export const bad = (status, code, message) => reply(status, { error: { code, message } });

export function isAllowedOrigin(origin, env) {
	if (!origin) return false;
	const allowed = (env.ALLOWED_ORIGINS || "")
		.split(",")
		.map((s) => s.trim())
		.filter(Boolean);
	if (allowed.includes(origin)) return true;
	return env.ALLOW_LOCALHOST === "true" && LOCALHOST_ORIGIN.test(origin);
}

export function corsHeaders(origin) {
	return {
		"Access-Control-Allow-Origin": origin,
		"Access-Control-Allow-Methods": "POST, OPTIONS",
		"Access-Control-Allow-Headers": "Content-Type",
		"Access-Control-Max-Age": "86400",
		Vary: "Origin",
	};
}

// Reads the request body as a JSON object. Returns { input } or { error }.
export async function readJsonObject(request) {
	const text = await request.text();
	if (new TextEncoder().encode(text).length > MAX_BODY_BYTES) {
		return { error: bad(413, "body_too_large", "Request body is too large.") };
	}
	let input;
	try {
		input = JSON.parse(text);
	} catch {
		return { error: bad(400, "invalid_json", "Body must be JSON.") };
	}
	if (input === null || typeof input !== "object" || Array.isArray(input)) {
		return { error: bad(400, "invalid_json", "Body must be a JSON object.") };
	}
	return { input };
}

// undefined -> fallback; integer -> clamped to [min, max]; anything else -> null.
export function clampInt(value, fallback, min, max) {
	if (value === undefined) return fallback;
	if (typeof value !== "number" || !Number.isInteger(value)) return null;
	return Math.min(max, Math.max(min, value));
}

export function positiveInt(value) {
	const n = Number.parseInt(value, 10);
	return Number.isInteger(n) && n > 0 ? n : null;
}

// Sends one chat-completions request, built entirely by the calling endpoint.
// Returns { data } on success, or { error } holding the reply to send back.
// `echoRequest` adds the request body to error replies (only for endpoints
// whose request is meant to be seen by the caller).
export async function callOpenRouter(env, body, { echoRequest = false } = {}) {
	if (!env.OPENROUTER_API_KEY) {
		return { error: bad(500, "not_configured", "The Worker has no API key configured.") };
	}

	// A provider behind OpenRouter sometimes answers 429 or 5xx for a moment.
	// One retry after a short pause; a second failure is reported.
	let result;
	for (let attempt = 1; attempt <= 2; attempt++) {
		result = await sendOnce(env, body);
		if (!result.retryable || attempt === 2) break;
		await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
	}
	if (result.error && echoRequest) result.error.body.request = body;
	return result.error ? { error: result.error } : { data: result.data };
}

const RETRY_DELAY_MS = 1200;
const RETRYABLE = new Set([429, 502, 503]);

async function sendOnce(env, body) {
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
		return { error: bad(504, "upstream_unreachable", "OpenRouter did not answer in time.") };
	}

	let data;
	try {
		data = await upstream.json();
	} catch {
		return { error: bad(502, "upstream_error", "OpenRouter returned an unreadable response.") };
	}

	// OpenRouter can report an error with HTTP 200 and an `error` object.
	if (!upstream.ok || data?.error) {
		const code = data?.error?.code ?? upstream.status;
		const error = upstreamError(upstream.status, data);
		// A spent budget will not come back after a pause.
		return { error, retryable: RETRYABLE.has(code) && error.body.error.code !== "budget_spent" };
	}
	return { data };
}

function upstreamError(status, data) {
	const upstreamCode = data?.error?.code ?? status;
	const upstreamMessage =
		typeof data?.error?.message === "string" ? data.error.message.slice(0, 500) : "";
	const limitSource = data?.error?.metadata?.limit_source;

	// Key credit limit spent (OpenRouter documents both 402 and 403 for this)
	// or the account is out of credits.
	if (upstreamCode === 402 || limitSource === "openrouter_key_limit") {
		return bad(503, "budget_spent", "The budget for live requests is spent.");
	}
	if (upstreamCode === 429) {
		return bad(503, "upstream_rate_limited", "OpenRouter is rate limiting. Try again shortly.");
	}
	const error = bad(502, "upstream_error", upstreamMessage || "OpenRouter returned an error.");
	error.body.error.upstream_status = upstreamCode;
	return error;
}
