import { version } from '../../../package.json';
import { FRAMEWORK_PATHS, ORIGIN, llmsPages, markdownPath } from '$lib/config/seo';
import source from './llms.md?raw';

/**
 * /llms.txt: the guide for AI assistants. The prose lives beside this file in llms.md and is
 * edited by hand; the version and the **Pages** list are filled in at build time, so the list is
 * always every page in the sitemap and never a page that is not. Framework pages get their own
 * heading, **Framework playgrounds**.
 */
export const prerender = true;

export function GET() {
	const line = ({ path, name, description }: ReturnType<typeof llmsPages>[number]) =>
		`- [${name}](${ORIGIN}${markdownPath(path)}): ${description} Page: ${ORIGIN}${path}`;
	const all = llmsPages();
	const isFramework = (page: { path: string }) => FRAMEWORK_PATHS.includes(page.path);
	const pages = all
		.filter((page) => !isFramework(page))
		.map(line)
		.join('\n');
	const frameworks = all.filter(isFramework).map(line).join('\n');
	const body = source
		.replace('{{version}}', version)
		.replace('{{pages}}', pages)
		.replace('{{frameworks}}', frameworks);
	return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
