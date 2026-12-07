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

/** Where a captured command leaves its output for the workspace fs to read back. */
const CAPTURE_PATH = '/tmp/browsercode-capture';

export function repoSource(spec: RepoSpec): ProjectSource {
	const { owner, repo } = spec;
	const slug = `${owner}/${repo}`;
	const url = `https://github.com/${slug}`;
	const repoDir = `${POD_HOME}/${repo}`;
	const { frameworkPort, ...node } = nodeProject(repoDir);
	// Filled in by hydrate, once the remote's refs say where `rest`'s ref ends. Everything that
	// depends on the sub-directory reads it through a getter, so it is never captured too early.
	let checkout: Checkout | null = null;
	// For a `/blob/` URL: the file it named, relative to the repo root, once the ref is known.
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
		// A file the URL named wins, when the clone actually has it. When it does not — a typo, or a
		// path that only exists on another ref — the repo still boots, on its README.
		initialFile: (files: string[]) =>
			(openFile && files.includes(openFile) ? openFile : undefined) ??
			findReadme(files) ??
			files[0],
		...node,
		trackBoot: () => trackEvent('Booted Playground GitHub', { repo: slug }),
		share: (files) => projectLink(files, frameworkPort())
	};
}

/** What a URL came to mean once the remote answered. */
type Plan = {
	/** Where the project lands, and the ref that got it. */
	checkout: Checkout;
	/** The file a `/blob/` URL named, to open once the clone is listed. */
	openFile: string | null;
	/** Set when `git clone --branch` cannot reach the target, so it has to be fetched by hand. */
	fetch: { target: string; branch: string } | null;
};

/**
 * Turns a URL and the remote's refs into what to check out. Every choice the boot makes about
 * *what* it is cloning is here, with no pod in sight: `hydrate` is then just the two commands
 * that act on it. Throws the message a failed boot should show when the repo has no such thing.
 */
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

	// A `/blob/` URL's trailing path is a file to open, not a directory to boot from, so it moves
	// aside and leaves the project rooted where any other clone of this ref would be.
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
 * Brings in a target `git clone --branch` cannot take — a pull request's `refs/pull/<n>/head`, or
 * a bare commit — by building the repo in place: init, fetch that one object shallowly, then put
 * it on a local branch so anyone who opens the terminal can see where they are. GitHub serves a
 * whole SHA whether or not any branch still points at it, and a PR's ref lives on the repo the PR
 * was opened against, which is why a fork needs nothing extra here.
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

/**
 * Why nothing in the repo claimed `rest`. A shortened SHA gets its own answer: it is not a typo,
 * and the fix — paste the whole thing — is not something "no such branch" would ever suggest.
 */
function unresolved(slug: string, rest: string): string {
	if (!rest) return `${slug} advertises no default branch`;
	if (shaPrefix(rest) === 'short')
		return `"${rest.split('/')[0]}" looks like a shortened commit. GitHub serves only whole ones, so use the full 40-character SHA.`;
	return `No branch, tag or commit in ${slug} matches "${rest}"`;
}

/** Names the hydrate step before the remote has been asked, so it reads from the URL alone. */
function hydrateLabel(spec: RepoSpec): string {
	if (spec.kind === 'pull') return 'fetching pull request';
	return shaPrefix(spec.rest) === 'full' ? 'fetching commit' : 'cloning repository';
}

/** How a commit is written anywhere a person reads it. */
function shortSha(ref: string): string {
	return ref.slice(0, 7);
}

/** What the URL asked for, for the bug report, before the remote has resolved it. */
function specRef(spec: RepoSpec): string {
	return spec.kind === 'pull' ? `pull/${spec.number}` : spec.rest;
}

/**
 * The file tree the pod is still cloning, fetched from the GitHub API so the tree has something
 * in it while the pod boots. It is a guess: the ref hasn't been resolved yet, so this assumes the
 * common shapes — the default branch is `main` or `master`, and a ref holds no slashes. A wrong
 * guess, a private repo or a spent rate limit all come back empty and cost nothing, because
 * `relistFiles` replaces whatever this returns with the clone's own listing.
 */
async function guessRepoTree(spec: RepoSpec): Promise<string[]> {
	// A pull request's head branch is not in the URL, and asking the API for it would spend the
	// unauthenticated budget on a preview that `relistFiles` is about to replace anyway.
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

/**
 * What the clone actually produced, which is the authoritative file list: it survives a spent
 * GitHub rate limit, and it is the only listing that knows which ref `rest` resolved to.
 */
async function listClonedFiles(
	ctx: BootContext,
	repoDir: string,
	checkout: Checkout | null,
	slug: string
): Promise<string[]> {
	const dir = checkout?.dir ?? '';
	const scoped = await trackedFiles(ctx, repoDir, dir);
	if (scoped.length > 0) return scoped;

	// Nothing came back: either the clone never landed, or the URL named a directory the repo
	// does not have. Telling those apart is worth the one extra command, on a failed boot only.
	if (dir && (await trackedFiles(ctx, repoDir, '')).length > 0)
		throw new Error(`Directory "${dir}" not found in ${slug}@${checkout?.ref}`);
	throw new Error(`Nothing was cloned from ${slug}. The clone may have failed — see Output.`);
}

/** Tracked paths under `dir`, relative to it; `dir` empty lists the whole clone. */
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

/**
 * Runs a shell command on the runtime and returns its output. `BootContext.run` only streams to
 * the Output terminal, so the command redirects into a file the workspace fs can read back.
 */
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
