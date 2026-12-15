<script lang="ts">
	import { page } from '$app/stores';
	import { resolve } from '$app/paths';
	import Icon from '@iconify/svelte';
	import IdeShell from '$lib/components/ide/IdeShell.svelte';
	import { IdeSession } from '$lib/ide/session.svelte';
	import { repoSource } from '$lib/ide/repo-source';
	import { parseRepoSpec } from '$lib/github/parse';
	import { SITE_API_KEY } from '$lib/pod/api-key';

	// Read once: switching repos reloads the page, so new params always arrive in a new component.
	const spec = parseRepoSpec(($page.params.spec ?? '').split('/').filter(Boolean));

	const session = spec && new IdeSession(repoSource(spec), SITE_API_KEY);
</script>

{#if session}
	<IdeShell {session} />
{:else}
	<div class="bc-page-bg flex h-full w-full items-center justify-center p-4 text-bc-mist">
		<div class="glass-panel max-w-md rounded-xl border border-bc-border px-6 py-8 text-center">
			<div
				class="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-bc-coral/10 text-bc-coral"
			>
				<Icon icon="mingcute:alert-line" width="22" height="22" />
			</div>
			<h3 class="mb-2 text-sm font-semibold text-bc-text">Invalid repository URL</h3>
			<p class="text-[12px] leading-relaxed text-bc-text-muted">
				Expected <code class="text-bc-text">/github/&lt;owner&gt;/&lt;repo&gt;</code>, on its own or
				followed by <code class="text-bc-text">/tree/&lt;ref&gt;/&lt;dir&gt;</code>,
				<code class="text-bc-text">/blob/&lt;ref&gt;/&lt;file&gt;</code>,
				<code class="text-bc-text">/commit/&lt;sha&gt;</code> or
				<code class="text-bc-text">/pull/&lt;number&gt;</code>.
			</p>
			<a
				href={resolve('/github')}
				class="mt-4 inline-block rounded-md bg-bc-azure/90 px-3 py-1.5 text-[12px] font-medium text-bc-abyss transition hover:bg-bc-azure"
			>
				Back to Clone &amp; Run
			</a>
		</div>
	</div>
{/if}
