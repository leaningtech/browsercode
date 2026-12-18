import { markdownResponse } from '$lib/server/markdown';
import { AGENT_PAGE, INDEXABLE_PATHS } from '$lib/config/seo';
import type { EntryGenerator, RequestHandler } from './$types';

// The agent pages' markdown. Its own route because /agents/[tool] would otherwise claim
// /agents/claude.md as a page; see [...path].md for the rest.
export const prerender = true;

export const entries: EntryGenerator = () =>
	INDEXABLE_PATHS.filter((path) => AGENT_PAGE.test(path)).map((path) => ({
		tool: path.slice('/agents/'.length)
	}));

export const GET: RequestHandler = ({ params, fetch }) =>
	markdownResponse(`/agents/${params.tool}`, fetch);
