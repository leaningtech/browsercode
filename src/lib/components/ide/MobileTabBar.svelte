<script lang="ts">
	import Icon from '@iconify/svelte';
	import type { ShellOptions } from '$lib/ide/shell-options';

	type Pane = ShellOptions['initialPane'];

	let {
		shell,
		display,
		active,
		unseen,
		onselect
	}: {
		shell: ShellOptions;
		/** A runtime that draws windows, whose pane is a display rather than a preview. */
		display: boolean;
		active: Pane;
		unseen: { terminal: boolean; preview: boolean };
		onselect: (pane: Pane) => void;
	} = $props();

	let tabs = $derived(
		(
			[
				{ id: 'editor', label: 'Editor', icon: 'mingcute:code-line', shown: shell.editor },
				{
					id: 'terminal',
					label: 'Terminal',
					icon: 'mingcute:terminal-line',
					shown: shell.terminal
				},
				{
					id: 'preview',
					label: display ? 'Display' : 'Preview',
					icon: display ? 'mingcute:display-line' : 'mingcute:eye-2-line',
					shown: shell.preview
				}
			] satisfies { id: Pane; label: string; icon: string; shown: boolean }[]
		).filter((tab) => tab.shown)
	);
</script>

<!-- One pane needs no tab bar. -->
{#if tabs.length > 1}
	<nav
		class="flex shrink-0 items-stretch border-t border-bc-border bg-bc-statusbar"
		style="height: calc(44px + env(safe-area-inset-bottom)); padding-bottom: env(safe-area-inset-bottom);"
	>
		{#each tabs as tab (tab.id)}
			{@const cued = tab.id !== 'editor' && unseen[tab.id]}
			<button
				onclick={() => onselect(tab.id)}
				class="mobile-tab-btn"
				class:active={active === tab.id}
				class:cued
			>
				<span class="tab-icon">
					<Icon icon={tab.icon} width="16" height="16" />
					{#if cued}
						<span class="tab-dot"></span>
					{/if}
				</span>
				<span
					>{tab.label}{#if cued}<span class="sr-only">, new activity</span>{/if}</span
				>
			</button>
		{/each}
	</nav>
{/if}

<style>
	.mobile-tab-btn {
		display: flex;
		flex: 1 1 0;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 2px;
		border: none;
		background: transparent;
		color: var(--color-bc-icon);
		font-size: 10px;
		font-weight: 500;
		cursor: pointer;
		transition:
			color 0.15s,
			background 0.15s;
	}
	.mobile-tab-btn:hover {
		color: var(--color-bc-text);
	}
	.mobile-tab-btn.active {
		color: var(--color-bc-mist);
		background: color-mix(in srgb, var(--color-bc-azure) 10%, transparent);
	}
	/* Tints the whole tab, not just the dot: the label is the part read at a glance. */
	.mobile-tab-btn.cued:not(.active) {
		color: var(--color-bc-azure);
	}

	.tab-icon {
		position: relative;
		display: inline-flex;
	}
	/* Pulses a few times to catch the eye, then rests as a plain dot — it has to keep saying
	   "there is something here" long after the movement that announced it. */
	.tab-dot {
		position: absolute;
		top: -1px;
		right: -3px;
		width: 6px;
		height: 6px;
		border-radius: 9999px;
		background: var(--color-bc-azure);
		animation: tab-cue 1.3s ease-out 3;
	}
	@keyframes tab-cue {
		0% {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-bc-azure) 70%, transparent);
		}
		70% {
			box-shadow: 0 0 0 5px color-mix(in srgb, var(--color-bc-azure) 0%, transparent);
		}
		100% {
			box-shadow: 0 0 0 0 color-mix(in srgb, var(--color-bc-azure) 0%, transparent);
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.tab-dot {
			animation: none;
		}
	}
</style>
