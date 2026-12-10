1. **Edit the page.** The page lives in `src/components/HelloWorld.vue`. Change the `<h1>` text and save. The preview updates without a reload.
2. **Add a computed value.** Import `computed` alongside `ref`, then add:

   ```js
   const doubled = computed(() => count.value * 2)
   ```

   Then change the button's text to:

   ```vue
   Count is {{ count }}, doubled is {{ doubled }}
   ```

3. **Add a package.** In the Terminal, run:

   ```sh
   pnpm add canvas-confetti
   ```

   Then add this import to the `<script setup>` block:

   ```js
   import confetti from 'canvas-confetti'
   ```

   And call it on click:

   ```vue
   @click="count++; confetti()"
   ```
