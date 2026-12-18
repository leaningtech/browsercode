<script lang="ts">
	import { onDestroy, onMount, untrack } from 'svelte';
	import { SvelteMap } from 'svelte/reactivity';
	import Icon from '@iconify/svelte';
	import { fileIcon } from '$lib/ide/file-icons';
	import ImageViewer from '$lib/components/ide/ImageViewer.svelte';
	import { isMarkdownPath } from '$lib/ide/media';
	import type * as Monaco from 'monaco-editor';
	import type { IdeSession } from '$lib/ide/session.svelte';
	import { activeEditorThemeId } from '$lib/stores/editor-settings.svelte';

	let { session }: { session: IdeSession } = $props();

	let container = $state<HTMLDivElement | null>(null);
	let monacoMod = $state.raw<typeof import('./monaco') | null>(null);
	let editor = $state.raw<Monaco.editor.IStandaloneCodeEditor | null>(null);
	let destroyed = false;

	// One Monaco model per open tab (keyed by its file URI) keeps content and undo
	// history alive across switches; view states park cursor/scroll per path.
	const viewStates = new SvelteMap<string, Monaco.editor.ICodeEditorViewState | null>();
	let renderedPath = '';

	let activeFile = $derived(session.openFiles.find((file) => file.path === session.selectedFile));

	/** Firefox needs drag data; a type Monaco ignores keeps a dropped tab out of the file. */
	const TAB_MIME = 'application/x-browsercode-tab';

	let tabStrip = $state<HTMLDivElement | null>(null);
	let draggedPath = $state<string | null>(null);
	/** Where the dragged tab would land, as an index into `openFiles`; null when it wouldn't move. */
	let dropIndex = $state<number | null>(null);

	function startTabDrag(event: DragEvent, path: string): void {
		if (!event.dataTransfer) return;
		event.dataTransfer.setData(TAB_MIME, path);
		event.dataTransfer.effectAllowed = 'move';
		draggedPath = path;
	}

	function dragOverTabs(event: DragEvent): void {
		// Files dragged in from the desktop aren't tabs.
		if (!draggedPath || !tabStrip) return;
		event.preventDefault();
		const index = Array.from(tabStrip.querySelectorAll('[data-tab]')).filter((tab) => {
			const rect = tab.getBoundingClientRect();
			return rect.left + rect.width / 2 < event.clientX;
		}).length;
		const from = session.openFiles.findIndex((file) => file.path === draggedPath);
		dropIndex = index === from || index === from + 1 ? null : index;
	}

	function dropOnTabs(event: DragEvent): void {
		event.preventDefault();
		if (draggedPath && dropIndex !== null) session.moveFile(draggedPath, dropIndex);
		endTabDrag();
	}

	function endTabDrag(): void {
		draggedPath = null;
		dropIndex = null;
	}

	export function focus(): void {
		editor?.focus();
	}

	// Responsive font
	const FONT_QUERY = '(min-width: 640px)';
	const fontSizeFor = (desktop: boolean) => (desktop ? 12.8 : 11.5);

	onMount(() => {
		const media = window.matchMedia(FONT_QUERY);
		const onMediaChange = () => editor?.updateOptions({ fontSize: fontSizeFor(media.matches) });
		media.addEventListener('change', onMediaChange);

		// Load Monaco lazily. Highlighting must be installed first: it patches `editor.create`.
		void (async () => {
			const mod = await import('./monaco');
			await mod.highlightingReady;
			if (destroyed || !container) return;
			monacoMod = mod;
			editor = mod.monaco.editor.create(container, {
				model: null,
				theme: activeEditorThemeId(),
				automaticLayout: true,
				fontSize: fontSizeFor(media.matches),
				fontFamily: "'JetBrains Mono', 'Fira Code', 'Cascadia Code', ui-monospace, monospace",
				minimap: { enabled: false },
				scrollBeyondLastLine: false,
				padding: { top: 6 },
				lineNumbersMinChars: 3,
				renderLineHighlight: 'all',
				scrollbar: { verticalScrollbarSize: 8, horizontalScrollbarSize: 8 },
				fixedOverflowWidgets: true
			});
			// Mirror every edit back into the tab it belongs to; a real edit pins a preview tab.
			editor.onDidChangeModelContent(() => {
				const entry = session.openFiles.find((file) => file.path === renderedPath);
				if (!entry || !editor) return;
				const value = editor.getValue();
				// Our own setValue (tab load) fires this event too; ignore it so it can't pin.
				if (entry.content === value) return;
				entry.content = value;
				entry.preview = false;
			});
		})();

		return () => media.removeEventListener('change', onMediaChange);
	});

	/**
	 * Returns (creating if needed) the Monaco model that backs `path`. Passing no language lets
	 * Monaco resolve it from the URI.
	 */
	function modelFor(mod: typeof import('./monaco'), path: string, content: string) {
		const uri = mod.monaco.Uri.file(path);
		return (
			mod.monaco.editor.getModel(uri) ?? mod.monaco.editor.createModel(content, undefined, uri)
		);
	}

	/** Applies a pending Search "jump to line" once the target's model is showing, then clears it. */
	function consumeReveal(path: string) {
		const reveal = session.revealRequest;
		if (!editor || !reveal || reveal.path !== path) return;
		editor.revealLineInCenter(reveal.line);
		editor.setPosition({ lineNumber: reveal.line, column: reveal.column });
		editor.focus();
		session.revealRequest = null;
	}

	// Show the active tab: park the outgoing view state, attach the incoming
	// model, restore its cursor/scroll.
	$effect(() => {
		const entry = activeFile;
		if (!editor || !monacoMod) return;
		// Track the reveal request so a jump to the already-open file still re-runs this effect.
		void session.revealRequest;
		// Detaching on an image or binary tab stops the previous file's text showing through under it.
		if (!entry || entry.image || entry.binary) {
			if (renderedPath) viewStates.set(renderedPath, editor.saveViewState());
			editor.setModel(null);
			renderedPath = '';
			return;
		}
		if (entry.path === renderedPath) {
			// Session-side content change — push it into the model.
			const model = editor.getModel();
			if (model && model.getValue() !== entry.content) model.setValue(entry.content);
			consumeReveal(entry.path);
			return;
		}
		if (renderedPath) viewStates.set(renderedPath, editor.saveViewState());
		const model = modelFor(monacoMod, entry.path, entry.content);
		if (model.getValue() !== entry.content) model.setValue(entry.content);
		editor.setModel(model);
		const viewState = viewStates.get(entry.path);
		if (viewState) editor.restoreViewState(viewState);
		renderedPath = entry.path;
		consumeReveal(entry.path);
	});

	// Re-runs as tabs open, so a file's model picks up the last build's marks when it appears.
	$effect(() => {
		const diagnostics = session.runtime.diagnostics;
		void session.openFiles.length;
		void activeFile;
		if (!monacoMod || !editor || !diagnostics) return;
		monacoMod.showDiagnostics(diagnostics);
	});

	// Theme switching repaints only; no model or view state is touched.
	$effect(() => {
		const themeId = activeEditorThemeId();
		monacoMod?.applyTheme(themeId);
	});

	// Dispose models and view states whose tab has been closed (or renamed away).
	$effect(() => {
		const open = new Set(session.openFiles.map((file) => file.path));
		if (!monacoMod || !editor) return;
		for (const model of monacoMod.monaco.editor.getModels()) {
			const path = model.uri.path.slice(1);
			if (open.has(path) || model === editor.getModel()) continue;
			model.dispose();
			viewStates.delete(path);
		}
	});

	// Autosave: debounce a write of the active tab to 1s after the last edit.
	// The path is captured so the save lands on the right tab even after a switch.
	let saveTimeout: ReturnType<typeof setTimeout>;

	$effect(() => {
		const path = session.selectedFile;
		if (session.dirty && !session.loading) {
			clearTimeout(saveTimeout);
			saveTimeout = setTimeout(() => void session.saveFile(path), 1000);
		}
	});

	// Saves are gated on `canSave`, so edits made during boot never persist. Flush
	// them once saving opens up.
	$effect(() => {
		if (session.canSave) untrack(() => void session.saveAll());
	});

	// Teardown: Monaco leaks DOM/workers if not disposed
	onDestroy(() => {
		destroyed = true;
		clearTimeout(saveTimeout);
		editor?.dispose();
		editor = null;
		monacoMod?.monaco.editor.getModels().forEach((model) => model.dispose());
	});
</script>

<div class="flex h-full min-h-0 flex-col overflow-hidden">
	<div
		bind:this={tabStrip}
		ondragover={dragOverTabs}
		ondrop={dropOnTabs}
		ondragleave={(event) => {
			if (!tabStrip?.contains(event.relatedTarget as Node | null)) dropIndex = null;
		}}
		role="presentation"
		class="flex h-8 shrink-0 items-center overflow-x-auto border-b border-bc-border bg-bc-statusbar"
	>
		{#if session.openFiles.length === 0}
			<div class="flex items-center gap-1.5 px-3 text-[11px] text-bc-text-muted">
				<Icon icon="mingcute:code-line" width="11" height="11" />
				<span class="font-medium tracking-wide">Editor</span>
			</div>
		{/if}
		{#each session.openFiles as file, i (file.path)}
			{@const active = session.selectedFile === file.path}
			{@const dirty = file.content !== file.savedContent}
			<div
				data-tab
				draggable="true"
				ondragstart={(event) => startTabDrag(event, file.path)}
				ondragend={endTabDrag}
				role="presentation"
				class="group relative flex h-8 shrink-0 items-center transition {active
					? 'bg-bc-azure/10 text-bc-mist'
					: 'text-bc-icon hover:text-bc-mist'}"
				class:opacity-50={draggedPath === file.path}
			>
				{#if dropIndex === i || (dropIndex === session.openFiles.length && i === dropIndex - 1)}
					<span
						class="pointer-events-none absolute inset-y-1 w-0.5 rounded-full bg-bc-azure {dropIndex ===
						i
							? 'left-0'
							: 'right-0'}"
					></span>
				{/if}
				<!-- Focus as a preview open so clicking a tab never changes its pin state. -->
				<button
					onclick={() => void session.openFile(file.path, true)}
					ondblclick={() => session.pinFile(file.path)}
					title={file.path}
					class="inline-flex h-8 items-center gap-1.5 border-none bg-transparent pl-3 text-[11px] font-medium"
				>
					<Icon icon={fileIcon(file.path)} width="11" height="11" class="bc-file-icon shrink-0" />
					<span class="max-w-40 truncate" class:italic={file.preview}>
						{file.path.split('/').pop()}
					</span>
				</button>
				<button
					onclick={() => session.closeFile(file.path)}
					aria-label="Close {file.path}"
					class="inline-flex h-8 items-center border-none bg-transparent px-1.5 text-bc-icon transition hover:text-bc-mist"
				>
					<!-- Dirty tabs show a dot where the close button sits; hover swaps it back. -->
					{#if dirty}
						<span class="h-1.5 w-1.5 rounded-full bg-bc-tint/50 group-hover:hidden"></span>
					{/if}
					<Icon
						icon="mingcute:close-line"
						width="10"
						height="10"
						class={dirty ? 'hidden group-hover:block' : ''}
					/>
				</button>
			</div>
		{/each}
	</div>
	<div class="relative min-h-0 flex-1 overflow-hidden bg-bc-abyss">
		<div bind:this={container} class="h-full w-full"></div>
		{#if activeFile?.image}
			<div class="absolute inset-0 z-10">
				<ImageViewer path={activeFile.path} image={activeFile.image} />
			</div>
		{:else if activeFile?.rendered && !activeFile.binary}
			<!-- marked and DOMPurify stay out of the bundle of pages that never show a preview. -->
			<div class="absolute inset-0 z-10 bg-bc-abyss">
				<!-- Keyed so each file starts at its top, not where the previous one was scrolled. -->
				{#key activeFile.path}
					{#await import('$lib/components/ide/MarkdownViewer.svelte') then { default: MarkdownViewer }}
						<MarkdownViewer {session} path={activeFile.path} content={activeFile.content} />
					{/await}
				{/key}
			</div>
		{:else if activeFile?.binary}
			<div
				class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-bc-abyss px-6 text-center"
			>
				<Icon icon="mingcute:file-warning-line" width="20" height="20" class="text-bc-icon" />
				<span class="text-[11px] text-bc-text-muted">
					This file is not shown in the editor because its contents are not text
				</span>
			</div>
		{/if}
		{#if activeFile && !activeFile.binary && isMarkdownPath(activeFile.path) && !session.source.rendersMarkdown}
			<button
				onclick={() => (activeFile.rendered = !activeFile.rendered)}
				title={activeFile.rendered ? 'Edit source' : 'Show rendered Markdown'}
				aria-label={activeFile.rendered ? 'Edit source' : 'Show rendered Markdown'}
				class="absolute top-2 right-4 z-20 inline-flex items-center gap-1.5 rounded-md border border-bc-border bg-bc-statusbar/90 px-2 py-1 text-[11px] font-medium text-bc-icon transition hover:text-bc-mist"
			>
				<Icon
					icon={activeFile.rendered ? 'mingcute:code-line' : 'mingcute:eye-2-line'}
					width="11"
					height="11"
				/>
				{activeFile.rendered ? 'Source' : 'Preview'}
			</button>
		{/if}
		{#if session.openFiles.length === 0 && !session.loading && editor}
			<div class="absolute inset-0 z-10 flex items-center justify-center bg-bc-abyss">
				<span class="text-[11px] text-bc-icon">No file open</span>
			</div>
		{/if}
		{#if session.loading || !editor}
			<div
				class="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-bc-abyss"
			>
				<span class="loader-spin text-bc-azure">
					<Icon icon="mingcute:loading-3-line" width="18" height="18" />
				</span>
				<span class="text-[11px] text-bc-icon">Loading…</span>
			</div>
		{/if}
	</div>
</div>

<style>
	@keyframes loader-spin {
		to {
			transform: rotate(360deg);
		}
	}
	.loader-spin {
		display: inline-flex;
		animation: loader-spin 0.9s linear infinite;
		will-change: transform;
	}
</style>
