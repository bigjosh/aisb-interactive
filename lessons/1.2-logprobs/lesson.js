// Exercise 1.2.1: Logprobs.
//
// The web version of get_completion_with_logprobs() from
// 1.2-logprobs/section2_solution.py, the loop that prints its result, and
// test_get_completion_with_logprobs() from 1.2-logprobs/section2_test.py.

import { ApiError, fetchLogprobs } from "../../shared/api.js";
import { formatJson } from "../../shared/json.js";

// Lesson defaults, from the source:
//   LOGPROBS_MODEL = "openai/gpt-4o-mini"
//   get_completion_with_logprobs(prompt, model=LOGPROBS_MODEL, max_tokens=50, top_logprobs=5)
//   token_pairs = get_completion_with_logprobs("My favorite joke")
const DEFAULTS = { prompt: "My favorite joke", max_tokens: 50, top_logprobs: 5 };

// The test's own call: solution("Hello", max_tokens=16, top_logprobs=3)
const TEST_CALL = { prompt: "Hello", max_tokens: 16, top_logprobs: 3 };

// Recorded real responses, shown on load and when the live API is unavailable.
const RECORDED_RUNS = [
	"examples/my-favorite-joke-1.json",
	"examples/my-favorite-joke-2.json",
	"examples/my-favorite-joke-3.json",
];
const RECORDED_TEST = "examples/hello-test.json";

const $ = (id) => document.getElementById(id);

// ---- The lesson's logic ----------------------------------------------------

// Source (section2_solution.py):
//   logprobs = response.choices[0].logprobs
//   if logprobs is None or not logprobs.content:
//       raise RuntimeError(f"OpenRouter returned no token logprobs for {model}.")
//   return [[(a.token, a.logprob) for a in (t.top_logprobs or [])] for t in logprobs.content]
function parseTokenPairs(response, model) {
	const logprobs = response?.choices?.[0]?.logprobs;
	if (!logprobs || !Array.isArray(logprobs.content) || logprobs.content.length === 0) {
		throw new Error(`OpenRouter returned no token logprobs for ${model}.`);
	}
	return logprobs.content.map((t) => (t.top_logprobs ?? []).map((a) => [a.token, a.logprob]));
}

// Source:
//   print("Top token alternatives at the first 10 positions:")
//   for position, alts in enumerate(token_pairs[:10], start=1):
//       alt_str = ", ".join(f"{tok}({math.exp(lp):.1%})" for tok, lp in alts[:3])
//       print(f"  {position}. {alt_str}")
function formatOutput(tokenPairs) {
	const lines = ["Top token alternatives at the first 10 positions:"];
	tokenPairs.slice(0, 10).forEach((alts, index) => {
		const altStr = alts
			.slice(0, 3)
			.map(([tok, lp]) => `${tok}(${(Math.exp(lp) * 100).toFixed(1)}%)`)
			.join(", ");
		lines.push(`  ${index + 1}. ${altStr}`);
	});
	return lines.join("\n");
}

// Source: the assertions in test_get_completion_with_logprobs (section2_test.py).
// Each entry is one assertion; `find` returns the source's failure message for
// the first position that breaks it, or null.
const pyType = (v) =>
	v === null || v === undefined ? "NoneType" : Array.isArray(v) ? "list" : typeof v === "string" ? "str" : typeof v === "number" ? (Number.isInteger(v) ? "int" : "float") : typeof v === "boolean" ? "bool" : "dict";

const TEST_CHECKS = [
	{
		label: "result is a non-empty list (one entry per token)",
		find: (result) =>
			Array.isArray(result) && result.length > 0
				? null
				: `Expected a non-empty list (one entry per token), got ${pyType(result)}`,
	},
	{
		label: "each position is a non-empty list of alternatives",
		find: (result) => {
			const i = result.findIndex((alts) => !(Array.isArray(alts) && alts.length > 0));
			return i === -1 ? null : `Position ${i}: expected a non-empty list of alternatives, got ${pyType(result[i])}`;
		},
	},
	{
		label: "each position has at most top_logprobs=3 alternatives",
		find: (result) => {
			const i = result.findIndex((alts) => alts.length > 3);
			return i === -1 ? null : `Position ${i}: expected at most top_logprobs=3 alternatives, got ${result[i].length}`;
		},
	},
	{
		label: "each token is a str",
		find: (result) => {
			for (const [i, alts] of result.entries()) {
				for (const [token] of alts) {
					if (typeof token !== "string") return `Position ${i}: token should be a str, got ${pyType(token)}`;
				}
			}
			return null;
		},
	},
	{
		label: "each logprob is a non-positive float",
		find: (result) => {
			for (const [i, alts] of result.entries()) {
				for (const [, logprob] of alts) {
					if (!(typeof logprob === "number" && Number.isFinite(logprob) && logprob <= 0)) {
						return `Position ${i}: logprob should be a non-positive float, got ${logprob}`;
					}
				}
			}
			return null;
		},
	},
];

// Runs the checks in order and, like a Python assert, stops at the first failure.
function runTest(result) {
	const checks = [];
	for (const check of TEST_CHECKS) {
		let message;
		try {
			message = check.find(result);
		} catch (err) {
			message = String(err.message || err);
		}
		checks.push({ label: check.label, passed: message === null, message });
		if (message !== null) break;
	}
	return { checks, passed: checks.length === TEST_CHECKS.length && checks.every((c) => c.passed) };
}

// ---- Page wiring -----------------------------------------------------------

async function loadRecorded(path) {
	const res = await fetch(path);
	if (!res.ok) throw new Error(`Could not load ${path}`);
	return res.json(); // { recorded_at, input, request, response }
}

function sourceLabel(result) {
	return result.recorded_at ? `Recorded response (captured ${result.recorded_at.slice(0, 10)})` : "Live response";
}

function showNotice(el, text) {
	el.textContent = text;
	el.hidden = !text;
}

function intOr(value, fallback) {
	const n = Number.parseInt(value, 10);
	return Number.isInteger(n) ? n : fallback;
}

// Explains a failed live call. `recorded` says what is shown in its place.
function failureText(err, recorded) {
	const reason = err instanceof ApiError ? err.message : "The live request failed.";
	return recorded ? `${reason} ${recorded}` : reason;
}

// -- Run ---------------------------------------------------------------------

let recordedIndex = 0;

function renderRun(result) {
	$("model").value = result.request.model;
	$("request-json").textContent = formatJson(result.request);
	$("response-json").textContent = formatJson(result.response);
	try {
		$("output").textContent = formatOutput(parseTokenPairs(result.response, result.request.model));
	} catch (err) {
		$("output").textContent = `RuntimeError: ${err.message}`;
	}
	$("run-status").textContent = sourceLabel(result);
}

async function showRecordedRun() {
	const result = await loadRecorded(RECORDED_RUNS[recordedIndex % RECORDED_RUNS.length]);
	recordedIndex++;
	renderRun(result);
	return result;
}

async function onRun(event) {
	event.preventDefault();
	const input = {
		prompt: $("prompt").value,
		max_tokens: intOr($("max_tokens").value, DEFAULTS.max_tokens),
		top_logprobs: intOr($("top_logprobs").value, DEFAULTS.top_logprobs),
	};

	$("run").disabled = true;
	showNotice($("run-notice"), "");
	const previousStatus = $("run-status").textContent;
	$("run-status").textContent = "Running…";
	try {
		const result = await fetchLogprobs(input);
		// Show what was actually sent: the Worker clamps both numbers.
		$("max_tokens").value = result.request.max_tokens;
		$("top_logprobs").value = result.request.top_logprobs;
		renderRun(result);
	} catch (err) {
		// A request the Worker refused (bad input, too many requests) leaves the
		// current result in place. Anything else falls back to a recorded response.
		const refused = err instanceof ApiError && (err.status === 400 || err.status === 413 || err.status === 429);
		if (refused) {
			showNotice($("run-notice"), failureText(err));
			$("run-status").textContent = previousStatus; // the result on screen is unchanged
		} else {
			try {
				const recorded = await showRecordedRun();
				showNotice(
					$("run-notice"),
					failureText(err, `Showing a recorded response for the prompt "${recorded.input.prompt}" instead.`),
				);
			} catch {
				showNotice($("run-notice"), failureText(err));
				$("run-status").textContent = "";
			}
		}
	} finally {
		$("run").disabled = false;
	}
}

// -- Test --------------------------------------------------------------------

function renderTest(result) {
	const list = $("test-checks");
	list.replaceChildren();
	let outcome;
	let tokenPairs = null;
	let parseError = null;
	try {
		tokenPairs = parseTokenPairs(result.response, result.request.model);
	} catch (err) {
		parseError = err;
	}

	const name = "section2_test.test_get_completion_with_logprobs";
	const out = $("test-output");
	out.replaceChildren();
	const line = (text, className) => {
		const span = document.createElement("span");
		if (className) span.className = className;
		span.textContent = `${text}\n`;
		out.append(span);
	};

	if (parseError) {
		line(`${name} failed.`, "result-fail");
		line(`RuntimeError: ${parseError.message}`);
	} else {
		outcome = runTest(tokenPairs);
		for (const check of outcome.checks) {
			const li = document.createElement("li");
			li.className = check.passed ? "pass" : "fail";
			li.textContent = check.label;
			list.append(li);
		}
		if (outcome.passed) {
			line("  All tests passed!");
			line(`${name} passed.`, "result-pass");
		} else {
			line(`${name} failed.`, "result-fail");
			line(`AssertionError: ${outcome.checks.at(-1).message}`);
		}
	}
	$("test-status").textContent = sourceLabel(result);
}

async function onRunTest() {
	$("run-test").disabled = true;
	showNotice($("test-notice"), "");
	const previousStatus = $("test-status").textContent;
	$("test-status").textContent = "Running…";
	try {
		renderTest(await fetchLogprobs(TEST_CALL));
	} catch (err) {
		const refused = err instanceof ApiError && err.status === 429;
		if (refused) {
			showNotice($("test-notice"), failureText(err));
			$("test-status").textContent = previousStatus; // the result on screen is unchanged
		} else {
			try {
				renderTest(await loadRecorded(RECORDED_TEST));
				showNotice($("test-notice"), failureText(err, "Showing the test on a recorded response instead."));
			} catch {
				showNotice($("test-notice"), failureText(err));
				$("test-status").textContent = "";
			}
		}
	} finally {
		$("run-test").disabled = false;
	}
}

// -- Start -------------------------------------------------------------------

$("run-form").addEventListener("submit", onRun);
$("run-test").addEventListener("click", onRunTest);

// Show recorded results on load, so the page has content before any live call.
showRecordedRun().catch(() => {
	$("run-status").textContent = "Press Run to make the request.";
});
loadRecorded(RECORDED_TEST)
	.then(renderTest)
	.catch(() => {
		$("test-status").textContent = "Press Run test to make the request.";
	});
