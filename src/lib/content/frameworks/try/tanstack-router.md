1. **Change the page.** Click **About** in the nav. The URL changes to `/about` without a reload: TanStack Router swaps the route into `<Outlet />`.
2. **Add a route.** Create `src/routes/contact.jsx` containing:

   ```jsx
   import { createFileRoute } from "@tanstack/react-router";

   export const Route = createFileRoute("/contact")({
     component: () => <h1>Contact</h1>,
   });
   ```

   The plugin adds it to `src/routeTree.gen.js` for you.

3. **Link to it.** In `src/routes/__root.jsx`, add this next to the other links:

   ```jsx
   <Link to="/contact">Contact</Link>
   ```

   Click **Contact** in the nav. You've added a page to the app with one file and one link: no route config to edit and the page appears without a reload.
