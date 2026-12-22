<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { IdeSession } from '$lib/ide/session.svelte';

	// Holds the preview's place in a session that waits for Run, so the first download is the
	// reader's choice.
	let { session }: { session: IdeSession } = $props();

	const DEFAULT_PROMPT =
		'Press Run to build and start the project. The first run downloads the tools it needs and might take a few minutes.';

	let ready = $derived(session.phase === 'ready');
</script>

<div class="bc-page-bg flex h-full w-full items-center justify-center p-4">
	<div
		class="glass-panel glass-panel-solid w-full max-w-85 rounded-xl border border-bc-border px-6 py-8 text-center"
	>
		<button
			onclick={() => session.run()}
			disabled={!ready}
			class="mx-auto mb-4 inline-flex items-center gap-1.5 rounded-md bg-bc-azure/90 px-4 py-2 text-[13px] font-medium text-bc-abyss transition hover:bg-bc-azure disabled:cursor-not-allowed disabled:opacity-60"
		>
			<Icon icon="mingcute:play-fill" width="14" height="14" />
			{ready ? 'Run' : 'Starting…'}
		</button>
		<p class="text-[12px] leading-relaxed break-words text-bc-text-muted">
			{session.source.runPrompt ?? DEFAULT_PROMPT}
		</p>
	</div>
</div>
