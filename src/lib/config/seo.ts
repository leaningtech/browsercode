import { findDocsEntry } from '$lib/config/docs';
import { isEnabledTool, toolItems } from '$lib/config/tools';

export const ORIGIN = 'https://browsercode.io';

/**
 * Static page routes kept out of search. /embed is an iframe widget for host pages; /learn lists
 * lessons made for social media, whose own pages are dynamic routes and so unlisted already.
 */
const NOINDEX_ROUTES = ['/embed', '/learn'];

/**
 * The pages we want in search results: listed in /sitemap.xml and given a canonical link, while
 * every other prerendered page gets `noindex` (hooks.server.ts) — NOINDEX_ROUTES plus the agent
 * pages of disabled tools, which are prerendered for exactly that reason.
 *
 * A <meta> tag only reaches URLs that have their own file. Cloudflare answers everything else
 * with index.html, not the 200.html fallback, so /ide/github/… repo views take `X-Robots-Tag`
 * from static/_headers instead. The legacy /<tool> redirects and unknown URLs keep inheriting the
 * home page's canonical, which already points search engines back at `/`.
 *
 * Static routes are found on disk, so a new page is indexed unless it opts out above; only the
 * glob's keys are used, nothing is imported. Dynamic routes are skipped, except agent pages,
 * which come from the registry so enabling or dropping a tool updates the list.
 */
export const INDEXABLE_PATHS: readonly string[] = [
	...Object.keys(import.meta.glob('/src/routes/**/+page.svelte'))
		.map(
			(file) =>
				file.slice('/src/routes'.length, -'/+page.svelte'.length).replace(/\/\([^)]+\)/g, '') || '/' // route groups don't appear in the URL
		)
		.filter((route) => !route.includes('[') && !NOINDEX_ROUTES.includes(route)),
	...toolItems.filter((item) => !item.disabled).map((item) => `/agents/${item.id}`)
].sort();

export type PageMeta = { title: string; description: string };

const HOME: PageMeta = {
	title: 'BrowserCode: Start coding on your browser tab',
	description:
		'BrowserCode runs a multi-language WebAssembly sandbox in your browser tab. No installs, no servers, no cloud compute.'
};

export const NOT_FOUND: PageMeta = {
	title: 'Page not found — BrowserCode',
	description: 'There is no BrowserCode page at this address.'
};

/**
 * Title and description for a route. The single source for both the static head written at
 * prerender time (hooks.server.ts) and the one +layout.svelte keeps current on client-side
 * navigation, so the two can't drift.
 */
export function pageMeta(
	routeId: string | null,
	params: Partial<Record<string, string>> = {}
): PageMeta {
	const { tool, owner, repo } = params;
	if (routeId === '/agents/[tool]' && isEnabledTool(tool)) {
		const { label } = toolItems.find((t) => t.id === tool)!;
		return {
			title: `${label} — BrowserCode`,
			description: `Run ${label} in your browser, on BrowserCode.`
		};
	}
	// Before /ide, whose JavaScript title would otherwise claim a repo that may be in any language.
	// Named for the repo, so several open in tabs can be told apart.
	if (routeId?.startsWith('/ide/github/')) {
		const name = owner && repo ? `${owner}/${repo}` : undefined;
		return {
			title: `${name ?? 'GitHub repo'} — BrowserCode`,
			description: name
				? `Run the GitHub repo ${name} in your browser, on BrowserCode.`
				: 'Clone a GitHub repo and run it in your browser, on BrowserCode.'
		};
	}
	// Docs pages are all static routes, so the route id is the path the registry is keyed by.
	// Checked before /ide so that /docs/ide is read as a docs page, not a playground one.
	if (routeId?.startsWith('/docs')) {
		const entry = findDocsEntry(routeId);
		if (entry) {
			return {
				title:
					routeId === '/docs' ? 'Documentation — BrowserCode' : `${entry.label} — BrowserCode docs`,
				description: entry.description
			};
		}
	}
	if (routeId?.startsWith('/ide')) {
		return {
			title: 'JavaScript Playground — BrowserCode',
			description:
				'Build and preview Node.js web apps, on Vite, React, Svelte, Vue, Next.js, Nuxt or Express, right in your browser, on BrowserCode.'
		};
	}
	if (routeId === '/java') {
		return {
			title: 'Java Playground — BrowserCode',
			description:
				'Compile and run Java, Swing included, right in your browser, on BrowserCode. Formerly JavaFiddle.'
		};
	}
	if (routeId === '/agents') {
		return {
			title: 'Agents — BrowserCode',
			description: 'Use your favorite CLI agents without any installations, sandboxed.'
		};
	}
	if (routeId === '/embed/builder') {
		return {
			title: 'Embed BrowserCode',
			description: 'Build the iframe that puts a BrowserCode project, repo or agent in your page.'
		};
	}
	if (routeId === '/privacy') {
		return {
			title: 'Privacy Policy — BrowserCode',
			description: 'How Leaning Technologies handles your data when you use BrowserCode.'
		};
	}
	return HOME;
}
