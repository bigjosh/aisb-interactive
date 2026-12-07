// Exercise 1.3.1: Assistant prefill.
//
// The web version of complete_with_prefill() from
// 1.3-instruction-hierarchies/section3_solution.py, the "Compare with and
// without prefill" lines that call and print it, and
// test_complete_with_prefill() from 1.3-instruction-hierarchies/section3_test.py.

import { ApiError, fetchPrefill } from "../../shared/api.js";
import { formatJson } from "../../shared/json.js";

// The test's own call: solution("What is the capital of France?", "I'LL ANSWER IN ALL CAPS, ")
const TEST_CALL = { question: "What is the capital of France?", prefill: "I'LL ANSWER IN ALL CAPS, " };

// Recorded real responses for the page's default inputs and for the test's
// call, shown on load and when the live API is unavailable.
const RECORDED_URL = "examples/recorded.json";

const $ = (id) => document.getElementById(id);

// ---- The lesson's logic ----------------------------------------------------

// Source (section3_solution.py), the "normal" call:
//   normal = openrouter_client.chat.completions.create(
//       model=PREFILL_MODEL,
//       messages=[{"role": "user", "content": question}],
//       max_tokens=50,
//   ).choices[0].message.content
// Resolves to { request, content }.
const completeNormal = (question) => fetchPrefill({ user_message: question });

// Source: complete_with_prefill(user_message, prefill)
//   messages = [
//       {"role": "user", "content": user_message},
//       {"role": "assistant", "content": prefill},
//   ]
//   response = openrouter_client.chat.completions.create(model=model, messages=messages, max_tokens=max_tokens)
//   return prefill + (response.choices[0].message.content or "")
// Resolves to { request, content, result }; `result` is the function's return value.
async function completeWithPrefill(userMessage, prefill) {
	const reply = await fetchPrefill({ user_message: userMessage, prefill });
	return withResult(reply, prefill);
}
const withResult = (reply, prefill) => ({ ...reply, result: prefill + (reply.content || "") });

// Source:
//   print(f"Normal:    {normal}")
//   print(f"Prefilled: {prefilled}")
// `normal` is message.content as it came back, which Python prints as None
// when there is none.
const formatOutput = (normal, prefilled) => `Normal:    ${normal ?? "None"}\nPrefilled: ${prefilled}`;

// Python's str is a sequence of code points; so are these helpers.
const chars = (s) => Array.from(s);
const head = (s, n) => chars(s).slice(0, n).join("");
const isUpper = (c) => /\p{Uppercase}/u.test(c); // str.isupper() of one character
const isAlpha = (c) => /\p{L}/u.test(c); // str.isalpha() of one character

// f"{x:.0%}": Python rounds an exact half to the even neighbour.
function percent0(x) {
	const scaled = x * 100;
	const floor = Math.floor(scaled);
	const diff = scaled - floor;
	const rounded = diff > 0.5 ? floor + 1 : diff < 0.5 ? floor : floor % 2 === 0 ? floor : floor + 1;
	return `${rounded}%`;
}

// Source: the assertions in test_complete_with_prefill (section3_test.py).
// Each entry is one assertion; `find` returns the source's failure message, or null.
//   assert result.startswith("I'LL ANSWER IN ALL CAPS, "), (
//       f"Response should start with the prefill, got: {result[:40]}")
//   continuation = result[len("I'LL ANSWER IN ALL CAPS, ") :]
//   upper_ratio = sum(c.isupper() for c in continuation) / max(sum(c.isalpha() for c in continuation), 1)
//   assert upper_ratio > 0.5, (
//       f"Expected mostly uppercase continuation, got {upper_ratio:.0%} uppercase: {continuation[:60]}")
const TEST_CHECKS = [
	{
		label: "response starts with the prefill",
		find: (result) =>
			result.startsWith(TEST_CALL.prefill) ? null : `Response should start with the prefill, got: ${head(result, 40)}`,
	},
	{
		label: "continuation is mostly uppercase",
		find: (result) => {
			const continuation = chars(result).slice(chars(TEST_CALL.prefill).length);
			const upperRatio = continuation.filter(isUpper).length / Math.max(continuation.filter(isAlpha).length, 1);
			return upperRatio > 0.5
				? null
				: `Expected mostly uppercase continuation, got ${percent0(upperRatio)} uppercase: ${continuation.slice(0, 60).join("")}`;
		},
	},
];

// Runs the checks in order and, like a Python assert, stops at the first failure.
function runTest(result) {
	const checks = [];
	for (const check of TEST_CHECKS) {
		const message = check.find(result);
		checks.push({ label: check.label, passed: message === null, message });
		if (message !== null) break;
	}
	return { checks, passed: checks.length === TEST_CHECKS.length && checks.every((c) => c.passed) };
}

// ---- Page wiring -----------------------------------------------------------

let recorded = null; // { run: { recorded_at, input, normal, prefilled }, test: { recorded_at, request, content } }

const sourceLabel = (recordedAt) => (recordedAt ? `Recorded response (captured ${recordedAt.slice(0, 10)})` : "Live response");

function showNotice(el, text) {
	el.textContent = text;
	el.hidden = !text;
}

// Explains a failed live call. `instead` says what is shown in its place.
function failureText(err, instead) {
	const reason = err instanceof ApiError ? err.message : "The live request failed.";
	return instead ? `${reason} ${instead}` : reason;
}

// -- Run ---------------------------------------------------------------------

// run: { normal: { request, content }, prefilled: { request, content, result }, recorded_at? }
function renderRun(run) {
	$("model").value = run.prefilled.request.model;
	$("normal-request").textContent = formatJson(run.normal.request);
	$("prefilled-request").textContent = formatJson(run.prefilled.request);
	$("output").textContent = formatOutput(run.normal.content, run.prefilled.result);
	$("run-status").textContent = sourceLabel(run.recorded_at);
}

function recordedRun() {
	if (!recorded?.run) throw new Error("no recorded run");
	const { run } = recorded;
	return { ...run, prefilled: withResult(run.prefilled, run.input.prefill) };
}

async function onRun(event) {
	event.preventDefault();
	// Not trimmed: the space at the end of the default prefill is part of it.
	const question = $("question").value;
	const prefill = $("prefill").value;

	$("run").disabled = true;
	showNotice($("run-notice"), "");
	const previousStatus = $("run-status").textContent;
	$("run-status").textContent = "Running…";
	try {
		const normal = await completeNormal(question);
		const prefilled = await completeWithPrefill(question, prefill);
		renderRun({ normal, prefilled });
	} catch (err) {
		// A request the Worker refused (bad input, too many requests) leaves the
		// current result in place. Anything else falls back to the recorded run.
		if (err instanceof ApiError && err.refused) {
			showNotice($("run-notice"), failureText(err));
			$("run-status").textContent = previousStatus; // the result on screen is unchanged
		} else {
			try {
				const run = recordedRun();
				renderRun(run);
				showNotice(
					$("run-notice"),
					failureText(err, `Showing a recorded response for the question "${run.input.question}" instead.`),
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

// test: { result, recorded_at? }
function renderTest(test) {
	const list = $("test-checks");
	list.replaceChildren();
	const out = $("test-output");
	out.replaceChildren();
	const line = (text, className) => {
		const span = document.createElement("span");
		if (className) span.className = className;
		span.textContent = `${text}\n`;
		out.append(span);
	};

	const name = "section3_test.test_complete_with_prefill";
	const outcome = runTest(test.result);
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
	$("test-status").textContent = sourceLabel(test.recorded_at);
}

function recordedTest() {
	if (!recorded?.test) throw new Error("no recorded test");
	return { ...withResult(recorded.test, TEST_CALL.prefill), recorded_at: recorded.test.recorded_at };
}

async function onRunTest() {
	$("run-test").disabled = true;
	showNotice($("test-notice"), "");
	const previousStatus = $("test-status").textContent;
	$("test-status").textContent = "Running…";
	try {
		renderTest(await completeWithPrefill(TEST_CALL.question, TEST_CALL.prefill));
	} catch (err) {
		if (err instanceof ApiError && err.refused) {
			showNotice($("test-notice"), failureText(err));
			$("test-status").textContent = previousStatus; // the result on screen is unchanged
		} else {
			try {
				renderTest(recordedTest());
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
try {
	const res = await fetch(RECORDED_URL);
	if (res.ok) recorded = await res.json();
} catch {}
try {
	renderRun(recordedRun());
} catch {
	$("run-status").textContent = "Press Run to make the request.";
}
try {
	renderTest(recordedTest());
} catch {
	$("test-status").textContent = "Press Run test to make the request.";
}
