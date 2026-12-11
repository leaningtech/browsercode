## Hono specifics

- **No build step:** `server.js` creates a Hono app that serves `public/` and three routes: `GET /api/hello`, `GET /api/time` and `POST /api/echo`.
- **Runs on Node:** Hono is written against the Web Standard `Request` and `Response`. `@hono/node-server` connects it to Node's HTTP server on port 4000.
- **Server edits:** `node --watch` restarts the server when you save `server.js`.
- **Page edits:** the page polls `/__version` and reloads when anything in `public/` changes. Every response is sent with `Cache-Control: no-store`, so you always get your latest edit.
