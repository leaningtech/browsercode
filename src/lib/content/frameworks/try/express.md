1. **Add a route.** In `server.js`, add `app.get("/api/dice", (req, res) => res.json({ roll: 1 + Math.floor(Math.random() * 6) }));` next to the other routes and save. `node --watch` restarts the server.
2. **Add a button for it.** In `public/index.html`, copy the `/api/hello` button and change both paths to `/api/dice`. The page reloads itself, and the new button calls your route.
3. **Send your own data.** Change the `data-body` of the `POST /api/echo` button and click it. The response shows what the server received.
