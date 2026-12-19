<script lang="ts">
	import './layout.css';
	import Icon from '@iconify/svelte';
	import favicon from '$lib/assets/favicon.svg';
	import Sidebar from '$lib/components/Sidebar.svelte';
	import UtilityBar from '$lib/components/UtilityBar.svelte';
	import Stepper from '$lib/components/Stepper.svelte';
	import AnnouncementBar from '$lib/components/AnnouncementBar.svelte';
	import LeaveWarningModal from '$lib/components/LeaveWarningModal.svelte';
	import RetiredSiteNotice from '$lib/components/RetiredSiteNotice.svelte';
	import { browser } from '$app/environment';
	import { afterNavigate, beforeNavigate } from '$app/navigation';
	import { page } from '$app/stores';
	import { NOT_FOUND, pageMeta } from '$lib/config/seo';
	import { stepperState } from '$lib/stores/stepper.svelte';
	import { opensProject } from '$lib/ide/route-project';
	import { zenState } from '$lib/stores/zen.svelte';
	import { aboutPanelState } from '$lib/stores/aboutPanel.svelte';
	import { announcementState } from '$lib/stores/announcement.svelte';
	import { isRetracing, navigateWithLeaveGuard } from '$lib/stores/leaveWarning.svelte';

	let { children } = $props();

	// The tour's "star us" slide (step 6) points at this ribbon, so it needs to sit above the
	// tour's backdrop for that one step only — back below it (its normal spot, under the sidebar
	// flyouts) the rest of the time.
	let ribbonAboveTour = $derived(stepperState.open && stepperState.step === 6);

	// Embeds render inside a host page with none of the app chrome; /embed/builder is a normal page.
	let isEmbed = $derived($page.route.id === '/embed');
	// A lesson arrives from a social post, often on a phone: the lesson is the whole page.
	let isLesson = $derived($page.route.id === '/learn/[id]');
	let bare = $derived(isEmbed || isLesson);

	// Shared with Sidebar.svelte, which gates the leave-session warning off the same answer.
	let opensAProject = $derived(opensProject($page.route.id, $page.url));
	let isPlaygroundLanding = $derived(
		($page.route.id === '/ide' || $page.route.id === '/java' || $page.route.id === '/go') &&
			!opensAProject
	);

	// Show on the landing surfaces (Home, /agents, /github, the bare IDE, Java and Go pickers) and
	// during tour step 6 (the "star us" slide).
	let showRibbon = $derived(
		!zenState.on &&
			!bare &&
			(ribbonAboveTour ||
				$page.route.id === '/' ||
				$page.route.id === '/agents' ||
				$page.route.id === '/github' ||
				isPlaygroundLanding)
	);

	// A booted session: a running agent, an IDE session backed by a framework template or a cloned
	// repo, or a Java or Go project. The bare pickers (/agents, and an /ide, /java or /go URL with
	// nothing to open) aren't booted yet.
	let isBootedSession = $derived($page.route.id === '/agents/[tool]' || opensAProject);

	// An in-app link or Back would swap the page without a reload, so the session's pod outlives
	// it (an agent) or goes unasked (a project); every exit takes the guarded full reload instead.
	beforeNavigate((navigation) => {
		if (!isBootedSession || navigation.willUnload || !navigation.to || isRetracing()) return;
		navigation.cancel();
		navigateWithLeaveGuard(navigation.to.url.href, true, navigation.delta ?? 0);
	});
	// A confirmed Back lands without a reload when its entry is in this document; reload there.
	afterNavigate(() => {
		if (isRetracing()) location.reload();
	});

	// Everywhere but a booted session (whose vertical space belongs to the terminal and editor),
	// zen mode, embeds and lessons, until dismissed.
	let showAnnouncement = $derived(
		!zenState.on && !bare && !isBootedSession && !announcementState.dismissed
	);

	let meta = $derived($page.status === 404 ? NOT_FOUND : pageMeta($page.route.id, $page.params));
	let pageTitle = $derived(meta.title);
	let pageDescription = $derived(meta.description);

	let pageUrl = $derived(`https://browsercode.io${$page.url.pathname}`);
</script>

<svelte:head>
	<!-- Browser only: app.html already carries this head, filled per page at prerender time, and a
	     prerendered page would otherwise ship two titles. This keeps it current on client-side
	     navigation. -->
	{#if browser}
		<title>{pageTitle}</title>
		<link rel="icon" href={favicon} />
		<meta name="description" content={pageDescription} />
		<meta property="og:site_name" content={meta.site} />
		<meta property="og:title" content={pageTitle} />
		<meta property="og:description" content={pageDescription} />
		<meta property="og:image" content="https://browsercode.io/og-v2.png" />
		<meta property="og:type" content="website" />
		<meta property="og:url" content={pageUrl} />
		<meta name="twitter:card" content="summary_large_image" />
		<meta name="twitter:title" content={pageTitle} />
		<meta name="twitter:description" content={pageDescription} />
		<meta name="twitter:image" content="https://browsercode.io/og-v2.png" />
		<meta property="twitter:domain" content="browsercode.io" />
		<meta property="twitter:url" content={pageUrl} />
	{/if}
</svelte:head>

<svelte:window
	onkeydown={(e) => {
		if (zenState.on && e.key === 'Escape') zenState.on = false;
	}}
/>

<div class="flex h-dvh w-screen flex-col overflow-hidden bg-bc-abyss">
	<!-- First row of the shell, so it spans the full viewport width above the sidebar rather than
	     starting at the sidebar's right edge. Everything below sizes off its flex parent (nothing
	     else in the app sets its own viewport height), so the shell simply gets shorter by the
	     stripe's height, and snaps back to the original full-height layout once it unmounts. -->
	{#if showAnnouncement}
		<AnnouncementBar />
	{/if}

	<div class="flex min-h-0 flex-1 overflow-hidden">
		<!-- Mounted everywhere: it only auto-opens on a first-ever visit to Home, but the sidebar's
		     Help flyout and the Home page both need to trigger it from anywhere via stepperState. -->
		{#if !bare}
			<Stepper />
			<LeaveWarningModal />
			<RetiredSiteNotice />
		{/if}
		{#if !zenState.on && !bare}
			<Sidebar />
		{/if}

		<!-- GitHub Ribbon — landing surfaces only (Home, /agents, bare /ide — see showRibbon above);
		     on a booted session the repo is in the sidebar's help menu instead, the sidebar having
		     no GitHub entry of its own (a mark that now means "clone a repo" there). Fixed, so it
		     doesn't move down
		     with the announcement bar on its own: top-[52px] is the bar's ~36px height plus the
		     usual top-4, and needs revisiting if the bar's copy or padding changes. -->
		{#if showRibbon}
			<a
				href="https://github.com/leaningtech/browsercode"
				target="_blank"
				rel="noopener noreferrer"
				aria-label="Star this project on GitHub"
				data-tour-target="github-ribbon"
				class="fixed right-5 hidden items-center gap-2 rounded-full border border-bc-border bg-bc-navy px-3.5 py-1.5 text-xs font-medium text-bc-mist no-underline shadow-lg shadow-black/20 transition-colors duration-150 hover:border-bc-ribbon-hover hover:text-bc-ribbon-hover md:flex {showAnnouncement
					? 'top-[52px]'
					: 'top-4'} {ribbonAboveTour ? 'z-[60]' : 'z-40'}"
			>
				<Icon icon="simple-icons:github" width="14" height="14" />
				Star on GitHub
			</a>
		{/if}

		<div class="flex flex-1 flex-col overflow-hidden">
			<div class="flex flex-1 overflow-hidden">
				<main class="flex min-h-0 min-w-0 flex-1 overflow-hidden">
					{@render children()}
				</main>
			</div>

			{#if !zenState.on && !bare}
				<UtilityBar />
			{/if}
		</div>
	</div>

	<!-- About panel scrim: one overlay for the whole viewport (not just the hero), so the dimmed
	     tone behind the sidebar's margins and behind the panel are the exact same pixels, not two
	     separately-computed colors that can drift apart. Low z-index (and no stacking context of
	     its own) means the sidebar card (z-30), ribbon (z-40), footer and announcement bar (z-10)
	     and the panel itself (z-20, inside <main>) all still render above it, undimmed — only the
	     plain background between them shows the overlay. Clicking anywhere on it closes the
	     panel. -->
	<div
		class="fixed inset-0 z-[5] transition-opacity duration-500 ease-out"
		style="background: rgba(4,5,6,0.35); opacity: {aboutPanelState.open
			? 1
			: 0}; pointer-events: {aboutPanelState.open ? 'auto' : 'none'};"
		onclick={() => (aboutPanelState.open = false)}
		role="presentation"
	></div>
</div>
