/**
 * GitHub URLs are parsed offline, so the clone form can validate as you type. `rest` stays joined:
 * only the remote knows where a ref with slashes ends, so `refs.ts` splits it at boot.
 */

/** What a URL names inside a repo, before the remote resolves it. */
export type RepoTarget =
	| {
			/** `tree` boots a directory; `blob` boots the repo and opens one file. */
			kind: 'tree' | 'blob';
			/**
			 * Ref and the path below it, unsplit (`feat/sitemap/src`, or a SHA). Empty means the
			 * default branch at the root, and only `tree` allows it.
			 */
			rest: string;
	  }
	| {
			kind: 'pull';
			number: number;
	  };

/** A repo, and the slice of it a URL names. */
export type RepoSpec = { owner: string; repo: string } & RepoTarget;

/** Characters allowed in a repo, ref or directory segment. */
const SEGMENT = /^[\w.-]+$/;

/**
 * `commit` and `commits` boot a ref like `tree`; `edit` opens a file like `blob`. `releases` names
 * a build rather than a tree, so it is left out.
 */
const KEYWORDS = new Map<string, 'tree' | 'blob'>([
	['tree', 'tree'],
	['commits', 'tree'],
	['commit', 'tree'],
	['blob', 'blob'],
	['edit', 'blob']
]);

/**
 * Takes a repo, file, commit or pull request URL, a clone URL or `owner/repo`. Null for anything
 * else, so callers refuse it in place.
 */
export function parseGitHubUrl(input: string): RepoSpec | null {
	// A pasted URL can carry newlines or stray spaces; the whole thing is one value.
	const compact = input.trim().replace(/\s+/g, '');

	// Read the `owner/repo#123` shorthand before the `#…` fragment is stripped below.
	const pull = /#(\d+)$/.exec(compact);

	const cleaned = compact
		// Clone URLs in every transport GitHub offers, plus npm's `git+`; only the path matters.
		.replace(/^(?:https?|ssh|git|git\+(?:https?|ssh)):\/\//i, '')
		// The `git@` of `git@github.com:owner/repo.git` and of its `ssh://` spelling.
		.replace(/^[\w.-]+@/, '')
		.replace(/^www\./i, '')
		// `:` is the separator in the scp-like form, `/` everywhere else.
		.replace(/^github\.com[:/]/i, '')
		.replace(/[?#].*$/, '')
		// Slashes first, so `repo.git/` loses its `.git` too.
		.replace(/\/+$/, '')
		.replace(/\.git$/, '');

	const segments = cleaned.split('/').filter(Boolean);
	if (pull && segments.length === 2) segments.push('pull', pull[1]);
	return parseRepoSpec(segments);
}

/** Shared by the `[...spec]` route and the clone form, so both accept the same paths. */
export function parseRepoSpec(segments: string[]): RepoSpec | null {
	const [owner, repo, keyword, ...rest] = segments;
	if (!owner || !repo || !isOwner(owner) || !isSegment(repo)) return null;

	if (keyword === undefined) return { owner, repo, kind: 'tree', rest: '' };

	if (keyword === 'pull') {
		const number = pullNumber(rest[0]);
		// Anything after the number is a GitHub tab, such as `/files`, not part of the ref.
		return number === null ? null : { owner, repo, kind: 'pull', number };
	}

	const kind = KEYWORDS.get(keyword);
	if (!kind || !rest.every(isSegment)) return null;

	// `/tree/main` names a branch's root, but `/blob/main` names no file, so a file needs two.
	if (rest.length < (kind === 'blob' ? 2 : 1)) return null;
	return { owner, repo, kind, rest: rest.join('/') };
}

/** The canonical `owner/repo…` path for a spec. Both a link and the embed's `repo=` use it. */
export function specPath(spec: RepoSpec): string {
	const base = `${spec.owner}/${spec.repo}`;
	if (spec.kind === 'pull') return `${base}/pull/${spec.number}`;
	return spec.rest ? `${base}/${spec.kind}/${spec.rest}` : base;
}

/** Where a spec boots, and the canonical form of every link we generate. */
export function idePath(spec: RepoSpec): string {
	return `/ide/github/${specPath(spec)}`;
}

function pullNumber(segment: string | undefined): number | null {
	if (segment === undefined || !/^\d+$/.test(segment)) return null;
	const number = Number(segment);
	return number > 0 ? number : null;
}

/** GitHub allows no dots in account names, so `gitlab.com/group` fails here, not at clone. */
function isOwner(segment: string): boolean {
	return !segment.includes('.') && isSegment(segment);
}

/** Rejects `.` and `..`, so a path can't climb out of the clone. */
function isSegment(segment: string): boolean {
	return segment !== '.' && segment !== '..' && SEGMENT.test(segment);
}
