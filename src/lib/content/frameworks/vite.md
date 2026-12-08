## Vite specifics

Plain JavaScript with no framework. `index.html` loads `src/main.js`, which renders the page and imports `src/counter.js`. Vite serves those files as native ES modules and only transforms what the browser requests, so the dev server starts without bundling anything.

Edits to `src/style.css` are swapped in without reloading the page. Everything else reloads the whole page. `src/main.js` doesn't handle hot updates itself, so a JavaScript edit triggers a reload and so does any change to `index.html`.
