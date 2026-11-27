import { ORIGIN, llmsPages, markdownPath } from '$lib/config/seo';
import type { RequestHandler } from './$types';

/**
 * /llms-full.txt: /llms.txt followed by every page's markdown companion, for an assistant that
 * would rather read the whole site in one request than follow links.
 */
export const prerender = true;

export const GET: RequestHandler = async ({ fetch }) => {
	const read = async (path: string) => {
		const response = await fetch(path);
		if (!response.ok) throw new Error(`${path}: ${response.status}`);
		return (await response.text()).trim();
	};
	const pages = await Promise.all(
		llmsPages().map(
			async ({ path }) => `<!-- ${ORIGIN}${path} -->\n\n${await read(markdownPath(path))}`
		)
	);
	const body = [await read('/llms.txt'), ...pages].join('\n\n---\n\n');
	return new Response(`${body}\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
