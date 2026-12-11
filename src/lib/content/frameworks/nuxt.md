## Nuxt specifics

- **Layout:** Nuxt 3 with the version 4 folder layout (`compatibilityVersion: 4`), so the app starts at `app/app.vue`.
- **Server rendering:** pages render on Node in the pod before your browser hydrates them.
- **WebAssembly:** oxc's native bindings can't run in the pod, so the template uses `@oxc-*/binding-wasm32-wasi`.
- **Setup:** install also runs `nuxt prepare` to generate the `.nuxt/` types. Telemetry and devtools are off in `nuxt.config.ts`.
- **Ports:** the app is on port 3000. The dev server opens a second port for hot reloading, but the preview stays on 3000.
