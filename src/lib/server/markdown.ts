import TurndownService from 'turndown';
import { gfm } from 'turndown-plugin-gfm';
import { error } from '@sveltejs/kit';
import { COMPANIONS, INDEXABLE_PATHS, ORIGIN, SITE_NAME, metaForPath } from '$lib/config/seo';

/**
 * Turns a prerendered page into the markdown served at its URL plus `.md`, so an agent reads the
 * same words a person does without the chrome around them.
 *
 * Only the page's own content is converted: a docs page's <article>, or else the layout's <main>,
 * which leaves out the sidebar, the footer and the announcement bar. Anything a person would see
 * but an agent has no use for is dropped: icons, images, buttons, forms, and whatever the page
 * marks `aria-hidden` or `data-md-skip`.
 */
const turndown = new TurndownService({
	headingStyle: 'atx',
	codeBlockStyle: 'fenced',
	bulletListMarker: '-',
	emDelimiter: '*'
});
turndown.use(gfm);
// `svg` is not an HTML tag name to turndown's types, so it goes by node name instead.
turndown.remove(['script', 'style', 'button', 'form', 'input', 'select', 'iframe']);
turndown.remove((node) => node.nodeName.toLowerCase() === 'svg');
// A rule rather than remove(): turndown's own image rule outranks its remove list.
turndown.addRule('noImages', { filter: 'img', replacement: () => '' });
turndown.remove(
	(node) =>
		node.getAttribute?.('aria-hidden') === 'true' || node.hasAttribute?.('data-md-skip') === true
);
// Root-relative links would resolve against wherever the markdown ended up, so make them absolute.
turndown.addRule('absoluteLinks', {
	filter: (node) => node.nodeName === 'A' && !!node.getAttribute('href'),
	replacement: (content, node) => {
		// Cards wrap a title and a hint in one link; keep the link on one line, as its own paragraph.
		const text = content.replace(/\s+/g, ' ').trim();
		if (!text) return '';
		const element = node as HTMLElement;
		const href = element.getAttribute('href')!;
		const url = href.startsWith('/') ? `${ORIGIN}${href}` : href;
		if (url.startsWith('#')) return text;
		const isCard = !!element.querySelector('div, p, span span');
		return isCard ? `\n\n- [${text}](${url})\n\n` : `[${text}](${url})`;
	}
});

/** The outermost `<tag …>…</tag>` in the page, assuming it is not nested inside itself. */
function slice(html: string, tag: string): string | null {
	const start = html.search(new RegExp(`<${tag}[\\s>]`));
	const end = html.lastIndexOf(`</${tag}>`);
	return start === -1 || end < start ? null : html.slice(start, end + tag.length + 3);
}

/** Pushes every heading down a level, outside code blocks, to nest a page under another's <h1>. */
function demoteHeadings(markdown: string): string {
	let fenced = false;
	return markdown
		.split('\n')
		.map((line) => {
			if (line.startsWith('```')) fenced = !fenced;
			return !fenced && /^#{1,5} /.test(line) ? `#${line}` : line;
		})
		.join('\n');
}

export function htmlToMarkdown(html: string): string {
	const content = slice(html, 'article') ?? slice(html, 'main') ?? '';
	return turndown
		.turndown(content)
		.replace(/\n{3,}/g, '\n\n')
		.trim();
}

/**
 * The markdown companion of an indexable page, served at the page's URL plus `.md`.
 *
 * App pages (COMPANIONS) render nothing without JavaScript, so theirs says what the page is and
 * then carries the docs page that explains it.
 */
/** Under every companion's heading, so an agent landing on one page can find the rest. */
const INDEX_LINE = `Index of every BrowserCode page: ${ORIGIN}/llms.txt`;

export async function markdownResponse(path: string, fetch: typeof globalThis.fetch) {
	if (!INDEXABLE_PATHS.includes(path)) error(404, 'Not found');

	const companion = COMPANIONS[path];
	const response = await fetch(companion ?? path);
	if (!response.ok) error(500, `Could not render ${companion ?? path}: ${response.status}`);
	const body = htmlToMarkdown(await response.text());

	const { title, description } = metaForPath(path);
	const heading = title.replace(` | ${SITE_NAME}`, '');
	let parts: string[];
	if (companion) {
		parts = [
			`# ${heading}`,
			`> ${description}`,
			`${ORIGIN}${path} is an app: it runs in the browser tab and needs JavaScript, so open it in a desktop browser. What follows is its guide, also at ${ORIGIN}${companion}.`,
			INDEX_LINE,
			'---',
			demoteHeadings(body)
		];
	} else {
		// A prerendered page's own <h1> already heads its markdown; put the summary under it.
		const [first, ...rest] = body.split('\n');
		const hasHeading = first.startsWith('# ');
		const content = hasHeading ? rest.join('\n').trim() : body;
		parts = [
			hasHeading ? first : `# ${heading}`,
			// Docs pages already open with their description as a lead paragraph.
			...(content.startsWith(description) ? [] : [`> ${description}`]),
			`Source: ${ORIGIN}${path}`,
			INDEX_LINE,
			content
		];
	}

	return new Response(`${parts.join('\n\n')}\n`, {
		headers: { 'Content-Type': 'text/markdown; charset=utf-8' }
	});
}
