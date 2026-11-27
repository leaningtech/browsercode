import { version } from '../../../package.json';
import { ORIGIN, llmsPages, markdownPath } from '$lib/config/seo';
import source from './llms.md?raw';

/**
 * /llms.txt: the guide for AI assistants. The prose lives beside this file in llms.md and is
 * edited by hand; the version and the **Pages** list are filled in at build time, so the list is
 * always every page in the sitemap and never a page that is not.
 */
export const prerender = true;

export function GET() {
	const pages = llmsPages()
		.map(
			({ path, name, description }) =>
				`- [${name}](${ORIGIN}${path}): ${description} Markdown: ${ORIGIN}${markdownPath(path)}`
		)
		.join('\n');
	const body = source.replace('{{version}}', version).replace('{{pages}}', pages);
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
