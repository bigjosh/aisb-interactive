// Records real answers from the Worker's /prefill endpoint into recorded.json,
// for the page to show on load and when the live API is unavailable.
// No dependencies.
//
//   node record.mjs <worker-base-url> <allowed-origin>
//
//   node record.mjs http://127.0.0.1:8787 http://localhost:8000
//   node record.mjs https://aisb-interactive.cf8834.workers.dev https://bigjosh.github.io
//
// Makes 3 live calls: the lesson's comparison with its default inputs (one
// call without the prefill, one with), and the test's own call.

import { writeFile } from "node:fs/promises";

const [base, origin] = process.argv.slice(2);
if (!base || !origin) {
	console.error("usage: node record.mjs <worker-base-url> <allowed-origin>");
	process.exit(2);
}

// Source: question = "What is the capital of France?"
//         complete_with_prefill(question, "I'LL ANSWER IN ALL CAPS, ")
// The test in section3_test.py makes the same call.
const question = "What is the capital of France?";
const prefill = "I'LL ANSWER IN ALL CAPS, ";

async function call(body) {
	const res = await fetch(new URL("/prefill", base), {
		method: "POST",
		headers: { "Content-Type": "application/json", Origin: origin },
		body: JSON.stringify(body),
	});
	const data = await res.json();
	if (!res.ok || !data.request) {
		console.error(`failed (${res.status}) ${JSON.stringify(data.error ?? data).slice(0, 300)}`);
		process.exit(1);
	}
	console.log(`${body.prefill === undefined ? "normal   " : "prefilled"}  ->  ${String(data.content).slice(0, 70)}`);
	return { request: data.request, content: data.content };
}

const run = {
	recorded_at: new Date().toISOString(),
	input: { question, prefill },
	normal: await call({ user_message: question }),
	prefilled: await call({ user_message: question, prefill }),
};
const test = { recorded_at: new Date().toISOString(), ...(await call({ user_message: question, prefill })) };

await writeFile(new URL("recorded.json", import.meta.url), `${JSON.stringify({ run, test }, null, "\t")}\n`);
