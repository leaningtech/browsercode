<script lang="ts">
	import Icon from '@iconify/svelte';
	import { trackEvent } from '$lib/utils/useLazyTracking';
	import { dismissAnnouncement } from '$lib/stores/announcement.svelte';
	import type { Announcement } from '$lib/config/announcements';

	let { announcement }: { announcement: Announcement } = $props();
</script>

<!-- Own ink token: the page's text tokens turn near-white on light and vanish on the lilac.
     px, not rem: layout.css scales rem with the viewport under 850px. -->
<div class="relative z-10 flex shrink-0 items-center bg-bc-stripe text-bc-stripe-ink">
	<!-- Opens a new tab, so resolve() does not apply. -->
	<!-- eslint-disable svelte/no-navigation-without-resolve -->
	<a
		href={announcement.href}
		target="_blank"
		rel="noopener noreferrer"
		onclick={() => trackEvent('Clicked Announcement', { id: announcement.id })}
		class="group flex min-w-0 flex-1 items-center gap-[8px] py-[9px] leading-none no-underline max-sm:justify-start max-sm:pr-[76px] max-sm:pl-[14px] max-sm:text-[11.5px] sm:justify-center sm:px-[86px] sm:text-[12.5px]"
	>
		<!-- No room on phones. -->
		<span
			class="hidden shrink-0 rounded-full bg-bc-stripe-ink px-[7px] py-[3px] text-[10.5px] font-semibold tracking-wide text-bc-stripe uppercase sm:inline"
			>{announcement.badge ?? 'New'}</span
		>
		<!-- min-w-0 here and on the <a>, or truncate never applies. -->
		<span class="min-w-0 truncate"
			><strong class="font-semibold">{announcement.lead}</strong> {announcement.text}</span
		>
		<Icon
			icon="mingcute:arrow-right-line"
			width="13"
			height="13"
			class="shrink-0 transition-transform duration-150 group-hover:translate-x-[2px] max-sm:hidden"
		/>
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->

	<!-- Absolute so the copy centres on the viewport. Below /80 fails AA on the light theme. -->
	<button
		type="button"
		onclick={() => dismissAnnouncement(announcement.id)}
		class="absolute top-1/2 right-[12px] -translate-y-1/2 rounded px-[8px] py-[4px] text-[11.5px] leading-none font-medium text-bc-stripe-ink/80 transition-colors duration-150 hover:bg-bc-stripe-ink/10 hover:text-bc-stripe-ink"
	>
		Dismiss
	</button>
</div>
