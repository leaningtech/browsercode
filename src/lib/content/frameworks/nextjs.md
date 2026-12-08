## Next.js specifics

The template uses Next.js 13.5 with the App Router: `app/layout.jsx` wraps every page, and `app/page.jsx` is the route at `/`. The page exports `dynamic = "force-dynamic"`, so it renders on the server for every request. The time and Node version it shows come from the pod.

Next compiles with SWC, which normally ships as a native binary. The template also installs `@next/swc-wasm-nodejs`, the WebAssembly build that Next falls back to when the native one can't load. The WebAssembly build is slower, and Next compiles each route the first time it is requested. This means the first load takes a while.
