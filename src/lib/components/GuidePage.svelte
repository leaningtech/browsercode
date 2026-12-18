<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import { resolve } from '$app/paths';
	import EmbedDemo from '$lib/components/docs/EmbedDemo.svelte';
	import type { AgentGuidePath } from '$lib/config/agent-guides';
	import type { JavaGuidePath } from '$lib/config/java-guides';

	type Link = { href: string; label: string };
	type Guide = {
		path: AgentGuidePath | JavaGuidePath;
		query: string;
		description: string;
	};
	type Props = {
		guide: Guide;
		/** Every guide of the section; the others are linked at the end. */
		guides: Guide[];
		back: Link;
		start: Link;
		all?: Link;
		docs: Link;
		embed: { title: string; description: string; query: string; note: string };
		moreHeading: string;
		children: Snippet;
	};

	let { guide, guides, back, start, all, docs, embed, moreHeading, children }: Props = $props();

	let related = $derived([
		...guides
			.filter((g) => g.path !== guide.path)
			.map((g) => ({ href: resolve(g.path), label: g.query, icon: 'mingcute:arrow-right-line' })),
		{ ...docs, icon: 'mingcute:book-2-line' }
	]);
</script>

<!-- Callers pass hrefs already through resolve(). -->
<!-- eslint-disable svelte/no-navigation-without-resolve -->
<div class="bc-page-bg h-full w-full overflow-y-auto text-bc-mist">
	<!-- One <article> around everything: the markdown copy is cut from it, heading included. -->
	<article class="docs-prose mx-auto max-w-240 px-[18px] pt-12 pb-24 sm:px-8 sm:pt-16">
		<div class="sm:max-w-176">
			<!-- On the wrapper: markdown.ts's link rule outranks its skip list. -->
			<div data-md-skip class="mb-6">
				<a
					href={back.href}
					data-sveltekit-reload
					class="inline-flex items-center gap-1.5 text-[12.5px] text-bc-text-muted! no-underline transition hover:text-bc-link-hover!"
				>
					<Icon icon="mingcute:arrow-left-line" width="13" height="13" />
					{back.label}
				</a>
			</div>
			<h1
				class="mb-3 font-display text-[30px] font-bold tracking-tight text-bc-text sm:text-[37.6px]"
			>
				{guide.query}
			</h1>
			<p class="mb-7! text-[15px]! leading-relaxed! text-bc-text-muted">{guide.description}</p>

			<!-- Full page loads: a client-side navigation would leave the runtime half set up. -->
			<p class="flex flex-wrap items-center gap-x-5 gap-y-3">
				<a
					href={start.href}
					data-sveltekit-reload
					class="inline-flex items-center gap-2 rounded-md bg-bc-azure/90 px-4 py-2 text-[14px] font-medium text-bc-abyss! no-underline transition hover:bg-bc-azure"
				>
					<Icon icon="mingcute:play-fill" width="15" height="15" />
					{start.label}
				</a>
				{#if all}
					<a href={all.href} data-sveltekit-reload>{all.label}</a>
				{/if}
			</p>
		</div>

		<!-- Nothing here for the markdown copy to keep. -->
		<div data-md-skip class="mt-10 mb-12">
			<EmbedDemo {...embed} height={560} showQuery={false} />
		</div>

		<div class="sm:max-w-176">
			{@render children()}

			<h2>{moreHeading}</h2>
			<div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
				{#each related as card (card.href)}
					<a
						href={card.href}
						class="flex items-center gap-3 rounded-xl border border-bc-border px-[16px] py-[14px] no-underline transition hover:border-bc-azure/40"
					>
						<span class="min-w-0 flex-1 truncate text-[14px] font-medium text-bc-text">
							{card.label}
						</span>
						<Icon icon={card.icon} width="16" height="16" class="shrink-0" />
					</a>
				{/each}
			</div>
		</div>
	</article>
</div>
