<script lang="ts">
	import { onMount, tick } from 'svelte';
	import type { HighlighterCore } from 'shiki/core';
	import heroDust from '$lib/assets/hero-dust.webp';
	import BrowserCodeLogo from '$lib/components/BrowserCodeLogo.svelte';
	import CodeView from './CodeView.svelte';
	import LessonConsole from './LessonConsole.svelte';
	import QuizOptions from './QuizOptions.svelte';
	import { loadHighlighter, tokenize, type Token } from './highlight';
	import { SERIES_LABELS, emphasis, type Lesson } from './lessons';
	import type { LessonPlayer, QuizState } from './player.svelte';

	/**
	 * A lesson's reel in two phases. It opens on the hook, the puzzle's key line set huge with the
	 * question under it, then hands over to a browser tab on browsercode.io holding the code, where
	 * the quiz counts down, a pointer presses Run and real Java answers. The tab is the point: what
	 * the viewer watches is a page they can open.
	 */
	let {
		lesson,
		player,
		displayEl = $bindable(null)
	}: { lesson: Lesson; player: LessonPlayer; displayEl?: HTMLDivElement | null } = $props();

	// svelte-ignore state_referenced_locally
	const hook = lesson.hook!;
	// svelte-ignore state_referenced_locally
	const shownId = lesson.remakes ?? lesson.id;
	const url = `browsercode.io/learn/${shownId}`;

	/** The hook's line fills the frame's width: monospace, so its length sets its size. */
	const BIG_WIDTH = 960;
	const bigFont = Math.round(Math.min(190, BIG_WIDTH / (hook.line.length * 0.58)));
	/** A short question ("= ?") is set as large as the line; a longer one as a subtitle. */
	const askLarge = [...hook.ask].length <= 4;

	let highlighter = $state<HighlighterCore | null>(null);
	onMount(() => {
		void loadHighlighter().then((h) => (highlighter = h));
	});
	const plain = (text: string): Token[] => [{ content: text }];
	const setupTokens = $derived(
		hook.setup ? (highlighter ? tokenize(highlighter, hook.setup)[0] : plain(hook.setup)) : []
	);
	const lineTokens = $derived(highlighter ? tokenize(highlighter, hook.line)[0] : plain(hook.line));

	/** Code sized to its widest line, as the classic reel does; `fitStage` may shrink it. */
	const stageVersions = (() => {
		const files = Object.fromEntries(lesson.files.map(({ path, content }) => [path, content]));
		const lines = () => Object.values(files).flatMap((c) => c.replace(/\n$/, '').split('\n'));
		const versions = [lines()];
		for (const step of lesson.script) {
			if (!('edit' in step)) continue;
			const { file, find, replace } = step.edit;
			files[file] = (files[file] ?? '').replace(find, replace);
			versions.push(lines());
		}
		return versions;
	})();
	const stageWidest = Math.max(...stageVersions.flat().map((line) => line.length));
	const stageRows = Math.min(14, Math.max(3, ...stageVersions.map((lines) => lines.length)));
	let stageFont = $state(Math.round(Math.max(28, Math.min(40, 840 / ((stageWidest + 4.5) * 0.6)))));
	const codeHeight = $derived(stageRows * Math.round(stageFont * 1.5) + 36);

	/**
	 * Short output is the answer, so it's set large in the tab's console; anything longer than a
	 * phone can show that way falls back to the ordinary console.
	 */
	// svelte-ignore state_referenced_locally
	const outputs = lesson.script.flatMap((step) =>
		'run' in step && !step.run.display ? [step.run.expect ?? ''] : []
	);
	const outLines = Math.max(1, ...outputs.map((out) => out.split('\n').length));
	const outChars = Math.max(1, ...outputs.flatMap((out) => out.split('\n').map((l) => l.length)));
	const fullOutFont = Math.floor(Math.min(130, 844 / (outChars * 0.6), 230 / (outLines * 1.12)));
	const bigOutput = fullOutFont >= 44;
	/** Shrinks first when the frame is too tall: readable code matters more than a big answer. */
	let bigOutFont = $state(fullOutFont);
	const MIN_BIG_OUT = 52;
	const consoleHeight = $derived(
		bigOutput
			? Math.round(outLines * bigOutFont * 1.12) + 44
			: Math.round(outLines * stageFont * 1.35) + 44
	);
	const outputText = $derived(player.output.map((chunk) => chunk.text).join(''));
	const outputFailed = $derived(player.output.some((chunk) => chunk.kind === 'compiler'));

	const firstQuiz: QuizState | null = (() => {
		const step = lesson.script.find((step) => 'quiz' in step);
		return step && 'quiz' in step
			? { ...step.quiz, remaining: 0, picked: null, revealed: false }
			: null;
	})();
	const quizSeconds = firstQuiz ? (firstQuiz.seconds ?? 3) * 1000 : 1;
	// svelte-ignore state_referenced_locally
	const quizIndex = lesson.script.findIndex((step) => 'quiz' in step);
	/**
	 * The answers arrive with the tab, before their step starts the countdown, so nothing pops
	 * in once the hand-off is over. Once the quiz has gone, after the explanation, they stay gone.
	 */
	const quiz = $derived(
		player.quiz ??
			(firstQuiz && player.stepIndex <= quizIndex ? { ...firstQuiz, remaining: quizSeconds } : null)
	);

	/**
	 * The opening question stays at the top as the reel's title, from the hook to the end. The
	 * explanations after it show under the tab, in the quiz's place, where the eye already is,
	 * lit a word at a time like karaoke as their reading time runs: most people watch with the
	 * sound off, and this paces them while the whole sentence stays readable.
	 */
	// svelte-ignore state_referenced_locally
	const first = lesson.script[0];
	const title = first && 'say' in first ? first.say : '';
	/**
	 * The caption's words, each in the emphasised and plain pieces it's made of: an emphasis can
	 * end mid-word, before its punctuation ("*zero*.").
	 */
	const words = $derived.by(() => {
		if (player.caption === title) return [];
		const words: { text: string; parts: { text: string; em: boolean }[] }[] = [];
		let word: (typeof words)[number] | null = null;
		for (const part of emphasis(player.caption)) {
			for (const piece of part.text.split(/(\s+)/)) {
				if (!piece) continue;
				if (/^\s/.test(piece)) {
					// The space goes in the text: Svelte trims whitespace between template blocks.
					word?.parts.push({ text: ' ', em: false });
					word = null;
					continue;
				}
				if (!word) words.push((word = { text: '', parts: [] }));
				word.text += piece;
				word.parts.push({ text: piece, em: part.em });
			}
		}
		return words;
	});
	/**
	 * The word being read, or words.length once all are. Each word takes a time that grows with
	 * its length, so short ones don't linger.
	 */
	const reading = $derived.by(() => {
		const weights = words.map((word) => [...word.text].length + 4);
		let at = player.spoken * weights.reduce((sum, weight) => sum + weight, 0);
		for (const [i, weight] of weights.entries()) {
			if (at < weight) return i;
			at -= weight;
		}
		return words.length;
	});
	let karaokeEl = $state<HTMLParagraphElement | null>(null);

	/** Clear of Instagram's top bar (see LessonReel.svelte). */
	const HEADER_TOP = 264;
	let headerHeight = $state(200);
	let quizEl = $state<HTMLDivElement | null>(null);
	/** Room for the quiz or the longest explanation, whichever is taller, so nothing moves. */
	let slotHeight = $state(300);
	/** The tab's column fills the frame from under the title to above Instagram's caption. */
	const COLUMN_BOTTOM = 1500;
	const columnTop = $derived(HEADER_TOP + headerHeight + 22);
	let columnEl = $state<HTMLDivElement | null>(null);
	let runEl = $state<HTMLDivElement | null>(null);
	/** Where the pointer sets off from and where Run is, in frame pixels. */
	const POINTER_FROM = { x: 780, y: 1280 };
	let pointerTo = $state({ x: 900, y: 500 });
	/** How far the tab slides up as it arrives. */
	const SLIDE = 140;

	const handoff = $derived(player.handoff);
	/** The hook fades out over the hand-off's first 60% and the tab in over its last 60%. */
	const hookOpacity = $derived(Math.max(0, 1 - handoff / 0.6));
	const tabOpacity = $derived(Math.max(0, (handoff - 0.4) / 0.6));
	const pointerAt = $derived.by(() => {
		if (player.pointer === null) return null;
		const eased = 1 - (1 - player.pointer) ** 3;
		return {
			x: POINTER_FROM.x + (pointerTo.x - POINTER_FROM.x) * eased,
			y: POINTER_FROM.y + (pointerTo.y - POINTER_FROM.y) * eased
		};
	});

	/**
	 * Fits the tab between the title and Instagram's caption: the answer's size and after it the
	 * code's shrink if they have to, the code never below 24px. Also finds Run for the pointer.
	 */
	export async function fitStage(): Promise<void> {
		if (!columnEl) return;
		await document.fonts.ready;
		await tick();
		let longest = 0;
		if (karaokeEl) {
			const probe = karaokeEl.cloneNode() as HTMLElement;
			const style = getComputedStyle(karaokeEl);
			Object.assign(probe.style, {
				visibility: 'hidden',
				width: `${karaokeEl.clientWidth}px`,
				font: style.font,
				padding: style.padding
			});
			// Outside the component's own DOM, which Svelte manages.
			document.body.append(probe);
			for (const step of lesson.script) {
				if (!('say' in step) || step.say === title) continue;
				probe.textContent = step.say.replace(/\*/g, '');
				longest = Math.max(longest, probe.offsetHeight);
			}
			probe.remove();
		}
		slotHeight = Math.max(longest, quizEl?.offsetHeight ?? 0);
		await tick();
		while (columnEl.scrollHeight > columnEl.clientHeight) {
			if (bigOutput && bigOutFont > MIN_BIG_OUT) bigOutFont -= 2;
			else if (stageFont > 24) stageFont--;
			else break;
			await tick();
		}
		const overflow = columnEl.scrollHeight - columnEl.clientHeight;
		if (overflow > 0) console.warn(`Lesson ${lesson.id} is ${overflow}px too tall for the frame`);
		if (runEl) {
			// The tab is still slid down for the hand-off while this measures.
			const rect = runEl.getBoundingClientRect();
			const slid = SLIDE * (1 - player.handoff);
			pointerTo = { x: rect.left + rect.width * 0.45, y: rect.top + rect.height * 0.55 - slid };
		}
	}
</script>

<div class="stage">
	<div class="dust" aria-hidden="true" style="background-image: url({heroDust})"></div>

	<header style="top: {HEADER_TOP}px" bind:offsetHeight={headerHeight}>
		<div class="brand">
			<BrowserCodeLogo size={44} playIntro={false} />
			<span class="series">{SERIES_LABELS[lesson.series]}</span>
			<span class="number">#{shownId}</span>
		</div>
		<p class="title">
			{#each emphasis(title) as part, i (i)}{#if part.em}<em>{part.text}</em
					>{:else}{part.text}{/if}{/each}
		</p>
	</header>

	{#if player.phase === 'hook' || handoff < 1}
		<div
			class="hook"
			style="opacity: {hookOpacity}; transform: translateY({-60 * handoff}px) scale({1 -
				0.12 * handoff})"
		>
			{#if hook.setup}
				<p class="setup">
					{#each setupTokens as token, i (i)}<span style:color={token.color}>{token.content}</span
						>{/each}
				</p>
			{/if}
			<p class="big" style="font-size: {bigFont}px">
				{#each lineTokens as token, i (i)}<span style:color={token.color}>{token.content}</span
					>{/each}
			</p>
			<p class="ask" class:large={askLarge}>{hook.ask}</p>
		</div>
	{/if}

	<div
		class="column"
		bind:this={columnEl}
		style="top: {columnTop}px; height: {COLUMN_BOTTOM - columnTop}px; opacity: {tabOpacity};
			transform: translateY({SLIDE * (1 - handoff)}px)"
	>
		<div class="window">
			<div class="tabs">
				<span class="dot"></span><span class="dot"></span><span class="dot"></span>
				<div class="tab">
					<BrowserCodeLogo size={26} playIntro={false} />
					<span>{player.file} · BrowserCode</span>
				</div>
			</div>
			<div class="tools">
				<div class="url">
					<span class="lock">🔒</span><span><b>browsercode.io</b>/learn/{shownId}</span>
				</div>
				<div class="run" class:pressed={player.pressed} bind:this={runEl}>▶ Run</div>
			</div>
			<div class="code-body" style="height: {codeHeight}px">
				<CodeView
					code={player.code}
					cursor={player.cursor}
					selection={player.selection}
					highlight={player.highlight}
					fontSize={stageFont}
					still
				/>
			</div>
			<div class="console" style="height: {consoleHeight}px">
				{#if bigOutput && outputText}
					<pre
						class="big-out"
						class:failed={outputFailed}
						style="font-size: {bigOutFont}px">{outputText.replace(/\n$/, '')}</pre>
				{:else if outputText || player.javaStatus === 'compiling'}
					<LessonConsole {player} size={Math.round(stageFont * 1.1)} record />
				{:else}
					<span class="prompt">$ java {player.file}</span>
				{/if}
			</div>
		</div>

		<div class="slot" style="height: {slotHeight}px">
			<p class="karaoke" class:invisible={!words.length} bind:this={karaokeEl}>
				{#each words as word, i (i)}<span class:read={i < reading} class:now={i === reading}
						>{#each word.parts as part, j (j)}<span class:em={part.em}>{part.text}</span
							>{/each}</span
					>
				{/each}
			</p>
			{#if firstQuiz}
				{@const shown = quiz ?? firstQuiz}
				<div class="quiz" class:invisible={!quiz || words.length > 0} bind:this={quizEl}>
					<div class="quiz-head">
						<span>{shown.revealed ? 'The answer' : shown.question}</span>
						{#if shown.remaining !== null && !shown.revealed}
							<span class="countdown">{Math.max(1, Math.ceil(shown.remaining / 1000))}</span>
						{/if}
					</div>
					<QuizOptions quiz={shown} disabled marks={false} />
					<div class="timer" class:invisible={shown.remaining === null || shown.revealed}>
						<i style="width: {((shown.remaining ?? 0) / quizSeconds) * 100}%"></i>
					</div>
					<p class="comment-prompt" class:invisible={shown.remaining === null || shown.revealed}>
						Comment your guess before the run 💬
					</p>
				</div>
			{/if}
		</div>
	</div>

	{#if pointerAt && !player.endCard}
		<svg
			class="pointer"
			style="left: {pointerAt.x}px; top: {pointerAt.y}px"
			viewBox="0 0 24 24"
			aria-hidden="true"
		>
			<path d="M4 2l16 10-7 1.5L9.5 21z" />
		</svg>
	{/if}

	<!-- No program windows in this layout. Java still mounts its display, off the frame, as it
	     does behind the classic reel's code panel. -->
	<div class="offstage" bind:this={displayEl}></div>

	{#if player.endCard}
		<div class="end-card">
			<p class="end-title">Your turn.</p>
			<p class="end-sub">It runs in your <em>browser tab</em>.</p>
			<p class="end-url">{url}</p>
			<p class="end-note">Edit it and run it yourself: link in bio</p>
		</div>
	{/if}
</div>

<style>
	/* A fixed 1080×1920 frame, kept clear of Instagram's own UI (see LessonReel.svelte). */
	.stage {
		position: fixed;
		inset: 0 auto auto 0;
		width: 1080px;
		height: 1920px;
		overflow: hidden;
		background: radial-gradient(120% 60% at 50% 0%, #10182a 0%, #07090e 60%);
		color: #f2f4f7;
		font-family: var(--font-display);
		--mono: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', ui-monospace, monospace;
	}
	.stage :global(*) {
		transition: none !important;
		animation: none !important;
	}
	/* The homepage hero's particle landscape, faint, behind the top of the frame. */
	.dust {
		position: absolute;
		left: -200px;
		right: -200px;
		top: -120px;
		height: 700px;
		background: center / contain no-repeat;
		opacity: 0.22;
	}
	.invisible {
		visibility: hidden;
	}
	.offstage {
		position: absolute;
		left: -2000px;
		width: 440px;
		height: 440px;
	}

	.hook {
		position: absolute;
		inset: 0;
		transform-origin: 50% 45%;
	}
	header {
		position: absolute;
		left: 60px;
		width: 900px;
	}
	.brand {
		display: flex;
		align-items: center;
		gap: 18px;
		font-size: 30px;
	}
	.series {
		color: #b8eef4;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
	}
	.number {
		margin-left: auto;
		color: #848e9c;
		font-weight: 600;
	}
	.title {
		margin: 16px 0 0;
		font-size: 56px;
		font-weight: 650;
		line-height: 1.16;
	}
	.setup,
	.big,
	.ask {
		position: absolute;
		left: 0;
		right: 0;
		margin: 0;
		text-align: center;
		white-space: pre;
	}
	.setup {
		top: 700px;
		font: 52px var(--mono);
		opacity: 0.75;
	}
	.big {
		top: 790px;
		font-family: var(--mono);
		font-weight: 700;
		line-height: 1.1;
		letter-spacing: -0.02em;
	}
	.ask {
		top: 1130px;
		color: #ddd0f7;
		font-size: 96px;
		font-weight: 700;
		text-shadow: 0 0 80px #a78bfa8c;
	}
	.ask.large {
		top: 1060px;
		font-size: 200px;
		line-height: 1;
	}

	.column {
		position: absolute;
		left: 60px;
		width: 900px;
		display: flex;
		flex-direction: column;
		gap: 22px;
	}
	.title em,
	.end-sub em {
		color: #b8eef4;
		font-style: normal;
	}
	.window {
		flex: none;
		border: 2px solid #273249;
		border-radius: 28px;
		background: #12161f;
		overflow: hidden;
		box-shadow: 0 40px 120px #000000b3;
	}
	.tabs {
		display: flex;
		align-items: flex-end;
		gap: 12px;
		height: 66px;
		padding: 0 22px;
		background: #0b0e15;
	}
	.dot {
		align-self: center;
		width: 18px;
		height: 18px;
		border-radius: 50%;
		background: #2a3242;
	}
	.tab {
		display: flex;
		align-items: center;
		gap: 12px;
		height: 50px;
		margin-left: 14px;
		padding: 0 24px;
		border-radius: 14px 14px 0 0;
		background: #12161f;
		color: #aeb6c2;
		font-size: 26px;
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 16px;
		padding: 14px 22px;
		border-bottom: 2px solid #273249;
	}
	.url {
		flex: 1;
		display: flex;
		align-items: center;
		gap: 14px;
		height: 64px;
		padding: 0 26px;
		border: 2px solid #273249;
		border-radius: 32px;
		background: #07090e;
		color: #aeb6c2;
		font: 30px var(--mono);
		white-space: nowrap;
	}
	.url b {
		color: #f2f4f7;
		font-weight: 400;
	}
	.lock {
		font-size: 24px;
	}
	.run {
		padding: 12px 30px;
		border-radius: 16px;
		background: #b8eef4;
		color: #07090e;
		font-size: 32px;
		font-weight: 700;
	}
	.run.pressed {
		transform: scale(0.93);
		box-shadow: 0 0 0 10px #b8eef42e;
	}
	.code-body {
		padding: 18px 12px 0;
		background: #0d0d0f;
	}
	.code-body :global(.code-view) {
		scrollbar-width: none;
	}
	.console {
		padding: 18px 28px;
		border-top: 2px solid #273249;
		background: #0b0e15;
		overflow: hidden;
	}
	.prompt {
		color: #848e9c;
		font: 30px var(--mono);
	}
	.big-out {
		margin: 0;
		color: #ddd0f7;
		font-family: var(--mono);
		font-weight: 700;
		line-height: 1.12;
	}
	.big-out.failed {
		color: #f27474;
	}
	.stage :global(.console .console) {
		line-height: 1.35;
	}

	.slot {
		position: relative;
		flex: none;
	}
	.quiz {
		position: absolute;
		inset: 0 0 auto;
	}
	.karaoke {
		position: absolute;
		inset: 0 0 auto;
		margin: 0;
		padding-top: 20px;
		text-align: center;
		font-size: 62px;
		font-weight: 650;
		line-height: 1.25;
		color: #848e9c66;
	}
	.karaoke .read {
		color: #f2f4f7;
	}
	.karaoke .read .em {
		color: #ddd0f7;
	}
	.karaoke .now {
		color: #b8eef4;
		text-shadow: 0 0 40px #06b6d4aa;
	}
	.quiz-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		min-height: 60px;
		margin-bottom: 14px;
		font-size: 34px;
		font-weight: 650;
	}
	.countdown {
		display: grid;
		place-items: center;
		width: 60px;
		height: 60px;
		border-radius: 50%;
		background: #b8eef4;
		color: #07090e;
		font-size: 34px;
		font-weight: 700;
	}
	.stage :global(.options) {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	.stage :global(.option) {
		min-height: 80px;
		padding: 10px 16px;
		border-width: 3px;
		border-radius: 999px;
		font-size: 38px;
	}
	.stage :global(.multiline .option) {
		min-height: 72px;
		border-radius: 24px;
		padding: 8px 14px;
		font-size: 32px;
		line-height: 1.08;
	}
	.stage :global(.option.idle),
	.stage :global(.option.picked) {
		opacity: 1;
	}
	.timer {
		height: 10px;
		margin: 20px 150px 0;
		border-radius: 10px;
		background: #273249;
		overflow: hidden;
	}
	.timer i {
		display: block;
		height: 100%;
		background: linear-gradient(90deg, #06b6d4, #a78bfa);
	}
	.comment-prompt {
		margin: 14px 0 0;
		color: #b8eef4;
		font-size: 30px;
		font-weight: 600;
		text-align: center;
	}

	.pointer {
		position: absolute;
		width: 64px;
		height: 64px;
		/* The arrow's tip is at (4, 2) of its 24-unit box. */
		margin: -5px 0 0 -11px;
	}
	.pointer path {
		fill: #f2f4f7;
		stroke: #07090e;
		stroke-width: 1.2;
	}

	.end-card {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 26px;
		padding: 0 120px 200px 60px;
		background: #07090ef2;
		text-align: center;
	}
	.end-card p {
		margin: 0;
	}
	.end-title {
		font-size: 84px;
		font-weight: 700;
	}
	.end-sub {
		font-size: 52px;
		font-weight: 650;
	}
	.end-url {
		margin-top: 24px !important;
		padding: 26px 40px;
		border: 3px solid #b8eef4;
		border-radius: 999px;
		background: #07090e;
		box-shadow: 0 0 90px #b8eef459;
		color: #b8eef4;
		font: 700 46px var(--mono);
	}
	.end-note {
		color: #aeb6c2;
		font-size: 34px;
	}
</style>
