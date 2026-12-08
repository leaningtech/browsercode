1. **Watch it render.** Reload the preview. The `rendered` time in the status bar changes each time, because the page is rendered by Node in the pod on every request.
2. **Log from the server.** Add `console.log("rendering at", time)` to `Home` in `app/page.jsx` and reload the preview. The line appears in the Terminal, not the browser console: this is a Server Component.
3. **Edit the page.** Change the headline in `app/page.jsx`, save and reload the preview.
