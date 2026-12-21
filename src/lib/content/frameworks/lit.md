## Lit specifics

- **Structure:** Lit 3 with no Vite plugin. `index.html` loads `src/my-element.js`, which defines the `<my-element>` custom element, and puts one on the page.
- **Reactive properties:** `count` is declared in `static get properties()`, and changing `this.count` re-renders the element. The template is an `html` tagged literal: `${…}` inserts a value and `@click` adds a listener.
- **Shadow DOM:** the element renders into its own shadow root, so the CSS in `static get styles()` applies only inside it. Page-wide styles are in `src/index.css`.
- **Updates:** there is no hot update for Lit elements, so saving `src/my-element.js` reloads the page and the count starts over.
