import { error } from '@sveltejs/kit';
import { frameworkRailItems, resolveFrameworkId } from '$lib/config/frameworks';
import { goingFurther, howItRuns } from '$lib/content/frameworks/shared';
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

// One prerendered page per JavaScript template, the same set `/ide?framework=` accepts.
export const entries: EntryGenerator = () =>
	frameworkRailItems.map(({ id }) => ({ framework: id }));

export const load: PageServerLoad = ({ params }) => {
	const id = resolveFrameworkId(params.framework);
	if (!id) error(404, 'Not found');
	// The shared sections frame the template's own write-up, which may still be empty.
	const parts = [howItRuns(id), writeupFor(id)?.trim(), goingFurther(id)].filter(Boolean);
	return { id, markdown: parts.length ? parts.join('\n\n') : null };
};
