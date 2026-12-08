import { frameworkConfigs, type FrameworkId } from '$lib/config/frameworks';

/**
 * The "How it runs" and "Going further" sections every pod template's page shares. Each template's
 * own markdown sits between them. Commands are read from the template's `package.json` and ports
 * from its config, so the pages stay in step with what the pod actually runs.
 */

type PackageJson = { scripts?: Record<string, string> };

const packageJsons = import.meta.glob<PackageJson>('/static/templates/*/package.json', {
	import: 'default',
	eager: true
});

/** What the config and `package.json` can't tell us. */
type ServerFacts = {
	/** Who serves the preview, as the prose names it. */
	server: string;
	/** The port the server listens on, when the config sets no `appPort`. */
	port?: number;
	/** Where `pnpm build` writes, when the template has a build script. */
	buildOutput?: string;
};

const vite: ServerFacts = { server: 'Vite', port: 5173, buildOutput: 'dist/' };

const serverFacts: Partial<Record<FrameworkId, ServerFacts>> = {
	vite,
	svelte: vite,
	react: vite,
	vue: vite,
	nextjs: { server: 'Next.js', port: 3000 },
	nuxt: { server: 'Nuxt', buildOutput: '.output/' },
	express: { server: 'the Express app' }
};

const workspaces = import.meta.glob<string>('/static/templates/*/pnpm-workspace.yaml', {
	query: '?raw',
	import: 'default',
	eager: true
});

function scriptsFor(id: FrameworkId): Record<string, string> {
	const pkg = packageJsons[`/static${frameworkConfigs[id].sourceRoot}/package.json`];
	return pkg?.scripts ?? {};
}

/** Native packages the template's `pnpm-workspace.yaml` overrides with a WebAssembly build. */
const wasmSwaps = [
	{ name: 'esbuild', wasm: 'esbuild-wasm' },
	{ name: 'Rollup', wasm: '@rollup/wasm-node' }
];

function wasmParagraph(id: FrameworkId): string {
	const workspace = workspaces[`/static${frameworkConfigs[id].sourceRoot}/pnpm-workspace.yaml`];
	const swaps = wasmSwaps.filter(({ wasm }) => workspace?.includes(`npm:${wasm}@`));
	if (!swaps.length) return '';
	const names = swaps.map((s) => s.name).join(' and ');
	const builds = swaps.map((s) => `\`${s.wasm}\``).join(' and ');
	const s = swaps.length === 1 ? '' : 's';
	return `\n\nThe pod cannot run native binaries, which ${names} normally install. The template's \`pnpm-workspace.yaml\` overrides them with the WebAssembly build${s}, ${builds}, for every package that depends on them.`;
}

export function howItRuns(id: FrameworkId): string | null {
	const facts = serverFacts[id];
	if (!facts) return null;
	const config = frameworkConfigs[id];
	const devArgs = config.devCommandArgs ?? ['run', 'dev'];
	const script = devArgs[0] === 'run' ? scriptsFor(id)[devArgs[1]] : undefined;
	const port = config.appPort ?? facts.port;
	const listens = port ? `listens on port ${port}` : 'is listening';

	return `## How it runs

There is no remote server behind this page. BrowserCode boots a BrowserPod: a small Linux environment with Node.js compiled to WebAssembly, running inside your browser tab. The dev server, package manager and terminal you see all execute locally, in the pod.

When the template opens, BrowserCode goes through four steps:

1. **Boot the pod.** BrowserPod starts, and the IDE attaches a terminal to it.
2. **Copy the project.** The template's files are written into \`/home/user\` in the pod.
3. **Install dependencies.** \`pnpm install\` fetches packages from the npm registry.
4. **Start the dev server.** \`pnpm ${devArgs.join(' ')}\`${script ? ` runs \`${script}\`` : ''}.

Once ${facts.server} ${listens}, BrowserPod opens a [_portal_](https://browserpod.io/docs/understanding-browserpod/portals): a URL that routes requests into the pod. The preview pane loads that URL, so the page you see is served by ${facts.server} running in this tab.${wasmParagraph(id)}`;
}

export function goingFurther(id: FrameworkId): string | null {
	const facts = serverFacts[id];
	if (!facts) return null;
	const build =
		scriptsFor(id).build && facts.buildOutput
			? `, run \`pnpm build\` to produce a production build in \`${facts.buildOutput}\``
			: '';

	return `## Going further

The Terminal tab is a real bash shell in the same pod. You can add packages with \`pnpm add\`${build} or run any other Node tooling. Packages with native binaries will fail to run unless a WebAssembly build is available.`;
}
