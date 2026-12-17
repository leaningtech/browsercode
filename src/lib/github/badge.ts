import { idePath, type RepoSpec } from './parse';

/**
 * The Markdown for a README badge that opens `spec`, tagged so analytics can tell a badge visit
 * from any other link. Pasted elsewhere, so `origin` is the public site, not the current page's.
 */
export function badgeSnippet(spec: RepoSpec, origin: string): string {
	const link = `${origin}${idePath(spec)}?utm_source=badge`;
	return `[![Open in BrowserCode](${origin}/badge.svg)](${link})`;
}
