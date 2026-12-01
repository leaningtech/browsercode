/**
 * npm installs what package-lock.json pins over package.json's `overrides`, so a committed lockfile
 * still brings native esbuild, rollup and lightningcss. Dropping only their entries lets npm
 * resolve those through the overrides while everything else stays locked. That does not hold for a
 * workspace, whose lockfile is deleted instead.
 */
import { WASM_BUNDLERS } from './native-deps';

export const NPM_LOCKFILE = 'package-lock.json';

/** Name prefixes of the per-platform binaries the bundlers pull in as optional dependencies. */
const NATIVE_PLATFORM_PREFIXES = ['@esbuild/', '@rollup/rollup-', 'lightningcss-'];

/** A platform binary is always `optional`; from lockfile version 2 it also names its `cpu`. */
type PlatformFields = { cpu?: unknown; optional?: boolean };

/** npm 6's lockfile (version 1) nests the tree under `dependencies` instead of listing `packages`. */
type LegacyTree = Record<string, PlatformFields & { dependencies?: LegacyTree }>;

function isNativeBundler(name: string, entry: PlatformFields): boolean {
	if (Object.hasOwn(WASM_BUNDLERS, name)) return true;
	if (entry.cpu === undefined && entry.optional !== true) return false;
	return NATIVE_PLATFORM_PREFIXES.some((prefix) => name.startsWith(prefix));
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
 * that tree whenever `packages` exists. Returns the rewritten lockfile and how many entries went,
 * or null when there were none or it would not parse. Indentation and the trailing newline are
 * preserved.
 */
export function pruneNpmLockfile(raw: string): { patched: string; removed: number } | null {
	let lockfile: { packages?: Record<string, PlatformFields>; dependencies?: LegacyTree };
	try {
		lockfile = JSON.parse(raw);
	} catch {
		return null;
	}
	const packages = lockfile.packages ?? {};
	let removed = lockfile.packages ? 0 : pruneLegacyTree(lockfile.dependencies);
	for (const [key, entry] of Object.entries(packages)) {
		const at = key.lastIndexOf('node_modules/');
		if (at === -1 || !isNativeBundler(key.slice(at + 'node_modules/'.length), entry)) continue;
		delete packages[key];
		removed++;
	}
	if (removed === 0) return null;
	const indent = raw.match(/^([ \t]+)"/m)?.[1] ?? '  ';
	return {
		patched: JSON.stringify(lockfile, null, indent) + (raw.endsWith('\n') ? '\n' : ''),
		removed
	};
}

/**
 * A workspace install doesn't refill a pruned dependency of a package it still has locked, and
 * unlocking every package that depends on a bundler still left native lightningcss in
 * colanode/colanode, so this lockfile is deleted instead.
 */
export function isWorkspaceLockfile(raw: string): boolean {
	try {
		const lockfile = JSON.parse(raw) as { packages?: Record<string, { workspaces?: unknown }> };
		return lockfile.packages?.['']?.workspaces !== undefined;
	} catch {
		return false;
	}
}
