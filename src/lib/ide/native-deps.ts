/**
 * Per-framework patches applied to a cloned GitHub repo's package.json before install, and the
 * install flags it needs. What a repo installed with pnpm needs written outside package.json
 * lives in `pnpm-workspace.ts`.
 */
import type { ProjectCommand } from './project-source';

type Manifest = {
	dependencies?: Record<string, string>;
	devDependencies?: Record<string, string>;
	[key: string]: unknown;
};

/** The package managers the pod can install a cloned repo with. */
export type PackageManager = 'npm' | 'pnpm';

/** What the repo declares, package name to version spec, dependencies and devDependencies. */
type DeclaredDeps = Map<string, string>;

/** Reads the repo's own value for an entry, never an earlier patch's, so rule order cannot matter. */
type CurrentValue = (section: string, name: string) => string | undefined;

type SectionPatch = {
	/** Top-level manifest key holding a name to value map. */
	section: string;
	/** `force` wins over the repo's value; `fill` only writes where the repo has none. */
	mode: 'force' | 'fill';
	entries: Record<string, string>;
};

type FrameworkRule = {
	applies: (deps: DeclaredDeps, packageManager: PackageManager) => boolean;
	patches?: (deps: DeclaredDeps, current: CurrentValue) => SectionPatch[];
	/** Install flags, keyed by package manager; a manager with no entry here needs none. */
	installFlags?: Partial<Record<PackageManager, string[]>>;
	/**
	 * Files written to the pod's home directory before install, by name, ahead of any content the
	 * file already has, so only formats where a later line wins fit. A tool's global config there
	 * reaches install, the dev server and commands the user runs by hand alike.
	 */
	homeFiles?: Record<string, string>;
	/** The port the dev server serves the app on, when the framework opens others beside it. */
	appPort?: number;
};

/** Ours wins: for where the repo's own value is the thing that breaks the pod. */
function force(section: string, entries: Record<string, string>): SectionPatch {
	return { section, mode: 'force', entries };
}

/** Theirs wins: for where we only supply something the repo left out. */
function fill(section: string, entries: Record<string, string>): SectionPatch {
	return { section, mode: 'fill', entries };
}

/** Dependency sections share one namespace, so a `fill` into one checks the others too. */
const DEP_SECTIONS = new Set([
	'dependencies',
	'devDependencies',
	'optionalDependencies',
	'peerDependencies'
]);

/** Rewrites each of `entries` in whichever dependency section the repo declares it. */
function forceWhereDeclared(
	current: CurrentValue,
	entries: Record<string, string>
): SectionPatch[] {
	const patches: SectionPatch[] = [];
	for (const section of DEP_SECTIONS) {
		const direct: Record<string, string> = {};
		for (const [name, value] of Object.entries(entries)) {
			if (current(section, name) !== undefined) direct[name] = value;
		}
		if (Object.keys(direct).length > 0) patches.push(force(section, direct));
	}
	return patches;
}

/** Native binaries the pod cannot execute. */
export const WASM_BUNDLERS = {
	esbuild: 'npm:esbuild-wasm@*',
	rollup: 'npm:@rollup/wasm-node@*',
	lightningcss: 'npm:lightningcss-wasm@*'
};

/**
 * The wasm build of rolldown's native binding, which has to match whichever rolldown the repo
 * resolves. `*` gives 1.2.x today and every Vite 8.2+ resolves rolldown 1.2.x, so they agree. They
 * stop agreeing the day rolldown 1.3 ships, because those Vite versions stay on 1.2 — check this
 * first if a Vite repo starts failing to resolve the binding. A pin goes stale the same way, in
 * the other direction, which is what `*` replaced.
 */
const ROLLDOWN_WASM = { '@rolldown/binding-wasm32-wasi': '*' };

const FRAMEWORK_RULES: FrameworkRule[] = [
	// Every repo npm installs: esbuild/rollup/lightningcss can end up in the tree transitively (a
	// plugin, a test runner, a framework CLI) even when nothing at the top level names them, so this
	// isn't conditional on what the manifest declares. A repo that already depends on one directly
	// needs that entry rewritten to match too, or npm rejects the override as conflicting with a
	// direct dependency. pnpm reads neither field — `pnpm-workspace.ts` writes its overrides to the
	// one file it does read, and pnpm applies those to direct dependencies as well.
	{
		applies: (_deps, packageManager) => packageManager === 'npm',
		patches: (_deps, current) => [
			force('overrides', WASM_BUNDLERS),
			...forceWhereDeclared(current, WASM_BUNDLERS)
		]
	},
	// sass-embedded spawns a native Dart binary; `sass` is the same compiler in pure JS, and Vite
	// loads either through the same API.
	{
		applies: (deps) => deps.has('sass-embedded'),
		patches: (_deps, current) => forceWhereDeclared(current, { 'sass-embedded': 'npm:sass@*' })
	},
	// Vite 8.2+: its own config/dep bundling needs a wasm32 binding for Rolldown to resolve to.
	{
		applies: (deps) => minorAtLeast(deps, 'vite', 8, 2),
		patches: () => [fill('devDependencies', ROLLDOWN_WASM)]
	},
	// Next.js
	{
		applies: (deps) => deps.has('next'),
		patches: (deps, current) => {
			const dev = nextDevWithWebpack(current('scripts', 'dev'), deps);
			return dev ? [force('scripts', { dev })] : [];
		}
	},
	// Every Nuxt: its telemetry consent prompt (from the `nuxt prepare` postinstall, or `nuxt dev`)
	// waits for input the boot never gives. Dev log forwarding parses `error.stack`, which is not a
	// string in the pod, so any server-side console.log fails the request. `~/.nuxtrc` is Nuxt's
	// global config. Dev also opens Vite's HMR socket on 24678 after the app on 3000, and that later
	// portal would otherwise take over the preview.
	{
		applies: (deps) => deps.has('nuxt'),
		homeFiles: { '.nuxtrc': 'telemetry.enabled=false\nfeatures.devLogs=false\n' },
		appPort: 3000
	},
	// Nuxt 4+
	{
		applies: (deps) => majorAtLeast(deps, 'nuxt', 4),
		patches: () => [fill('dependencies', ROLLDOWN_WASM)],
		// npm 7+ fails hard on a peer mismatch unless told not to; pnpm only warns by default, so
		// it needs no equivalent flag here.
		installFlags: { npm: ['--legacy-peer-deps'] }
	}
];

/**
 * Turbopack needs native bindings the pod cannot execute. Dropping its flags is enough through Next
 * 15; 16 defaults to it and needs `--webpack` to opt out.
 */
function nextDevWithWebpack(script: string | undefined, deps: DeclaredDeps): string | undefined {
	if (!script) return undefined;
	const withoutTurbopack = script.replace(/ --turbo(?:pack)?\b/g, '');
	if (!majorAtLeast(deps, 'next', 16) || withoutTurbopack.includes('--webpack')) {
		return withoutTurbopack;
	}
	return withoutTurbopack.replace(/\bnext\b(?:\s+dev\b)?(?!\s+[a-z])/, '$& --webpack');
}

/** An exclusive bound as the highest version it lets in: `<8` and `<8.0.0` as 7, `<8.2.0` as 8.1. */
function inclusiveBounds(spec: string): string {
	return spec.replace(/<\s*(\d+)(?:\.(\d+))?(?:\.0)?(?![.\d])/g, (_, major, minor) =>
		Number(minor) > 0 ? `${major}.${Number(minor) - 1}` : String(Number(major) - 1)
	);
}

/** Highest major the spec could install. Null means no ceiling at all. */
function highestMajor(spec: string): number | null {
	if (spec.includes('>') && !spec.includes('<')) return null;
	const versions = inclusiveBounds(spec).match(/\d+(?:\.\d+)*/g);
	if (!versions) return null;
	return Math.max(...versions.map((version) => Number.parseInt(version, 10)));
}

/** Highest minor the spec could install within `major`, Infinity when it leaves the minor free. */
function highestMinor(spec: string, major: number): number {
	// A caret or a bare major floats the minor: `^8.1.1` installs 8.2 today, so it reads as 8.x.
	if (spec.includes('^')) return Infinity;
	const minors = (inclusiveBounds(spec).match(/\d+(?:\.\d+)*/g) ?? [])
		.map((version) => version.split('.').map(Number))
		.filter(([declared]) => declared === major)
		.map(([, minor]) => minor ?? Infinity);
	return minors.length > 0 ? Math.max(...minors) : Infinity;
}

/** True when `name` is declared and can install `major.minor` or newer. */
function minorAtLeast(deps: DeclaredDeps, name: string, major: number, minor: number): boolean {
	const spec = deps.get(name);
	if (spec === undefined) return false;
	const highest = highestMajor(spec);
	if (highest === null) return true;
	if (highest !== major) return highest > major;
	return highestMinor(spec, major) >= minor;
}

/** True when `name` is declared and can install `major` or newer, an unversioned spec included. */
function majorAtLeast(deps: DeclaredDeps, name: string, major: number): boolean {
	const spec = deps.get(name);
	if (spec === undefined) return false;
	const highest = highestMajor(spec);
	return highest === null || highest >= major;
}

function parseManifest(manifestRaw: string): Manifest | null {
	try {
		return JSON.parse(manifestRaw) as Manifest;
	} catch {
		return null;
	}
}

function declaredDeps(manifest: Manifest): DeclaredDeps {
	return new Map(Object.entries({ ...manifest.dependencies, ...manifest.devDependencies }));
}

function isRecord(value: unknown): value is Record<string, string> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Whether a `fill` should stand aside: the repo has this entry, or declares it as a sibling dep. */
function alreadyPresent(
	section: Record<string, string>,
	sectionName: string,
	name: string,
	deps: DeclaredDeps
): boolean {
	return name in section || (DEP_SECTIONS.has(sectionName) && deps.has(name));
}

/**
 * Applies every matching rule's patches to the manifest. Returns the rewritten manifest plus one
 * note per entry changed, or null when nothing changed: no rule matched, every entry already held
 * the value we wanted, or the manifest would not parse. Sections the rules never touch, and the
 * file's indentation and trailing newline, are preserved.
 */
export function patchClonedManifest(
	manifestRaw: string,
	packageManager: PackageManager
): { patched: string; notes: string[] } | null {
	const manifest = parseManifest(manifestRaw);
	if (!manifest) return null;
	const deps = declaredDeps(manifest);
	const currentValue: CurrentValue = (section, name) => {
		const held = manifest[section];
		return isRecord(held) ? held[name] : undefined;
	};
	// Working copies, seeded from the manifest the first time a rule touches the section. A section
	// holding anything other than a map is treated as absent; npm would reject it anyway.
	const sections = new Map<string, Record<string, string>>();
	const workingCopy = (name: string): Record<string, string> => {
		let section = sections.get(name);
		if (!section) {
			const current = manifest[name];
			section = isRecord(current) ? { ...current } : {};
			sections.set(name, section);
		}
		return section;
	};

	const notes: string[] = [];
	for (const rule of FRAMEWORK_RULES) {
		if (!rule.applies(deps, packageManager) || !rule.patches) continue;
		for (const { section: sectionName, mode, entries } of rule.patches(deps, currentValue)) {
			const section = workingCopy(sectionName);
			for (const [name, value] of Object.entries(entries)) {
				if (mode === 'fill' && alreadyPresent(section, sectionName, name, deps)) continue;
				if (section[name] === value) continue;
				section[name] = value;
				notes.push(`${mode === 'fill' ? 'added' : 'replaced'} ${sectionName}.${name}: ${value}`);
			}
		}
	}
	if (notes.length === 0) return null;
	// Written back only when non-empty, so a section nobody contributed to is never created.
	for (const [name, section] of sections) {
		if (Object.keys(section).length > 0) manifest[name] = section;
	}
	const indent = manifestRaw.match(/^([ \t]+)"/m)?.[1] ?? '  ';
	const patched = JSON.stringify(manifest, null, indent) + (manifestRaw.endsWith('\n') ? '\n' : '');
	return { patched, notes };
}

/**
 * Install args, home files and preview port the matching rules ask for. Flags are deduplicated so
 * two rules asking for the same one pass it once; the first rule naming a port wins.
 */
export function resolveFrameworkRuntime(
	manifestRaw: string,
	packageManager: PackageManager
): { installArgs: string[]; homeFiles: Record<string, string>; appPort?: number } {
	const manifest = parseManifest(manifestRaw);
	if (!manifest) return { installArgs: ['install'], homeFiles: {} };
	const deps = declaredDeps(manifest);
	const flags = new Set<string>();
	const homeFiles: Record<string, string> = {};
	let appPort: number | undefined;
	for (const rule of FRAMEWORK_RULES) {
		if (!rule.applies(deps, packageManager)) continue;
		for (const flag of rule.installFlags?.[packageManager] ?? []) flags.add(flag);
		Object.assign(homeFiles, rule.homeFiles);
		appPort ??= rule.appPort;
	}
	return { installArgs: ['install', ...flags], homeFiles, appPort };
}

/** True when the manifest pins pnpm as its package manager (`"packageManager": "pnpm@..."`). */
export function declaresPnpm(manifestRaw: string): boolean {
	const pm = parseManifest(manifestRaw)?.packageManager;
	return typeof pm === 'string' && pm.startsWith('pnpm@');
}

/** True when a declared dependency uses the `workspace:` protocol, which plain npm can't resolve. */
export function usesWorkspaceProtocol(manifestRaw: string): boolean {
	const manifest = parseManifest(manifestRaw);
	if (!manifest) return false;
	return [...declaredDeps(manifest).values()].some((spec) => spec.startsWith('workspace:'));
}

/** Environment each package manager needs to run in the pod; empty for one that needs none. */
const PACKAGE_MANAGER_ENV: Record<PackageManager, string[]> = {
	npm: [],
	// pnpm pins an exact version via `packageManager` and otherwise refuses to run, but the pod's
	// own pnpm has no native binary to switch to for an arbitrary pinned version. This tells pnpm
	// to use whatever is already on PATH instead of trying to fetch that exact pin. The pod's pnpm
	// 12 reads it; pnpm 10 and older ignore the setting, so a pod that moves back to one of those
	// needs another way around the pin.
	pnpm: ['pnpm_config_pm_on_fail=ignore']
};

/** Runs `args` under `pm`, carrying whatever environment that package manager needs in the pod. */
export function packageManagerCommand(pm: PackageManager, args: string[]): ProjectCommand {
	return { command: [pm, ...args], env: PACKAGE_MANAGER_ENV[pm] };
}
