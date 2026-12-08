## React specifics

A Vite + React 19 app written in plain JSX, without TypeScript. `index.html` loads `src/main.jsx`, which mounts `<App />` into `#root` with `createRoot`. The whole page is one component, `src/App.jsx`, and its counter is a `useState` hook.

`@vitejs/plugin-react` compiles the JSX and adds Fast Refresh: when you edit `src/App.jsx`, the component updates in place and keeps its state, meaning the counter doesn't reset. Fast Refresh only handles files whose exports are all components. If a file also exports something else, such as a constant, an edit to it reloads the page instead.

`src/main.jsx` wraps the app in `<StrictMode>`. In development, React then renders each component twice and runs effects twice, to surface side effects that would break later. Don't be surprised if a `console.log` in a component prints twice.

Styles are plain CSS imports. `src/index.css` holds the page-wide variables and base styles, and `src/App.css` the component's own. Both apply globally, since importing CSS doesn't scope it to the component.
