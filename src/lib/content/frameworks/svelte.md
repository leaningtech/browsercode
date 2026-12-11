## Svelte specifics

- **Structure:** Svelte 5 without SvelteKit, so no routing or server rendering. `src/main.js` mounts `src/App.svelte`, which renders `src/lib/Counter.svelte`.
- **Hot updates:** an edited component is swapped in without reloading the page.
- **Runes:** `$state` declares state, `$derived` computes values from it, and `$effect` runs code when it changes.
- **Styles:** a component's `<style>` block is scoped to it. Page-wide styles are in `src/app.css`.
- **TypeScript:** `<script lang="ts">` works without setup, through `vitePreprocess`.
