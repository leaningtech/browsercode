<script lang="ts">
	import Icon from '@iconify/svelte';
	import { marked } from 'marked';
	import { resolve } from '$app/paths';
	import { frameworkConfigs } from '$lib/config/frameworks';
	import { embedUrl, iframeAllow, type EmbedTarget } from '$lib/embed/url';
	import { VIEWS } from '$lib/embed/options';
	import { stackFor } from '$lib/content/frameworks/stack';

	let { data } = $props();

	const config = $derived(frameworkConfigs[data.id]);
	const target: EmbedTarget = $derived({ kind: 'framework', id: data.id });
	const src = $derived(embedUrl(target, VIEWS, false));
	const stack = $derived(stackFor(data.id));

	// The write-ups are our own files, bundled at build time, so they need no sanitizing.
	const html = $derived(
		data.markdown ? marked.parse(data.markdown, { async: false, gfm: true }) : ''
	);
</script>

<div class="bc-page-bg h-full w-full overflow-y-auto text-bc-mist">
	<article class="mx-auto max-w-5xl px-4 pt-16 pb-24 sm:px-8">
		<a
			href={resolve('/ide')}
			class="mb-8 inline-block text-[12.5px] text-bc-text-muted no-underline hover:text-bc-link-hover"
			>← All templates</a
		>

		<div class="mb-8 flex flex-wrap items-center gap-4">
			<Icon icon={config.icon} width="32" height="32" class="shrink-0 text-bc-text" />
			<h1
				class="min-w-0 flex-1 font-display text-3xl font-bold tracking-tight text-bc-text sm:text-4xl"
			>
				{config.label}
			</h1>
			<a
				href="{resolve('/ide')}?framework={data.id}"
				class="flex shrink-0 items-center gap-1.5 rounded-md bg-bc-azure/15 px-3 py-2 text-[13px] font-medium text-bc-azure no-underline transition hover:bg-bc-azure/25"
			>
				<Icon icon="mingcute:external-link-line" width="15" height="15" />
				Open in the IDE
			</a>
		</div>

		<iframe
			{src}
			title="{config.label} in BrowserCode"
			allow={iframeAllow(target)}
			class="mb-12 block h-150 w-full overflow-hidden rounded-xl border border-bc-border bg-bc-abyss"
		></iframe>

		<!-- Side by side on wide screens so the list costs no extra scrolling; stacked below that. -->
		<div class="flex flex-col gap-10 lg:flex-row lg:items-stretch">
			{#if html}
				<!-- The first heading drops its top margin so it lines up with the sidebar. -->
				<div class="docs-prose min-w-0 flex-1 *:first:mt-0">
					<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own bundled markdown -->
					{@html html}
				</div>
			{/if}

			{#if stack.length}
				<aside class="shrink-0 lg:w-64">
					<div class="docs-sticky">
						<h2
							class="mb-3 text-[11.5px] font-semibold tracking-wider text-bc-text-muted uppercase"
						>
							Built with
						</h2>
						<ul class="overflow-hidden rounded-xl border border-bc-border">
							{#each stack as item (item.name)}
								<li class="border-b border-bc-border last:border-b-0">
									<!-- External docs, so resolve() does not apply. -->
									<!-- eslint-disable svelte/no-navigation-without-resolve -->
									<a
										href={item.docs}
										target="_blank"
										rel="noopener noreferrer"
										class="group flex items-center gap-3 px-3.5 py-2.5 no-underline transition hover:bg-bc-tint/5"
									>
										{#if 'image' in item.icon}
											<!-- The logo is a raster, so it can't take `currentColor` itself. Used as a
											     mask over a `currentColor` fill, its shape picks up the same colours as
											     the Iconify icons beside it. -->
											<span
												aria-hidden="true"
												class="h-4.5 w-4.5 shrink-0 bg-current text-bc-icon group-hover:text-bc-text"
												style:mask="url('{item.icon.image}') center / contain no-repeat"
											></span>
										{:else}
											<Icon
												icon={item.icon.name}
												width="18"
												height="18"
												class="shrink-0 text-bc-icon group-hover:text-bc-text"
											/>
										{/if}
										<span class="min-w-0 flex-1">
											<span
												class="block truncate text-[13.5px] font-medium text-bc-text group-hover:text-bc-link-hover"
												>{item.name}</span
											>
											<span class="block text-[12px] leading-snug text-bc-text-muted"
												>{item.role}</span
											>
										</span>
										<Icon
											icon="mingcute:arrow-right-up-line"
											width="14"
											height="14"
											class="shrink-0 text-bc-text-muted opacity-0 transition group-hover:opacity-100"
										/>
									</a>
									<!-- eslint-enable svelte/no-navigation-without-resolve -->
								</li>
							{/each}
						</ul>
					</div>
				</aside>
			{/if}
		</div>
	</article>
</div>
