import { docsEntries, findDocsEntry } from '$lib/config/docs';
import { frameworkConfigs, frameworkRailItems, resolveFrameworkId } from '$lib/config/frameworks';
import { findJavaGuide } from '$lib/config/java-guides';
import { isEnabledTool, toolItems } from '$lib/config/tools';
import { findLesson } from '$lib/learn/lessons';

export const ORIGIN = 'https://browsercode.io';

/**
 * The product's full name. Titles, metadata and llms.txt use this form, never "BrowserCode by
 * BrowserPod".
 */
export const SITE_NAME = 'BrowserCode powered by BrowserPod';

/**
 * The same, for the Java pages: Java runs on CheerpJ, a JVM in the browser, not on BrowserPod, so
 * naming BrowserPod there would be untrue.
 */
export const JAVA_SITE_NAME = 'BrowserCode powered by CheerpJ';

/**
 * Static page routes kept out of search. /embed is an iframe widget for host pages; /learn lists
 * lessons made for social media, whose own pages are dynamic routes and so unlisted already.
 */
const NOINDEX_ROUTES = ['/embed', '/learn'];

/** The template write-ups, `src/lib/content/frameworks/<id>.md`. Only the glob's keys are used. */
const FRAMEWORK_WRITEUPS = Object.keys(
	import.meta.glob('/src/lib/content/frameworks/*.md', { query: '?raw' })
);

/**
 * The framework playground pages, /ide/<id>: one per JavaScript template, but only once the
 * template has its write-up. A template added to the IDE before its page is written is still
 * prerendered at /ide/<id>, with `noindex`, so it never reaches search as a thin page.
 */
export const FRAMEWORK_PATHS: readonly string[] = frameworkRailItems
	.filter(({ id }) => FRAMEWORK_WRITEUPS.includes(`/src/lib/content/frameworks/${id}.md`))
	.map(({ id }) => `/ide/${id}`);

/** A framework page's heading, and its title before the site name. */
export const playgroundHeading = (label: string) =>
	`${label} playground online: run it in your browser`;

/**
 * The pages we want in search results: listed in /sitemap.xml and given a canonical link, while
 * every other prerendered page gets `noindex` (hooks.server.ts) — NOINDEX_ROUTES plus the agent
 * pages of disabled tools, which are prerendered for exactly that reason.
 *
 * A <meta> tag only reaches URLs that have their own file. Everything else gets the SPA shell,
 * 404.html: with a 404 status for unknown URLs, and with a 200 for /github/… repo views
 * (static/_redirects), which take `X-Robots-Tag` from static/_headers instead. The legacy
 * /<tool> URLs are redirected in static/_redirects.
 *
 * Static routes are found on disk, so a new page is indexed unless it opts out above; only the
 * glob's keys are used, nothing is imported. Dynamic routes are skipped, except agent pages and
 * framework pages, which come from their registries so enabling or dropping one updates the list.
 */
export const INDEXABLE_PATHS: readonly string[] = [
	...FRAMEWORK_PATHS,
	...Object.keys(import.meta.glob('/src/routes/**/+page.svelte'))
		.map(
			(file) =>
				file.slice('/src/routes'.length, -'/+page.svelte'.length).replace(/\/\([^)]+\)/g, '') || '/' // route groups don't appear in the URL
		)
		.filter((route) => !route.includes('[') && !NOINDEX_ROUTES.includes(route)),
	...toolItems.filter((item) => !item.disabled).map((item) => `/agents/${item.id}`)
].sort();

/** `site` is the og:site_name, and the suffix of the title. */
export type PageMeta = { title: string; description: string; site: string };

/** "<what the page is> | BrowserCode powered by BrowserPod": distinctive words first. */
const titled = (what: string) => `${what} | ${SITE_NAME}`;
/** The same for a Java page, which runs on CheerpJ. */
const titledJava = (what: string) => `${what} | ${JAVA_SITE_NAME}`;

/** A page's name: its title without the " | BrowserCode powered by …" suffix. */
export const pageName = (title: string) =>
	title.replace(` | ${SITE_NAME}`, '').replace(` | ${JAVA_SITE_NAME}`, '');

const enabledTools = toolItems.filter((item) => !item.disabled);

/** "A, B and C". */
const list = (items: string[]) =>
	items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items.at(-1)}`;

const HOME: Omit<PageMeta, 'site'> = {
	title: `${SITE_NAME}: code in your browser tab, free and no login`,
	description:
		'BrowserCode is an open playground: no login, free and unlimited. Run frameworks, GitHub repos, Java, Go and AI coding agents in your browser tab. Powered by BrowserPod.'
};

export const NOT_FOUND: PageMeta = {
	title: titled('Page not found'),
	description: 'There is no BrowserCode page at this address.',
	site: SITE_NAME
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
	const meta = baseMeta(routeId, params);
	return { ...meta, site: meta.title.endsWith(JAVA_SITE_NAME) ? JAVA_SITE_NAME : SITE_NAME };
}

function baseMeta(
	routeId: string | null,
	params: Partial<Record<string, string>>
): Omit<PageMeta, 'site'> {
	const { tool, id } = params;
	// The repo route is one catch-all, so the owner and name are the first two parts of `spec`.
	const [owner, repo] = (params.spec ?? '').split('/');
	if (routeId === '/agents/[tool]' && isEnabledTool(tool)) {
		const { label } = toolItems.find((t) => t.id === tool)!;
		return {
			title: titled(`${label} in your browser`),
			description: `Run ${label}, unmodified, in a sandbox in your browser tab: nothing to install and no access to your machine. ${SITE_NAME}.`
		};
	}
	// Named for the repo, so several open in tabs can be told apart.
	if (routeId?.startsWith('/github/')) {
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
				title: (routeId === '/docs/ide/java' ? titledJava : titled)(
					routeId === '/docs' ? 'Documentation' : `${entry.label} · Docs`
				),
				description: entry.description
			};
		}
	}
	// Before the general /ide case: each framework page has its own title, for its own searches.
	if (routeId === '/ide/[framework]') {
		const framework = resolveFrameworkId(params.framework ?? null);
		if (framework) {
			const { label } = frameworkConfigs[framework];
			return {
				title: titled(playgroundHeading(label)),
				description: `Run a working ${label} project in your browser tab on Node.js compiled to WebAssembly (Wasm): editor, terminal and live preview. Free, no login.`
			};
		}
	}
	if (routeId?.startsWith('/ide')) {
		return {
			title: titled('JavaScript Playground'),
			description:
				'Build and preview Node.js web apps on Vite, React, Svelte, Vue, Solid, Lit, TanStack Router, Next.js, Nuxt, Express, Hono or any GitHub repo, in your browser tab. Free, no login.'
		};
	}
	// Java pages: CheerpJ, not BrowserPod, runs them.
	const guide = findJavaGuide(routeId);
	if (guide) return { title: titledJava(guide.query), description: guide.description };
	if (routeId === '/java') {
		return {
			title: titledJava('Java Playground'),
			description:
				'Compile and run Java 8 to 25, Swing included, in your browser tab. Free, no login. Formerly JavaFiddle.'
		};
	}
	if (routeId === '/go') {
		return {
			title: titled('Go Playground'),
			description:
				'Build and run Go web apps in your browser tab, with the Go toolchain on BrowserPod. Free, no login.'
		};
	}
	if (routeId === '/learn') {
		return {
			title: titledJava('Learn Java'),
			description:
				'Learn Java one small lesson at a time: watch the code typed out, run it and answer quizzes, in your browser tab.'
		};
	}
	if (routeId === '/learn/[id]') {
		const lesson = findLesson(id ?? '');
		return {
			title: titledJava(lesson ? `${lesson.title} · Learn Java` : 'Learn Java'),
			description:
				'A short Java lesson: watch the code typed out, run it and answer quizzes, in your browser tab.'
		};
	}
	if (routeId === '/agents') {
		return {
			title: titled('AI coding agents in your browser'),
			description: `Run ${list(enabledTools.map((t) => t.label))} in a sandbox in your browser tab: nothing to install and no access to your machine. ${SITE_NAME}.`
		};
	}
	if (routeId === '/github') {
		return {
			title: titled('Clone & Run a GitHub repo in your browser'),
			description:
				'Paste a GitHub URL and run the repo in your browser tab: a branch, a folder, a commit or a pull request. Nothing to install, free, no login.'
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
		['/go', '/docs/ide/go'],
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
		const name = path === '/' ? 'Home' : pageName(title);
		return { path, name, description };
	});
}

/** pageMeta() from a URL path rather than a route id, for prerendered static paths. */
export function metaForPath(path: string): PageMeta {
	const tool = path.match(/^\/agents\/([^/]+)$/)?.[1];
	if (tool) return pageMeta('/agents/[tool]', { tool });
	const framework = FRAMEWORK_PATHS.includes(path) ? path.slice('/ide/'.length) : undefined;
	if (framework) return pageMeta('/ide/[framework]', { framework });
	return pageMeta(path);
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
