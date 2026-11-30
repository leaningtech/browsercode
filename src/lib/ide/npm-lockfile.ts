/**
 * npm installs what package-lock.json pins over package.json's `overrides`, so a committed lockfile
 * still brings native esbuild, rollup and lightningcss. Dropping only their entries lets npm
 * resolve those through the overrides while everything else stays locked.
 */
import { WASM_BUNDLERS } from './native-deps';

export const NPM_LOCKFILE = 'package-lock.json';

/** Name prefixes of the per-platform binaries the bundlers pull in as optional dependencies. */
const NATIVE_PLATFORM_PREFIXES = ['@esbuild/', '@rollup/rollup-', 'lightningcss-'];

/** A platform binary is always `optional`; from lockfile version 2 it also names its `cpu`. */
type PlatformFields = { cpu?: unknown; optional?: boolean };

type LockEntry = PlatformFields & {
	dependencies?: Record<string, string>;
	optionalDependencies?: Record<string, string>;
	peerDependencies?: Record<string, string>;
	workspaces?: unknown;
};

/** npm 6's lockfile (version 1) nests the tree under `dependencies` instead of listing `packages`. */
type LegacyTree = Record<string, PlatformFields & { dependencies?: LegacyTree }>;

function isNativeBundler(name: string, entry: PlatformFields): boolean {
	if (Object.hasOwn(WASM_BUNDLERS, name)) return true;
	if (entry.cpu === undefined && entry.optional !== true) return false;
	return NATIVE_PLATFORM_PREFIXES.some((prefix) => name.startsWith(prefix));
}

function dependsOn(entry: LockEntry, names: Set<string>): boolean {
	const deps = { ...entry.dependencies, ...entry.optionalDependencies, ...entry.peerDependencies };
	return Object.keys(deps).some((name) => names.has(name));
}

function pruneLegacyTree(tree: LegacyTree = {}): number {
	let removed = 0;
	for (const [name, entry] of Object.entries(tree)) {
		if (!isNativeBundler(name, entry)) {
			removed += pruneLegacyTree(entry.dependencies);
			continue;
		}
		delete tree[name];
		removed++;
	}
	return removed;
}

/**
 * Removes the bundlers' entries, and their platform binaries', at any depth, from `packages`, or
 * from the `dependencies` tree of a version 1 lockfile, which has no `packages`. npm 7+ ignores
 * that tree whenever `packages` exists. In a workspace lockfile, every `packages` entry that
 * depends on a removed one goes too. Returns the rewritten lockfile and how many entries went,
 * or null when there were none or it would not parse. Indentation and the trailing newline are
 * preserved.
 */
export function pruneNpmLockfile(raw: string): { patched: string; removed: number } | null {
	let lockfile: { packages?: Record<string, LockEntry>; dependencies?: LegacyTree };
	try {
		lockfile = JSON.parse(raw);
	} catch {
		return null;
	}
	const packages = lockfile.packages ?? {};
	// A workspace install never refills a pruned dependency of a locked package, only a member's own
	// missing ones, so everything that depends on a pruned package goes too, up to the members.
	const withDependents = packages['']?.workspaces !== undefined;
	const pruned = new Set<string>();
	let removed = lockfile.packages ? 0 : pruneLegacyTree(lockfile.dependencies);
	let changed = true;
	while (changed) {
		changed = false;
		for (const [key, entry] of Object.entries(packages)) {
			const at = key.lastIndexOf('node_modules/');
			if (at === -1) continue;
			const name = key.slice(at + 'node_modules/'.length);
			if (!isNativeBundler(name, entry) && !(withDependents && dependsOn(entry, pruned))) continue;
			delete packages[key];
			pruned.add(name);
			removed++;
			changed = true;
		}
	}
	if (removed === 0) return null;
	const indent = raw.match(/^([ \t]+)"/m)?.[1] ?? '  ';
	return {
		patched: JSON.stringify(lockfile, null, indent) + (raw.endsWith('\n') ? '\n' : ''),
		removed
	};
}
