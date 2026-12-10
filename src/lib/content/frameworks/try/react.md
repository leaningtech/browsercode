1. **Keep your state.** Click the counter a few times, then change the `<h1>` text in `src/App.jsx` and save. Fast Refresh swaps the component without resetting the count.
2. **Change the behaviour.** Make the button count in tens by changing its `setCount` call to:

   ```jsx
   setCount((count) => count + 10)
   ```

3. **Add a package.** In the Terminal, run:

   ```sh
   pnpm add canvas-confetti
   ```

   Then add this import to `src/App.jsx`, and call `confetti()` in the button's `onClick`:

   ```jsx
   import confetti from "canvas-confetti";
   ```
