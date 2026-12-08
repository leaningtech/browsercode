1. **Edit the page.** Change the `<h1>` text in `src/App.svelte` and save. The preview updates without a reload.
2. **Derive some state.** In `src/lib/Counter.svelte`, add `let doubled = $derived(count * 2)` under `count`, and show it in the button: `Count is {count}, doubled is {doubled}`.
3. **Add a package.** In the Terminal, run `pnpm add canvas-confetti`. Then import it in `src/lib/Counter.svelte` with `import confetti from 'canvas-confetti'` and call `confetti()` in the button's `onclick`.
