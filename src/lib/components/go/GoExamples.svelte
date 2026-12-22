<script lang="ts">
	import Icon from '@iconify/svelte';
	import { goRailItems } from '$lib/config/frameworks';

	let {
		unknownExample
	}: {
		/** Set when ?example= carried something we couldn't resolve, so the picker can say so. */
		unknownExample?: string;
	} = $props();

	function openExample(example: string) {
		window.location.href = `/go?example=${example}`;
	}

	const exampleNames = goRailItems.map((item) => item.example).join(', ');

	// A hand-built query string can carry anything; keep a long one from stretching the callout.
	let shownExample = $derived(
		unknownExample && unknownExample.length > 32
			? `${unknownExample.slice(0, 32)}…`
			: unknownExample
	);
</script>

{#if unknownExample}
	<div
		class="mb-4 flex items-start gap-2.5 rounded-lg border border-bc-gold/25 bg-bc-gold/6 px-3 py-2.5 text-left"
	>
		<span
			class="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-bc-gold/12 text-bc-gold"
		>
			<Icon icon="mingcute:alert-line" width="14" height="14" />
		</span>
		<span class="text-[12px] leading-relaxed text-bc-text-muted">
			There's no example called <span class="font-mono text-bc-text">{shownExample}</span>. Pick one
			below, or use <span class="font-mono text-bc-text">?example=</span> with one of:
			<span class="font-mono text-bc-text">{exampleNames}</span>.
		</span>
	</div>
{/if}

<div
	class="mb-6 flex items-start gap-2.5 rounded-lg border border-bc-orchid/18 bg-bc-orchid/6 px-3 py-2.5 text-left"
>
	<span
		class="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-bc-orchid/12 text-bc-orchid"
	>
		<Icon icon="mingcute:cube-3d-line" width="14" height="14" />
	</span>
	<span class="text-[12px] leading-relaxed text-bc-text-muted">
		Build and run Go in a <a
			href="https://browserpod.io/?utm_source=browsercode&utm_medium=referral&utm_content=go-examples"
			target="_blank"
			rel="noopener noreferrer"
			class="font-medium text-bc-text underline decoration-bc-orchid/40 underline-offset-2 transition-colors hover:text-bc-link-hover hover:decoration-bc-link-hover"
			>BrowserPod</a
		>
		sandbox. The Go toolchain compiles your program to WebAssembly in this tab, and Run rebuilds and restarts
		it. The terminal has <span class="font-mono">go</span> itself. Nothing installs on your machine. Sharing
		Go projects and running Go repos from GitHub are not available yet.
	</span>
</div>

<div class="mb-2 text-[11px] font-medium tracking-widest text-bc-mist/40 uppercase">Examples</div>
<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
	{#each goRailItems as item (item.id)}
		<button
			onclick={() => openExample(item.example)}
			class="glass-panel flex items-center gap-2 rounded-lg border border-bc-border px-3 py-2 text-left text-[13px] text-bc-mist transition hover:border-bc-tint/30"
		>
			<Icon icon={item.icon} width="16" height="16" class="shrink-0" />
			<span class="truncate">{item.label}</span>
		</button>
	{/each}
</div>
