## Svelte specifics

A plain Vite + Svelte 5 app, with no SvelteKit, so there is no routing or server-side rendering. `src/main.js` mounts `src/App.svelte` into `#app` with `mount`, and `App.svelte` renders the page around `src/lib/Counter.svelte`.

`@sveltejs/vite-plugin-svelte` compiles each `.svelte` file. When you edit `src/App.svelte` or `src/lib/Counter.svelte`, Vite swaps in the recompiled component without reloading the page.

The counter uses runes, Svelte 5's reactivity: `let count = $state(0)` declares state, and the markup updates whenever it changes. `$derived` computes values from state and `$effect` runs code when state changes.

A `<style>` block in a component is scoped to that component. Page-wide styles live in `src/app.css`, which `src/main.js` imports. `svelte.config.js` adds `vitePreprocess`, so you can write `<script lang="ts">` in a component without any further setup.
