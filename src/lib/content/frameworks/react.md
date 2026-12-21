## React specifics

- **Structure:** React 19 in plain JSX, no TypeScript. `src/main.jsx` mounts `<App />` from `src/App.jsx`, which is the whole page.
- **Fast Refresh:** editing a component updates it in place and keeps its state. A file that also exports a non-component, such as a constant, reloads the page instead.
- **StrictMode:** in development, components render and effects run twice, so a `console.log` may print twice.
- **Styles:** `src/index.css` holds page-wide styles and `src/App.css` the component's. Both apply globally: importing CSS doesn't scope it.
