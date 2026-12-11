// app.html picks the theme before first paint with its own inline copy of the rule in
// theme-rule.ts, which the app uses once it loads. If the two disagree, a page flashes one theme
// and then switches, or an embed ignores its host's `?theme=` until the app takes over. This runs
// app.html's script against the shared rule for every combination of inputs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';
import { initialTheme, STORAGE_KEY, type Theme } from './theme-rule.ts';

/** Stands for storage that throws on read, as it does in privacy modes and sandboxed iframes. */
const BLOCKED = Symbol('blocked storage');
type Stored = string | null | typeof BLOCKED;

type Case = { pathname: string; search: string; stored: Stored; systemLight: boolean };

const PATHNAMES = ['/embed', '/embed/', '/ide', '/'];
const SEARCHES = [
	'',
	'?theme=dark',
	'?theme=light',
	'?theme=auto',
	'?theme=',
	'?theme=blue',
	'?theme=LIGHT',
	'?lang=java&theme=light',
	'?theme=light&theme=dark'
];
const STORED: Stored[] = ['light', 'dark', null, '', 'blue', BLOCKED];
const SYSTEM_LIGHT = [true, false];

const cases: Case[] = PATHNAMES.flatMap((pathname) =>
	SEARCHES.flatMap((search) =>
		STORED.flatMap((stored) =>
			SYSTEM_LIGHT.map((systemLight) => ({ pathname, search, stored, systemLight }))
		)
	)
);

/** The first `<script>` in app.html with no attributes: the pre-paint theme check. */
function themeScript(): string {
	const html = readFileSync(new URL('../../app.html', import.meta.url), 'utf8');
	const withoutComments = html.replace(/<!--[\s\S]*?-->/g, '');
	const script = withoutComments.match(/<script>([\s\S]*?)<\/script>/)?.[1];
	assert.ok(script, 'app.html has no inline <script> for the theme');
	return script;
}

/** Runs app.html's script with fake browser globals and reads the theme it leaves on <html>. */
function appHtmlTheme(script: string, { pathname, search, stored, systemLight }: Case): Theme {
	const dataset: Record<string, string> = {};
	const sandbox = {
		location: { pathname, search },
		URLSearchParams,
		matchMedia: (query: string) => ({
			matches: query.includes('light') ? systemLight : query.includes('dark') && !systemLight
		}),
		localStorage: {
			getItem(key: string) {
				if (stored === BLOCKED) throw new Error('storage is blocked');
				return key === STORAGE_KEY ? stored : null;
			}
		},
		document: { documentElement: { dataset } }
	};
	vm.runInNewContext(script, sandbox);
	// Dark is the default with no attribute, so only `light` is ever written.
	return dataset.theme === 'light' ? 'light' : 'dark';
}

/** The shared rule, read the way theme.svelte.ts reads it: blocked storage counts as empty. */
function ruleTheme({ pathname, search, stored, systemLight }: Case): Theme {
	return initialTheme({
		pathname,
		search,
		stored: () => (stored === BLOCKED ? null : stored),
		systemLight: () => systemLight
	});
}

const describe = ({ pathname, search, stored, systemLight }: Case) =>
	`${pathname}${search}, stored ${stored === BLOCKED ? 'blocked' : JSON.stringify(stored)}, ` +
	`system ${systemLight ? 'light' : 'dark'}`;

test("app.html's pre-paint script picks the same theme as theme-rule.ts", () => {
	const script = themeScript();
	for (const page of cases) {
		assert.equal(appHtmlTheme(script, page), ruleTheme(page), describe(page));
	}
});

test('the rule itself', () => {
	const page = (pathname: string, search: string, stored: string | null, systemLight = false) =>
		initialTheme({ pathname, search, stored: () => stored, systemLight: () => systemLight });

	assert.equal(page('/ide', '', null), 'dark', 'dark by default');
	assert.equal(page('/ide', '', 'light'), 'light', 'the stored theme');
	assert.equal(page('/ide', '?theme=light', null), 'dark', '?theme= only counts on /embed');
	assert.equal(page('/embed', '?theme=dark', 'light'), 'dark', "an embed's ?theme= beats storage");
	assert.equal(page('/embed', '?theme=auto', 'dark', true), 'light', 'auto follows the system');
	assert.equal(page('/embed', '?theme=blue', 'light'), 'light', 'an unknown ?theme= is ignored');
});
