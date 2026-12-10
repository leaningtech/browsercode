<script lang="ts">
	import type { LessonPlayer } from './player.svelte';

	let {
		player,
		size,
		record = false
	}: { player: LessonPlayer; size: number; record?: boolean } = $props();
</script>

<pre class="console" style="font-size: {size}px">{#each player.output as chunk, i (i)}<span
			class={chunk.kind}>{chunk.text}</span
		>{/each}{#if player.javaStatus === 'compiling' && player.output.length === 0}<span class="info"
			>Compiling…</span
		>{:else if player.javaStatus === 'loading' && !record && player.output.length === 0}<span
			class="info">Starting Java…</span
		>{/if}</pre>

<style>
	.console {
		margin: 0;
		white-space: pre-wrap;
		word-break: break-word;
		font-family: var(--mono);
		color: #f2f4f7;
	}
	.console .input {
		color: #b8eef4;
	}
	.console .compiler {
		color: #f27474;
	}
	.console .info {
		color: #848e9c;
	}
</style>
