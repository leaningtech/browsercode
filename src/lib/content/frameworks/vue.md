## Vue specifics

A Vite + Vue 3 app made of single-file components: `src/App.vue` and `src/components/HelloWorld.vue`. `src/main.js` creates the app with `createApp(App)` and mounts it on `#app`. `App.vue` only renders `HelloWorld`, which holds the whole page. `@vitejs/plugin-vue` compiles each `.vue` file and an edit hot-swaps only the component that changed, keeping its state.

Both components use `<script setup>` and the Composition API. The counter is `const count = ref(0)`: in the script you read and write it as `count.value`, while the template unwraps it, so `{{ count }}` and `count++` work directly.

Images are imported in `<script setup>` and bound with `:src`. The template turns off the plugin's rewriting of asset URLs (`transformAssetUrls` in `vite.config.js`), so a plain `src="./assets/…"` in a template is not resolved. Import the file instead.
