## Next.js specifics

- **Routing:** Next.js 13.5 with the App Router. `app/layout.jsx` wraps every page, and `app/page.jsx` is the route at `/`.
- **Server rendering:** the page exports `dynamic = "force-dynamic"`, so it renders on every request. The time and Node version it shows come from the pod.
- **Slow first load:** SWC runs as WebAssembly (`@next/swc-wasm-nodejs`), which is slower than the native build, and each route compiles the first time it's requested.
