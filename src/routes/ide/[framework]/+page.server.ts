import { error } from '@sveltejs/kit';
import { frameworkRailItems, resolveFrameworkId } from '$lib/config/frameworks';
import { howItRuns } from '$lib/content/frameworks/shared';
import { stackFor } from '$lib/content/frameworks/stack';
import { lockedVersions } from '$lib/content/frameworks/versions';
import type { EntryGenerator, PageServerLoad } from './$types';

/**
 * One markdown write-up per template, keyed by its id:
 * `src/lib/content/frameworks/nuxt.md` for `/ide/nuxt`.
 */
const writeups = import.meta.glob<string>('/src/lib/content/frameworks/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

function writeupFor(id: string): string | null {
	return writeups[`/src/lib/content/frameworks/${id}.md`] ?? null;
}

/** A few edits to make in the embedded IDE: `src/lib/content/frameworks/try/nuxt.md`. */
const tryThese = import.meta.glob<string>('/src/lib/content/frameworks/try/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
});

type TryStep = {
	/** The bold lead-in, without its markers or full stop: "Edit the page". */
	title: string;
	/** The rest of the step, as markdown: paragraphs and fenced code blocks. */
	body: string;
};

/**
 * Splits the numbered list into its steps: `1. **Title.** What to do.`, with any code blocks or
 * further paragraphs indented under it.
 */
function tryThis(id: string): TryStep[] {
	const steps = tryThese[`/src/lib/content/frameworks/try/${id}.md`]?.trim();
	if (!steps) return [];
	return steps.split(/^\d+\.\s+/m).flatMap((step) => {
		// Drop the list item's indent, so code blocks come out as code and not as nested content.
		const text = step.replace(/^ {1,3}/gm, '').trim();
		if (!text) return [];
		const lead = /^\*\*(.+?)\.?\*\*\s*/.exec(text);
		return [
			lead ? { title: lead[1], body: text.slice(lead[0].length) } : { title: '', body: text }
		];
	});
}

// Static content: rendered at build time so crawlers and agents read it without JavaScript.
export const ssr = true;

// One prerendered page per JavaScript template, the same set `/ide?framework=` accepts.
export const entries: EntryGenerator = () =>
	frameworkRailItems.map(({ id }) => ({ framework: id }));

export const load: PageServerLoad = ({ params }) => {
	const id = resolveFrameworkId(params.framework);
	if (!id) error(404, 'Not found');
	// The shared section, then the template's own write-up.
	const parts = [howItRuns(id), writeupFor(id)?.trim()].filter(Boolean);
	const packages = stackFor(id).flatMap((item) => (item.pkg ? [item.pkg] : []));
	return {
		id,
		markdown: parts.length ? parts.join('\n\n') : null,
		steps: tryThis(id),
		versions: lockedVersions(id, packages)
	};
};
