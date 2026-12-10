## Express specifics

- **No build step:** `server.js` (Express 4) serves `public/` and three routes: `GET /api/hello`, `GET /api/time` and `POST /api/echo`.
- **Server edits:** `node --watch` restarts the server when you save `server.js`.
- **Page edits:** the page polls `/__version` and reloads when anything in `public/` changes. Files are sent with `Cache-Control: no-store`, so you always get your latest edit.
