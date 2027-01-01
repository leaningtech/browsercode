<script lang="ts">
	import { onDestroy, onMount, tick, untrack } from 'svelte';
	import Icon from '@iconify/svelte';
	import Portal from '$lib/components/Portal.svelte';
	import DisplayPane from '$lib/components/ide/DisplayPane.svelte';
	import EditorPane from '$lib/components/ide/EditorPane.svelte';
	import FileTreePanel from '$lib/components/ide/FileTreePanel.svelte';
	import SearchPanel from '$lib/components/ide/SearchPanel.svelte';
	import TerminalTabs from '$lib/components/ide/TerminalTabs.svelte';
	import { LOADING_SCENES } from '$lib/components/ide/loading-scenes';
	import KeylessPreview from '$lib/components/ide/KeylessPreview.svelte';
	import StoppedPreview from '$lib/components/ide/StoppedPreview.svelte';
	import RunPrompt from '$lib/components/ide/RunPrompt.svelte';
	import { STARTING } from '$lib/ide/runtime';
	import IdeHeader from '$lib/components/ide/IdeHeader.svelte';
	import IdeRail from '$lib/components/ide/IdeRail.svelte';
	import BootFailureBanner from '$lib/components/ide/BootFailureBanner.svelte';
	import MobileTabBar from '$lib/components/ide/MobileTabBar.svelte';
	import { fade } from 'svelte/transition';
	import type { IdeSession } from '$lib/ide/session.svelte';
	import { downloadProject } from '$lib/ide/download';
	import { PortalState } from '$lib/stores/portals.svelte';
	import { installLeaveGuard } from '$lib/stores/leaveWarning.svelte';
	import { startDrag } from '$lib/utils/drag';
	import type { PodBlocker } from '$lib/utils/platform';
	import PodBlockerOverlay from '$lib/components/PodBlockerOverlay.svelte';
	import DuplicateTabDialog from '$lib/components/DuplicateTabDialog.svelte';
	import { FULL_SHELL, type ShellOptions } from '$lib/ide/shell-options';
	import { createShortcutActions, shortcutFor } from '$lib/ide/shortcuts';
	import { watchIsMobile } from '$lib/utils/viewport';
	import EmbedBadge from '$lib/components/EmbedBadge.svelte';
	import { zenState } from '$lib/stores/zen.svelte';

	// The route picks the project source, so the shell never learns how the project arrived.
	// `shell` narrows which parts render; the playground omits it and gets the lot.
	let { session, shell = FULL_SHELL }: { session: IdeSession; shell?: ShellOptions } = $props();

	let hasRail = $derived(shell.fileTree || shell.search || shell.tools);
	// The badge rides the header when there is one; otherwise it floats over the panes, which is
	// the only place left in a shell narrowed down to a bare preview or terminal.
	let floatingBadge = $derived(shell.brand && !shell.header);
	let hasLeftColumn = $derived(shell.editor || shell.terminal);
	/** Nothing to collapse into when the preview is the only pane. */
	let collapsiblePreview = $derived(shell.preview && hasLeftColumn);

	// The runtime names its own boot steps; the session tracks which one is under way.
	let bootLines = $derived(session.runtime.stages);
	const LoadingScene = LOADING_SCENES[untrack(() => session.source.runtime)];

	let blocker = $state<PodBlocker | null>(null);
	let downloading = $state(false);

	async function handleDownload() {
		if (downloading || !session.fsReady) return;
		downloading = true;
		try {
			await downloadProject(session);
		} catch (error) {
			console.error('Failed to download project:', error);
		} finally {
			downloading = false;
		}
	}

	// Seeded once, deliberately: the route builds `shell` before mount and never swaps it.
	let activePanel = $state<'files' | 'search' | null>(
		untrack(() => (shell.fileTree ? 'files' : shell.search ? 'search' : null))
	);
	let fileTree = $state<{ startCreate: (kind: 'file' | 'folder') => void } | null>(null);
	let searchPanel = $state<{ focus: () => void } | null>(null);
	let editorPane = $state<{ focus: () => void } | null>(null);
	let terminalTabs = $state<{ focus: () => void; addTerminal: () => void } | null>(null);

	// ── Mobile state ──────────────────────────────────────────────────────────
	type Pane = 'editor' | 'terminal' | 'preview';

	let isMobile = $state(false);
	// A display or preview stays blank for a program that only prints, so a narrow layout opens on
	// Output, which always shows the run.
	const initialPane = untrack(() =>
		shell.initialPane === 'preview' &&
		(session.runtime.mountDisplay || session.source.consoleProgram)
			? 'terminal'
			: shell.initialPane
	);
	// Seeded once, deliberately: `shell` is built before mount and never swapped. The requested
	// pane wins when the shell renders it; otherwise the first one that is actually there does.
	let activeMobileView = $state<Pane>(
		untrack(() =>
			shell[initialPane]
				? initialPane
				: shell.editor
					? 'editor'
					: shell.terminal
						? 'terminal'
						: 'preview'
		)
	);
	// The narrow layout shows one pane at a time, so a dev server coming up or the terminal
	// printing happens out of sight — which reads as nothing happening at all. Each marks its
	// own tab until that tab is opened.
	let unseen = $state({ terminal: false, preview: false });

	function showMobileView(view: Pane): void {
		activeMobileView = view;
		if (view === 'terminal') unseen.terminal = false;
		if (view === 'preview') unseen.preview = false;
	}

	// A source with a declared app port keeps the preview pinned to it; other
	// ports stay reachable through the toolbar's port menu.
	const portal = new PortalState({
		preferredPort: () => session.source.appPort,
		onActivate: () => {
			if (isMobile && activeMobileView !== 'preview') unseen.preview = true;
		}
	});

	let isPreviewVisible = $state(true);
	let previewCollapsed = $derived(!isPreviewVisible && !isMobile);

	/** Collapses to the stub without unmounting: a remount would lose the previewed app's route. */
	function togglePreview(): void {
		isPreviewVisible = !isPreviewVisible;
		// xterm only refits on a resize event.
		setTimeout(() => fitTerminals(), 0);
	}

	// A keyless pod serves no portals, so its loader hands over to the KeylessPreview card once the
	// dev server starts. One-way: a later `run` resets the stage, and the card should stay put.
	let keylessStarted = $state(false);
	$effect(() => {
		if (
			session.runtime.previewUnavailable &&
			(session.bootStage >= STARTING || (session.phase === 'ready' && session.launched))
		)
			keylessStarted = true;
	});

	// A built program that exited, or a failed build, leaves no page to wait for. BrowserPod keeps
	// listing a port after its server dies, so a frame still up shows a page nothing serves.
	let programStopped = $derived(
		session.launched && !!session.runtime.stopped && session.phase === 'ready'
	);
	// Editing a console program to serve a page still brings the preview up.
	let consoleRunning = $derived(
		session.launched &&
			!!session.source.consoleProgram &&
			session.phase === 'ready' &&
			!programStopped &&
			portal.portals.length === 0
	);

	// Live once the framed document loaded, so the loader covers the server's start and first paint.
	// A display has no document to wait for, only the first run. Before the launch, the loader's
	// place holds the Run prompt.
	let previewLive = $derived(
		session.launched &&
			(session.runtime.previewUnavailable
				? keylessStarted
				: session.runtime.mountDisplay
					? session.phase === 'ready' || session.phase === 'building'
					: portal.frameStatus === 'ready' || programStopped || consoleRunning)
	);
	let loaderVisible = $state(true);
	$effect(() => {
		if (!previewLive) loaderVisible = true;
	});

	const WINDOW_WAIT_MS = 5000;
	let windowsOpen = false;
	let displayWidth = $state(0);
	function noteWindows(open: boolean): void {
		if (open && !windowsOpen && collapsiblePreview && !isPreviewVisible) togglePreview();
		windowsOpen = open;
	}
	// A window opens a moment after its program starts.
	$effect(() => {
		if (!session.runtime.mountDisplay || !collapsiblePreview) return;
		if (loaderVisible || session.phase !== 'ready') return;
		const timer = setTimeout(() => {
			if (!windowsOpen && isPreviewVisible) togglePreview();
		}, WINDOW_WAIT_MS);
		return () => clearTimeout(timer);
	});

	let activeLine = $derived(session.bootStage);

	// The failure banner shrinks the body; xterm only refits on a resize event.
	$effect(() => {
		if (session.phase === 'failed') setTimeout(() => fitTerminals(), 0);
	});

	/** Editor floor, so dragging the terminal up leaves a usable strip of it. */
	const MIN_EDITOR_FRACTION = 0.1;
	const MAX_EDITOR_FRACTION = 0.85;

	// ── Resize state ──────────────────────────────────────────────────────────
	let filePanelWidth = $state(208);
	let leftColFraction = $state(0.6);
	let editorFraction = $state(0.8);
	let dragging = $state<'file' | 'col' | 'row' | null>(null);
	let bodyEl = $state<HTMLElement | null>(null);
	let leftColEl = $state<HTMLElement | null>(null);

	let outputEl = $state<HTMLElement | null>(null);

	// Fed by the terminal's data stream, not its DOM: a hidden xterm stops rendering altogether.
	function noteTerminalOutput(): void {
		if (isMobile && activeMobileView !== 'terminal') unseen.terminal = true;
	}

	function fitTerminals() {
		window.dispatchEvent(new Event('resize'));
	}

	function startPaneDrag(which: 'file' | 'col' | 'row', event: MouseEvent) {
		dragging = which;
		const startFileW = filePanelWidth;
		const startEditorFrac = editorFraction;
		const startLeftW = leftColEl?.clientWidth ?? 0;
		const startLeftH = leftColEl?.clientHeight ?? 0;
		// 40px = icon rail width
		const startTotalW = bodyEl
			? bodyEl.clientWidth - (hasRail ? 40 : 0) - (activePanel ? filePanelWidth : 0)
			: 1;

		startDrag(event, {
			cursor: which === 'row' ? 'row-resize' : 'col-resize',
			move: (dx, dy, stop) => {
				if (which === 'file') {
					const requested = startFileW + dx;
					if (requested < 100) {
						// Dragged shut — collapse the panel instead of pinning to min width
						activePanel = null;
						stop();
						return;
					}
					filePanelWidth = Math.max(140, Math.min(480, requested));
				} else if (which === 'col') {
					leftColFraction = Math.max(0.25, Math.min(0.8, (startLeftW + dx) / startTotalW));
				} else if (which === 'row') {
					editorFraction = Math.max(
						MIN_EDITOR_FRACTION,
						Math.min(MAX_EDITOR_FRACTION, (startLeftH * startEditorFrac + dy) / startLeftH)
					);
				}
				fitTerminals();
			},
			end: () => (dragging = null)
		});
	}

	let shortcutActions = $derived(
		createShortcutActions({
			session,
			shell,
			isMobile: () => isMobile,
			panel: () => activePanel,
			setPanel: (panel) => (activePanel = panel),
			togglePreview: collapsiblePreview && !isMobile ? togglePreview : undefined,
			showPane: showMobileView,
			focusSearch: () => searchPanel?.focus(),
			focusEditor: () => editorPane?.focus(),
			focusTerminal: () => terminalTabs?.focus(),
			addTerminal: () => terminalTabs?.addTerminal()
		})
	);

	function handleShortcut(event: KeyboardEvent): void {
		const id = shortcutFor(event);
		const action = id && shortcutActions[id];
		if (!action) return;
		// Captured on the window, so Monaco and xterm never see the key.
		event.preventDefault();
		event.stopPropagation();
		action();
	}

	// ── Mobile detection ──────────────────────────────────────────────────────
	onMount(() =>
		watchIsMobile((mobile) => {
			isMobile = mobile;
			// Close the side panel by default on mobile so it doesn't cover the view
			if (isMobile && activePanel) activePanel = null;
			// Widening puts every pane on screen at once, so whatever a tab was flagging has now
			// been seen — leaving the marks up would have them reappear on the way back down.
			if (!mobile) {
				unseen.terminal = false;
				unseen.preview = false;
			}
		})
	);

	$effect(() => {
		if (activeMobileView === 'terminal') {
			setTimeout(() => fitTerminals(), 0);
		}
	});

	// ── Boot ──────────────────────────────────────────────────────────────────
	// Catches tab close/refresh/back-forward while a pod is running here.
	onMount(() => (shell.leaveGuard ? installLeaveGuard() : undefined));

	onMount(async () => {
		blocker = session.runtime.blocker?.() ?? null;
		if (blocker) {
			session.loading = false;
			return;
		}
		await tick();
		if (!outputEl) throw new Error('Terminal container is not ready yet');
		await session.boot(outputEl, portal.apply, noteTerminalOutput);
	});

	onDestroy(() => {
		// Never leave the global chrome hidden after navigating away from /ide.
		zenState.on = false;
		portal.dispose();
		session.shutdown();
	});
</script>

<svelte:window onkeydowncapture={handleShortcut} />

<div
	class="bc-page-bg relative flex h-full min-h-0 w-full min-w-0 flex-col overflow-hidden text-bc-mist"
>
	<!-- Covers the shell, not the preview pane, which an embed may not render. -->
	{#if blocker}
		<PodBlockerOverlay {blocker} />
	{:else if session.runtime.inUseElsewhere}
		<DuplicateTabDialog
			message={session.runtime.inUseElsewhere}
			onTakeOver={() => session.runtime.takeOver?.() ?? Promise.resolve(false)}
		/>
	{/if}

	<!-- ── Top bar ─────────────────────────────────────────────────────────── -->
	{#if shell.header}
		<IdeHeader {session} {shell} />
	{/if}

	<!-- Across the shell, not in a pane: an embed or the mobile view may hide any one of them. -->
	{#if session.phase === 'failed'}
		<BootFailureBanner failure={session.failure} showsOutput={shell.terminal} />
	{/if}

	<!-- ── Body ────────────────────────────────────────────────────────────── -->
	<div
		class="body-wrap relative flex min-h-0 flex-1 overflow-hidden"
		class:is-mobile={isMobile}
		bind:this={bodyEl}
	>
		<!-- Above the preview iframe, which covers this corner whenever the preview is shown. -->
		{#if floatingBadge}
			<EmbedBadge floating class="absolute right-3 bottom-3 z-40" />
		{/if}
		{#if hasRail}
			<IdeRail {session} {shell} bind:activePanel previewUrl={portal.url} />
		{/if}

		<!-- Mobile backdrop to dismiss the panel by tapping outside -->
		{#if isMobile && activePanel}
			<button
				type="button"
				aria-label="Close panel"
				class="fixed inset-0 z-20 bg-black/50"
				onclick={() => (activePanel = null)}
			></button>
		{/if}

		<!-- Side panel: files or search -->
		{#if activePanel}
			<div
				class="side-panel flex shrink-0 flex-col bg-bc-statusbar"
				style="width: {isMobile ? 240 : filePanelWidth}px;"
			>
				{#if activePanel === 'files'}
					<div class="flex items-center justify-between border-b border-bc-border px-3 py-1.5">
						<span class="text-[10px] font-medium tracking-widest text-bc-icon uppercase">
							Project files
						</span>
						<div class="flex items-center gap-0.5">
							<button
								type="button"
								title="New file"
								disabled={!session.fsReady}
								onclick={() => fileTree?.startCreate('file')}
								class="rounded p-1 text-bc-icon transition hover:bg-bc-tint/5 hover:text-bc-text disabled:pointer-events-none disabled:opacity-40"
							>
								<Icon icon="mingcute:file-new-line" width="13" height="13" />
							</button>
							<button
								type="button"
								title="New folder"
								disabled={!session.fsReady}
								onclick={() => fileTree?.startCreate('folder')}
								class="rounded p-1 text-bc-icon transition hover:bg-bc-tint/5 hover:text-bc-text disabled:pointer-events-none disabled:opacity-40"
							>
								<Icon icon="mingcute:new-folder-line" width="13" height="13" />
							</button>
							<button
								type="button"
								title={downloading ? 'Zipping project…' : 'Download this project as a zip'}
								disabled={!session.fsReady || downloading}
								onclick={handleDownload}
								class="rounded p-1 text-bc-icon transition hover:bg-bc-tint/5 hover:text-bc-text disabled:pointer-events-none disabled:opacity-40"
							>
								<Icon
									icon={downloading ? 'mingcute:loading-line' : 'mingcute:download-line'}
									class={downloading ? 'animate-spin' : ''}
									width="13"
									height="13"
								/>
							</button>
						</div>
					</div>
					<div class="flex-1 overflow-y-auto p-1.5">
						<FileTreePanel
							bind:this={fileTree}
							{session}
							onFileOpen={() => isMobile && (activePanel = null)}
						/>
					</div>
				{:else if activePanel === 'search'}
					<div class="flex items-center border-b border-bc-border px-3 py-1.5">
						<span class="text-[10px] font-medium tracking-widest text-bc-icon uppercase">
							Search
						</span>
					</div>
					<div class="min-h-0 flex-1">
						<SearchPanel
							bind:this={searchPanel}
							{session}
							onFileOpen={() => isMobile && (activePanel = null)}
						/>
					</div>
				{/if}
			</div>

			<!-- Divider: side panel / editor -->
			<button
				type="button"
				class="divider divider-col"
				class:active={dragging === 'file'}
				onmousedown={(e) => startPaneDrag('file', e)}
				aria-label="Resize side panel"
			>
				<div class="divider-line"></div>
			</button>
		{/if}

		<!-- ── Main: editor + terminal + preview ──────────────────────────────── -->
		<div class="flex h-full min-w-0 flex-1 overflow-hidden">
			<!-- Left column: editor + terminal -->
			<div
				class="flex h-full min-h-0 flex-col overflow-hidden"
				class:pane-hidden={!hasLeftColumn ||
					(isMobile && activeMobileView !== 'editor' && activeMobileView !== 'terminal')}
				bind:this={leftColEl}
				style={isMobile
					? 'width: 100%;'
					: previewCollapsed || !shell.preview
						? 'flex: 1 1 0; min-width: 0;'
						: `width: ${leftColFraction * 100}%;`}
			>
				<div
					class:pane-hidden={!shell.editor || (isMobile && activeMobileView !== 'editor')}
					style={isMobile ? 'height: 100%; flex-shrink: 0;' : 'flex: 1 1 0; min-height: 0;'}
				>
					<EditorPane bind:this={editorPane} {session} />
				</div>

				<!-- Divider: editor / terminal -->
				{#if !isMobile && shell.editor && shell.terminal}
					<button
						type="button"
						class="divider divider-row"
						class:active={dragging === 'row'}
						onmousedown={(e) => startPaneDrag('row', e)}
						aria-label="Resize terminal panel"
					>
						<div class="divider-line"></div>
					</button>
				{/if}

				<!-- Kept mounted when hidden: the boot attaches the pod's terminal to `outputEl`. -->
				<div
					class:pane-hidden={!shell.terminal || (isMobile && activeMobileView !== 'terminal')}
					style={isMobile
						? 'flex: 1 1 0; min-height: 0; height: 100%;'
						: shell.editor
							? `flex: 0 0 auto; height: ${(1 - editorFraction) * 100}%; min-height: 0;`
							: 'flex: 1 1 0; min-height: 0;'}
				>
					<TerminalTabs bind:this={terminalTabs} {session} bind:outputEl />
				</div>
			</div>

			<!-- Divider: editor column / preview -->
			{#if !isMobile && isPreviewVisible && collapsiblePreview}
				<button
					type="button"
					class="divider divider-col"
					class:active={dragging === 'col'}
					onmousedown={(e) => startPaneDrag('col', e)}
					aria-label="Resize preview panel"
				>
					<div class="divider-line"></div>
				</button>
			{/if}

			<!-- Right column: preview -->
			{#if shell.preview}
				<div
					class="relative flex min-h-0 min-w-0 flex-col"
					class:pane-hidden={isMobile &&
						activeMobileView !== 'preview' &&
						!session.runtime.mountDisplay}
					class:pane-parked={isMobile &&
						activeMobileView !== 'preview' &&
						!!session.runtime.mountDisplay}
					class:pointer-events-none={dragging !== null}
					style={isMobile
						? 'width: 100%; height: 100%;'
						: previewCollapsed
							? 'flex: 0 0 1.75rem;'
							: 'flex: 1 1 0;'}
				>
					{#if previewCollapsed}
						<button
							onclick={togglePreview}
							title="Show preview"
							aria-label="Show preview"
							class="flex h-full w-7 shrink-0 flex-col items-center gap-2.5 border-l border-bc-border bg-bc-statusbar py-1.5 text-bc-text-muted transition hover:bg-bc-tint/5 hover:text-bc-text"
						>
							<Icon icon="mingcute:left-line" width="13" height="13" />
							{#if portal.selectedPort !== null}
								<span
									class="font-mono text-[10px] tracking-wider tabular-nums [writing-mode:vertical-rl]"
									>port {portal.selectedPort}</span
								>
							{/if}
						</button>
					{/if}

					<!-- A collapsed display stays parked at its open width: see .pane-parked. -->
					<div
						class="relative flex min-h-0 flex-1 flex-col"
						class:pane-hidden={previewCollapsed && !session.runtime.mountDisplay}
						class:pane-parked={previewCollapsed && !!session.runtime.mountDisplay}
						style={previewCollapsed && session.runtime.mountDisplay
							? `left: auto; width: ${displayWidth}px;`
							: undefined}
						bind:clientWidth={displayWidth}
					>
						{#if session.runtime.mountDisplay}
							<!-- No collapse: see .pane-parked. -->
							<DisplayPane
								mount={(el, onWindows) =>
									session.runtime.mountDisplay!(el, (open) => {
										onWindows(open);
										noteWindows(open);
									})}
							/>
						{:else if programStopped || consoleRunning}
							<StoppedPreview running={consoleRunning} />
						{:else if portal.portals.length > 0}
							<Portal
								{portal}
								onBeforeReload={() => session.saveAll()}
								onCollapse={isMobile || !collapsiblePreview ? undefined : togglePreview}
								showPort={hasLeftColumn}
							/>
						{/if}
						<!-- Loader overlays the preview column, then cross-dissolves out into the iframe. -->
						{#if session.runtime.previewUnavailable}
							<KeylessPreview />
						{/if}
						{#if loaderVisible}
							<div class="absolute inset-0 z-30" out:fade={{ duration: 460 }}>
								{#if session.launchOnRun && !session.launched}
									<RunPrompt {session} />
								{:else}
									<LoadingScene
										lines={bootLines}
										{activeLine}
										flash={previewLive}
										onFlashComplete={() => (loaderVisible = false)}
									/>
								{/if}
							</div>
						{/if}
					</div>
				</div>
			{/if}
		</div>
	</div>

	<!-- ── Mobile tab bar ──────────────────────────────────────────────────── -->
	{#if isMobile}
		<MobileTabBar
			{shell}
			display={!!session.runtime.mountDisplay}
			active={activeMobileView}
			{unseen}
			onselect={showMobileView}
		/>
	{/if}
</div>

<style>
	/* ── Dividers ──────────────────────────────────────────────────────────── */
	.divider {
		position: relative;
		flex-shrink: 0;
		z-index: 10;
		border: none;
		background: transparent;
		padding: 0;
	}
	.divider-col {
		width: 5px;
		cursor: col-resize;
	}
	.divider-row {
		height: 5px;
		cursor: row-resize;
	}
	.divider-line {
		position: absolute;
		border-radius: 9999px;
		background: color-mix(in srgb, var(--color-bc-mist) 10%, transparent);
		transition:
			background 0.15s,
			box-shadow 0.15s;
	}
	.divider-col .divider-line {
		top: 0;
		bottom: 0;
		left: 2px;
		width: 1px;
	}
	.divider-row .divider-line {
		left: 0;
		right: 0;
		top: 2px;
		height: 1px;
	}
	.divider-col:hover .divider-line,
	.divider-col.active .divider-line,
	.divider-row:hover .divider-line,
	.divider-row.active .divider-line {
		background: color-mix(in srgb, var(--color-bc-azure) 50%, transparent);
	}

	/* ── Mobile ────────────────────────────────────────────────────────────── */
	/* Keep hidden panes mounted (terminals/iframes need persistent DOM) but
	   take them out of layout so the visible panes fill the space. */
	.pane-hidden {
		display: none !important;
	}
	/* For a display instead: CheerpJ lays a window out against the display's size when it opens,
	   and one that opens in a display: none pane stays 0×0 for good. */
	.pane-parked {
		position: absolute;
		inset: 0;
		visibility: hidden;
		pointer-events: none;
	}

	/* On mobile, overlay the files side panel so it doesn't squeeze
	   the active pane. Offsets match the page header (h-10), icon rail (w-10)
	   and mobile tab bar below. */
	@media (max-width: 768px) {
		.body-wrap.is-mobile .side-panel {
			position: fixed;
			top: 2.5rem;
			bottom: calc(44px + env(safe-area-inset-bottom));
			left: 2.5rem;
			z-index: 30;
			box-shadow: 0 8px 32px rgba(0, 0, 0, 0.6);
		}
		/* Hide the now-meaningless drag divider next to the floating panel */
		.body-wrap.is-mobile .side-panel + .divider {
			display: none;
		}
	}
</style>
