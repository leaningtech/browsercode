import { error } from '@sveltejs/kit';
import { allLessons, findLesson } from '$lib/learn/lessons';
import type { EntryGenerator, PageLoad } from './$types';

export const entries: EntryGenerator = () => allLessons.map(({ id }) => ({ id }));

export const load: PageLoad = ({ params }) => {
	const lesson = findLesson(params.id);
	if (!lesson) error(404, `There's no lesson ${params.id}.`);
	return { lesson };
};
