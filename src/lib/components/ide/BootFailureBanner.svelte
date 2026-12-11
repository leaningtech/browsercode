<script lang="ts">
	import Icon from '@iconify/svelte';

	let { failure, showsOutput }: { failure: string | null; showsOutput: boolean } = $props();
</script>

<div
	role="alert"
	class="flex shrink-0 items-start gap-2.5 border-b border-bc-coral/40 bg-bc-coral/10 px-3 py-2 font-mono text-[11px]"
>
	<Icon icon="mingcute:warning-line" width="14" height="14" class="mt-px shrink-0 text-bc-coral" />
	<div class="min-w-0 flex-1">
		<p class="font-medium text-bc-text">Couldn't start the project</p>
		<p class="mt-0.5 break-words text-bc-text-muted">{failure}</p>
		<p class="mt-0.5 text-bc-text-muted">
			{showsOutput ? 'See Output for details. ' : ''}Reload the page to try again.
		</p>
	</div>
	<button
		onclick={() => location.reload()}
		class="shrink-0 rounded px-2 py-1 text-bc-text transition hover:bg-bc-tint/5"
	>
		Reload
	</button>
</div>
