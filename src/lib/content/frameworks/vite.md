## Vite specifics

- **Structure:** plain JavaScript, no framework. `index.html` loads `src/main.js`, which imports `src/counter.js`.
- **No bundling in development:** Vite serves native ES modules and transforms each file only when the browser requests it.
- **Updates:** CSS edits are swapped in place. JavaScript and `index.html` edits reload the page.
