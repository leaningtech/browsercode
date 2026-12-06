/**
 * Turns anything that names a GitHub repo — a pasted URL, a clone URL, an `owner/repo` shorthand
 * — into the `/ide/github/…` path that boots it.
 *
 * Parsing is synchronous and never touches the network, so the Clone action can tell as you type
 * whether an input is cloneable. That is also its limit: a URL says *what* a repo is called, but
 * only the remote knows where a ref's name ends and a sub-directory's path begins, because a
 * branch may itself contain slashes. So `rest` is left joined here and split at boot, against the
 * refs the remote advertises — which is also where a commit SHA is told from a branch name (see
 * `refs.ts` and `repo-source.ts`).
 */

/** What a URL names inside a repo, before anything is resolved against the remote. */
export type RepoTarget =
	| {
			/** `tree` boots a directory; `blob` boots the repo and opens one file. */
			kind: 'tree' | 'blob';
			/**
			 * Ref and the path below it, still joined, exactly as they followed `/tree/` or
			 * `/blob/`: `main`, `feat/sitemap`, `main/packages/app`, `main/src/app.ts`, or a commit
			 * SHA. Empty names the default branch at the root, and only `tree` allows it.
			 */
			rest: string;
	  }
	| {
			kind: 'pull';
			/** The pull request's number; it boots from `refs/pull/<number>/head`. */
			number: number;
	  };

/** A repo, and the slice of it a URL names. */
export type RepoSpec = { owner: string; repo: string } & RepoTarget;

/** Characters allowed in a repo, ref or directory segment. */
const SEGMENT = /^[\w.-]+$/;

/**
 * Every GitHub path keyword we boot, and what it means here.
 *
 * `tree`, `commits` and `commit` all name a ref to boot at — a branch, a tag or a commit SHA,
 * told apart against the remote rather than here. `blob` and `edit` name one file at a ref; they
 * are the same GitHub page one click apart, and both get pasted. `releases` is deliberately
 * absent, naming a build rather than a tree, and `pull` is handled on its own below because it
 * carries a number where these carry a path.
 */
const KEYWORDS = new Map<string, 'tree' | 'blob'>([
	['tree', 'tree'],
	['commits', 'tree'],
	['commit', 'tree'],
	['blob', 'blob'],
	['edit', 'blob']
]);

/**
 * Parses a pasted GitHub URL, a clone URL in any of GitHub's transports, or an `owner/repo`
 * shorthand. Returns null when the input isn't a shape we can boot, so callers can say so in
 * place rather than navigating to a dead route.
 */
export function parseGitHubUrl(input: string): RepoSpec | null {
	// A pasted URL can carry newlines or stray spaces; the whole thing is one value.
	const compact = input.trim().replace(/\s+/g, '');

	// `owner/repo#123` is how a pull request is written in prose. Read it before the fragment is
	// dropped below along with the `#readme` and `?tab=…` that ride on URLs copied from GitHub.
	const pull = /#(\d+)$/.exec(compact);

	const cleaned = compact
		// Clone URLs come in every transport GitHub offers; only the path after the host matters.
		.replace(/^(?:https?|ssh|git|git\+https?):\/\//, '')
		// The `git@` of `git@github.com:owner/repo.git` and of its `ssh://` spelling.
		.replace(/^[\w.-]+@/, '')
		.replace(/^www\./, '')
		// `:` is the separator in the scp-like form, `/` everywhere else.
		.replace(/^github\.com[:/]/, '')
		.replace(/[?#].*$/, '')
		.replace(/\.git$/, '')
		.replace(/\/+$/, '');

	const segments = cleaned.split('/').filter(Boolean);
	// A bare `owner/repo` carrying a number is that repo's pull request.
	if (pull && segments.length === 2) segments.push('pull', pull[1]);
	return parseRepoSpec(segments);
}

/**
 * The grammar itself, over already-split path segments. The `/ide/github/[...spec]` route and the
 * clone form both come through here, so there is one answer to what a bootable path looks like.
 */
export function parseRepoSpec(segments: string[]): RepoSpec | null {
	const [owner, repo, keyword, ...rest] = segments;
	if (!owner || !repo || !isOwner(owner) || !isSegment(repo)) return null;

	// `owner/repo` alone: the repo's default branch, whatever the remote says it is.
	if (keyword === undefined) return { owner, repo, kind: 'tree', rest: '' };

	if (keyword === 'pull') {
		const number = pullNumber(rest[0]);
		// Anything after the number is the tab GitHub happened to be on — `/files`, `/commits` —
		// which describes its own UI, not the ref, so it is ignored rather than refused.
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

/** A positive pull request number, or null for anything else in that position. */
function pullNumber(segment: string | undefined): number | null {
	if (segment === undefined || !/^\d+$/.test(segment)) return null;
	const number = Number(segment);
	return number > 0 ? number : null;
}

/**
 * A GitHub account name. Dots are the giveaway that an input named some other host, since GitHub
 * allows none in a user or organization name — without this, `gitlab.com/group` would parse as the
 * owner `gitlab.com` and only fail once the clone had already started.
 */
function isOwner(segment: string): boolean {
	return !segment.includes('.') && isSegment(segment);
}

/** One path segment, with no traversal and nothing the route or a git ref would refuse. */
function isSegment(segment: string): boolean {
	return segment !== '.' && segment !== '..' && SEGMENT.test(segment);
}
