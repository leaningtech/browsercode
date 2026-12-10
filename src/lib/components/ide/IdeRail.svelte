<script lang="ts">
	import Icon from '@iconify/svelte';
	import SettingsMenu from '$lib/components/ide/SettingsMenu.svelte';
	import ZenToggle from '$lib/components/ZenToggle.svelte';
	import type { IdeSession } from '$lib/ide/session.svelte';
	import type { ShellOptions } from '$lib/ide/shell-options';
	import { bugReportUrl } from '$lib/utils/bug-report';
	import { trackEvent } from '$lib/utils/useLazyTracking';

	let {
		session,
		shell,
		activePanel = $bindable(),
		previewUrl
	}: {
		session: IdeSession;
		shell: ShellOptions;
		activePanel: 'files' | 'search' | null;
		previewUrl: string;
	} = $props();

	// Recomputed as the preview moves ports, so a report always carries the live portal URL.
	// `source.repo` isn't reactive, and a clone only resolves its ref during hydrate; reading
	// `fsReady`, set once hydrate is done, recomputes the link with the ref that was cloned.
	let bugReportHref = $derived.by(() => {
		void session.fsReady;
		return bugReportUrl({ repo: session.source.repo, previewUrl });
	});
</script>

<!-- Panel navigators anchor to the top, global view toggles to the bottom. -->
<aside class="flex w-10 shrink-0 flex-col border-r border-bc-border bg-bc-statusbar">
	<div class="flex flex-col gap-0.5 p-1 pt-2">
		{#if shell.fileTree}
			<button
				onclick={() => (activePanel = activePanel === 'files' ? null : 'files')}
				class="flex items-center justify-center rounded p-1.5 transition {activePanel === 'files'
					? 'bg-bc-azure/15 text-bc-azure'
					: 'text-bc-icon hover:bg-bc-tint/5 hover:text-bc-text'}"
				title="Files"
			>
				<Icon icon="mingcute:file-line" width="18" height="18" />
			</button>
		{/if}
		{#if shell.search}
			<button
				onclick={() => (activePanel = activePanel === 'search' ? null : 'search')}
				class="flex items-center justify-center rounded p-1.5 transition {activePanel === 'search'
					? 'bg-bc-azure/15 text-bc-azure'
					: 'text-bc-icon hover:bg-bc-tint/5 hover:text-bc-text'}"
				title="Search"
			>
				<Icon icon="mingcute:search-line" width="18" height="18" />
			</button>
		{/if}
	</div>
	{#if shell.tools}
		<div class="mt-auto flex flex-col gap-0.5 p-1 pb-2">
			<SettingsMenu
				baseClass="flex w-full items-center justify-center rounded p-1.5 transition"
				activeClass="bg-bc-azure/15 text-bc-azure"
				idleClass="text-bc-icon hover:bg-bc-tint/5 hover:text-bc-text"
			/>
			<!-- The tracker is an external URL, so resolve() does not apply here. -->
			<!-- eslint-disable svelte/no-navigation-without-resolve -->
			<a
				href={bugReportHref}
				target="_blank"
				rel="noopener noreferrer"
				title="Report a bug"
				aria-label="Report a bug"
				onclick={() => trackEvent('Clicked Report Bug', { mode: session.source.id })}
				class="flex items-center justify-center rounded p-1.5 text-bc-icon transition hover:bg-bc-coral/10 hover:text-bc-coral"
			>
				<Icon icon="mingcute:bug-line" width="18" height="18" />
			</a>
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
			<ZenToggle
				baseClass="flex items-center justify-center rounded p-1.5 transition"
				activeClass="bg-bc-azure/15 text-bc-azure"
				idleClass="text-bc-icon hover:bg-bc-tint/5 hover:text-bc-text"
			/>
		</div>
	{/if}
</aside>
