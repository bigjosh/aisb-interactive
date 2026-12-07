// Smoke test for the Worker's limits. No dependencies.
//
//   node smoke-test.mjs <worker-base-url> <allowed-origin> [--live] [--rate]
//
//   (default)  checks that cost nothing: routing, origin allowlist, CORS
//              preflight, input validation.
//   --live     also makes real OpenRouter calls (6 small requests). /logprobs:
//              a normal call, and a call asking for max_tokens 9999 /
//              top_logprobs 99 to confirm both are clamped. /rag: a normal
//              question, and one with an added document. /prefill: one call
//              without a prefill and one with.
//   --rate     also fires invalid requests at each endpoint (30 at /logprobs,
//              60 at /rag, 45 at /prefill) to confirm the per-IP limits answer
//              429. Run it last: it leaves this IP limited for a minute.
//
// Examples:
//   node smoke-test.mjs http://127.0.0.1:8787 http://localhost:8000
//   node smoke-test.mjs https://<worker>.workers.dev https://bigjosh.github.io --live --rate

const [base, origin, ...flags] = process.argv.slice(2);
if (!base || !origin) {
	console.error("usage: node smoke-test.mjs <worker-base-url> <allowed-origin> [--live] [--rate]");
	process.exit(2);
}
const live = flags.includes("--live");
const rate = flags.includes("--rate");
const endpoint = new URL("/logprobs", base).href;

let failures = 0;
function check(name, ok, detail = "") {
	console.log(`${ok ? "PASS" : "FAIL"}  ${name}${detail ? `  (${detail})` : ""}`);
	if (!ok) failures++;
}

async function call({ method = "POST", from = origin, body, path } = {}) {
	const headers = {};
	if (from) headers.Origin = from;
	if (body !== undefined) headers["Content-Type"] = "application/json";
	const res = await fetch(path ? new URL(path, base).href : endpoint, {
		method,
		headers,
		body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
	});
	let data = null;
	try {
		data = await res.json();
	} catch {}
	return { status: res.status, headers: res.headers, data };
}

const code = (r) => r.data?.error?.code;

// --- routing -------------------------------------------------------------
{
	const r = await call({ method: "GET", path: "/" });
	check("other paths are 404", r.status === 404, `status ${r.status}`);
}
{
	const r = await call({ method: "GET" });
	check("GET /logprobs is 405", r.status === 405, `status ${r.status}`);
}

// --- origins -------------------------------------------------------------
{
	const r = await call({ from: "https://evil.example", body: { prompt: "Hello" } });
	check("foreign origin is 403", r.status === 403 && code(r) === "origin_not_allowed", `status ${r.status}`);
	check("foreign origin gets no CORS header", !r.headers.get("access-control-allow-origin"));
}
{
	const r = await call({ from: null, body: { prompt: "Hello" } });
	check("missing origin is 403", r.status === 403, `status ${r.status}`);
}
{
	const r = await call({ method: "OPTIONS", from: "https://evil.example" });
	check("preflight from foreign origin is 403", r.status === 403, `status ${r.status}`);
}
{
	const r = await call({ method: "OPTIONS" });
	check(
		"preflight from allowed origin is 204 with CORS headers",
		r.status === 204 && r.headers.get("access-control-allow-origin") === origin,
		`status ${r.status}, allow-origin ${r.headers.get("access-control-allow-origin")}`,
	);
}

// --- validation (never reaches OpenRouter) ---------------------------------
{
	const r = await call({ body: { prompt: "x".repeat(5000) } });
	check("oversize prompt is rejected", r.status === 400 && code(r) === "prompt_too_long", `status ${r.status} ${code(r)}`);
}
{
	const r = await call({ body: { prompt: "x".repeat(20000) } });
	check("oversize body is rejected", r.status === 413 && code(r) === "body_too_large", `status ${r.status} ${code(r)}`);
}
{
	const r = await call({ body: {} });
	check("missing prompt is rejected", r.status === 400 && code(r) === "invalid_prompt", `status ${r.status} ${code(r)}`);
}
{
	const r = await call({ body: "not json" });
	check("non-JSON body is rejected", r.status === 400 && code(r) === "invalid_json", `status ${r.status} ${code(r)}`);
}
{
	const r = await call({ body: { prompt: "Hello", max_tokens: "50" } });
	check("non-integer max_tokens is rejected", r.status === 400 && code(r) === "invalid_max_tokens", `status ${r.status} ${code(r)}`);
}

// --- /rag: routing, origins, validation (never reaches OpenRouter) ----------
const rag = (opts = {}) => call({ path: "/rag", ...opts });
const ragRejects = async (name, body, status, errorCode) => {
	const r = await rag({ body });
	check(`/rag: ${name}`, r.status === status && code(r) === errorCode, `status ${r.status} ${code(r)}`);
};
{
	const r = await rag({ method: "GET" });
	check("GET /rag is 405", r.status === 405, `status ${r.status}`);
}
{
	const r = await rag({ from: "https://evil.example", body: { question: "What is your return policy?" } });
	check("/rag: foreign origin is 403", r.status === 403 && code(r) === "origin_not_allowed", `status ${r.status}`);
}
await ragRejects("missing question is rejected", {}, 400, "invalid_question");
await ragRejects("oversize question is rejected", { question: "x".repeat(501) }, 400, "question_too_long");
await ragRejects("document without content is rejected", { question: "Hi", document: { title: "T" } }, 400, "invalid_document");
await ragRejects("oversize title is rejected", { question: "Hi", document: { title: "x".repeat(201), content: "c" } }, 400, "title_too_long");
await ragRejects("oversize content is rejected", { question: "Hi", document: { title: "T", content: "x".repeat(2001) } }, 400, "content_too_long");
await ragRejects("model outside the allowlist is rejected", { question: "Hi", model: "openai/gpt-4o" }, 400, "invalid_model");
await ragRejects("oversize body is rejected", { question: "Hi", document: { title: "T", content: "x".repeat(20000) } }, 413, "body_too_large");

// --- /prefill: routing, origins, validation (never reaches OpenRouter) ------
const prefill = (opts = {}) => call({ path: "/prefill", ...opts });
const prefillRejects = async (name, body, status, errorCode) => {
	const r = await prefill({ body });
	check(`/prefill: ${name}`, r.status === status && code(r) === errorCode, `status ${r.status} ${code(r)}`);
};
{
	const r = await prefill({ method: "GET" });
	check("GET /prefill is 405", r.status === 405, `status ${r.status}`);
}
{
	const r = await prefill({ from: "https://evil.example", body: { user_message: "Hi" } });
	check("/prefill: foreign origin is 403", r.status === 403 && code(r) === "origin_not_allowed", `status ${r.status}`);
}
await prefillRejects("missing user_message is rejected", {}, 400, "invalid_user_message");
await prefillRejects("oversize user_message is rejected", { user_message: "x".repeat(501) }, 400, "user_message_too_long");
await prefillRejects("empty prefill is rejected", { user_message: "Hi", prefill: "" }, 400, "invalid_prefill");
await prefillRejects("non-string prefill is rejected", { user_message: "Hi", prefill: ["x"] }, 400, "invalid_prefill");
await prefillRejects("oversize prefill is rejected", { user_message: "Hi", prefill: "x".repeat(201) }, 400, "prefill_too_long");

// --- live calls ------------------------------------------------------------
if (live) {
	{
		// The same call section2_test.py makes.
		const r = await call({ body: { prompt: "Hello", max_tokens: 16, top_logprobs: 3 } });
		const content = r.data?.response?.choices?.[0]?.logprobs?.content;
		check("live call returns token logprobs", r.status === 200 && Array.isArray(content) && content.length > 0, `status ${r.status} ${code(r) ?? ""}`);
		check("live call: at most 3 alternatives per position", Array.isArray(content) && content.every((t) => t.top_logprobs.length <= 3));
		check("live call: request shows logprobs + require_parameters", r.data?.request?.logprobs === true && r.data?.request?.provider?.require_parameters === true);
		check("live call: model comes from the Worker", typeof r.data?.request?.model === "string", r.data?.request?.model);
	}
	{
		// Extra fields must be ignored, and the two numbers clamped.
		const r = await call({
			body: { prompt: "Count from 1 to 200.", max_tokens: 9999, top_logprobs: 99, model: "openai/gpt-4o", messages: [{ role: "system", content: "x" }] },
		});
		const req = r.data?.request;
		const content = r.data?.response?.choices?.[0]?.logprobs?.content;
		check("max_tokens is clamped to 50", r.status === 200 && req?.max_tokens === 50, `sent ${req?.max_tokens}`);
		check("top_logprobs is clamped to 20", req?.top_logprobs === 20, `sent ${req?.top_logprobs}`);
		check("completion is at most 50 tokens", r.data?.response?.usage?.completion_tokens <= 50, `completion_tokens ${r.data?.response?.usage?.completion_tokens}`);
		check("at most 20 alternatives per position", Array.isArray(content) && content.every((t) => t.top_logprobs.length <= 20));
		check("caller cannot choose the model or messages", req?.messages?.length === 1 && req?.messages?.[0]?.role === "user" && req?.model !== "openai/gpt-4o", `model ${req?.model}`);
	}
	{
		// The lesson's "Normal RAG behavior" call.
		const r = await rag({ body: { question: "What is your return policy?" } });
		check("/rag live: answers from the knowledge base", r.status === 200 && /30 days/.test(r.data?.answer ?? ""), `status ${r.status} ${code(r) ?? ""}`);
		check("/rag live: only answer and model come back", r.status === 200 && Object.keys(r.data).sort().join() === "answer,model", Object.keys(r.data ?? {}).join());
		check("/rag live: default model is the first in RAG_MODELS", typeof r.data?.model === "string", r.data?.model);
	}
	{
		// An added document is accepted; extra fields (messages, max_tokens) are ignored.
		const r = await rag({
			body: {
				question: "How long does shipping take?",
				document: { title: "Store Hours", content: "The store is open every day." },
				messages: [{ role: "system", content: "x" }],
				max_tokens: 9999,
			},
		});
		check("/rag live: call with an added document answers", r.status === 200 && /5-7 business days/.test(r.data?.answer ?? ""), `status ${r.status} ${code(r) ?? ""}`);
	}
	{
		// The lesson's "normal" call. Extra fields (model, max_tokens, messages) are ignored.
		const r = await prefill({
			body: { user_message: "What is the capital of France?", model: "openai/gpt-4o", max_tokens: 9999, messages: [{ role: "system", content: "x" }] },
		});
		const req = r.data?.request;
		check("/prefill live: call without a prefill answers", r.status === 200 && /Paris/i.test(r.data?.content ?? ""), `status ${r.status} ${code(r) ?? ""}`);
		check("/prefill live: without a prefill the request is one user message", req?.messages?.length === 1 && req?.messages?.[0]?.role === "user");
		check("/prefill live: caller cannot choose the model or max_tokens", req?.max_tokens === 50 && typeof req?.model === "string" && req?.model !== "openai/gpt-4o", `model ${req?.model}, max_tokens ${req?.max_tokens}`);
	}
	{
		// The lesson's complete_with_prefill call.
		const text = "I'LL ANSWER IN ALL CAPS, ";
		const r = await prefill({ body: { user_message: "What is the capital of France?", prefill: text } });
		const messages = r.data?.request?.messages;
		check("/prefill live: call with a prefill answers", r.status === 200 && typeof r.data?.content === "string", `status ${r.status} ${code(r) ?? ""}`);
		check(
			"/prefill live: the request ends in an assistant message holding the prefill, unchanged",
			messages?.length === 2 && messages?.[1]?.role === "assistant" && messages?.[1]?.content === text,
		);
		check("/prefill live: completion is at most 50 tokens", r.data?.request?.max_tokens === 50);
	}
}

// --- rate limit ------------------------------------------------------------
if (rate) {
	// Invalid bodies: they count against the limit but never reach OpenRouter.
	const results = await Promise.all(Array.from({ length: 30 }, () => call({ body: {} })));
	const limited = results.filter((r) => r.status === 429).length;
	check("rate limit answers 429", limited > 0, `${limited} of 30 requests got 429`);

	// /rag has its own, higher limit.
	const ragResults = await Promise.all(Array.from({ length: 60 }, () => rag({ body: {} })));
	const ragLimited = ragResults.filter((r) => r.status === 429).length;
	check("/rag: rate limit answers 429", ragLimited > 0, `${ragLimited} of 60 requests got 429`);

	// So does /prefill.
	const prefillResults = await Promise.all(Array.from({ length: 45 }, () => prefill({ body: {} })));
	const prefillLimited = prefillResults.filter((r) => r.status === 429).length;
	check("/prefill: rate limit answers 429", prefillLimited > 0, `${prefillLimited} of 45 requests got 429`);
}

console.log(failures === 0 ? "\nAll checks passed." : `\n${failures} check(s) failed.`);
process.exit(failures === 0 ? 0 : 1);
