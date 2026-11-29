// Appends per-page rules for the markdown companions to dist/_headers, after `vite build`.
//
// static/_headers holds the hand-written rules. The companions are known only once the site is
// built, so their rules are written here, one exact path each, since Cloudflare Pages documents
// splats but not a suffix match like `/*.md`. Each indexable page (the sitemap is the list) gets:
//
//   /docs/ide      Link: <…/docs/ide.md>; rel="alternate"; type="text/markdown"
//   /docs/ide.md   Content-Type: text/markdown, X-Robots-Tag: noindex
//
// The .md copy stays out of search so it never competes with its page; agents fetch it directly.
// hooks.server.ts sets the same headers in dev.

import { appendFileSync, existsSync, readFileSync } from 'node:fs';

const DIST = 'dist';
const ORIGIN = 'https://browsercode.io';
/** Cloudflare Pages ignores rules past this many. */
const MAX_RULES = 100;

const markdownPath = (path) => (path === '/' ? '/index.md' : `${path}.md`);

const sitemap = readFileSync(`${DIST}/sitemap.xml`, 'utf8');
const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(([, url]) =>
	url.slice(ORIGIN.length)
);
if (paths.length === 0) throw new Error('markdown-headers: no URLs in dist/sitemap.xml');

const rules = [];
for (const path of paths) {
	const md = markdownPath(path);
	if (!existsSync(`${DIST}${md}`)) throw new Error(`markdown-headers: ${DIST}${md} was not built`);
	rules.push(`${path}\n  Link: <${ORIGIN}${md}>; rel="alternate"; type="text/markdown"`);
	rules.push(`${md}\n  Content-Type: text/markdown; charset=utf-8\n  X-Robots-Tag: noindex`);
}
// Every page's markdown in one file: the same duplicate content, so the same treatment.
rules.push('/llms-full.txt\n  X-Robots-Tag: noindex');

const existing = readFileSync(`${DIST}/_headers`, 'utf8');
const count = (text) => text.split('\n').filter((line) => line.startsWith('/')).length;
const total = count(existing) + rules.length;
if (total > MAX_RULES) {
	throw new Error(`markdown-headers: ${total} rules in _headers, over Cloudflare's ${MAX_RULES}`);
}

appendFileSync(
	`${DIST}/_headers`,
	`\n# Markdown companions, written by scripts/markdown-headers.mjs at build time.\n${rules.join('\n')}\n`
);
console.log(`markdown-headers: ${rules.length} rules for ${paths.length} pages (${total} in all)`);
