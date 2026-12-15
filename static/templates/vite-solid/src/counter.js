import { createSignal } from "solid-js";

// The count lives in its own module, outside any component. Saving App.jsx
// hot-swaps the component, but this module isn't re-run, so the count survives.
export const [count, setCount] = createSignal(0);
