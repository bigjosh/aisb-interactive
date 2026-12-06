// Records real responses from the Worker into this folder, for the page to
// show on load and when the live API is unavailable. No dependencies.
//
//   node record.mjs <worker-base-url> <allowed-origin>
//
//   node record.mjs http://127.0.0.1:8787 http://localhost:8000
//   node record.mjs https://<worker>.workers.dev https://bigjosh.github.io
//
// Makes 4 live calls: the lesson's default call three times (the output is
// non-deterministic) and the test's own call once.

import { writeFile } from "node:fs/promises";

const [base, origin] = process.argv.slice(2);
if (!base || !origin) {
	console.error("usage: node record.mjs <worker-base-url> <allowed-origin>");
	process.exit(2);
}

const DEFAULT_CALL = { prompt: "My favorite joke", max_tokens: 50, top_logprobs: 5 };
const TEST_CALL = { prompt: "Hello", max_tokens: 16, top_logprobs: 3 };

const recordings = [
	["my-favorite-joke-1.json", DEFAULT_CALL],
	["my-favorite-joke-2.json", DEFAULT_CALL],
	["my-favorite-joke-3.json", DEFAULT_CALL],
	["hello-test.json", TEST_CALL],
];

for (const [file, input] of recordings) {
	const res = await fetch(new URL("/logprobs", base), {
		method: "POST",
		headers: { "Content-Type": "application/json", Origin: origin },
		body: JSON.stringify(input),
	});
	const data = await res.json();
	if (!res.ok || !data.response?.choices?.[0]?.logprobs?.content?.length) {
		console.error(`${file}: failed (${res.status}) ${JSON.stringify(data.error ?? data).slice(0, 300)}`);
		process.exit(1);
	}
	const record = {
		recorded_at: new Date().toISOString(),
		input,
		request: data.request,
		response: data.response,
	};
	await writeFile(new URL(file, import.meta.url), `${JSON.stringify(record, null, "\t")}\n`);
	console.log(`${file}: ${data.response.choices[0].logprobs.content.length} tokens`);
}
