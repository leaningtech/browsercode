1. **Watch it render.** Reload the preview. The `rendered` time in the status bar changes each time, because the page is rendered by Node in the pod on every request.
2. **Log from the server.** Add this to `Home` in `app/page.jsx`, under `time`, and reload the preview:

   ```js
   console.log("rendering at", time);
   ```

   The line appears in the Terminal, not the browser console: this is a Server Component.

3. **Edit the page.** Change the headline in `app/page.jsx`, save and reload the preview.
