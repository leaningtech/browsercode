## Vue specifics

- **Structure:** Vue 3 single-file components. `src/main.js` mounts `src/App.vue`, which renders `src/components/HelloWorld.vue`, the whole page.
- **Hot updates:** an edit swaps only the changed component and keeps its state.
- **State:** `<script setup>` with `const count = ref(0)`. Use `count.value` in the script. The template unwraps it, so `{{ count }}` works directly.
- **Images:** import them and bind with `:src`. Asset URL rewriting is off (`transformAssetUrls` in `vite.config.js`), so `src="./assets/…"` won't resolve.
