import { frameworkConfigs, type FrameworkId } from '$lib/config/frameworks';

/**
 * The "How it runs" section every pod template's page shares, ahead of the template's own markdown.
 * Commands are read from the template's `package.json` and ports from its config, so the page stays
 * in step with what the pod actually runs.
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
};

const vite: ServerFacts = { server: 'Vite', port: 5173 };

const serverFacts: Partial<Record<FrameworkId, ServerFacts>> = {
	vite,
	svelte: vite,
	react: vite,
	vue: vite,
	solid: vite,
	lit: vite,
	'tanstack-router': vite,
	nextjs: { server: 'Next.js', port: 3000 },
	nuxt: { server: 'Nuxt' },
	express: { server: 'the Express app' },
	hono: { server: 'the Hono app' }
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
	return `\n\nNative binaries can't run in the pod, so \`pnpm-workspace.yaml\` replaces ${names} with ${builds}.`;
}

export function howItRuns(id: FrameworkId): string | null {
	const facts = serverFacts[id];
	if (!facts) return null;
	const config = frameworkConfigs[id];
	const devArgs = config.devCommandArgs ?? ['run', 'dev'];
	const script = devArgs[0] === 'run' ? scriptsFor(id)[devArgs[1]] : undefined;
	const port = config.appPort ?? facts.port;

	return `## How it runs

There's no remote server: everything runs in this tab, in a [BrowserPod](https://browserpod.io/?utm_source=browsercode&utm_medium=referral&utm_content=template-page) (a Linux environment with Node.js compiled to WebAssembly). Opening the template:

1. Boots the pod and attaches the terminal.
2. Copies the project into \`/home/user\`.
3. Runs \`pnpm install\`.
4. Runs \`pnpm ${devArgs.join(' ')}\`${script ? ` (\`${script}\`)` : ''}.

The preview loads a [Portal](https://browserpod.io/docs/understanding-browserpod/portals?utm_source=browsercode&utm_medium=referral&utm_content=template-page) URL, which routes requests to ${facts.server}${port ? ` on port ${port}` : ''} inside the pod.${wasmParagraph(id)}`;
}
