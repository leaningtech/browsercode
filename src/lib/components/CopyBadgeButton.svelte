<script lang="ts">
	import { onDestroy } from 'svelte';
	import Icon from '@iconify/svelte';
	import { ORIGIN } from '$lib/config/seo';
	import { badgeSnippet } from '$lib/github/badge';
	import type { RepoSpec } from '$lib/github/parse';
	import { trackEvent } from '$lib/utils/useLazyTracking';

	// `from` says which page it was copied on, for analytics.
	let {
		spec,
		from,
		class: className = ''
	}: { spec: RepoSpec; from: string; class?: string } = $props();

	let result = $state<'copied' | 'failed' | null>(null);
	let timer: ReturnType<typeof setTimeout>;

	async function copy(): Promise<void> {
		try {
			await navigator.clipboard.writeText(badgeSnippet(spec, ORIGIN));
			result = 'copied';
			trackEvent('Copied Badge', { from });
		} catch (error) {
			console.error('Failed to copy the badge:', error);
			result = 'failed';
		}
		clearTimeout(timer);
		timer = setTimeout(() => (result = null), 2000);
	}

	onDestroy(() => clearTimeout(timer));
</script>

<button
	type="button"
	onclick={copy}
	title="Copy a README badge that opens this repo in BrowserCode"
	class="inline-flex h-6 shrink-0 cursor-pointer items-center gap-1.5 rounded px-2 text-bc-text-muted transition hover:bg-bc-tint/6 hover:text-bc-text focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-bc-azure {className}"
>
	<Icon
		icon={result === 'copied'
			? 'mingcute:check-line'
			: result === 'failed'
				? 'mingcute:warning-line'
				: 'mingcute:tag-line'}
		width="13"
		height="13"
	/>
	<span aria-live="polite">
		{result === 'copied' ? 'Badge copied' : result === 'failed' ? 'Couldn’t copy' : 'Copy badge'}
	</span>
</button>
