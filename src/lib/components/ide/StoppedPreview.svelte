<script lang="ts">
	import Icon from '@iconify/svelte';

	let { running = false }: { running?: boolean } = $props();
</script>

<div class="bc-page-bg flex h-full w-full items-center justify-center p-4">
	<div
		class="glass-panel glass-panel-solid w-full max-w-85 rounded-xl border border-bc-border px-6 py-8 text-center"
	>
		<div
			class="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-bc-gold/10 text-bc-gold"
		>
			<Icon icon="mingcute:terminal-box-line" width="22" height="22" />
		</div>
		<h3 class="mb-2 text-[14px] font-semibold text-bc-text">No page to preview</h3>
		<p class="text-[12px] leading-relaxed break-words text-bc-text-muted">
			{#if running}
				The program is running in the Output tab, where you can read its output and type its input.
			{:else}
				The program has finished or failed to build. Check the terminal for its output.
			{/if}
			If your program serves a web page, it will appear here.
		</p>
	</div>
</div>
