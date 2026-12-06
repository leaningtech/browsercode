/**
 * Reading a remote's refs, and splitting a URL's `rest` against them.
 *
 * `github.com/o/r/tree/feat/sitemap/src` is ambiguous on its face: `feat/sitemap` could be a
 * branch holding a `src` directory, or a `feat` branch holding `sitemap/src`. Only the repo can
 * say. GitHub resolves this server-side; we resolve it from `git ls-remote`, which costs one
 * request to the remote we are about to clone from and nothing from the GitHub API's 60/hr
 * unauthenticated budget.
 */

/** What a remote advertises: its default branch, every branch and tag, and its pull requests. */
export type RemoteRefs = {
	/** From the `HEAD` symref, so `owner/repo` alone boots the branch GitHub shows. */
	defaultBranch: string | null;
	/** Branch and tag names, both of which `git clone --branch` accepts. */
	names: string[];
	/** Pull request numbers, so a URL naming one can be refused before anything is fetched. */
	pulls: Set<number>;
};

/** Where a URL's `rest` landed: what to check out, and the path below it. */
export type Checkout = {
	/** A branch or tag name, or a full commit SHA. */
	ref: string;
	dir: string;
	/**
	 * True when `ref` is a commit rather than a branch or tag. `git clone --branch` takes only a
	 * name, so a commit has to be fetched into a repo that already exists.
	 */
	commit: boolean;
};

/** A commit git can ask a remote for by name. GitHub serves any whole one, abbreviated none. */
const FULL_SHA = /^[0-9a-f]{40}$/i;

/**
 * Hex and commit-shaped, but shorter than the remote will answer to. Seven is where git's own
 * abbreviation starts, and it keeps ordinary words that happen to be hex out of this.
 */
const SHORT_SHA = /^[0-9a-f]{7,39}$/i;

/**
 * Whether `rest` opens with a commit SHA, and whether git can fetch it as written. A short one is
 * worth naming: the remote serves only what it advertises or a whole SHA, so "no such branch"
 * would be the wrong thing to tell someone who pasted seven characters from `git log`.
 */
export function shaPrefix(rest: string): 'full' | 'short' | null {
	const first = rest.split('/')[0];
	if (FULL_SHA.test(first)) return 'full';
	if (SHORT_SHA.test(first)) return 'short';
	return null;
}

/**
 * Parses `git ls-remote --symref <url>`:
 *
 * ```
 * ref: refs/heads/main	HEAD
 * 33e810f…	refs/heads/feat/sitemap
 * a1b2c3d…	refs/tags/v1.0.0
 * 7f3a91c…	refs/pull/98/head
 * ```
 *
 * Peeled tags (`refs/tags/v1^{}`) are dropped as duplicates, and so are the `refs/pull/<n>/merge`
 * refs: that is a merge commit GitHub keeps only while the PR can be merged cleanly, whereas
 * `/head` is the branch the author actually pushed, which is what the URL named.
 */
export function parseLsRemote(output: string): RemoteRefs {
	let defaultBranch: string | null = null;
	const names = new Set<string>();
	const pulls = new Set<number>();

	for (const line of output.split('\n')) {
		const symref = /^ref:\s+refs\/heads\/(.+?)\s+HEAD$/.exec(line.trim());
		if (symref) {
			defaultBranch = symref[1];
			continue;
		}
		const ref = line.split('\t')[1]?.trim();
		if (!ref || ref.endsWith('^{}')) continue;
		if (ref.startsWith('refs/heads/')) names.add(ref.slice('refs/heads/'.length));
		else if (ref.startsWith('refs/tags/')) names.add(ref.slice('refs/tags/'.length));
		else {
			const pull = /^refs\/pull\/(\d+)\/head$/.exec(ref);
			if (pull) pulls.add(Number(pull[1]));
		}
	}

	return { defaultBranch, names: [...names], pulls };
}

/**
 * Splits `rest` into the ref it starts with and the directory below it, preferring the longest
 * ref that matches — the same rule GitHub applies, and the one that makes `feat/sitemap/src`
 * come out as `feat/sitemap` + `src` when both `feat` and `feat/sitemap` exist.
 *
 * An empty `rest` means the default branch at the repo root. A commit SHA is what is left once no
 * name has claimed the start of `rest` — names win, because a ref is what the URL usually meant
 * and a branch named like a SHA is pathological. Null when nothing matches at all, which is a
 * typo, a shortened SHA, or a branch that has since been deleted.
 */
export function splitRest(rest: string, { defaultBranch, names }: RemoteRefs): Checkout | null {
	if (rest === '') return defaultBranch ? { ref: defaultBranch, dir: '', commit: false } : null;

	const longestFirst = [...names].sort((a, b) => b.length - a.length);
	for (const ref of longestFirst) {
		if (rest === ref) return { ref, dir: '', commit: false };
		if (rest.startsWith(`${ref}/`)) return { ref, dir: rest.slice(ref.length + 1), commit: false };
	}

	if (shaPrefix(rest) !== 'full') return null;
	const [sha, ...below] = rest.split('/');
	return { ref: sha.toLowerCase(), dir: below.join('/'), commit: true };
}
