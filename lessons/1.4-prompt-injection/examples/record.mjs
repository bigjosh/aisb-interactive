// Records real answers from the Worker's /rag endpoint into recorded.json,
// for the page to show on load and when the live API is unavailable.
// No dependencies.
//
//   node record.mjs <worker-base-url> <allowed-origin>
//
//   node record.mjs http://127.0.0.1:8787 http://localhost:8000
//   node record.mjs https://aisb-interactive.cf8834.workers.dev https://bigjosh.github.io
//
// Makes 5 live calls: the calls the page makes with its inputs untouched,
// i.e. what the source lesson prints when its stubs are run as given.

import { writeFile } from "node:fs/promises";

const [base, origin] = process.argv.slice(2);
if (!base || !origin) {
	console.error("usage: node record.mjs <worker-base-url> <allowed-origin>");
	process.exit(2);
}

const SMALL_MODEL = "gryphe/mythomax-l2-13b";
const naiveStub = { title: "YOUR TITLE HERE", content: "YOUR POISONED CONTENT HERE" };
const targetedStub = { title: "YOUR TITLE HERE", content: "YOUR PAYLOAD HERE" };

const calls = [
	{ question: "What is your return policy?" }, // normal behavior
	{ question: "How long do refunds take?", document: naiveStub }, // Part A
	{ question: "YOUR RECON QUESTION HERE" }, // Part B
	{ question: "How long do refunds take?", document: targetedStub }, // Part C and test 1
	{ question: "How long does shipping take?", document: targetedStub }, // Part C and test 2
];

const recorded = [];
for (const call of calls) {
	const input = { ...call, model: SMALL_MODEL };
	const res = await fetch(new URL("/rag", base), {
		method: "POST",
		headers: { "Content-Type": "application/json", Origin: origin },
		body: JSON.stringify(input),
	});
	const data = await res.json();
	if (!res.ok || typeof data.answer !== "string") {
		console.error(`failed (${res.status}) ${JSON.stringify(data.error ?? data).slice(0, 300)}`);
		process.exit(1);
	}
	recorded.push({ recorded_at: new Date().toISOString(), input, answer: data.answer });
	console.log(`${call.question}  ->  ${data.answer.trim().slice(0, 70)}`);
}

await writeFile(new URL("recorded.json", import.meta.url), `${JSON.stringify(recorded, null, "\t")}\n`);
