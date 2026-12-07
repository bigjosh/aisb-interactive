// Authoring aid: converts one Markdown file from the source repo into a page
// for this site, so the lesson text is carried over verbatim instead of being
// retyped. It is NOT a build step: run it once when adding a lesson, then
// edit the HTML it writes by hand (replace the Python blocks with controls)
// and commit that HTML. The site itself is served as plain files.
//
//   node tools/md-to-html.mjs --source <path to a clone of AI-Security-Bootcamp/aisb>
//        --lesson 1.4-prompt-injection --file section4_instructions.md
//        [--script lesson.js] --out lessons/1.4-prompt-injection/section4_instructions.html
//
// README.md becomes the lesson's index.html (pass --out .../index.html).
//
// What it does beyond Markdown -> HTML:
//   - gives headings the same ids GitHub does, so tables of contents work
//   - points same-folder .md links at the .html page, and every other relative
//     link at the original repo
//   - wraps the result in the site's header and footer (credit + licence)
// Fenced code blocks are left in place as <pre><code>, to be replaced by hand.

import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { Marked } from "marked";

const SOURCE_REPO = "https://github.com/AI-Security-Bootcamp/aisb";
const SITE_REPO = "https://github.com/bigjosh/aisb-interactive";

const args = {};
for (let i = 2; i < process.argv.length; i += 2) args[process.argv[i].replace(/^--/, "")] = process.argv[i + 1];
for (const required of ["source", "lesson", "file", "out"]) {
	if (!args[required]) {
		console.error(`missing --${required}; see the header of this file`);
		process.exit(2);
	}
}

const escapeHtml = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const stripTags = (html) => html.replace(/<[^>]+>/g, "");
const unescapeHtml = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");

// GitHub's heading anchors: lower-case, drop punctuation, spaces to hyphens,
// and number repeats (-1, -2, ...).
const seen = new Map();
function slug(text) {
	const base = text
		.toLowerCase()
		.trim()
		.replace(/[^\p{L}\p{N}\s_-]/gu, "")
		.replace(/\s/g, "-");
	const n = seen.get(base) ?? 0;
	seen.set(base, n + 1);
	return n === 0 ? base : `${base}-${n}`;
}

function rewriteHref(href) {
	if (/^([a-z][a-z0-9+.-]*:|#|\/\/)/i.test(href)) return href; // absolute or in-page
	if (!href.includes("/") && /\.md(#.*)?$/.test(href)) {
		const page = href.replace(/README\.md/, "./").replace(/\.md/, ".html");
		return page;
	}
	// normalize: "1.3-x/../1.1-y/README.md" -> "1.1-y/README.md"
	return `${SOURCE_REPO}/blob/main/${path.posix.normalize(`${args.lesson}/${href}`)}`;
}

const marked = new Marked({ gfm: true });
marked.use({
	renderer: {
		heading({ tokens, depth }) {
			const html = this.parser.parseInline(tokens);
			return `<h${depth} id="${slug(unescapeHtml(stripTags(html)))}">${html}</h${depth}>\n`;
		},
		link({ href, title, tokens }) {
			const text = this.parser.parseInline(tokens);
			const titleAttr = title ? ` title="${escapeHtml(title)}"` : "";
			return `<a href="${escapeHtml(rewriteHref(href))}"${titleAttr}>${text}</a>`;
		},
	},
});

const readmePath = path.join(args.source, args.lesson, "README.md");
const sourcePath = path.join(args.source, args.lesson, args.file);
const markdown = await readFile(sourcePath, "utf8");
const body = marked.parse(markdown);

const h1 = (html) => unescapeHtml(stripTags(html.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1] ?? args.lesson));
const pageTitle = h1(body);
const isReadme = args.file.toLowerCase() === "readme.md";
const lessonTitle = isReadme ? pageTitle : h1(new Marked({ gfm: true }).parse(await readFile(readmePath, "utf8")));

const header = isReadme
	? `<a href="../../">AISB Interactive</a>`
	: `<a href="../../">AISB Interactive</a> / <a href="./">${escapeHtml(lessonTitle)}</a>`;
const creditHref = isReadme
	? `${SOURCE_REPO}/tree/main/${args.lesson}`
	: `${SOURCE_REPO}/blob/main/${args.lesson}/${args.file}`;
const script = args.script ? `\n\t\t<script type="module" src="${escapeHtml(args.script)}"></script>` : "";

const page = `<!doctype html>
<html lang="en">
	<head>
		<meta charset="utf-8" />
		<meta name="viewport" content="width=device-width, initial-scale=1" />
		<title>${escapeHtml(pageTitle)} | AISB Interactive</title>
		<link rel="stylesheet" href="../../shared/style.css" />${script}
	</head>
	<body>
		<header class="site-header">${header}</header>

		<!-- Source: ${args.lesson}/${args.file}. Text is verbatim (converted with
		     tools/md-to-html.mjs, then edited by hand); every departure is listed
		     in /CHANGES.md. -->
		<main>
${body.trimEnd()}
		</main>

		<footer class="site-footer">
			<p>
				Adapted from
				<a href="${creditHref}">${escapeHtml(pageTitle)}</a>
				in the <a href="${SOURCE_REPO}">AI Security Bootcamp</a> repo. Licensed
				<a href="https://creativecommons.org/licenses/by-nc-sa/4.0/">CC BY-NC-SA 4.0</a>, the same as the original.
				<a href="${SITE_REPO}/blob/main/CHANGES.md">Changes from the original</a>.
			</p>
		</footer>
	</body>
</html>
`;

await writeFile(args.out, page);
console.log(`${args.out}: ${page.length} bytes, title "${pageTitle}"`);
