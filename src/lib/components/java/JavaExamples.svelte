<script lang="ts">
	import Icon from '@iconify/svelte';
	import { resolve } from '$app/paths';
	import { javaGroups, javaRailItems } from '$lib/config/frameworks';
	import { javaGuides } from '$lib/config/java-guides';

	let {
		unknownExample,
		unreadableLink = false
	}: {
		/** Set when ?example= carried something we couldn't resolve, so the picker can say so. */
		unknownExample?: string;
		/** Set when the hash held no project we could read, often a link cut short in copying. */
		unreadableLink?: boolean;
	} = $props();

	function openExample(example: string) {
		window.location.href = `/java?example=${example}`;
	}

	const exampleNames = javaRailItems.map((item) => item.example).join(', ');

	// A hand-built query string can carry anything; keep a long one from stretching the callout.
	let shownExample = $derived(
		unknownExample && unknownExample.length > 32
			? `${unknownExample.slice(0, 32)}…`
			: unknownExample
	);
</script>

{#if unreadableLink || unknownExample}
	<div
		class="mb-4 flex items-start gap-2.5 rounded-lg border border-bc-gold/25 bg-bc-gold/6 px-3 py-2.5 text-left"
	>
		<span
			class="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-bc-gold/12 text-bc-gold"
		>
			<Icon icon="mingcute:alert-line" width="14" height="14" />
		</span>
		<span class="text-[12px] leading-relaxed text-bc-text-muted">
			{#if unreadableLink}
				This link's project couldn't be read. It may have been cut short when it was copied. Pick an
				example below instead.
			{:else}
				There's no example called <span class="font-mono text-bc-text">{shownExample}</span>. Pick
				one below, or use <span class="font-mono text-bc-text">?example=</span> with one of:
				<span class="font-mono text-bc-text">{exampleNames}</span>.
			{/if}
		</span>
	</div>
{/if}

<!-- Same lilac "info" tint as the JavaScript callout, and the same job: it names what this runtime
     does and doesn't give you, so the tabs read as different machines. -->
<div
	class="mb-6 flex items-start gap-2.5 rounded-lg border border-bc-orchid/18 bg-bc-orchid/6 px-3 py-2.5 text-left"
>
	<span
		class="flex h-6 w-6 shrink-0 items-center justify-center rounded-[7px] bg-bc-orchid/12 text-bc-orchid"
	>
		<Icon icon="mingcute:cube-3d-line" width="14" height="14" />
	</span>
	<span class="text-[12px] leading-relaxed text-bc-text-muted">
		Compile and run Java via <a
			href="https://cheerpj.com"
			target="_blank"
			rel="noopener noreferrer"
			class="font-medium text-bc-text underline decoration-bc-orchid/40 underline-offset-2 transition-colors hover:text-bc-link-hover hover:decoration-bc-link-hover"
			>CheerpJ</a
		>, a full JVM in WebAssembly. Both the Java compiler (<span class="font-mono">javac</span>) and
		the compiled applications run in your tab. Swing and AWT windows draw in the Display. Nothing is
		installed on your computer. You can Share at any time a link holding a snapshot of the project.
		This is an evolution of JavaFiddle, our previous Java playground.
	</span>
</div>

<!-- One heading per group rather than a single "Examples" wall: twelve buttons in registry order
     gave nothing to scan by, and every label used to open with the same word. -->
{#each javaGroups as group (group.id)}
	<div class="mb-5 last:mb-0">
		<div class="mb-2 text-[11px] font-medium tracking-widest text-bc-mist/40 uppercase">
			{group.label}
		</div>
		<div class="grid grid-cols-2 gap-2 sm:grid-cols-3">
			{#each group.items as item (item.id)}
				<button
					onclick={() => openExample(item.example)}
					class="glass-panel flex items-center gap-2 rounded-lg border border-bc-border px-3 py-2 text-left text-[13px] text-bc-mist transition hover:border-bc-tint/30"
				>
					<Icon icon={item.icon} width="16" height="16" class="shrink-0" />
					<span class="truncate">{item.label}</span>
				</button>
			{/each}
		</div>
	</div>
{/each}

<div class="mt-5">
	<div class="mb-2 text-[11px] font-medium tracking-widest text-bc-mist/40 uppercase">Guides</div>
	<div class="grid grid-cols-1 gap-2 sm:grid-cols-2">
		{#each javaGuides as guide (guide.path)}
			<a
				href={resolve(guide.path)}
				class="glass-panel flex items-center gap-2 rounded-lg border border-bc-border px-3 py-2 text-[13px] text-bc-mist transition hover:border-bc-tint/30"
			>
				<Icon icon="mingcute:book-2-line" width="16" height="16" class="shrink-0" />
				<span class="truncate">{guide.query}</span>
			</a>
		{/each}
	</div>
</div>
