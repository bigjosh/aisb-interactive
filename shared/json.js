// Pretty-prints JSON with two-space indentation, like JSON.stringify(v, null, 2),
// except that arrays of plain numbers (the `bytes` arrays in a logprobs
// response) stay on one line.
export function formatJson(value, indent = "") {
	const inner = `${indent}  `;
	if (Array.isArray(value)) {
		if (value.length === 0) return "[]";
		if (value.every((v) => typeof v === "number")) return `[${value.join(", ")}]`;
		return `[\n${value.map((v) => inner + formatJson(v, inner)).join(",\n")}\n${indent}]`;
	}
	if (value !== null && typeof value === "object") {
		const keys = Object.keys(value);
		if (keys.length === 0) return "{}";
		return `{\n${keys.map((k) => `${inner}${JSON.stringify(k)}: ${formatJson(value[k], inner)}`).join(",\n")}\n${indent}}`;
	}
	return JSON.stringify(value);
}
