<script lang="ts">
	import Icon from '@iconify/svelte';
	import { resolve } from '$app/paths';
	import SettingsMenu from '$lib/components/ide/SettingsMenu.svelte';
	import ZenToggle from '$lib/components/ZenToggle.svelte';
	import type { IdeSession } from '$lib/ide/session.svelte';
	import type { ShellOptions } from '$lib/ide/shell-options';
	import { navigateWithLeaveGuard } from '$lib/stores/leaveWarning.svelte';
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

	const PANELS = [
		{ id: 'files', title: 'Files', icon: 'mingcute:file-line', option: 'fileTree' },
		{ id: 'search', title: 'Search', icon: 'mingcute:search-line', option: 'search' }
	] as const;

	// Recomputed as the preview moves ports, so a report always carries the live portal URL.
	// `source.repo` isn't reactive, and a clone only resolves its ref during hydrate; reading
	// `fsReady`, set once hydrate is done, recomputes the link with the ref that was cloned.
	let bugReportHref = $derived.by(() => {
		void session.fsReady;
		return bugReportUrl({ repo: session.source.repo, previewUrl });
	});

	/**
	 * The JavaScript template this session booted, which has its own page at /ide/<id>. Only the
	 * template source names one: a shared project, a repo or a Java example has no such page.
	 */
	let templateId = $derived(
		session.source.embedTarget?.kind === 'framework' ? session.source.embedTarget.id : null
	);

	function leaveForTemplatePage(event: MouseEvent & { currentTarget: HTMLAnchorElement }): void {
		if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
			return;
		}
		event.preventDefault();
		navigateWithLeaveGuard(event.currentTarget.pathname, true);
	}
</script>

<!-- Panel navigators anchor to the top, global view toggles to the bottom. -->
<aside class="flex w-10 shrink-0 flex-col border-r border-bc-border bg-bc-statusbar">
	<div class="flex flex-col gap-0.5 p-1 pt-2">
		{#each PANELS.filter((panel) => shell[panel.option]) as panel (panel.id)}
			<button
				onclick={() => (activePanel = activePanel === panel.id ? null : panel.id)}
				class="flex items-center justify-center rounded p-1.5 transition {activePanel === panel.id
					? 'bg-bc-azure/15 text-bc-azure'
					: 'text-bc-icon hover:bg-bc-tint/5 hover:text-bc-text'}"
				title={panel.title}
			>
				<Icon icon={panel.icon} width="18" height="18" />
			</button>
		{/each}
	</div>
	{#if shell.tools}
		<div class="mt-auto flex flex-col gap-0.5 p-1 pb-2">
			{#if templateId}
				<!-- Leaving tears the pod down, so a plain click asks first, like the sidebar does. A
				     modified click opens a new tab and leaves this one running. -->
				<a
					href={resolve('/ide/[framework]', { framework: templateId })}
					onclick={leaveForTemplatePage}
					title="About this template"
					aria-label="About this template"
					class="flex items-center justify-center rounded p-1.5 text-bc-icon transition hover:bg-bc-tint/5 hover:text-bc-text"
				>
					<Icon icon="mingcute:information-line" width="18" height="18" />
				</a>
			{/if}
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
