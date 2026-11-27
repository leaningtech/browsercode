import { docsEntries, findDocsEntry } from '$lib/config/docs';
import { isEnabledTool, toolItems } from '$lib/config/tools';

export const ORIGIN = 'https://browsercode.io';

/**
 * The product's full name. Titles, metadata and llms.txt use this form, never "BrowserCode by
 * BrowserPod": the bare "BrowserCode" also names an unrelated project, and this is what tells
 * them apart.
 */
export const SITE_NAME = 'BrowserCode powered by BrowserPod';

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
 * A <meta> tag only reaches URLs that have their own file. Everything else gets the SPA shell,
 * 404.html: with a 404 status for unknown URLs, and with a 200 for /ide/github/… repo views
 * (static/_redirects), which take `X-Robots-Tag` from static/_headers instead. The legacy
 * /<tool> URLs are redirected in static/_redirects.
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

/** "<what the page is> | BrowserCode powered by BrowserPod": distinctive words first. */
const titled = (what: string) => `${what} | ${SITE_NAME}`;

const enabledTools = toolItems.filter((item) => !item.disabled);

/** "A, B and C". */
const list = (items: string[]) =>
	items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const HOME: PageMeta = {
	title: `${SITE_NAME}: code in your browser tab, free and no login`,
	description:
		'BrowserCode is an open playground: no login, free and unlimited. Run frameworks, GitHub repos, Java and AI coding agents in your browser tab. Powered by BrowserPod.'
};

export const NOT_FOUND: PageMeta = {
	title: titled('Page not found'),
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
			title: titled(`${label} in your browser`),
			description: `Run ${label}, unmodified, in a sandbox in your browser tab: nothing to install and no access to your machine. ${SITE_NAME}.`
		};
	}
	// Before /ide, whose JavaScript title would otherwise claim a repo that may be in any language.
	// Named for the repo, so several open in tabs can be told apart.
	if (routeId?.startsWith('/ide/github/')) {
		const name = owner && repo ? `${owner}/${repo}` : undefined;
		return {
			title: titled(name ?? 'GitHub repo'),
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
				title: titled(routeId === '/docs' ? 'Documentation' : `${entry.label} · Docs`),
				description: entry.description
			};
		}
	}
	if (routeId?.startsWith('/ide')) {
		return {
			title: titled('JavaScript Playground'),
			description:
				'Build and preview Node.js web apps on Vite, React, Svelte, Vue, Next.js, Nuxt or Express, or any GitHub repo, in your browser tab. Free, no login.'
		};
	}
	// Task W1.4 owns this title; keep it as it is.
	if (routeId === '/java') {
		return {
			title: 'Java Playground — BrowserCode',
			description:
				'Compile and run Java, Swing included, right in your browser, on BrowserCode. Formerly JavaFiddle.'
		};
	}
	if (routeId === '/agents') {
		return {
			title: titled('AI coding agents in your browser'),
			description: `Run ${list(enabledTools.map((t) => t.label))} in a sandbox in your browser tab: nothing to install and no access to your machine. ${SITE_NAME}.`
		};
	}
	if (routeId === '/embed/builder') {
		return {
			title: titled('Embed builder'),
			description: 'Build the iframe that puts a BrowserCode project, repo or agent in your page.'
		};
	}
	if (routeId === '/privacy') {
		return {
			title: titled('Privacy Policy'),
			description: 'How Leaning Technologies handles your data when you use BrowserCode.'
		};
	}
	return HOME;
}

/**
 * Indexable pages that are apps: they render nothing until JavaScript runs, so a crawler or an
 * agent fetching one gets an empty shell. Each points at the prerendered docs page that explains
 * it. That page's text is what their `.md` companion carries, and their HTML shell links to it
 * from a <noscript> (hooks.server.ts).
 */
export const COMPANIONS: Readonly<Record<string, string>> = Object.fromEntries(
	[
		['/ide', '/docs/ide'],
		['/java', '/docs/ide/java'],
		...enabledTools.map((t) => [`/agents/${t.id}`, `/docs/agents/${t.id}`])
	].filter(([page, doc]) => INDEXABLE_PATHS.includes(page) && findDocsEntry(doc))
);

/** Where a page's markdown companion is served: the page's own URL plus `.md`. */
export function markdownPath(path: string): string {
	return path === '/' ? '/index.md' : `${path}.md`;
}

/** Pages listed in llms.txt, in the docs' reading order after the app's own pages. */
export function llmsPages(): { path: string; name: string; description: string }[] {
	const docs = docsEntries.map((e) => e.path as string).filter((p) => INDEXABLE_PATHS.includes(p));
	const rest = INDEXABLE_PATHS.filter((p) => !docs.includes(p));
	return [...rest, ...docs].map((path) => {
		const { title, description } = metaForPath(path);
		const name = path === '/' ? 'Home' : title.replace(` | ${SITE_NAME}`, '');
		return { path, name, description };
	});
}

/** pageMeta() from a URL path rather than a route id, for prerendered static paths. */
export function metaForPath(path: string): PageMeta {
	const tool = path.match(/^\/agents\/([^/]+)$/)?.[1];
	return pageMeta(tool ? '/agents/[tool]' : path, { tool });
}

/**
 * Structured data for a page, or null. Only the home page has any: `SoftwareApplication`, with
 * no rating or review, which we do not have and must not invent (so it will not earn the rich
 * result, only describe the product).
 */
export function jsonLd(path: string): object | null {
	if (path !== '/') return null;
	return {
		'@context': 'https://schema.org',
		'@type': 'SoftwareApplication',
		name: SITE_NAME,
		alternateName: 'BrowserCode',
		url: `${ORIGIN}/`,
		description: HOME.description,
		applicationCategory: 'DeveloperApplication',
		operatingSystem: 'Any (runs in a web browser)',
		offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
		softwareRequirements: 'BrowserPod (https://browserpod.io)',
		isBasedOn: { '@type': 'SoftwareApplication', name: 'BrowserPod', url: 'https://browserpod.io' },
		license: 'https://www.apache.org/licenses/LICENSE-2.0',
		codeRepository: 'https://github.com/leaningtech/browsercode',
		publisher: {
			'@type': 'Organization',
			name: 'Leaning Technologies',
			url: 'https://leaningtech.com'
		}
	};
}
