import { frameworkConfigs, type FrameworkId } from '$lib/config/frameworks';

/**
 * The package versions a template actually installs, read from its `pnpm-lock.yaml` so the page
 * can't drift from the lockfile. Server-only: the lockfiles stay out of the client bundle.
 */

const lockfiles = import.meta.glob<string>('/static/templates/*/pnpm-lock.yaml', {
	query: '?raw',
	import: 'default',
	eager: true
});

/** A lockfile package name, quoted when it starts with `@`. */
const NAME = String.raw`'?(@?[^'\s:]+)'?`;

/** `version: 3.20.1(@parcel/watcher@2.5.1)…` → `3.20.1`: the peer suffix isn't the version. */
function cleanVersion(raw: string): string {
	return raw.split('(')[0];
}

/** The template's direct dependencies, from the root importer. */
function directVersions(lock: string): Map<string, string> {
	const versions = new Map<string, string>();
	const importer = lock.match(/^importers:\n\n {2}\.:\n([\s\S]*?)\n\n/m)?.[1] ?? '';
	const entry = new RegExp(`^ {6}${NAME}:\\n {8}specifier: .*\\n {8}version: (\\S+)`, 'gm');
	for (const [, name, version] of importer.matchAll(entry)) {
		versions.set(name, cleanVersion(version));
	}
	return versions;
}

/** A transitive dependency's version, when the lockfile resolves it to exactly one. */
function transitiveVersion(lock: string, name: string): string | undefined {
	const escaped = name.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
	const entry = new RegExp(`^ {2}'?${escaped}@([^('\\s:]+)[^\\n]*:$`, 'gm');
	const found = new Set([...lock.matchAll(entry)].map(([, version]) => version));
	return found.size === 1 ? [...found][0] : undefined;
}

/** The locked version of each of `packages`, skipping any the lockfile doesn't pin down. */
export function lockedVersions(id: FrameworkId, packages: string[]): Record<string, string> {
	const lock = lockfiles[`/static${frameworkConfigs[id].sourceRoot}/pnpm-lock.yaml`];
	if (!lock) return {};
	const direct = directVersions(lock);
	const versions: Record<string, string> = {};
	for (const name of packages) {
		const version = direct.get(name) ?? transitiveVersion(lock, name);
		if (version) versions[name] = version;
	}
	return versions;
}
