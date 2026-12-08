## Express specifics

No build step and no bundler. `server.js` is an Express 4 server that serves the files in `public/` and three JSON routes: `GET /api/hello`, `GET /api/time` and `POST /api/echo`. The page in `public/` calls those routes and shows each response.

The two halves reload differently:

- **`server.js`**: `node --watch` restarts the server whenever you save it.
- **`public/`**: the page polls `/__version`, a fingerprint of the folder's file sizes and modification times and reloads itself when it changes. Static files are sent with `Cache-Control: no-store`, so the reload always gets your latest edit.
