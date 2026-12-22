import { markdownResponse } from '$lib/server/markdown';
import { FRAMEWORK_PATHS, INDEXABLE_PATHS } from '$lib/config/seo';
import type { EntryGenerator, RequestHandler } from './$types';

// Every indexable page as markdown at its own URL plus `.md`, `/index.md` for the home page. Agent
// pages are served by agents/[tool].md and framework pages by ide/[framework].md instead, which
// outrank their page routes.
export const prerender = true;

export const entries: EntryGenerator = () =>
	INDEXABLE_PATHS.filter(
		(path) => !path.startsWith('/agents/') && !FRAMEWORK_PATHS.includes(path)
	).map((path) => ({
		path: path === '/' ? 'index' : path.slice(1)
	}));

export const GET: RequestHandler = ({ params, fetch }) =>
	markdownResponse(params.path === 'index' ? '/' : `/${params.path}`, fetch);
