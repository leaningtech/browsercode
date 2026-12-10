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
	react: [
		{
			name: 'React',
			pkg: 'react',
			role: 'UI library',
			icon: { name: 'simple-icons:react' },
			docs: 'https://react.dev/learn'
		},
		vite,
		{
			name: '@vitejs/plugin-react',
			pkg: '@vitejs/plugin-react',
			role: 'JSX and Fast Refresh for Vite',
			icon: { name: 'mingcute:plugin-2-line' },
			docs: 'https://github.com/vitejs/vite-plugin-react/tree/main/packages/plugin-react'
		}
	],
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
	]
};

export function stackFor(id: FrameworkId): StackItem[] {
	const own = templateStacks[id];
	return own ? [browserpod, ...own, ...runtime] : [];
}
