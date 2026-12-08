## Svelte specifics

A plain Vite + Svelte 5 app, with no SvelteKit, so there is no routing or server-side rendering. `@sveltejs/vite-plugin-svelte` compiles each `.svelte` file. When you edit `src/App.svelte` or `src/lib/Counter.svelte`, Vite swaps in the recompiled component without reloading the page.
