## TanStack Router specifics

- **File-based routes:** each file in `src/routes` is a route. `index.jsx` is `/`, `about.jsx` is `/about`, and `__root.jsx` is the layout around them, with the nav and an `<Outlet />` where the matching route renders.
- **Generated route tree:** `@tanstack/router-plugin` builds `src/routeTree.gen.js` from those files and updates it as you add or rename routes. Don't edit it by hand.
- **Code splitting:** `autoCodeSplitting` in `vite.config.js` loads each route's component only when you visit it.
- **Client side only:** links change the page without reloading it.
