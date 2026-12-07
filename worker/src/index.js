// AISB Interactive Worker.
//
// One narrow endpoint per lesson. None of them is a proxy: the caller supplies
// a few values and the endpoint builds the whole OpenRouter request itself.
//
//   POST /logprobs   lesson 1.2   see logprobs.js
//   POST /prefill    lesson 1.3   see prefill.js
//   POST /rag        lesson 1.4   see rag.js

import { corsHeaders, isAllowedOrigin, json, readJsonObject } from "./http.js";
import { logprobs } from "./logprobs.js";
import { prefill } from "./prefill.js";
import { rag } from "./rag.js";

// path -> the endpoint and the rate limiting binding that guards it.
const ROUTES = {
	"/logprobs": { handle: logprobs, limiter: "RATE_LIMITER" },
	"/prefill": { handle: prefill, limiter: "PREFILL_RATE_LIMITER" },
	"/rag": { handle: rag, limiter: "RAG_RATE_LIMITER" },
};

export default {
	async fetch(request, env) {
		const url = new URL(request.url);
		const origin = request.headers.get("Origin");

		const route = Object.hasOwn(ROUTES, url.pathname) ? ROUTES[url.pathname] : null;
		if (!route) {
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
		const { success } = await env[route.limiter].limit({ key: ip });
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

		const { input, error } = await readJsonObject(request);
		const { status, body } = error ?? (await route.handle(input, env));
		return json(status, body, cors);
	},
};
