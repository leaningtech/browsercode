1. **Change the heading.** The "Get started" heading isn't in `src/my-element.js`. It's passed into the element from `index.html`:

   ```html
   <my-element>
     <h1>Get started</h1>
   </my-element>
   ```

   Change the text and save. The page reloads with your heading, which the element shows where its template has `<slot></slot>`.

2. **Derive a value.** In `src/my-element.js`, add this getter to the class:

   ```js
   get doubled() {
     return this.count * 2;
   }
   ```

   Then change the button's text to:

   ```js
   Count is ${this.count}, doubled is ${this.doubled}
   ```

3. **Add a package.** In the Terminal, run:

   ```sh
   pnpm add canvas-confetti
   ```

   Then add this import to the top of `src/my-element.js`:

   ```js
   import confetti from "canvas-confetti";
   ```

   And change `_onClick` so it also fires confetti:

   ```js
   _onClick() {
     this.count++;
     confetti();
   }
   ```
