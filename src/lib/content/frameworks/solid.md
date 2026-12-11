## Solid specifics

- **Structure:** Solid 1.9 in plain JSX. `src/index.jsx` renders `<App />` from `src/App.jsx` into `#root`.
- **Signals:** `createSignal` returns a getter and a setter. You read the value by calling it, as in `count()`, and only the parts of the page that read it update. Components run once and don't re-render.
- **Hot updates:** `vite-plugin-solid` swaps an edited component in place. The count lives in `src/counter.js`, outside any component, so it survives the swap. `src/index.jsx` is marked `@refresh reload`, so editing it reloads the page.
- **JSX:** Solid's JSX uses `class`, not `className`, and compiles to real DOM nodes instead of a virtual DOM.
