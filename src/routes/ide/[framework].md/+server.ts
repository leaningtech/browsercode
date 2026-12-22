import { markdownResponse } from '$lib/server/markdown';
import { FRAMEWORK_PATHS } from '$lib/config/seo';
import type { EntryGenerator, RequestHandler } from './$types';

// The framework pages' markdown. Its own route because /ide/[framework] would otherwise claim
// /ide/nuxt.md as a page; see [...path].md for the rest.
export const prerender = true;

export const entries: EntryGenerator = () =>
	FRAMEWORK_PATHS.map((path) => ({ framework: path.slice('/ide/'.length) }));

export const GET: RequestHandler = ({ params, fetch }) =>
	markdownResponse(`/ide/${params.framework}`, fetch);
