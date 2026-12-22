/**
 * The docs tree, in reading order. One source for the in-page navigation, the sidebar's Docs
 * flyout and every docs page's <title> (seo.ts): a new page means an entry here plus its route,
 * so the three cannot drift.
 *
 * `path` is a literal union rather than `string` because `resolve()` only accepts a known route
 * id; a typo here is a type error instead of a dead link.
 */
export type DocsPath =
	| '/docs'
	| '/docs/ide'
	| '/docs/ide/javascript'
	| '/docs/ide/java'
	| '/docs/ide/go'
	| '/docs/agents'
	| '/docs/agents/claude'
	| '/docs/agents/codex'
	| '/docs/agents/pi'
	| '/docs/linking'
	| '/docs/embedding'
	| '/docs/reference'
	| '/docs/self-hosting'
	| '/docs/licensing'
	| '/privacy';

export type DocsEntry = {
	path: DocsPath;
	/** Nav label, and the page's own <h1>. */
	label: string;
	/** Subtitle under the <h1>, and the meta description. */
	description: string;
	/** Lives outside /docs. */
	external?: boolean;
	/** Rendered indented under their parent, which is itself a page. */
	children?: DocsEntry[];
};

export const docsNav: DocsEntry[] = [
	{
		path: '/docs',
		label: 'Overview',
		description: 'What BrowserCode is, the runtimes it uses and what they support.'
	},
	{
		path: '/docs/ide',
		label: 'The IDE playground',
		description: 'Start from a template, an example or a GitHub repo, and use the IDE panes.',
		children: [
			{
				path: '/docs/ide/javascript',
				label: 'Running JavaScript projects',
				description: 'Templates, repo cloning, native dependency overrides and previews.'
			},
			{
				path: '/docs/ide/java',
				label: 'Running Java projects',
				description: 'Compile and run Java on CheerpJ, choose a Java version and share projects.'
			},
			{
				path: '/docs/ide/go',
				label: 'Running Go projects',
				description: 'Build and run Go programs with the Go toolchain on BrowserPod.'
			}
		]
	},
	{
		path: '/docs/agents',
		label: 'Running coding agents',
		description: 'Run unmodified coding CLIs in a browser sandbox with no access to your machine.',
		children: [
			{
				path: '/docs/agents/claude',
				label: 'Claude Code',
				description: 'Sign in to Claude Code with a code instead of a localhost redirect.'
			},
			{
				path: '/docs/agents/codex',
				label: 'Codex CLI',
				description: 'Run Codex CLI with an OpenAI API key stored in your browser.'
			},
			{
				path: '/docs/agents/pi',
				label: 'Pi',
				description: 'Install Pi and sign in to a provider with /login.'
			}
		]
	},
	{
		path: '/docs/linking',
		label: 'Linking to BrowserCode',
		description: 'Open a template, repo, example or agent from a URL, in a README or anywhere else.'
	},
	{
		path: '/docs/embedding',
		label: 'Embedding BrowserCode',
		description: 'Add a runnable example to your own page, and set the headers it needs.'
	},
	{
		path: '/docs/reference',
		label: 'Reference',
		description: 'Every BrowserCode URL, parameter and accepted value.'
	},
	{
		path: '/docs/self-hosting',
		label: 'Self-hosting',
		description: 'Clone BrowserCode, run it locally, customize it and deploy your own copy.'
	},
	{
		path: '/docs/licensing',
		label: 'Licensing',
		description:
			'The BrowserCode license and usage limits, and the terms for BrowserPod and CheerpJ.'
	},
	{
		path: '/privacy',
		label: 'Privacy Policy',
		description: 'How Leaning Technologies handles your data when you use BrowserCode.',
		external: true
	}
];

/** Every entry, parents and children alike, flattened in reading order. */
export const docsEntries: DocsEntry[] = docsNav.flatMap((entry) => [
	entry,
	...(entry.children ?? [])
]);

export function findDocsEntry(path: string | null | undefined): DocsEntry | undefined {
	return docsEntries.find((entry) => entry.path === path);
}

/** The next page in reading order, for the footer link; undefined on the last one. */
export function nextDocsEntry(path: string): DocsEntry | undefined {
	const index = docsEntries.findIndex((entry) => entry.path === path);
	return index === -1 ? undefined : docsEntries[index + 1];
}
