1. **Change the counter.** In `src/counter.js`, change `counter + 1` to `counter + 10` and save. The preview picks up the change and the button counts in tens.
2. **Restyle it.** Change a colour in `src/style.css`. Vite swaps the stylesheet in place, without reloading the page.
3. **Add a package.** In the Terminal, run:

   ```sh
   pnpm add canvas-confetti
   ```

   Then add this import to the top of `src/counter.js`:

   ```js
   import confetti from 'canvas-confetti'
   ```

   And change the click listener so it also fires confetti:

   ```js
   element.addEventListener('click', () => {
     setCounter(counter + 1)
     confetti()
   })
   ```
