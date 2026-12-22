import type { FrameworkId } from '$lib/config/frameworks';

/** One line under each template page's title, saying what the framework is. */
const taglines: Partial<Record<FrameworkId, string>> = {
	vite: 'A fast dev server and build tool, here with plain JavaScript and no framework.',
	svelte: 'A compiler that turns components into small, fast JavaScript, served by Vite.',
	react: 'The component library for building interfaces, compiled and served by Vite.',
	vue: 'A progressive framework built on single-file components, served by Vite.',
	solid: 'A reactive UI library with fine-grained signals and no virtual DOM, served by Vite.',
	lit: 'A small library for building fast, standard web components, served by Vite.',
	'tanstack-router':
		'A client-side router for React, with routes defined by files, served by Vite.',
	nextjs: 'React framework, with server rendering and file-based routing.',
	nuxt: 'Vue framework, with server rendering, file-based routing and API routes.',
	express: 'A minimal web server framework for Node.js.',
	hono: 'A small, fast web framework built on Web Standards, running here on Node.js.'
};

export function taglineFor(id: FrameworkId): string | null {
	return taglines[id] ?? null;
}
