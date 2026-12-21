<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import Icon from '@iconify/svelte';
	import IdeShell from '$lib/components/ide/IdeShell.svelte';
	import AgentShell from '$lib/components/agents/AgentShell.svelte';
	import DuplicateTabDialog from '$lib/components/DuplicateTabDialog.svelte';
	import { IdeSession } from '$lib/ide/session.svelte';
	import { AgentSession } from '$lib/agents/session.svelte';
	import { templateSource } from '$lib/ide/template-source';
	import { repoSource } from '$lib/ide/repo-source';
	import { sharedFilesSource, sharedProjectSource } from '$lib/ide/shared-project-source';
	import { parseEmbedOptions } from '$lib/embed/options';
	import { answerShareRequests } from '$lib/embed/share-request';
	import { SITE_API_KEY } from '$lib/pod/api-key';

	// The host page composes the embed through the query string; nothing here is navigable, so the
	// options are read once for this page's lifetime.
	const options = parseEmbedOptions($page.url);
	const source = options?.source;

	// An empty `apiKey` opts into keyless mode; anything else runs on our key until embeds can bring
	// their own.
	const apiKey = options?.apiKey === '' ? undefined : SITE_API_KEY;

	const agentSession =
		source?.kind === 'agent' ? new AgentSession(source.id, { leaveGuard: false, apiKey }) : null;
	const ideSession =
		source && source.kind !== 'agent'
			? new IdeSession(
					source.kind === 'framework'
						? templateSource(source.id)
						: source.kind === 'shared-project'
							? sharedProjectSource(source.project)
							: source.kind === 'files'
								? sharedFilesSource(source.project)
								: repoSource(source.ref),
					apiKey,
					{ autorun: options.autorun }
				)
			: null;

	// A host page on this site can ask for the Share link, to open the project in the IDE.
	onMount(() => (ideSession ? answerShareRequests(ideSession) : undefined));
</script>

{#if options && agentSession}
	<div class="flex h-full min-h-0 w-full min-w-0 flex-col">
		{#if agentSession.lock === 'taken'}
			<DuplicateTabDialog onTakeOver={agentSession.takeOver} />
		{/if}
		<AgentShell session={agentSession} shell={options.shell} />
	</div>
{:else if options && ideSession}
	<IdeShell session={ideSession} shell={options.shell} />
{:else}
	<div class="bc-page-bg flex h-full w-full items-center justify-center p-4 text-bc-mist">
		<div
			class="glass-panel glass-panel-solid w-full max-w-md rounded-xl border border-bc-mist/15 px-6 py-8 text-center"
		>
			<div
				class="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-bc-coral/10 text-bc-coral"
			>
				<Icon icon="mingcute:alert-line" width="22" height="22" />
			</div>
			<h3 class="mb-3 text-[14px] font-semibold text-bc-text">Nothing to boot</h3>
			<p class="text-[12px] leading-relaxed text-bc-text-muted">Pass one of</p>
			<ul class="mt-2 space-y-1 text-left text-[12px] text-bc-mist">
				<li><code class="break-all">?repo=&lt;github url&gt;</code></li>
				<li><code class="break-all">?framework=&lt;id&gt;</code></li>
				<li><code class="break-all">?agent=&lt;id&gt;</code></li>
				<li><code class="break-all">?runtime=cheerpj</code></li>
				<li><code class="break-all">?language=go</code></li>
			</ul>
			<p class="mt-3 text-[12px] leading-relaxed text-bc-text-muted">
				optionally with <code class="break-all text-bc-mist"
					>&amp;view=files,editor,terminal,preview</code
				>
				and <code class="break-all text-bc-mist">&amp;apiKey=</code> for keyless mode.
			</p>
		</div>
	</div>
{/if}
