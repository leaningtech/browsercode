import type { FrameworkId } from '$lib/config/frameworks';
import browserpodLogo from '$lib/assets/browserpod.svg';

export type StackItem = {
	name: string;
	/** What it does in this template, in a few words. */
	role: string;
	/** An Iconify name, or `image` for a logo Iconify doesn't have. */
	icon: { name: string } | { image: string };
	/** Documentation for the version the template actually installs. */
	docs: string;
	/** The npm package, whose locked version the page shows beside the name. */
	pkg?: string;
};

const vite: StackItem = {
	name: 'Vite',
	pkg: 'vite',
	role: 'Dev server and bundler',
	icon: { name: 'simple-icons:vite' },
	docs: 'https://vite.dev/guide/'
};

const vue: StackItem = {
	name: 'Vue',
	pkg: 'vue',
	role: 'UI framework',
	icon: { name: 'simple-icons:vuedotjs' },
	docs: 'https://vuejs.org/guide/introduction.html'
};

const react: StackItem = {
	name: 'React',
	pkg: 'react',
	role: 'UI library',
	icon: { name: 'simple-icons:react' },
	docs: 'https://react.dev/learn'
};

const pluginReact: StackItem = {
	name: '@vitejs/plugin-react',
	pkg: '@vitejs/plugin-react',
	role: 'JSX and Fast Refresh for Vite',
	icon: { name: 'mingcute:plugin-2-line' },
	docs: 'https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react'
};

/** What runs every pod template, so it leads every template's list. */
const browserpod: StackItem = {
	name: 'BrowserPod',
	role: 'Runs Node.js in your browser',
	icon: { image: browserpodLogo },
	docs: 'https://browserpod.io/docs/overview?utm_source=browsercode&utm_medium=referral&utm_content=template-page'
};

/** The tooling every pod template uses, listed after the template's own stack. */
const runtime: StackItem[] = [
	{
		name: 'Node.js',
		role: 'JavaScript runtime',
		icon: { name: 'simple-icons:nodedotjs' },
		docs: 'https://nodejs.org/docs/latest/api/'
	},
	{
		name: 'pnpm',
		role: 'Package manager',
		icon: { name: 'simple-icons:pnpm' },
		docs: 'https://pnpm.io/motivation'
	}
];

/** The technologies each template's `package.json` pulls in, keyed by template id. */
const templateStacks: Partial<Record<FrameworkId, StackItem[]>> = {
	vite: [vite],
	svelte: [
		{
			name: 'Svelte',
			pkg: 'svelte',
			role: 'UI framework',
			icon: { name: 'simple-icons:svelte' },
			docs: 'https://svelte.dev/docs/svelte/overview'
		},
		vite,
		{
			name: 'vite-plugin-svelte',
			pkg: '@sveltejs/vite-plugin-svelte',
			role: 'Compiles .svelte files for Vite',
			icon: { name: 'mingcute:plugin-2-line' },
			docs: 'https://github.com/sveltejs/vite-plugin-svelte'
		}
	],
	react: [react, vite, pluginReact],
	vue: [
		vue,
		vite,
		{
			name: '@vitejs/plugin-vue',
			pkg: '@vitejs/plugin-vue',
			role: 'Compiles .vue files for Vite',
			icon: { name: 'mingcute:plugin-2-line' },
			docs: 'https://github.com/vitejs/vite-plugin-vue/tree/main/packages/plugin-vue'
		}
	],
	solid: [
		{
			name: 'Solid',
			pkg: 'solid-js',
			role: 'Reactive UI library',
			icon: { name: 'simple-icons:solid' },
			docs: 'https://docs.solidjs.com/'
		},
		vite,
		{
			name: 'vite-plugin-solid',
			pkg: 'vite-plugin-solid',
			role: 'Compiles Solid JSX for Vite',
			icon: { name: 'mingcute:plugin-2-line' },
			docs: 'https://github.com/solidjs/vite-plugin-solid'
		}
	],
	lit: [
		{
			name: 'Lit',
			pkg: 'lit',
			role: 'Web components library',
			icon: { name: 'simple-icons:lit' },
			docs: 'https://lit.dev/docs/'
		},
		vite
	],
	'tanstack-router': [
		{
			name: 'TanStack Router',
			pkg: '@tanstack/react-router',
			role: 'Client-side router',
			icon: { name: 'simple-icons:tanstack' },
			docs: 'https://tanstack.com/router/latest/docs/framework/react/overview'
		},
		react,
		vite,
		{
			name: '@tanstack/router-plugin',
			pkg: '@tanstack/router-plugin',
			role: 'Generates the route tree for Vite',
			icon: { name: 'mingcute:plugin-2-line' },
			docs: 'https://tanstack.com/router/latest/docs/framework/react/routing/file-based-routing'
		},
		pluginReact
	],
	nextjs: [
		{
			name: 'Next.js',
			pkg: 'next',
			role: 'React framework',
			icon: { name: 'simple-icons:nextdotjs' },
			docs: 'https://nextjs.org/docs/13'
		},
		{
			name: 'React',
			pkg: 'react',
			role: 'UI library',
			icon: { name: 'simple-icons:react' },
			docs: 'https://18.react.dev/learn'
		}
	],
	nuxt: [
		{
			name: 'Nuxt',
			pkg: 'nuxt',
			role: 'Vue framework',
			icon: { name: 'simple-icons:nuxtdotjs' },
			docs: 'https://nuxt.com/docs/3.x/getting-started/introduction'
		},
		vue,
		vite
	],
	express: [
		{
			name: 'Express',
			pkg: 'express',
			role: 'Web server framework',
			icon: { name: 'simple-icons:express' },
			docs: 'https://expressjs.com/en/4x/api.html'
		}
	],
	hono: [
		{
			name: 'Hono',
			pkg: 'hono',
			role: 'Web framework',
			icon: { name: 'simple-icons:hono' },
			docs: 'https://hono.dev/docs/'
		},
		{
			name: '@hono/node-server',
			pkg: '@hono/node-server',
			role: 'Runs Hono on Node.js',
			icon: { name: 'mingcute:plugin-2-line' },
			docs: 'https://hono.dev/docs/getting-started/nodejs'
		}
	]
};

export function stackFor(id: FrameworkId): StackItem[] {
	const own = templateStacks[id];
	return own ? [browserpod, ...own, ...runtime] : [];
}
