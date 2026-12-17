<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import { resolve } from '$app/paths';
	import EmbedDemo from '$lib/components/docs/EmbedDemo.svelte';
	import { findDocsEntry } from '$lib/config/docs';
	import { frameworkConfigs } from '$lib/config/frameworks';
	import { findJavaGuide, javaGuides, type JavaGuidePath } from '$lib/config/java-guides';

	let { path, children }: { path: JavaGuidePath; children: Snippet } = $props();

	let guide = $derived(findJavaGuide(path)!);
	const docs = findDocsEntry('/docs/ide/java')!;
	let related = $derived([
		...javaGuides
			.filter((g) => g.path !== path)
			.map((g) => ({ href: resolve(g.path), label: g.query, icon: 'mingcute:arrow-right-line' })),
		{ href: resolve('/docs/ide/java'), label: docs.label, icon: 'mingcute:book-2-line' }
	]);
</script>

<div class="bc-page-bg h-full w-full overflow-y-auto text-bc-mist">
	<!-- One <article> around everything: the markdown copy is cut from it, heading included. The
	     text keeps the docs' reading width; only the embed runs wider, from the same left edge. -->
	<article class="docs-prose mx-auto max-w-240 px-[18px] pt-12 pb-24 sm:px-8 sm:pt-16">
		<div class="sm:max-w-176">
			<!-- Chrome, not content: the markdown copy must open on the <h1>. On the wrapper, because
			     markdown.ts's link rule outranks its skip list. -->
			<div data-md-skip class="mb-6">
				<a
					href={resolve('/java')}
					data-sveltekit-reload
					class="inline-flex items-center gap-1.5 text-[12.5px] text-bc-text-muted! no-underline transition hover:text-bc-link-hover!"
				>
					<Icon icon="mingcute:arrow-left-line" width="13" height="13" />
					Java playground
				</a>
			</div>
			<h1
				class="mb-3 font-display text-[30px] font-bold tracking-tight text-bc-text sm:text-[37.6px]"
			>
				{guide.query}
			</h1>
			<p class="mb-7! text-[15px]! leading-relaxed! text-bc-text-muted">{guide.description}</p>

			<!-- Full page loads: the playground boots CheerpJ, which a client-side navigation would
			     leave half set up. -->
			<p class="flex flex-wrap items-center gap-x-5 gap-y-3">
				<a
					href="{resolve('/java')}?example={frameworkConfigs[guide.run].example}"
					data-sveltekit-reload
					class="inline-flex items-center gap-2 rounded-md bg-bc-azure/90 px-4 py-2 text-[14px] font-medium text-bc-abyss! no-underline transition hover:bg-bc-azure"
				>
					<Icon icon="mingcute:play-fill" width="15" height="15" />
					Run it now
				</a>
				<a href={resolve('/java')} data-sveltekit-reload>See every Java example</a>
			</p>
		</div>

		<!-- Chrome, not content: a sandbox to start, with nothing for the markdown copy to keep. -->
		<div data-md-skip class="mt-10 mb-12">
			<EmbedDemo
				title={frameworkConfigs[guide.run].label}
				description={guide.caption}
				query="runtime=cheerpj&framework={frameworkConfigs[guide.run].example}"
				height={560}
				showQuery={false}
				note="Starts the example in this page. Only one Java project can run at a time, so close any other BrowserCode tab that is running Java first."
			/>
		</div>

		<div class="sm:max-w-176">
			{@render children()}

			<h2>Examples</h2>
			<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
				{#each guide.examples as id (id)}
					<a
						href="{resolve('/java')}?example={frameworkConfigs[id].example}"
						data-sveltekit-reload
						class="glass-panel flex items-center gap-2 rounded-lg border border-bc-border px-[12px] py-[8px] text-[13px] text-bc-mist! no-underline transition hover:border-bc-tint/30"
					>
						<Icon icon={frameworkConfigs[id].icon} width="16" height="16" class="shrink-0" />
						<span>{frameworkConfigs[id].label}</span>
					</a>
				{/each}
			</div>

			<h2>Questions</h2>
			<h3>Which Java versions can I use?</h3>
			<p>
				Java 8, 11, 17, 21 and 25. Use the header to switch between them. Examples start on Java 25.
			</p>
			<h3>Do Swing and AWT work?</h3>
			<p>Yes. AWT and Swing windows are drawn in the Display, next to the editor.</p>
			<h3>Can I share my code?</h3>
			<p>
				Yes. <strong>Share</strong> encodes the project in a link, including the files, the Java version
				and the selected main class. Nothing is stored on a server.
			</p>

			<h2>Limits</h2>
			<div class="docs-note">
				<p>
					One Java project at a time. If you open a second Java tab, it offers to take over the
					session.
				</p>
				<p>
					Java projects have no shell and no package manager yet, so only the standard library is
					available. Dependency support is planned.
				</p>
				<p>
					Projects are stored in your browser. To keep one, download it as a zip from the Files
					pane, or use <strong>Share</strong> to save it as a link.
				</p>
			</div>

			<h2>More Java guides</h2>
			<!-- The same card as the docs' "Next" link. -->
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
