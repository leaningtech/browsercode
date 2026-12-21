1. **Add a route.** In `server.js`, add this next to the other routes and save. `node --watch` restarts the server.

   ```js
   app.get("/api/dice", (c) => {
     const roll = 1 + Math.floor(Math.random() * 6);
     return c.json({ roll });
   });
   ```

2. **Add a button for it.** In `public/index.html`, copy the `/api/hello` button and change both paths to `/api/dice`. The page reloads itself, and the new button calls your route.
3. **Read a path parameter.** Add this route the same way:

   ```js
   app.get("/api/greet/:name", (c) =>
     c.json({ message: `Hello, ${c.req.param("name")}!` }),
   );
   ```

   Then add a button with `data-path="/api/greet/Ada"` and click it.
