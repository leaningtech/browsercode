1. **Edit the page.** The page lives in `src/components/HelloWorld.vue`. Change the `<h1>` text and save. The preview updates without a reload.
2. **Add a computed value.** Import `computed` alongside `ref`, add `const doubled = computed(() => count.value * 2)`, and show it in the button: `Count is {{ count }}, doubled is {{ doubled }}`.
3. **Add a package.** In the Terminal, run `pnpm add canvas-confetti`. Then import it with `import confetti from 'canvas-confetti'` and call it on click: `@click="count++; confetti()"`.
