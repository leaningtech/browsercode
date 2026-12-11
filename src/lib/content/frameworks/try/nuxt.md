1. **Edit the page.** Change the `<h1>` text in `app/app.vue` and save. The preview updates in place.
2. **Add an API route.** Create `server/api/hello.ts` containing:

   ```ts
   export default defineEventHandler(() => ({
     message: 'Hello from the pod'
   }))
   ```

   Nuxt picks it up without a restart.

3. **Call it from the page.** Add this to the top of `app/app.vue`:

   ```vue
   <script setup>
   const { data } = await useFetch('/api/hello')
   </script>
   ```

   Then put `{{ data?.message }}` in the template. The fetch runs on the server during rendering, and the page arrives with the message already in it.
