<script lang="ts">
	import CopyBadgeButton from '$lib/components/CopyBadgeButton.svelte';
	import EmbedBadge from '$lib/components/EmbedBadge.svelte';
	import EmbedButton from '$lib/components/ide/EmbedButton.svelte';
	import ShareButton from '$lib/components/ide/ShareButton.svelte';
	import browserpodLogo from '$lib/assets/browserpod.svg';
	import cheerpjLogo from '$lib/assets/cheerpj.png';
	import type { RuntimeId } from '$lib/config/frameworks';
	import type { IdeSession } from '$lib/ide/session.svelte';
	import type { ShellOptions } from '$lib/ide/shell-options';

	let { session, shell }: { session: IdeSession; shell: ShellOptions } = $props();

	/** Credits the engine this project runs on, beside Embed and Share. */
	const RUNNING_ON: Record<RuntimeId, { name: string; href: string; logo: string }> = {
		pod: {
			name: 'BrowserPod',
			href: 'https://browserpod.io/?utm_source=browsercode&utm_medium=referral&utm_content=ide-header',
			logo: browserpodLogo
		},
		cheerpj: { name: 'CheerpJ', href: 'https://cheerpj.com', logo: cheerpjLogo }
	};
</script>

<header
	class="flex h-10 shrink-0 items-center justify-between border-b border-bc-border bg-bc-statusbar px-3"
>
	<div class="flex min-w-0 items-center gap-2 text-[11px] text-bc-text-muted">
		{#if shell.brand}
			<EmbedBadge class="-ml-1" />
			<span class="h-3.5 w-px shrink-0 bg-bc-border"></span>
		{/if}
		<!-- Switching projects happens by navigating away (sidebar Ide flyout or a /github URL). -->
		<span class="truncate text-bc-text">{session.label}</span>
		{#if session.selectedFile}
			<span class="text-bc-icon">/</span>
			<span class="truncate text-bc-text">{session.selectedFile}</span>
		{/if}
		{#if session.isSaving}
			<span class="ml-1 shrink-0 text-bc-mist/70">saving…</span>
		{/if}
	</div>
	<!-- Right of the bar: free in a booted session, where the GitHub ribbon doesn't render. -->
	{#if session.source.share && session.fsReady}
		<div class="flex shrink-0 items-center gap-1">
			{#if shell.tools}
				{@const engine = RUNNING_ON[session.source.runtime]}
				<!-- eslint-disable svelte/no-navigation-without-resolve -->
				<a
					href={engine.href}
					target="_blank"
					rel="noopener noreferrer"
					title="This project runs on {engine.name}"
					class="mr-1 inline-flex h-6 shrink-0 items-center gap-1.5 rounded px-2 text-[11px] text-bc-text-muted transition hover:bg-bc-tint/6 hover:text-bc-link-hover"
				>
					<span>Running on</span>
					<img src={engine.logo} alt="" class="bc-mono-icon h-3.5 w-auto opacity-60 grayscale" />
					<span class="text-bc-text">{engine.name}</span>
				</a>
				<!-- eslint-enable svelte/no-navigation-without-resolve -->
				<span class="mr-1 h-3.5 w-px shrink-0 bg-bc-border"></span>
				{#if session.source.repoSpec}
					<!-- Off a phone's bar, which has no room for it. -->
					<CopyBadgeButton
						spec={session.source.repoSpec}
						from="ide"
						class="text-[11px] max-sm:hidden"
					/>
				{/if}
				<EmbedButton {session} />
			{/if}
			<ShareButton {session} />
		</div>
	{/if}
</header>
