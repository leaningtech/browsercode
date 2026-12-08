import { error } from '@sveltejs/kit';
import { frameworkRailItems, resolveFrameworkId } from '$lib/config/frameworks';
import { goingFurther, howItRuns } from '$lib/content/frameworks/shared';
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

function tryThis(id: string): string | null {
	const steps = tryThese[`/src/lib/content/frameworks/try/${id}.md`]?.trim();
	return steps ? `## Try this\n\nThe project above is live: edit it there.\n\n${steps}` : null;
}

// One prerendered page per JavaScript template, the same set `/ide?framework=` accepts.
export const entries: EntryGenerator = () =>
	frameworkRailItems.map(({ id }) => ({ framework: id }));

export const load: PageServerLoad = ({ params }) => {
	const id = resolveFrameworkId(params.framework);
	if (!id) error(404, 'Not found');
	// Steps to try first, then the shared sections framing the template's own write-up.
	const parts = [tryThis(id), howItRuns(id), writeupFor(id)?.trim(), goingFurther(id)].filter(
		Boolean
	);
	const packages = stackFor(id).flatMap((item) => (item.pkg ? [item.pkg] : []));
	return {
		id,
		markdown: parts.length ? parts.join('\n\n') : null,
		versions: lockedVersions(id, packages)
	};
};
