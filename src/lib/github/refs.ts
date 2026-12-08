/**
 * `tree/feat/sitemap/src` may mean branch `feat/sitemap` or branch `feat`, and only the repo knows.
 * It is asked with `git ls-remote`, which spends none of the GitHub API's 60/hr budget.
 */

/** The default branch, branch and tag names, and the pull request a URL asked for. */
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
	/** `git clone --branch` takes only a name, so a commit is fetched into an empty repo instead. */
	commit: boolean;
};

/** GitHub serves a commit by its whole SHA, never an abbreviated one. */
const FULL_SHA = /^[0-9a-f]{40}$/i;

/** Seven is git's default abbreviation length, and keeps short hex words like `cafe` out. */
const SHORT_SHA = /^[0-9a-f]{7,39}$/i;

/** Spots a short SHA, so the error can ask for the full one rather than say "no such branch". */
export function shaPrefix(rest: string): 'full' | 'short' | null {
	const first = rest.split('/')[0];
	if (FULL_SHA.test(first)) return 'full';
	if (SHORT_SHA.test(first)) return 'short';
	return null;
}

/** Parses `git ls-remote --symref`; peeled tags (`v1^{}`) repeat their tag, so they are skipped. */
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
 * The longest matching name wins, as on GitHub, and a full SHA is tried only after every name.
 * Null means a typo, a short SHA or a deleted branch.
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
