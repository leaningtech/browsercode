// Light/dark theme. Module-level $state singleton (same pattern as zen.svelte.ts) so the
// Sidebar toggle and the root layout's `data-theme` attribute share it without prop threading.
// Content pages are rendered at build time too, so `localStorage` and `document` are only touched
// in the browser; app.html applies the same theme before first paint, so a prerendered page
// never flashes the wrong one.
import { browser } from '$app/environment';

export type Theme = 'dark' | 'light';
/** What an embed URL's `theme=` can ask for: a fixed theme, or `auto` for the viewer's system. */
export type ThemeSetting = Theme | 'auto';
export const THEME_SETTINGS: readonly ThemeSetting[] = ['dark', 'light', 'auto'];

const STORAGE_KEY = 'bc-theme';

/**
 * The theme an embed's host page asked for with `?theme=`, or null to use the saved one. Only
 * /embed reads it: an embed on another site gets its own partitioned storage, which nothing ever
 * writes, so the URL is the host's only say. app.html repeats this check before first paint —
 * keep the two in step.
 */
function readPinned(): ThemeSetting | null {
	if (!browser || location.pathname !== '/embed') return null;
	const asked = new URLSearchParams(location.search).get('theme');
	return THEME_SETTINGS.find((setting) => setting === asked) ?? null;
}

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

const pinned = readPinned();
// `light` rather than `dark` is the query, so a system with no preference lands on dark, the
// site's own default.
const systemLight = pinned === 'auto' ? window.matchMedia('(prefers-color-scheme: light)') : null;

function resolvePinned(setting: ThemeSetting): Theme {
	if (setting !== 'auto') return setting;
	return systemLight?.matches ? 'light' : 'dark';
}

export const themeState = $state({ current: pinned ? resolvePinned(pinned) : readStored() });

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
		systemLight?.addEventListener('change', () => show(resolvePinned('auto')));
	} else {
		// A toggle elsewhere on the site, such as the embed builder around its live preview iframe
		// or another tab, only writes storage; this document never hears about it otherwise and
		// would keep its old theme until a reload. The `storage` event fires in every other
		// same-origin document sharing this storage (never the one that wrote it), so following it
		// keeps them all in step. Not for a pinned embed, whose host chose its theme. A key of null
		// means storage was cleared, which falls back to dark like readStored() does.
		window.addEventListener('storage', (event) => {
			if (event.key !== STORAGE_KEY && event.key !== null) return;
			const next: Theme = event.newValue === 'light' ? 'light' : 'dark';
			if (next !== themeState.current) show(next);
		});
	}
}

export function toggleTheme() {
	if (browser) apply(themeState.current === 'dark' ? 'light' : 'dark');
}
