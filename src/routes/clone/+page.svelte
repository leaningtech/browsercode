<script lang="ts">
	import { onMount } from 'svelte';
	import Icon from '@iconify/svelte';
	import heroDust from '$lib/assets/hero-dust.webp';
	import { idePath, parseGitHubUrl, specPath, type RepoSpec } from '$lib/github/parse';
	import { trackEvent } from '$lib/utils/useLazyTracking';

	// ── The form. Parsing is synchronous (parse.ts), so the readout under the field can say what
	// a URL resolves to while it is still being typed, before anything touches the network.
	let url = $state('');
	let error = $state('');
	let input = $state<HTMLInputElement>();
	const target = $derived(parseGitHubUrl(url));

	function handleInput(el: HTMLInputElement) {
		error = '';
		// A pasted URL can carry newlines or stray spaces; the field holds one value.
		if (/\s/.test(el.value)) el.value = el.value.replace(/\s+/g, '');
		url = el.value;
	}

	/** A full reload, not a client-side hop: it is the pod's teardown mechanism (see CLAUDE.md). */
	function boot(spec: RepoSpec, from: string) {
		remember(spec);
		trackEvent('Clicked Clone', { from });
		window.location.href = idePath(spec);
	}

	function submit() {
		if (!target) {
			error = url
				? 'That doesn’t look like a GitHub repo. Try github.com/owner/repo'
				: 'Paste a GitHub URL to get started';
			input?.focus();
			return;
		}
		boot(target, 'clone-page');
	}

	function fill(value: string) {
		url = value;
		error = '';
		input?.focus();
	}

	/** What the readout calls the slice of the repo a spec names. */
	function describe(spec: RepoSpec): { icon: string; label: string; detail: string } {
		if (spec.kind === 'pull')
			return {
				icon: 'mingcute:git-pull-request-line',
				label: 'Pull request',
				detail: `#${spec.number}`
			};
		if (spec.kind === 'blob')
			return { icon: 'mingcute:file-line', label: 'File', detail: spec.rest };
		if (spec.rest)
			return { icon: 'mingcute:git-branch-line', label: 'Ref & path', detail: spec.rest };
		return { icon: 'mingcute:git-branch-line', label: 'Branch', detail: 'default' };
	}

	// ── Recent repos, kept in this browser only. Storage can be missing or blocked (a private
	// window, a prerender), and the page reads fine without it.
	const RECENT_KEY = 'bc-clone-recent';
	const RECENT_MAX = 4;
	let recent = $state<string[]>([]);

	function remember(spec: RepoSpec) {
		const path = specPath(spec);
		recent = [path, ...recent.filter((p) => p !== path)].slice(0, RECENT_MAX);
		try {
			localStorage.setItem(RECENT_KEY, JSON.stringify(recent));
		} catch {
			/* storage unavailable: nothing to keep */
		}
	}

	function forget() {
		recent = [];
		try {
			localStorage.removeItem(RECENT_KEY);
		} catch {
			/* storage unavailable */
		}
	}

	// ── Content.
	/** What the tags under the subtitle promise: the link you already have open is fine. */
	const LINK_KINDS = ['Repo', 'Branch', 'Folder', 'File', 'Commit', 'Pull request', 'owner/repo'];

	const VITE = 'github.com/vitejs/vite/tree/main/packages/create-vite';
	/** One click to boot something known to work. */
	const STARTERS = [
		{ label: 'Vanilla', icon: 'simple-icons:vite', url: `${VITE}/template-vanilla` },
		{ label: 'React', icon: 'simple-icons:react', url: `${VITE}/template-react` },
		{ label: 'Svelte', icon: 'simple-icons:svelte', url: `${VITE}/template-svelte` },
		{ label: 'Vue', icon: 'simple-icons:vuedotjs', url: `${VITE}/template-vue` }
	];

	const STEPS = [
		{
			icon: 'mingcute:link-line',
			title: 'Paste a link',
			body: 'Any GitHub URL you have open: a repo, a branch, a folder in a monorepo, a commit or a pull request.'
		},
		{
			icon: 'mingcute:git-merge-line',
			title: 'We clone it',
			body: 'Straight into a BrowserPod sandbox in this tab, with a real filesystem. Nothing lands on your machine.'
		},
		{
			icon: 'mingcute:play-circle-line',
			title: 'It runs',
			body: 'Dependencies install, the dev server starts and the preview opens beside an editor you can change it in.'
		}
	];

	const FORMATS = [
		{ label: 'Repository', example: 'github.com/sveltejs/kit' },
		{ label: 'Shorthand', example: 'sveltejs/kit' },
		{ label: 'Branch or folder', example: `${VITE}/template-svelte` },
		{
			label: 'Single file',
			example: 'github.com/vitejs/vite/blob/main/packages/create-vite/template-vue/src/App.vue'
		},
		{ label: 'Pull request', example: 'github.com/sveltejs/kit/pull/1' },
		{ label: 'Clone URL', example: 'git@github.com:sveltejs/kit.git' }
	];

	// Fades in on arrival, as the other landings do.
	let entered = $state(false);
	onMount(() => {
		try {
			const stored = JSON.parse(localStorage.getItem(RECENT_KEY) ?? '[]');
			if (Array.isArray(stored))
				recent = stored.filter((p) => typeof p === 'string').slice(0, RECENT_MAX);
		} catch {
			/* storage unavailable or unreadable */
		}
		requestAnimationFrame(() => (entered = true));
	});
</script>

<div class="bc-page-bg relative h-full w-full overflow-hidden">
	<div
		class="panel-sheet absolute inset-0 overflow-y-auto"
		style="opacity: {entered ? 1 : 0}; transition: opacity 0.5s ease;"
	>
		<!-- ── Hero ─────────────────────────────────────────────────────────────────────────── -->
		<section class="relative isolate flex min-h-[88vh] flex-col justify-center px-6 py-24 sm:py-32">
			<div
				class="bc-hero-dust"
				style="background-image: url({heroDust}); top: 0; height: 100%;"
				aria-hidden="true"
			></div>
			<div class="clone-glow" aria-hidden="true"></div>

			<div class="mx-auto flex w-full max-w-3xl flex-col items-center text-center">
				<!-- Beta rides on the title itself, outside the h1 so its gradient clip leaves it alone. -->
				<div class="relative mb-7">
					<h1 class="clone-title text-6xl font-semibold tracking-tight sm:text-7xl">
						Clone &amp; Run
					</h1>
					<span
						class="absolute -top-1 left-full ml-2 rounded-full border border-bc-azure/30 bg-bc-azure/10 px-2 py-0.5 text-[10px] font-semibold tracking-wider text-bc-azure uppercase"
						>Beta</span
					>
				</div>
				<p class="mb-5 max-w-lg text-[18px] leading-snug text-bc-text">
					Paste <span class="font-semibold text-bc-azure">any GitHub URL</span> and run it right in this
					tab.
				</p>
				<!-- Says up front that the link you already have open is fine, whatever page it is. -->
				<ul
					class="mb-12 flex max-w-xl flex-wrap items-center justify-center gap-1.5 text-[12px] text-bc-text-muted"
					aria-label="Accepted links"
				>
					{#each LINK_KINDS as kind (kind)}
						<li class="rounded-md border border-bc-border bg-bc-tint/3 px-2 py-0.5">{kind}</li>
					{/each}
				</ul>

				<!-- Field and action share one shell, so the row keeps its height whatever the URL. -->
				<form
					class="w-full"
					onsubmit={(e) => {
						e.preventDefault();
						submit();
					}}
				>
					<label
						class="clone-field glass-panel flex h-[72px] w-full cursor-text items-center gap-3 rounded-[20px] border p-2.5 pl-5 transition-colors focus-within:border-bc-azure/50 {error
							? 'border-bc-coral/50'
							: 'border-bc-border'}"
					>
						<Icon
							icon="mingcute:github-line"
							width="24"
							height="24"
							class="shrink-0 text-bc-icon"
						/>
						<input
							bind:this={input}
							type="text"
							value={url}
							oninput={(e) => handleInput(e.currentTarget)}
							spellcheck="false"
							autocomplete="off"
							autocapitalize="off"
							aria-label="GitHub repository URL"
							aria-invalid={error ? 'true' : undefined}
							aria-describedby="clone-status"
							placeholder="Paste any GitHub URL"
							class="min-w-0 flex-1 bg-transparent py-1 text-[17px] text-ellipsis whitespace-nowrap text-bc-text outline-none placeholder:text-bc-icon"
						/>
						<button
							type="submit"
							class="flex h-[52px] shrink-0 cursor-pointer items-center gap-2 rounded-[14px] px-6 text-[15px] font-semibold transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-bc-azure/60 focus-visible:outline-none {target
								? 'bg-bc-azure text-bc-abyss hover:bg-bc-azure/85'
								: 'bg-bc-tint/10 text-bc-mist hover:bg-bc-tint/16 hover:text-bc-text'}"
						>
							<span class="hidden sm:inline">Clone &amp; Run</span>
							<span class="sm:hidden">Run</span>
							<Icon icon="mingcute:arrow-right-line" width="18" height="18" />
						</button>
					</label>
				</form>

				<!-- What the field resolves to, live: says the URL is understood before it's sent. -->
				<div
					id="clone-status"
					class="mt-3 flex min-h-7 items-center justify-center"
					aria-live="polite"
				>
					{#if error}
						<p class="flex items-center gap-1.5 text-[12.5px] text-bc-coral">
							<Icon icon="mingcute:warning-line" width="14" height="14" />
							{error}
						</p>
					{:else if target}
						{@const what = describe(target)}
						<div class="flex flex-wrap items-center justify-center gap-1.5 text-[12px]">
							<span
								class="inline-flex items-center gap-1.5 rounded-md bg-bc-green/12 px-2 py-0.5 font-medium text-bc-green"
							>
								<Icon icon="mingcute:check-line" width="13" height="13" />
								{target.owner}/{target.repo}
							</span>
							<span
								class="inline-flex max-w-[22rem] items-center gap-1.5 rounded-md bg-bc-tint/6 px-2 py-0.5 text-bc-mist"
							>
								<Icon icon={what.icon} width="13" height="13" class="shrink-0" />
								<span class="text-bc-text-muted">{what.label}</span>
								<span class="truncate font-mono text-[11.5px]">{what.detail}</span>
							</span>
						</div>
					{:else}
						<p class="text-[12px] text-bc-icon">
							Press <kbd
								class="rounded border border-bc-border bg-bc-tint/5 px-1 font-mono text-[10.5px]"
								>Enter</kbd
							> to clone · public repos only
						</p>
					{/if}
				</div>

				<div class="mt-8 flex flex-wrap items-center justify-center gap-2">
					<span class="mr-1 text-[12px] text-bc-icon">Try a starter</span>
					{#each STARTERS as starter (starter.label)}
						{@const spec = parseGitHubUrl(starter.url)}
						<button
							type="button"
							onclick={() => spec && boot(spec, `clone-starter-${starter.label.toLowerCase()}`)}
							class="glass-panel inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-bc-border px-3 py-1.5 text-[12.5px] text-bc-mist transition hover:border-bc-azure/40 hover:text-bc-text"
						>
							<Icon icon={starter.icon} width="13" height="13" />
							{starter.label}
						</button>
					{/each}
				</div>

				{#if recent.length > 0}
					<div class="mt-12 w-full max-w-md text-left">
						<div class="mb-2 flex items-center justify-between px-1">
							<span class="text-[10.5px] font-medium tracking-widest text-bc-mist/50 uppercase"
								>Recently run</span
							>
							<button
								type="button"
								onclick={forget}
								class="cursor-pointer text-[11px] text-bc-icon transition hover:text-bc-mist"
								>Clear</button
							>
						</div>
						<div class="flex flex-col gap-1">
							{#each recent as path (path)}
								{@const spec = parseGitHubUrl(path)}
								{#if spec}
									<button
										type="button"
										onclick={() => boot(spec, 'clone-recent')}
										class="group flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-[12.5px] text-bc-mist transition hover:bg-bc-tint/6 hover:text-bc-text"
									>
										<Icon
											icon="mingcute:history-line"
											width="14"
											height="14"
											class="shrink-0 text-bc-icon"
										/>
										<span class="flex-1 truncate font-mono text-[12px]">{path}</span>
										<Icon
											icon="mingcute:arrow-right-line"
											width="14"
											height="14"
											class="shrink-0 opacity-0 transition group-hover:opacity-100"
										/>
									</button>
								{/if}
							{/each}
						</div>
					</div>
				{/if}
			</div>
		</section>

		<!-- ── The URL trick ────────────────────────────────────────────────────────────────── -->
		<section class="px-6 pb-16">
			<div
				class="glass-panel mx-auto flex max-w-3xl flex-col items-center gap-4 rounded-2xl border border-bc-border px-6 py-7 text-center"
			>
				<div class="flex items-center gap-2 text-[13px] font-medium text-bc-text">
					<Icon icon="mingcute:magic-2-line" width="16" height="16" class="text-bc-orchid" />
					Or skip this page entirely
				</div>
				<p class="max-w-md text-[13px] leading-relaxed text-bc-text-muted">
					On any GitHub page, swap <span class="font-mono text-bc-mist">github.com</span> in the
					address bar for <span class="font-mono text-bc-mist">browsercode.io/ide/github</span>.
				</p>
				<div
					class="flex w-full max-w-xl flex-col items-stretch gap-2 font-mono text-[12.5px] sm:flex-row sm:items-center sm:justify-center"
				>
					<span
						class="truncate rounded-lg border border-bc-border bg-bc-tint/3 px-3 py-2 text-bc-text-muted sm:flex-none"
						>github.com/owner/repo</span
					>
					<Icon
						icon="mingcute:arrow-right-line"
						width="16"
						height="16"
						class="mx-auto shrink-0 rotate-90 text-bc-icon sm:mx-0 sm:rotate-0"
					/>
					<span
						class="truncate rounded-lg border border-bc-azure/30 bg-bc-azure/8 px-3 py-2 text-bc-text sm:flex-none"
						><span class="text-bc-azure">browsercode.io/ide/github</span>/owner/repo</span
					>
				</div>
			</div>
		</section>

		<!-- ── How it works ─────────────────────────────────────────────────────────────────── -->
		<section class="px-6 pb-16">
			<div class="mx-auto max-w-4xl">
				<h2
					class="mb-8 text-center text-[11px] font-medium tracking-widest text-bc-mist/50 uppercase"
				>
					How it works
				</h2>
				<ol class="grid gap-4 sm:grid-cols-3">
					{#each STEPS as step, i (step.title)}
						<li class="glass-panel relative rounded-2xl border border-bc-border p-5">
							<span class="absolute top-4 right-5 font-mono text-[11px] text-bc-icon/70"
								>0{i + 1}</span
							>
							<span
								class="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-bc-azure/10 text-bc-azure"
							>
								<Icon icon={step.icon} width="20" height="20" />
							</span>
							<h3 class="mb-1.5 text-[14px] font-semibold text-bc-text">{step.title}</h3>
							<p class="text-[12.5px] leading-relaxed text-bc-text-muted">{step.body}</p>
						</li>
					{/each}
				</ol>
			</div>
		</section>

		<!-- ── Accepted links ───────────────────────────────────────────────────────────────── -->
		<section class="px-6 pb-20">
			<div class="mx-auto max-w-4xl">
				<h2
					class="mb-2 text-center text-[11px] font-medium tracking-widest text-bc-mist/50 uppercase"
				>
					Paste it however you copied it
				</h2>
				<p class="mb-6 text-center text-[12.5px] text-bc-text-muted">
					Click any of these to drop it in the field above.
				</p>
				<div class="grid gap-2 sm:grid-cols-2">
					{#each FORMATS as format (format.label)}
						<button
							type="button"
							onclick={() => fill(format.example)}
							class="group flex min-w-0 cursor-pointer items-center gap-3 rounded-xl border border-bc-border bg-bc-tint/2 px-3.5 py-2.5 text-left transition hover:border-bc-tint/25 hover:bg-bc-tint/5"
						>
							<span class="w-28 shrink-0 text-[12px] text-bc-mist">{format.label}</span>
							<span
								class="min-w-0 flex-1 truncate font-mono text-[11.5px] text-bc-text-muted group-hover:text-bc-text"
								>{format.example}</span
							>
							<Icon
								icon="mingcute:corner-up-left-line"
								width="14"
								height="14"
								class="shrink-0 text-bc-icon opacity-0 transition group-hover:opacity-100"
							/>
						</button>
					{/each}
				</div>
				<p class="mt-6 text-center text-[11.5px] leading-relaxed text-bc-icon">
					Browsing and editing any repo works. Building and running one automatically is still in
					beta, and works best on Node.js web apps.
				</p>
			</div>
		</section>
	</div>
</div>

<style>
	/* The headline's gradient runs through the brand's two accents; on light, those tokens are
	   already the darker, high-contrast versions, so the same rule carries over. */
	.clone-title {
		background: linear-gradient(
			100deg,
			var(--color-bc-text) 0%,
			var(--color-bc-azure) 55%,
			var(--color-bc-orchid) 100%
		);
		-webkit-background-clip: text;
		background-clip: text;
		color: transparent;
		padding-bottom: 0.08em; /* keeps descenders inside the clipped box */
	}

	/* A soft halo behind the hero, so the field reads as the thing to look at. */
	.clone-glow {
		position: absolute;
		inset: -10% 0 auto;
		z-index: -1;
		height: 720px;
		pointer-events: none;
		background:
			radial-gradient(
				40% 55% at 35% 40%,
				color-mix(in srgb, var(--color-bc-azure) 14%, transparent),
				transparent 70%
			),
			radial-gradient(
				35% 50% at 65% 45%,
				color-mix(in srgb, var(--color-bc-orchid) 12%, transparent),
				transparent 70%
			);
		filter: blur(10px);
	}

	.clone-field {
		position: relative;
		box-shadow:
			0 10px 40px -12px rgb(0 0 0 / 0.45),
			inset 0 1px 0 rgb(var(--bc-tint) / 6%);
	}
	.clone-field:focus-within {
		box-shadow:
			0 0 0 4px color-mix(in srgb, var(--color-bc-azure) 12%, transparent),
			0 10px 40px -12px rgb(0 0 0 / 0.45);
	}

	/* A small light that runs around the field's border while it waits to be clicked: a conic
	   gradient, mostly transparent, masked down to a thin ring over the border and turned by
	   animating its start angle. It is one small layer, it goes away (and stops) once the field has
	   focus or shows an error, and it is off entirely for anyone who asks for less motion. */
	@property --clone-light-angle {
		syntax: '<angle>';
		initial-value: 0deg;
		inherits: false;
	}
	.clone-field::before {
		content: '';
		position: absolute;
		inset: -1px;
		padding: 1.5px;
		border-radius: inherit;
		pointer-events: none;
		background: conic-gradient(
			from var(--clone-light-angle),
			transparent 0deg 310deg,
			color-mix(in srgb, var(--color-bc-azure) 45%, transparent) 336deg,
			var(--color-bc-azure) 352deg,
			var(--color-bc-text) 357deg,
			transparent 360deg
		);
		-webkit-mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		-webkit-mask-composite: xor;
		mask:
			linear-gradient(#000 0 0) content-box,
			linear-gradient(#000 0 0);
		mask-composite: exclude;
		animation: clone-light 5s linear infinite;
		transition: opacity 0.3s ease;
	}
	.clone-field:focus-within::before,
	.clone-field:has(input[aria-invalid='true'])::before {
		opacity: 0;
		animation-play-state: paused;
	}
	@keyframes clone-light {
		to {
			--clone-light-angle: 360deg;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.clone-field::before {
			display: none;
		}
	}
</style>
