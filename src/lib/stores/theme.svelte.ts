// Light/dark theme. Module-level $state singleton (same pattern as zen.svelte.ts) so the
// Sidebar toggle and the root layout's `data-theme` attribute share it without prop threading.
// Content pages are rendered at build time too, so `localStorage` and `document` are only touched
// in the browser; app.html applies the stored theme before first paint, so a prerendered page
// never flashes the wrong one.
import { browser } from '$app/environment';

export type Theme = 'dark' | 'light';

const STORAGE_KEY = 'bc-theme';

/** Falls back to dark when storage is blocked (privacy modes, sandboxed /embed iframes) — this
 *  runs at module-import time, so an uncaught throw here would take down every importer. */
function readStored(): Theme {
	if (!browser) return 'dark';
	try {
		const stored = localStorage.getItem(STORAGE_KEY);
		return stored === 'light' ? 'light' : 'dark';
	} catch (error) {
		console.warn('Could not read the stored theme:', error);
		return 'dark';
	}
}

export const themeState = $state({ current: readStored() });

/** Persisting is best-effort — same storage-blocked cases as readStored() above. */
function apply(theme: Theme) {
	document.documentElement.dataset.theme = theme;
	try {
		localStorage.setItem(STORAGE_KEY, theme);
	} catch (error) {
		console.warn('Could not persist the theme:', error);
	}
}

if (browser) apply(themeState.current);

export function toggleTheme() {
	themeState.current = themeState.current === 'dark' ? 'light' : 'dark';
	if (browser) apply(themeState.current);
}
