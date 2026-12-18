<script lang="ts">
	import { page } from '$app/stores';
	import LessonView from '$lib/learn/LessonView.svelte';

	let { data } = $props();

	// `?record` is the frame a recorder captures for video; visitors never see it.
	const mode = $page.url.searchParams.has('record') ? 'record' : 'live';
</script>

{#key data.lesson.id}
	<LessonView lesson={data.lesson} {mode} />
{/key}
