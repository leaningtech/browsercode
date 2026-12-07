/** Project source for a shallow GitHub clone. */
import { fetchRepoTree } from '$lib/github/api';
import type { RepoSpec } from '$lib/github/parse';
import {
	parseLsRemote,
	shaPrefix,
	splitRest,
	type Checkout,
	type RemoteRefs
} from '$lib/github/refs';
import { POD_HOME } from '$lib/pod/fs';
import { trackEvent } from '$lib/utils/useLazyTracking';
import { nodeProject } from './node-project';
import { projectLink } from './project-link';
import type { BootContext, ProjectSource } from './project-source';

const CAPTURE_PATH = '/tmp/browsercode-capture';

export function repoSource(spec: RepoSpec): ProjectSource {
	const { owner, repo } = spec;
	const slug = `${owner}/${repo}`;
	const url = `https://github.com/${slug}`;
	const repoDir = `${POD_HOME}/${repo}`;
	const { frameworkPort, ...node } = nodeProject(repoDir);
	// Both set during hydrate; `checkout` is read through getters, so nothing reads it too early.
	let checkout: Checkout | null = null;
	let openFile: string | null = null;

	return {
		id: 'github',
		runtime: 'pod',
		get label() {
			if (spec.kind === 'pull') return `${slug}#${spec.number}`;
			// A commit is worth naming: nothing else in the chrome says you are not on a branch.
			const at = checkout?.commit ? `${slug}@${shortSha(checkout.ref)}` : slug;
			return checkout?.dir ? `${at}/${checkout.dir}` : at;
		},
		hydrateLabel: hydrateLabel(spec),
		get workdir() {
			return checkout?.dir ? `${repoDir}/${checkout.dir}` : repoDir;
		},
		get appPort() {
			return frameworkPort();
		},
		get repo() {
			return { url, ref: checkout?.ref ?? specRef(spec) };
		},
		listFiles: () => guessRepoTree(spec),
		hydrate: async (ctx: BootContext): Promise<void> => {
			// Without GIT_TERMINAL_PROMPT=0, a missing or private repo hangs the boot on a username
			// prompt. Every pull request adds two refs, so only the one the URL names is listed.
			const pull = spec.kind === 'pull' ? ` refs/pull/${spec.number}/head` : '';
			const refs = parseLsRemote(
				await capture(
					ctx,
					`GIT_TERMINAL_PROMPT=0 git ls-remote --symref ${url}.git HEAD 'refs/heads/*' 'refs/tags/*'${pull}`
				)
			);
			if (refs.names.length === 0)
				throw new Error(`Could not read ${slug}. Does it exist, and is it public?`);

			const plan = planCheckout(spec, refs, slug);
			checkout = plan.checkout;
			openFile = plan.openFile;

			if (plan.fetch) await fetchInto(ctx, url, repoDir, plan.fetch);
			else
				await ctx.run(
					'git',
					['clone', '--depth', '1', '--branch', plan.checkout.ref, `${url}.git`],
					{ cwd: POD_HOME, color: false }
				);
		},
		relistFiles: (ctx: BootContext): Promise<string[]> =>
			listClonedFiles(ctx, repoDir, checkout, slug),
		// If the clone lacks the named file (a typo, say), the repo opens on its README instead.
		initialFile: (files: string[]) =>
			(openFile && files.includes(openFile) ? openFile : undefined) ??
			findReadme(files) ??
			files[0],
		...node,
		trackBoot: () => trackEvent('Booted Playground GitHub', { repo: slug }),
		share: (files) => projectLink(files, frameworkPort())
	};
}

type Plan = {
	checkout: Checkout;
	openFile: string | null;
	/** Set when `git clone --branch` cannot reach the target, so it has to be fetched by hand. */
	fetch: { target: string; branch: string } | null;
};

/** Throws the message a failed boot shows when the repo has no such ref or pull request. */
function planCheckout(spec: RepoSpec, refs: RemoteRefs, slug: string): Plan {
	if (spec.kind === 'pull') {
		if (!refs.pulls.has(spec.number))
			throw new Error(`${slug} has no pull request #${spec.number}`);
		const branch = `pull/${spec.number}`;
		return {
			checkout: { ref: branch, dir: '', commit: false },
			openFile: null,
			fetch: { target: `refs/pull/${spec.number}/head`, branch }
		};
	}

	const resolved = splitRest(spec.rest, refs);
	if (!resolved) throw new Error(unresolved(slug, spec.rest));

	// A `/blob/` path is a file to open, so the project stays rooted at the repo.
	const blob = spec.kind === 'blob';
	return {
		checkout: blob ? { ...resolved, dir: '' } : resolved,
		openFile: blob ? resolved.dir || null : null,
		fetch: resolved.commit
			? { target: resolved.ref, branch: `commit/${shortSha(resolved.ref)}` }
			: null
	};
}

/**
 * For a PR ref or a bare commit, which `git clone --branch` can't take. A PR's ref lives on the
 * base repo, so a PR from a fork needs nothing extra. The local branch names it in `git status`.
 */
async function fetchInto(
	ctx: BootContext,
	url: string,
	repoDir: string,
	{ target, branch }: { target: string; branch: string }
): Promise<void> {
	const git = (...args: string[]) => ctx.run('git', args, { cwd: POD_HOME, color: false });
	await git('init', '-q', repoDir);
	await git('-C', repoDir, 'remote', 'add', 'origin', `${url}.git`);
	await git('-C', repoDir, 'fetch', '--depth', '1', 'origin', target);
	await git('-C', repoDir, 'checkout', '-q', '-b', branch, 'FETCH_HEAD');
}

function unresolved(slug: string, rest: string): string {
	if (!rest) return `${slug} advertises no default branch`;
	if (shaPrefix(rest) === 'short')
		return `"${rest.split('/')[0]}" looks like a shortened commit. GitHub serves only whole ones, so use the full 40-character SHA.`;
	return `No branch, tag or commit in ${slug} matches "${rest}"`;
}

/** Shown before the remote answers, so it can only go by the URL. */
function hydrateLabel(spec: RepoSpec): string {
	if (spec.kind === 'pull') return 'fetching pull request';
	return shaPrefix(spec.rest) === 'full' ? 'fetching commit' : 'cloning repository';
}

function shortSha(ref: string): string {
	return ref.slice(0, 7);
}

/** Fills a bug report filed before the remote has resolved the ref. */
function specRef(spec: RepoSpec): string {
	return spec.kind === 'pull' ? `pull/${spec.number}` : spec.rest;
}

/**
 * An early preview from the GitHub API, guessing `main` or `master` and a ref without slashes. A
 * failure returns empty, and `relistFiles` replaces the result with the clone's listing anyway.
 */
async function guessRepoTree(spec: RepoSpec): Promise<string[]> {
	// The URL doesn't name a PR's branch, and looking it up would spend API budget on a preview.
	if (spec.kind === 'pull') return [];

	const { owner, repo, rest } = spec;
	const [first, ...below] = rest.split('/').filter(Boolean);
	// Below a `/blob/` ref is a file, not a directory, so that guess is for the repo root.
	const guessDir = spec.kind === 'blob' ? '' : below.join('/');
	const guesses = first
		? [{ ref: first, dir: guessDir }]
		: [
				{ ref: 'main', dir: '' },
				{ ref: 'master', dir: '' }
			];

	for (const { ref, dir } of guesses) {
		try {
			return await fetchRepoTree(owner, repo, ref, dir);
		} catch {
			// Expected whenever the guess is wrong; the clone's listing is what counts.
		}
	}
	return [];
}

/** The authoritative list: it survives a spent rate limit and knows which ref `rest` became. */
async function listClonedFiles(
	ctx: BootContext,
	repoDir: string,
	checkout: Checkout | null,
	slug: string
): Promise<string[]> {
	const dir = checkout?.dir ?? '';
	const scoped = await trackedFiles(ctx, repoDir, dir);
	if (scoped.length > 0) return scoped;

	// Tells a missing directory from a failed clone; the extra command runs on failed boots only.
	if (dir && (await trackedFiles(ctx, repoDir, '')).length > 0)
		throw new Error(`Directory "${dir}" not found in ${slug}@${checkout?.ref}`);
	throw new Error(`Nothing was cloned from ${slug}. The clone may have failed — see Output.`);
}

async function trackedFiles(ctx: BootContext, repoDir: string, dir: string): Promise<string[]> {
	const scope = dir ? ` -- ${shQuote(dir)}` : '';
	const output = await capture(ctx, `git -C ${shQuote(repoDir)} ls-files${scope}`);
	const prefix = dir ? `${dir}/` : '';
	return output
		.split('\n')
		.map((line) => line.trim())
		.filter((line) => line.length > 0 && line.startsWith(prefix))
		.map((line) => line.slice(prefix.length))
		.sort();
}

/** `BootContext.run` only streams to the terminal, so output comes back through a file. */
async function capture(ctx: BootContext, command: string): Promise<string> {
	await ctx.run('bash', ['-c', `${command} > ${CAPTURE_PATH} 2>/dev/null`], {
		cwd: POD_HOME,
		color: false
	});
	try {
		return await ctx.fs.readFile(CAPTURE_PATH);
	} catch {
		// A command that never ran leaves no file; its caller reports the empty result.
		return '';
	}
}

/** Single-quotes a value for `bash -c`; the parser already limits these to `[\w.-]` segments. */
function shQuote(value: string): string {
	return `'${value.replace(/'/g, `'\\''`)}'`;
}

/** The top-level README the repo page on GitHub would show, preferring Markdown. */
function findReadme(files: string[]): string | undefined {
	const readmes = files.filter((path) => /^readme(\.[^/]*)?$/i.test(path));
	return readmes.find((path) => /\.(md|markdown)$/i.test(path)) ?? readmes[0];
}
