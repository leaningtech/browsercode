<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import IdeShell from '$lib/components/ide/IdeShell.svelte';
	import IdeLanding from '$lib/components/ide/IdeLanding.svelte';
	import { IdeSession } from '$lib/ide/session.svelte';
	import { sharedProjectSource } from '$lib/ide/shared-project-source';
	import { templateSource } from '$lib/ide/template-source';
	import { resolveExample } from '$lib/config/frameworks';
	import { decodeSharedProject } from '$lib/java/shared-project';
	import { SITE_API_KEY } from '$lib/pod/api-key';
	import { trackEvent } from '$lib/utils/useLazyTracking';

	// A shared project link carries the project in the hash, and wins over `?example=`. As on /ide, an
	// unknown name lands on the picker rather than booting something the URL didn't ask for.
	const requested = $page.url.searchParams.get('example');
	const example = requested === null ? undefined : resolveExample('java', requested);
	const hash = $page.url.hash.slice(1);
	const shared = hash ? decodeSharedProject(hash) : null;

	const session = shared
		? new IdeSession(sharedProjectSource(shared, example), SITE_API_KEY)
		: !hash && example
			? new IdeSession(templateSource(example), SITE_API_KEY)
			: null;

	// Same entrances as /ide: the landing fades in, a booted session slides up.
	let entered = $state(false);
	onMount(() => {
		// The boot event only covers links that open a project. This one also counts the bare
		// landing and hashes we can't decode, which land on the picker without a trace. Sent from
		// onMount because the server never sees the hash.
		trackEvent('Opened Java', {
			entry: shared ? 'shared-link' : hash ? 'unreadable-link' : example ? 'example' : 'landing'
		});
		requestAnimationFrame(() => {
			entered = true;
		});
	});
</script>

{#if session}
	<div
		class="panel-sheet flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden rounded-t-[20px] border-t border-bc-border"
		style="transform: translateY({entered
			? '0%'
			: '101%'}); transition: transform 0.62s cubic-bezier(0.22,1,0.36,1);"
	>
		<IdeShell {session} />
	</div>
{:else}
	<!-- Bare /java is the Java picker in its own right, not a redirect to a tab on /ide: it is the
	     page search engines index for Java, and where javafiddle.leaningtech.com redirects. -->
	<div class="bc-page-bg relative h-full w-full overflow-hidden">
		<div
			class="panel-sheet absolute inset-0 flex flex-col overflow-hidden"
			style="opacity: {entered ? 1 : 0}; transition: opacity 0.5s ease;"
		>
			<IdeLanding
				lang="java"
				unknownExample={hash || example ? undefined : (requested ?? undefined)}
				unreadableLink={!!hash}
			/>
		</div>
	</div>
{/if}
