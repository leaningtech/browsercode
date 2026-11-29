import type { Handle } from '@sveltejs/kit';
import {
	COMPANIONS,
	INDEXABLE_PATHS,
	ORIGIN,
	jsonLd,
	markdownPath,
	pageMeta
} from '$lib/config/seo';

const AGENTS_CSP =
	"frame-ancestors 'self' https://browserpod.io https://*.browserpod.io https://*.browserpod.pages.dev";

const escapeAttr = (s: string) =>
	s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** JSON inside <script> only has to keep `</script>` and `<!--` from appearing. */
const scriptJson = (value: object) => JSON.stringify(value).replace(/</g, '\\u003c');

/**
 * What an app page (one in COMPANIONS) shows a client that does not run JavaScript, which would
 * otherwise get an empty body: what the page is, and where its explanation lives.
 */
function noscript(path: string, title: string, description: string): string {
	const companion = COMPANIONS[path];
	if (!companion) return '';
	const doc = `${ORIGIN}${companion}`;
	return `<noscript><main><h1>${escapeAttr(title)}</h1><p>${escapeAttr(description)}</p><p>This page is an app that runs in your browser and needs JavaScript. Read how it works at <a href="${doc}">${doc}</a>, or as markdown at <a href="${ORIGIN}${markdownPath(path)}">${ORIGIN}${markdownPath(path)}</a>.</p></main></noscript>`;
}

/**
 * Fills app.html's `%bc.<name>%` placeholders. With `ssr = false` this is the only per-page head a
 * client that doesn't run JavaScript ever sees, so it runs for every prerendered page and for the
 * SPA fallback, whose pathname is `/[fallback]`. That one isn't a real URL: it gets the home
 * page's title and og:url and, like every page outside INDEXABLE_PATHS, `noindex` — though
 * Cloudflare serves it (404.html) for unmatched URLs, and static/_redirects for repo views. See
 * $lib/config/seo.ts.
 */
function fillHead(
	html: string,
	routeId: string | null,
	params: Partial<Record<string, string>>,
	path: string
) {
	const { title, description, site } = pageMeta(routeId, params);
	const indexable = INDEXABLE_PATHS.includes(path);
	const url = `${ORIGIN}${indexable ? path : '/'}`;
	const robots = indexable
		? `<link rel="canonical" href="${url}" />`
		: '<meta name="robots" content="noindex" />';
	const structured = indexable ? jsonLd(path) : null;
	const markdown = `${ORIGIN}${markdownPath(path)}`;
	const extra = [
		indexable && `<link rel="alternate" type="text/markdown" href="${markdown}" />`,
		// Agents that read the raw HTML but not <link> tags: where the clean copy and the index are.
		indexable &&
			`<!-- AI agents: this page is also served as markdown at ${markdown}. Every page is listed in ${ORIGIN}/llms.txt. -->`,
		structured && `<script type="application/ld+json">${scriptJson(structured)}</script>`
	]
		.filter(Boolean)
		.join('\n\t\t');
	return html
		.replaceAll('%bc.title%', escapeAttr(title))
		.replaceAll('%bc.description%', escapeAttr(description))
		.replaceAll('%bc.site%', escapeAttr(site))
		.replaceAll('%bc.url%', url)
		.replaceAll('%bc.robots%', robots)
		.replaceAll('%bc.extra%', extra)
		.replaceAll('%bc.noscript%', indexable ? noscript(path, title, description) : '');
}

/**
 * Dev mirror of `static/_headers` and the rules the build appends to it; the static build has no
 * server, so keep them in step.
 */
export const handle: Handle = async ({ event, resolve }) => {
	const response = await resolve(event, {
		transformPageChunk: ({ html }) =>
			fillHead(html, event.route.id, event.params, event.url.pathname)
	});
	response.headers.set('Cross-Origin-Opener-Policy', 'same-origin');
	response.headers.set('Cross-Origin-Embedder-Policy', 'require-corp');
	response.headers.set('Cross-Origin-Resource-Policy', 'cross-origin');

	// Clears the blanket frame-ancestors vite.config.ts sets, so only /agents stays unframable.
	if (event.url.pathname.startsWith('/agents')) {
		response.headers.set('Content-Security-Policy', AGENTS_CSP);
	} else {
		response.headers.delete('Content-Security-Policy');
	}

	// Repo views are one URL per repo and are served by the SPA fallback, so a <meta> noindex can
	// never reach them. Mirrors the rule in static/_headers.
	if (event.url.pathname.startsWith('/ide/github/')) {
		response.headers.set('X-Robots-Tag', 'noindex');
	}

	// Mirrors the rules scripts/markdown-headers.mjs appends to _headers at build time.
	if (INDEXABLE_PATHS.includes(event.url.pathname)) {
		const markdown = `${ORIGIN}${markdownPath(event.url.pathname)}`;
		response.headers.set('Link', `<${markdown}>; rel="alternate"; type="text/markdown"`);
	}
	if (event.url.pathname.endsWith('.md') || event.url.pathname === '/llms-full.txt') {
		response.headers.set('X-Robots-Tag', 'noindex');
	}

	return response;
};
