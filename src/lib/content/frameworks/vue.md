## Vue specifics

A Vite + Vue 3 app made of single-file components: `src/App.vue` and `src/components/HelloWorld.vue`. `@vitejs/plugin-vue` compiles each `.vue` file and an edit hot-swaps only the component that changed, keeping its state.

Images are imported in `<script setup>` and bound with `:src`. The template turns off the plugin's rewriting of asset URLs (`transformAssetUrls` in `vite.config.js`), so a plain `src="./assets/…"` in a template is not resolved. Import the file instead.
