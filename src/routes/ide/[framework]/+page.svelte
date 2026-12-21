<script lang="ts">
	import Icon from '@iconify/svelte';
	import { marked } from 'marked';
	import { resolve } from '$app/paths';
	import { afterNavigate, goto } from '$app/navigation';
	import { page } from '$app/state';
	import { frameworkConfigs, frameworkRailItems } from '$lib/config/frameworks';
	import { embedSnippet, embedUrl, iframeAllow, type EmbedTarget } from '$lib/embed/url';
	import { VIEWS } from '$lib/embed/options';
	import { requestShareLink } from '$lib/embed/share-request';
	import { stackFor } from '$lib/content/frameworks/stack';
	import { taglineFor } from '$lib/content/frameworks/tagline';
	import { ORIGIN, playgroundHeading } from '$lib/config/seo';
	import { browser } from '$app/environment';
	import { themeState, type Theme } from '$lib/stores/theme.svelte';

	let { data } = $props();

	/** The page scrolls in this container, not the window, so SvelteKit's own reset misses it. */
	let scroller: HTMLDivElement;
	let embed = $state<HTMLIFrameElement>();
	/**
	 * The embed boots a whole pod (megabytes of WebAssembly, then `pnpm install`), so it waits for
	 * a click rather than starting for every visitor, crawler and background tab.
	 */
	let started = $state(false);
	/**
	 * The site's theme when the embed was started. Read once, so switching the site's theme later
	 * doesn't change the embed's URL and reload it, losing its edits.
	 */
	let embedTheme = $state<Theme>('dark');

	function start(): void {
		embedTheme = themeState.current;
		started = true;
	}

	/**
	 * Opens the embed's project in the IDE, edits included, by asking the embed for its Share link.
	 * Falls back to the plain template link when the embed has none. A modified click keeps the
	 * link's own behaviour, so a new tab still opens the template.
	 */
	async function openInIde(
		event: MouseEvent & { currentTarget: HTMLAnchorElement }
	): Promise<void> {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}
		// Not started: there are no edits to carry over, so the plain template link will do.
		if (!started || !embed) return;
		event.preventDefault();
		const fallback = event.currentTarget.href;
		const link = await requestShareLink(embed);
		// Both are links on this site, built absolute; the share link's hash holds the project.
		// eslint-disable-next-line svelte/no-navigation-without-resolve
		await goto(link ?? fallback);
	}

	type Tab = 'stack' | 'try';

	/** Which half of the box beside the embed is showing. */
	let tab = $state<Tab>('stack');
	/** Which "Try this" step that half shows. */
	let step = $state(0);

	// Moving to another template reuses this component, which would keep the old scroll position,
	// tab and step, and leave the next template's embed running before it's asked for.
	afterNavigate(() => {
		scroller?.scrollTo({ top: 0 });
		started = false;
		tab = 'stack';
		step = 0;
	});

	const config = $derived(frameworkConfigs[data.id]);
	const target: EmbedTarget = $derived({ kind: 'framework', id: data.id });
	const src = $derived(embedUrl(target, VIEWS, false, embedTheme));
	const stack = $derived(stackFor(data.id));
	const tagline = $derived(taglineFor(data.id));
	const others = $derived(frameworkRailItems.filter((item) => item.id !== data.id));
	// Prerendering has no real origin, so the built page shows the production one until it hydrates.
	const snippet = $derived(
		embedSnippet(
			`${browser ? page.url.origin : ORIGIN}${embedUrl(target, VIEWS, false, 'dark')}`,
			target,
			600
		)
	);
	const EMBED_HEADERS = `Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp`;

	/** Which code block was just copied: `snippet`, `headers`, or a step's block id. */
	let copied = $state<string | null>(null);

	async function copy(what: string, text: string): Promise<void> {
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
	type StepPart = { kind: 'html'; html: string } | { kind: 'code'; code: string; id: string };

	/** Each step's prose as HTML, with its code blocks kept apart so they can have a copy button. */
	const steps = $derived(
		data.steps.map((s, i) => {
			const tokens = marked.lexer(s.body, { gfm: true });
			const parts: StepPart[] = [];
			tokens.forEach((token, j) => {
				if (token.type === 'code') {
					parts.push({ kind: 'code', code: token.text, id: `step-${i}-${j}` });
				} else if (token.type !== 'space') {
					const html = marked.parser([token], { async: false, gfm: true });
					const last = parts.at(-1);
					if (last?.kind === 'html') last.html += html;
					else parts.push({ kind: 'html', html });
				}
			});
			return { title: s.title, parts };
		})
	);

	/** Only the tabs this template has content for. */
	const tabs = $derived(
		[
			{ id: 'stack' as const, label: 'Built with', show: stack.length > 0 },
			{ id: 'try' as const, label: 'Try this', show: steps.length > 0 }
		].filter((t) => t.show)
	);
	const shown = $derived(tabs.some((t) => t.id === tab) ? tab : tabs[0]?.id);
</script>

{#snippet codeBlock(text: string, what: string)}
	<div class="relative">
		<pre
			class="overflow-x-auto rounded-lg border border-bc-border bg-bc-terminal py-2.5 pr-9 pl-3 font-mono text-[11px] leading-relaxed [overflow-wrap:anywhere] whitespace-pre-wrap text-bc-mist"><code
				>{text}</code
			></pre>
		<button
			type="button"
			onclick={() => copy(what, text)}
			aria-label={copied === what ? 'Copied' : 'Copy'}
			title={copied === what ? 'Copied' : 'Copy'}
			class="absolute top-1.5 right-1.5 flex items-center rounded p-1 text-bc-text-muted transition hover:bg-bc-tint/10 hover:text-bc-text"
		>
			<Icon
				icon={copied === what ? 'mingcute:check-line' : 'mingcute:copy-2-line'}
				width="13"
				height="13"
			/>
		</button>
	</div>
{/snippet}

{#snippet stepCode(code: string, id: string)}
	<div class="relative my-2.5">
		<pre
			class="overflow-x-auto rounded-md border border-bc-border bg-bc-terminal py-2 pr-9 pl-2.5 font-mono text-[11px] leading-relaxed text-bc-mist"><code
				>{code}</code
			></pre>
		<button
			type="button"
			onclick={() => copy(id, code)}
			aria-label={copied === id ? 'Copied' : 'Copy code'}
			title={copied === id ? 'Copied' : 'Copy code'}
			class="absolute top-1 right-1 flex items-center rounded p-1 text-bc-text-muted transition hover:bg-bc-tint/10 hover:text-bc-text"
		>
			<Icon
				icon={copied === id ? 'mingcute:check-line' : 'mingcute:copy-2-line'}
				width="13"
				height="13"
			/>
		</button>
	</div>
{/snippet}

<div bind:this={scroller} class="bc-page-bg h-full w-full overflow-y-auto text-bc-mist">
	<article class="mx-auto max-w-350 px-4 pt-6 pb-24 sm:px-8">
		<a
			href={resolve('/ide')}
			class="mb-3 inline-block text-[12.5px] text-bc-text-muted no-underline hover:text-bc-link-hover"
			>← All templates</a
		>

		<div class="mb-5 flex flex-wrap items-center gap-4">
			<div class="min-w-0 flex-1">
				<div class="flex items-center gap-4">
					<Icon icon={config.icon} width="28" height="28" class="shrink-0 text-bc-text" />
					<h1
						class="min-w-0 font-display text-2xl font-bold tracking-tight text-bc-text sm:text-3xl"
					>
						{playgroundHeading(config.label)}
					</h1>
				</div>
				{#if tagline}
					<p class="mt-1.5 text-[14px] text-bc-text-muted">{tagline}</p>
				{/if}
			</div>
			<a
				href="{resolve('/ide')}?framework={data.id}"
				onclick={openInIde}
				title="Opens the full IDE with your edits from the embed"
				class="flex shrink-0 items-center gap-1.5 rounded-md bg-bc-azure/15 px-3 py-2 text-[13px] font-medium text-bc-azure no-underline transition hover:bg-bc-azure/25"
			>
				<Icon icon="mingcute:external-link-line" width="15" height="15" />
				Continue in the IDE
			</a>
		</div>

		<!-- The embed keeps its own width, with the box beside it on wide screens and below it
		     otherwise, so the box always comes before the write-up. -->
		<div class="mb-12 flex flex-col gap-10 lg:flex-row lg:items-start">
			{#if started}
				<iframe
					bind:this={embed}
					{src}
					title="{config.label} in BrowserCode"
					allow={iframeAllow(target)}
					class="block h-150 w-full min-w-0 overflow-hidden rounded-xl border border-bc-border bg-bc-abyss lg:w-240"
				></iframe>
			{:else}
				<!-- Same box as the embed, so nothing moves when it starts. -->
				<button
					type="button"
					onclick={start}
					class="group flex h-150 w-full min-w-0 flex-col items-center justify-center gap-4 rounded-xl border border-bc-border bg-bc-abyss text-bc-mist transition hover:border-bc-tint/30 lg:w-240"
				>
					<Icon icon={config.icon} width="44" height="44" class="text-bc-text" />
					<span
						class="flex items-center gap-2 rounded-md bg-bc-azure/15 px-4 py-2 text-[14px] font-medium text-bc-azure transition group-hover:bg-bc-azure/25"
					>
						<Icon icon="mingcute:play-fill" width="16" height="16" />
						Run {config.label} in your browser
					</span>
					<span class="max-w-sm px-6 text-center text-[12.5px] text-bc-text-muted">
						Boots Node.js, compiled to WebAssembly, in this tab: editor, terminal and live preview.
					</span>
				</button>
			{/if}

			{#if tabs.length}
				<!-- One box, showing either half: both panels share a grid cell, so the box keeps the
				     height of the taller one and doesn't jump when you switch. -->
				<aside class="overflow-hidden rounded-xl border border-bc-border lg:min-w-64 lg:flex-1">
					<div role="tablist" class="flex gap-1 border-b border-bc-border p-1.5">
						{#each tabs as t (t.id)}
							<button
								type="button"
								role="tab"
								id="tab-{t.id}"
								aria-selected={shown === t.id}
								aria-controls="panel-{t.id}"
								onclick={() => (tab = t.id)}
								class="flex-1 rounded-md px-3 py-1.5 text-[12.5px] font-medium transition {shown ===
								t.id
									? 'bg-bc-tint/12 text-bc-text'
									: 'text-bc-text-muted hover:bg-bc-tint/5 hover:text-bc-text'}"
							>
								{t.label}
							</button>
						{/each}
					</div>

					<div class="grid grid-cols-1">
						{#if stack.length}
							<div
								role="tabpanel"
								id="panel-stack"
								aria-labelledby="tab-stack"
								inert={shown !== 'stack'}
								class="[grid-area:1/1] {shown === 'stack' ? '' : 'invisible'}"
							>
								<ul>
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
						{/if}

						{#if steps.length}
							<div
								role="tabpanel"
								id="panel-try"
								aria-labelledby="tab-try"
								inert={shown !== 'try'}
								class="flex flex-col p-4 [grid-area:1/1] {shown === 'try' ? '' : 'invisible'}"
							>
								<p class="mb-2 font-mono text-[11px] text-bc-text-muted" aria-live="polite">
									Step {step + 1} of {steps.length}
								</p>
								<!-- The steps share a cell too, so the buttons stay put between them. -->
								<div class="grid grid-cols-1">
									{#each steps as s, i (i)}
										<div class="[grid-area:1/1] {i === step ? '' : 'invisible'}" inert={i !== step}>
											{#if s.title}
												<h3 class="mb-1.5 text-[13.5px] font-semibold text-bc-text">{s.title}</h3>
											{/if}
											{#each s.parts as part, k (k)}
												{#if part.kind === 'code'}
													{@render stepCode(part.code, part.id)}
												{:else}
													<!-- Inline code wraps only where a line can't fit it, and a chip that does wrap
													     keeps its padding on both lines. -->
													<div
														class="text-[13px] leading-relaxed break-words text-bc-mist [&_code]:rounded [&_code]:bg-bc-tint/12 [&_code]:box-decoration-clone [&_code]:px-1 [&_code]:py-px [&_code]:text-[0.88em] [&_code]:text-bc-text [&_p+p]:mt-2 [&_strong]:font-semibold [&_strong]:text-bc-text"
													>
														<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own bundled markdown -->
														{@html part.html}
													</div>
												{/if}
											{/each}
										</div>
									{/each}
								</div>
								<div class="mt-auto flex items-center gap-2 pt-4">
									<button
										type="button"
										onclick={() => step--}
										disabled={step === 0}
										aria-label="Previous step"
										class="flex items-center rounded-md bg-bc-tint/10 p-1.5 text-bc-mist transition hover:bg-bc-tint/16 hover:text-bc-text disabled:pointer-events-none disabled:opacity-40"
									>
										<Icon icon="mingcute:left-line" width="15" height="15" />
									</button>
									{#if step < steps.length - 1}
										<button
											type="button"
											onclick={() => step++}
											class="flex flex-1 items-center justify-center gap-1 rounded-md bg-bc-azure/15 px-3 py-1.5 text-[12.5px] font-medium text-bc-azure transition hover:bg-bc-azure/25"
										>
											Next step
											<Icon icon="mingcute:right-line" width="15" height="15" />
										</button>
									{:else}
										<button
											type="button"
											onclick={() => (step = 0)}
											class="flex flex-1 items-center justify-center gap-1 rounded-md bg-bc-tint/10 px-3 py-1.5 text-[12.5px] font-medium text-bc-mist transition hover:bg-bc-tint/16 hover:text-bc-text"
										>
											<Icon icon="mingcute:refresh-2-line" width="14" height="14" />
											Start over
										</button>
									{/if}
								</div>
							</div>
						{/if}
					</div>
				</aside>
			{/if}
		</div>

		<!-- The write-up, with somewhere to go next beside it on wide screens, about 65/35. Below that,
		     the two sections drop under the write-up. -->
		<div class="flex flex-col gap-12 lg:flex-row lg:gap-10">
			<div class="min-w-0 flex-1">
				{#if html}
					<!-- `!` because `.docs-prose h2` is unlayered CSS, which beats a plain utility. Without
					     it the first heading keeps its top margin and sits below the column beside it. -->
					<div class="docs-prose *:first:mt-0!">
						<!-- eslint-disable-next-line svelte/no-at-html-tags -- our own bundled markdown -->
						{@html html}
					</div>
				{/if}
			</div>

			<!-- The embed builder's section divider, stood upright. Below lg the aside's own top border
			     does the same job. -->
			<div aria-hidden="true" class="hidden w-px shrink-0 bg-bc-border lg:block"></div>

			<aside
				class="grid gap-12 border-t border-bc-border pt-10 sm:grid-cols-2 lg:w-[35%] lg:shrink-0 lg:grid-cols-1 lg:content-start lg:gap-10 lg:border-t-0 lg:pt-0"
			>
				<section class="min-w-0">
					<h2 class="mb-3 font-display text-[15px] font-semibold text-bc-text">Embed it</h2>
					<div
						class="space-y-3 text-[13px] leading-relaxed text-bc-mist [&_a]:text-bc-text [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-bc-link-hover"
					>
						<p>
							Put this template, running, in your own docs or blog post. Paste this where it should
							appear:
						</p>
						{@render codeBlock(snippet, 'snippet')}
						<p>
							<a
								href="https://browserpod.io/?utm_source=browsercode&utm_medium=referral&utm_content=template-page"
								>BrowserPod</a
							> needs a cross-origin isolated page, so the page you embed it in must also send these two
							response headers:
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

				<section class="min-w-0">
					<h2 class="mb-3 font-display text-[15px] font-semibold text-bc-text">Other templates</h2>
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
			</aside>
		</div>
	</article>
</div>
