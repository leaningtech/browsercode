## Nuxt specifics

The template uses Nuxt 3 in its version 4 layout (`compatibilityVersion: 4`), so the app lives under `app/`, starting at `app/app.vue`. Before your browser hydrates the page, it is rendered on the server by Node in the pod.

Install runs `nuxt prepare` afterwards, which generates the `.nuxt/` types. Nuxt's parser, transformer and minifier come from oxc. The template adds oxc's WebAssembly bindings (`@oxc-*/binding-wasm32-wasi`) because the native ones can't run in the pod. Telemetry and the devtools are off in `nuxt.config.ts`.

Besides the app on port 3000, the dev server opens a second port for hot reloading. The preview always stays on 3000.
