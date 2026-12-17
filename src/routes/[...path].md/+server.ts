import { markdownResponse } from '$lib/server/markdown';
import { AGENT_PAGE, INDEXABLE_PATHS } from '$lib/config/seo';
import type { EntryGenerator, RequestHandler } from './$types';

// Every indexable page as markdown at its own URL plus `.md`, `/index.md` for the home page. Agent
// pages are served by agents/[tool].md instead, which outranks the /agents/[tool] page route.
export const prerender = true;

export const entries: EntryGenerator = () =>
	INDEXABLE_PATHS.filter((path) => !AGENT_PAGE.test(path)).map((path) => ({
		path: path === '/' ? 'index' : path.slice(1)
	}));

export const GET: RequestHandler = ({ params, fetch }) =>
	markdownResponse(params.path === 'index' ? '/' : `/${params.path}`, fetch);
