1. **Edit the page.** Change the `<h1>` text in `src/App.svelte` and save. The preview updates without a reload.
2. **Derive some state.** In `src/lib/Counter.svelte`, add this under `count`:

   ```svelte
   let doubled = $derived(count * 2)
   ```

   Then change the button's text to:

   ```svelte
   Count is {count}, doubled is {doubled}
   ```

3. **Add a package.** In the Terminal, run:

   ```sh
   pnpm add canvas-confetti
   ```

   Then add this import to `src/lib/Counter.svelte`, and call `confetti()` in the button's `onclick`:

   ```svelte
   import confetti from 'canvas-confetti'
   ```
