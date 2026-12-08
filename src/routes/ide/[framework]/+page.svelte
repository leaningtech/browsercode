<script lang="ts">
	import Icon from '@iconify/svelte';
	import { marked } from 'marked';
	import { resolve } from '$app/paths';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { frameworkConfigs, frameworkRailItems } from '$lib/config/frameworks';
	import { embedSnippet, embedUrl, iframeAllow, type EmbedTarget } from '$lib/embed/url';
	import { VIEWS } from '$lib/embed/options';
	import { stackFor } from '$lib/content/frameworks/stack';

	let { data } = $props();

	/** The page scrolls in this container, not the window, so SvelteKit's own reset misses it. */
	let scroller: HTMLDivElement;

	// Moving to another template reuses this component, which would keep the old scroll position.
	afterNavigate(() => scroller?.scrollTo({ top: 0 }));

	const config = $derived(frameworkConfigs[data.id]);
	const target: EmbedTarget = $derived({ kind: 'framework', id: data.id });
	const src = $derived(embedUrl(target, VIEWS, false));
	const stack = $derived(stackFor(data.id));
	const others = $derived(frameworkRailItems.filter((item) => item.id !== data.id));
	const snippet = $derived(embedSnippet(`${page.url.origin}${src}`, target, 600));
	const EMBED_HEADERS = `Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp`;

	let copied = $state<'snippet' | 'headers' | null>(null);

	async function copy(what: 'snippet' | 'headers', text: string): Promise<void> {
		try {
			await navigator.clipboard.writeText(text);
			copied = what;
			setTimeout(() => (copied = null), 1500);
		} catch (error) {
			console.error('Failed to copy:', error);
		}
	}

	// The write-ups are our own files, bundled at build time, so they need no sanitizing.
	const html = $derived(
		data.markdown ? marked.parse(data.markdown, { async: false, gfm: true }) : ''
	);
</script>

{#snippet codeBlock(text: string, what: 'snippet' | 'headers')}
	<div class="relative">
		<pre
			class="overflow-x-auto rounded-lg border border-bc-border bg-bc-terminal p-3 pr-20 font-mono text-[11.5px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-bc-mist">{text}</pre>
		<button
			type="button"
			onclick={() => copy(what, text)}
			class="absolute top-2 right-2 flex items-center gap-1 rounded-md bg-bc-tint/10 px-2 py-1 text-[11px] text-bc-mist transition hover:bg-bc-tint/16 hover:text-bc-text"
		>
			<Icon
				icon={copied === what ? 'mingcute:check-line' : 'mingcute:copy-2-line'}
				width="12"
				height="12"
			/>
			{copied === what ? 'Copied' : 'Copy'}
		</button>
	</div>
{/snippet}

<div bind:this={scroller} class="bc-page-bg h-full w-full overflow-y-auto text-bc-mist">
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
			<div class="min-w-0 flex-1">
				{#if html}
					<!-- The first heading drops its top margin so it lines up with the sidebar. -->
					<div class="docs-prose *:first:mt-0">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own bundled markdown -->
						{@html html}
					</div>
				{/if}
			</div>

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
											<span class="flex items-baseline gap-1.5">
												<span
													class="min-w-0 truncate text-[13.5px] font-medium text-bc-text group-hover:text-bc-link-hover"
													>{item.name}</span
												>
												{#if item.pkg && data.versions[item.pkg]}
													<span class="shrink-0 font-mono text-[11.5px] text-bc-text-muted"
														>{data.versions[item.pkg]}</span
													>
												{/if}
											</span>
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

		<!-- Somewhere to go next, so the page doesn't end at its last paragraph. Side by side on wide
		     screens, stacked below that. -->
		<div class="mt-16 grid gap-12 border-t border-bc-border pt-10 lg:grid-cols-2">
			<section class="min-w-0">
				<h2 class="mb-4 font-display text-xl font-semibold text-bc-text">Embed it</h2>
				<div class="docs-prose *:first:mt-0">
					<p>
						Put this template, running, in your own docs or blog post. Paste this where it should
						appear:
					</p>
					{@render codeBlock(snippet, 'snippet')}
					<p>
						BrowserPod needs a cross-origin isolated page, so the page you embed it in must also
						send these two response headers:
					</p>
					{@render codeBlock(EMBED_HEADERS, 'headers')}
					<p>
						Customize your embed using the
						<a href={resolve('/embed/builder')}>embed builder</a>. For more information, see
						<a href="https://github.com/leaningtech/browsercode/blob/main/docs/embedding.md"
							>the embedding guide</a
						>.
					</p>
				</div>
			</section>

			<section>
				<h2 class="mb-4 font-display text-xl font-semibold text-bc-text">Other templates</h2>
				<div class="grid grid-cols-2 gap-2">
					{#each others as item (item.id)}
						<a
							href={resolve('/ide/[framework]', { framework: item.id })}
							class="glass-panel flex items-center gap-2 rounded-lg border border-bc-border px-3 py-2 text-[13px] text-bc-mist no-underline transition hover:border-bc-tint/30 hover:text-bc-text"
						>
							<Icon icon={item.icon} width="16" height="16" class="shrink-0" />
							<span class="truncate">{item.label}</span>
						</a>
					{/each}
				</div>
			</section>
		</div>
	</article>
</div>
