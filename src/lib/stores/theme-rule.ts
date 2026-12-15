// Which theme a page opens in. Plain TypeScript, apart from theme.svelte.ts's runes, so the rule
// can be tested against app.html's copy of it (theme-rule.test.ts): app.html has to apply the
// theme before first paint, so it repeats this rule in a small inline script of its own.

export type Theme = 'dark' | 'light';
/** What an embed URL's `theme=` can ask for: a fixed theme, or `auto` for the viewer's system. */
export type ThemeSetting = Theme | 'auto';
export const THEME_SETTINGS: readonly ThemeSetting[] = ['dark', 'light', 'auto'];

export const STORAGE_KEY = 'bc-theme';

// `light` rather than `dark` is the query, so a system with no preference lands on dark, the
// site's own default.
export const SYSTEM_LIGHT_QUERY = '(prefers-color-scheme: light)';

/**
 * The theme an embed's host page asked for with `?theme=`, or null to use the saved one. Only
 * /embed reads it: an embed on another site gets its own partitioned storage, which nothing ever
 * writes, so the URL is the host's only say.
 */
export function pinnedSetting(pathname: string, search: string): ThemeSetting | null {
	if (pathname !== '/embed') return null;
	const asked = new URLSearchParams(search).get('theme');
	return THEME_SETTINGS.find((setting) => setting === asked) ?? null;
}

export function resolveSetting(setting: ThemeSetting, systemLight: () => boolean): Theme {
	if (setting !== 'auto') return setting;
	return systemLight() ? 'light' : 'dark';
}

/** A stored value, or a cleared or missing one, as a theme: anything but `light` is dark. */
export function storedTheme(value: string | null): Theme {
	return value === 'light' ? 'light' : 'dark';
}

/** What a page needs to know to pick its theme. The getters run only when the rule needs them. */
export type ThemeInputs = {
	pathname: string;
	search: string;
	/** The stored theme, or null when there is none or storage can't be read. */
	stored: () => string | null;
	/** Whether the system prefers light, which only `?theme=auto` asks. */
	systemLight: () => boolean;
};

/** The theme a page opens in: an embed's `?theme=` first, then the stored theme, then dark. */
export function initialTheme({ pathname, search, stored, systemLight }: ThemeInputs): Theme {
	const pinned = pinnedSetting(pathname, search);
	return pinned ? resolveSetting(pinned, systemLight) : storedTheme(stored());
}
