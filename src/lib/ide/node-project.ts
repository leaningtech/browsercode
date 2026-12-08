/** How a Node project installs and starts, worked out from its own manifest. */
import { POD_HOME } from '$lib/pod/fs';
import {
	declaresPnpm,
	packageManagerCommand,
	patchClonedManifest,
	resolveFrameworkRuntime,
	usesWorkspaceProtocol,
	type PackageManager
} from './native-deps';
import { NPM_LOCKFILE, isWorkspaceLockfile, pruneNpmLockfile } from './npm-lockfile';
import { PNPM_WORKSPACE_FILE, patchPnpmOverrides } from './pnpm-workspace';
import { ANSI } from './shell-rc';
import type { BootContext, ProjectCommand, ProjectSource } from './project-source';

/**
 * Installs and starts a Node project as its manifest asks; `repoDir` is the project root.
 * `frameworkPort` is a function, not an `appPort` field, because sources spread this object and a
 * spread would freeze the port before prepare() has read it.
 */
export function nodeProject(repoDir: string): Pick<
	ProjectSource,
	'prepare' | 'installCommands' | 'startCommand'
> & {
	frameworkPort: () => number | undefined;
} {
	// prepare() fills these from the manifest; until then, what a plain repo gets.
	let packageManager: PackageManager = 'npm';
	let install: ProjectCommand = packageManagerCommand('npm', ['install']);
	let appPort: number | undefined;

	return {
		// Patched before the first tab opens, so the editor shows the manifest install will see.
		prepare: async (ctx: BootContext): Promise<void> => {
			const prepared = await prepareManifest(ctx, repoDir);
			packageManager = prepared.packageManager;
			appPort = prepared.appPort;
			install = packageManagerCommand(packageManager, prepared.installArgs);
			for (const [name, content] of Object.entries(prepared.homeFiles)) {
				const path = `${POD_HOME}/${name}`;
				// A shared project sits in the home directory, so this can be its own file; its lines go
				// last, where they win.
				const existing = await ctx.fs.readFile(path).catch(() => '');
				await ctx.fs.writeFile(path, content + existing);
			}
			if (packageManager === 'pnpm') await preparePnpmOverrides(ctx, repoDir);
			if (packageManager === 'npm') {
				await prepareWorkspaceRootManifest(ctx, repoDir);
				await prepareNpmLockfiles(ctx, repoDir);
			}
		},
		installCommands: () => [install],
		startCommand: (ctx: BootContext) => resolveStartScript(ctx, packageManager),
		frameworkPort: () => appPort
	};
}

/** True when something is readable at `path`; the size itself is never used. */
async function fileExists(ctx: BootContext, path: string): Promise<boolean> {
	try {
		await ctx.fs.fileSize(path);
		return true;
	} catch {
		return false;
	}
}

/**
 * `workspace:` dependencies need pnpm. Other pnpm markers only count at the root: a subfolder of a
 * pnpm workspace, like vite's `template-*`, may not belong to it.
 */
async function resolvePackageManager(
	ctx: BootContext,
	repoDir: string,
	raw: string
): Promise<PackageManager> {
	if (declaresPnpm(raw) || usesWorkspaceProtocol(raw)) return 'pnpm';
	if (ctx.workdir !== repoDir) return 'npm';
	return (await fileExists(ctx, `${repoDir}/pnpm-workspace.yaml`)) ? 'pnpm' : 'npm';
}

/**
 * Patches the manifest and resolves the package manager and install args from that one read. Any
 * failure leaves the project to install as cloned.
 */
async function prepareManifest(
	ctx: BootContext,
	repoDir: string
): Promise<{
	installArgs: string[];
	packageManager: PackageManager;
	homeFiles: Record<string, string>;
	appPort?: number;
}> {
	const manifestPath = `${ctx.workdir}/package.json`;
	// Outside the try, so a later failure still installs with the right manager.
	let packageManager: PackageManager = 'npm';
	try {
		const raw = await ctx.fs.readFile(manifestPath);
		packageManager = await resolvePackageManager(ctx, repoDir, raw);
		const result = patchClonedManifest(raw, packageManager);
		if (!result) {
			// Rare on npm: the repo already has our values, or its package.json doesn't parse.
			ctx.write(`\r\n${ANSI.dim}Left package.json as cloned.${ANSI.reset}\r\n`);
			return { packageManager, ...resolveFrameworkRuntime(raw, packageManager) };
		}
		await ctx.fs.writeFile(manifestPath, result.patched);
		// Header takes the leading blank line; the changes follow indented under it as one block.
		ctx.write(`\r\n${ANSI.dim}Modified package.json${ANSI.reset}\r\n`);
		for (const note of result.notes) ctx.write(`${ANSI.dim}  ${note}${ANSI.reset}\r\n`);
		return { packageManager, ...resolveFrameworkRuntime(result.patched, packageManager) };
	} catch (error) {
		ctx.write(
			`\r\n${ANSI.coral}Could not patch package.json; installing the repo as cloned.${ANSI.reset}\r\n`
		);
		console.warn('Could not patch the cloned manifest:', error);
		return { installArgs: ['install'], packageManager, homeFiles: {} };
	}
}

/**
 * npm installs a workspace member from the workspace root and reads `overrides` only from the
 * root's package.json, so the member's own overrides never apply.
 */
async function prepareWorkspaceRootManifest(ctx: BootContext, repoDir: string): Promise<void> {
	if (ctx.workdir === repoDir) return;
	const manifestPath = `${repoDir}/package.json`;
	try {
		if (!(await fileExists(ctx, manifestPath))) return;
		const raw = await ctx.fs.readFile(manifestPath);
		if (!(JSON.parse(raw) as { workspaces?: unknown }).workspaces) return;
		const result = patchClonedManifest(raw, 'npm');
		if (!result) return;
		await ctx.fs.writeFile(manifestPath, result.patched);
		ctx.write(`\r\n${ANSI.dim}Modified ${manifestPath}${ANSI.reset}\r\n`);
		for (const note of result.notes) ctx.write(`${ANSI.dim}  ${note}${ANSI.reset}\r\n`);
	} catch (error) {
		ctx.write(
			`\r\n${ANSI.coral}Could not patch ${manifestPath}; esbuild, rollup and lightningcss may not run in the pod.${ANSI.reset}\r\n`
		);
		console.warn(`Could not patch ${manifestPath}:`, error);
	}
}

/**
 * Unlocks the native bundlers in a committed lockfile so the overrides reach them, or removes a
 * workspace's lockfile. A subfolder of an npm workspace installs from the clone root's lockfile, so
 * that one is handled too.
 */
async function prepareNpmLockfiles(ctx: BootContext, repoDir: string): Promise<void> {
	for (const dir of new Set([ctx.workdir, repoDir])) {
		const lockfile = `${dir}/${NPM_LOCKFILE}`;
		try {
			if (!(await fileExists(ctx, lockfile))) continue;
			const raw = await ctx.fs.readFile(lockfile);
			if (isWorkspaceLockfile(raw)) {
				await ctx.fs.deleteEntry(lockfile);
				ctx.write(`\r\n${ANSI.dim}Removed ${lockfile} so the overrides apply${ANSI.reset}\r\n`);
				continue;
			}
			const result = pruneNpmLockfile(raw);
			if (!result) continue;
			await ctx.fs.writeFile(lockfile, result.patched);
			ctx.write(
				`\r\n${ANSI.dim}Unlocked ${result.removed} entries in ${lockfile} so the overrides apply${ANSI.reset}\r\n`
			);
		} catch (error) {
			ctx.write(
				`\r\n${ANSI.coral}Could not update ${lockfile}; esbuild, rollup and lightningcss may not run in the pod.${ANSI.reset}\r\n`
			);
			console.warn(`Could not update ${lockfile}:`, error);
		}
	}
}

/**
 * Writes the wasm bundler overrides into the `pnpm-workspace.yaml` pnpm will read: the workdir's,
 * else the clone root's, else a new one in the workdir.
 */
async function preparePnpmOverrides(ctx: BootContext, repoDir: string): Promise<void> {
	const inWorkdir = `${ctx.workdir}/${PNPM_WORKSPACE_FILE}`;
	const atRoot = `${repoDir}/${PNPM_WORKSPACE_FILE}`;
	try {
		const path = (await fileExists(ctx, inWorkdir))
			? inWorkdir
			: ctx.workdir !== repoDir && (await fileExists(ctx, atRoot))
				? atRoot
				: null;
		const result = patchPnpmOverrides(path === null ? null : await ctx.fs.readFile(path));
		if (!result) return;
		await ctx.fs.writeFile(path ?? inWorkdir, result.patched);
		const verb = path === null ? 'Created' : 'Modified';
		ctx.write(`\r\n${ANSI.dim}${verb} ${PNPM_WORKSPACE_FILE}${ANSI.reset}\r\n`);
		for (const note of result.notes) ctx.write(`${ANSI.dim}  ${note}${ANSI.reset}\r\n`);
	} catch (error) {
		ctx.write(
			`\r\n${ANSI.coral}Could not patch ${PNPM_WORKSPACE_FILE}; esbuild, rollup and lightningcss may not run in the pod.${ANSI.reset}\r\n`
		);
		console.warn(`Could not patch ${PNPM_WORKSPACE_FILE}:`, error);
	}
}

async function resolveStartScript(
	ctx: BootContext,
	packageManager: PackageManager
): Promise<ProjectCommand | null> {
	let scripts: Record<string, string> = {};
	try {
		const raw = await ctx.fs.readFile(`${ctx.workdir}/package.json`);
		scripts = (JSON.parse(raw) as { scripts?: Record<string, string> }).scripts ?? {};
	} catch (error) {
		console.error('Failed to read package.json:', error);
	}
	const script = scripts.dev ? 'dev' : scripts.start ? 'start' : null;
	if (!script) {
		ctx.write(
			`\r\n${ANSI.coral}No "dev" or "start" script in package.json — nothing to run.${ANSI.reset}\r\n`
		);
		return null;
	}
	return packageManagerCommand(packageManager, ['run', script]);
}
