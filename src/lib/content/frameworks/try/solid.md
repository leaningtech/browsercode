1. **Keep your state.** Click the counter a few times, then change the `<h1>` text in `src/App.jsx` and save. The component is swapped in place and the count stays.
2. **Derive a value.** In `src/App.jsx`, add this above `function App()`:

   ```jsx
   const doubled = () => count() * 2;
   ```

   Then change the button's text to:

   ```jsx
   Count is {count()}, doubled is {doubled()}
   ```

3. **Add a package.** In the Terminal, run:

   ```sh
   pnpm add canvas-confetti
   ```

   Then add this import to the top of `src/App.jsx`:

   ```jsx
   import confetti from "canvas-confetti";
   ```

   And change the button's `onClick` so it also fires confetti:

   ```jsx
   onClick={() => {
     setCount((count) => count + 1);
     confetti();
   }}
   ```
