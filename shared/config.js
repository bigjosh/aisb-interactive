// Site-wide configuration.

// Base URL of the Cloudflare Worker (see /worker). No trailing slash.
export const WORKER_URL = "https://aisb-interactive.WORKERS-SUBDOMAIN.workers.dev";

// When the page is served from localhost, talk to `wrangler dev` instead.
export const LOCAL_WORKER_URL = "http://127.0.0.1:8787";

// The original course this site is derived from.
export const SOURCE_REPO = "https://github.com/AI-Security-Bootcamp/aisb";

export function workerUrl() {
	const local = ["localhost", "127.0.0.1"].includes(location.hostname);
	// ?worker=live forces the deployed Worker while developing locally.
	const forceLive = new URLSearchParams(location.search).get("worker") === "live";
	return local && !forceLive ? LOCAL_WORKER_URL : WORKER_URL;
}
