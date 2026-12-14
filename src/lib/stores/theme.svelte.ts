// Light/dark theme. Module-level $state singleton (same pattern as zen.svelte.ts) so the
// Sidebar toggle and the root layout's `data-theme` attribute share it without prop threading.
// Content pages are rendered at build time too, so `localStorage` and `document` are only touched
// in the browser; app.html applies the same theme before first paint, so a prerendered page
// never flashes the wrong one. The rule for which theme a page opens in lives in theme-rule.ts,
// where a test checks app.html's copy of it.
import { browser } from '$app/environment';
import {
	initialTheme,
	pinnedSetting,
	resolveSetting,
	storedTheme,
	STORAGE_KEY,
	SYSTEM_LIGHT_QUERY,
	type Theme
} from './theme-rule';

export { THEME_SETTINGS, type Theme, type ThemeSetting } from './theme-rule';

/** Null when storage is blocked (privacy modes, sandboxed /embed iframes) — this runs at
 *  module-import time, so an uncaught throw here would take down every importer. */
function readStored(): string | null {
	try {
		return localStorage.getItem(STORAGE_KEY);
	} catch (error) {
		console.warn('Could not read the stored theme:', error);
		return null;
	}
}

const pinned = browser ? pinnedSetting(location.pathname, location.search) : null;
const systemLight = pinned === 'auto' ? window.matchMedia(SYSTEM_LIGHT_QUERY) : null;
const prefersLight = () => systemLight?.matches ?? false;

export const themeState = $state<{ current: Theme }>({
	current: browser
		? initialTheme({
				pathname: location.pathname,
				search: location.search,
				stored: readStored,
				systemLight: prefersLight
			})
		: 'dark'
});

function show(theme: Theme) {
	themeState.current = theme;
	document.documentElement.dataset.theme = theme;
}

/** Persisting is best-effort — same storage-blocked cases as readStored() above. */
function apply(theme: Theme) {
	show(theme);
	// A theme the URL pinned is the host page's choice for this embed, not the viewer's
	// preference, so it never overwrites what they picked on the site.
	if (pinned) return;
	try {
		localStorage.setItem(STORAGE_KEY, theme);
	} catch (error) {
		console.warn('Could not persist the theme:', error);
	}
}

if (browser) {
	apply(themeState.current);

	if (pinned) {
		// `auto` keeps following the system, so the embed turns with a host page that does too.
		systemLight?.addEventListener('change', () => show(resolveSetting('auto', prefersLight)));
	} else {
		// A toggle elsewhere on the site, such as the embed builder around its live preview iframe
		// or another tab, only writes storage; this document never hears about it otherwise and
		// would keep its old theme until a reload. The `storage` event fires in every other
		// same-origin document sharing this storage (never the one that wrote it), so following it
		// keeps them all in step. Not for a pinned embed, whose host chose its theme. A key of null
		// means storage was cleared, which falls back to dark like a missing value does.
		window.addEventListener('storage', (event) => {
			if (event.key !== STORAGE_KEY && event.key !== null) return;
			const next = storedTheme(event.newValue);
			if (next !== themeState.current) show(next);
		});
	}
}

export function toggleTheme() {
	if (browser) apply(themeState.current === 'dark' ? 'light' : 'dark');
}
