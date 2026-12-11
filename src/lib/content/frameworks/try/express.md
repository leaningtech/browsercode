1. **Add a route.** In `server.js`, add this next to the other routes and save. `node --watch` restarts the server.

   ```js
   app.get("/api/dice", (req, res) => {
     const roll = 1 + Math.floor(Math.random() * 6);
     res.json({ roll });
   });
   ```

2. **Add a button for it.** In `public/index.html`, copy the `/api/hello` button and change both paths to `/api/dice`. The page reloads itself, and the new button calls your route.
3. **Send your own data.** Change the `data-body` of the `POST /api/echo` button and click it. The response shows what the server received.
