<script lang="ts">
	import Icon from '@iconify/svelte';
	import { resolve } from '$app/paths';
	import BrowserCodeLogo from '$lib/components/BrowserCodeLogo.svelte';
	import { sharedProjectLink } from '$lib/java/shared-project';
	import { trackEvent } from '$lib/utils/useLazyTracking';
	import CodeView from './CodeView.svelte';
	import LessonConsole from './LessonConsole.svelte';
	import QuizOptions from './QuizOptions.svelte';
	import { SERIES_LABELS, emphasis, type Lesson } from './lessons';
	import type { LessonPlayer } from './player.svelte';

	let {
		lesson,
		player,
		displayEl = $bindable(null)
	}: { lesson: Lesson; player: LessonPlayer; displayEl?: HTMLDivElement | null } = $props();

	// svelte-ignore state_referenced_locally
	const number = `#${lesson.id}`;

	let liveWidth = $state(0);
	let input = $state('');

	/**
	 * Sized so 44 columns and the gutter fit the card on a phone, padding and borders included.
	 * Whole pixels: a fractional size renders softer on screens without high density.
	 */
	const liveFont = $derived(Math.floor(Math.max(11, Math.min(17, (liveWidth - 40) / (49 * 0.6)))));

	/** A 400px window, shrunk to fit a phone. */
	const displayScale = $derived(Math.min(1, Math.max(0.5, (liveWidth - 30) / 440)));

	const quizCorrect = $derived(
		player.quiz?.revealed && player.quiz.picked !== null
			? player.quiz.picked === player.quiz.answer
			: null
	);

	function pick(option: number) {
		player.pick(option);
		trackEvent('Lesson Quiz', {
			lesson: lesson.id,
			correct: option === player.quiz?.answer
		});
	}

	function run() {
		trackEvent('Lesson Run', { lesson: lesson.id });
		void player.runNow();
	}

	function openPlayground() {
		trackEvent('Lesson Playground', { lesson: lesson.id });
		const files = player.currentFiles();
		// The same tab: Java runs in one tab at a time, and this one has to let go of it.
		location.assign(sharedProjectLink(lesson.title, files, lesson.java, lesson.main));
	}

	function submitInput(event: SubmitEvent) {
		event.preventDefault();
		player.sendInput(input);
		input = '';
	}
</script>

<div class="live bc-page-bg">
	<header class="bar">
		<a href={resolve('/learn')} class="home" aria-label="All lessons">
			<BrowserCodeLogo size={26} playIntro={false} />
			<span>Learn</span>
		</a>
		<span class="meta">{number} · {SERIES_LABELS[lesson.series]}</span>
		{#if player.finished}
			<button type="button" class="ghost" onclick={() => void player.play()}>
				<Icon icon="mingcute:refresh-2-line" width="16" /> Replay
			</button>
		{:else}
			<button type="button" class="ghost" onclick={() => player.skip()}>
				Skip <Icon icon="mingcute:skip-forward-line" width="16" />
			</button>
		{/if}
	</header>

	<main class="body" bind:clientWidth={liveWidth}>
		<h1 class="title">{lesson.title}</h1>
		<p class="live-caption" aria-live="polite">
			{#each emphasis(player.caption) as part, i (i)}{#if part.em}<em>{part.text}</em
					>{:else}{part.text}{/if}{/each}
		</p>

		<section class="card">
			<div class="card-head">
				<span class="file">{player.file}</span>
				{#if player.finished}
					<button type="button" class="ghost small" onclick={() => player.resetCode()}>
						Reset
					</button>
					<button
						type="button"
						class="run"
						disabled={player.javaStatus === 'compiling' || player.javaStatus === 'blocked'}
						onclick={run}
					>
						<Icon icon="mingcute:play-fill" width="14" /> Run
					</button>
				{/if}
			</div>
			<div
				class="live-code"
				style="height: {Math.max(6, player.code.split('\n').length + 1) *
					Math.round(liveFont * 1.5) +
					liveFont}px"
			>
				<CodeView
					code={player.code}
					cursor={player.finished ? null : player.cursor}
					selection={player.selection}
					highlight={player.highlight}
					fontSize={liveFont}
					editable={player.finished}
					onchange={(code) => (player.code = code)}
				/>
			</div>
		</section>

		{#if player.quiz}
			<section class="card quiz">
				<p class="question">
					{player.quiz.question}
					{#if player.quiz.picked === null && !player.quiz.revealed}<span class="hint"
							>Tap your guess.</span
						>{/if}
				</p>
				<QuizOptions quiz={player.quiz} onpick={pick} />
			</section>
		{/if}

		<section class="card">
			<div class="card-head">
				<span class="file">{player.showDisplay ? 'Window' : 'Output'}</span>
				{#if player.quiz?.revealed && quizCorrect !== null}
					<span class="result" class:right={quizCorrect}>
						{quizCorrect
							? 'You got it!'
							: `Not quite: it's ${player.quiz.options[player.quiz.answer].replace(/\n/g, ' / ')}`}
					</span>
				{/if}
			</div>
			<div class="out">
				<div class="out-text" class:hidden={player.showDisplay}>
					<LessonConsole {player} size={Math.max(13, liveFont)} />
					{#if player.waiting && (player.finished || !lesson.script.some((s) => 'run' in s && s.run.stdin))}
						<form class="input-row" onsubmit={submitInput}>
							<input
								bind:value={input}
								placeholder="Type here, then Enter"
								aria-label="Program input"
								autocapitalize="off"
								autocomplete="off"
							/>
						</form>
					{/if}
				</div>
				<div
					class="live-display"
					class:shown={player.showDisplay}
					style="height: {440 * displayScale}px"
				>
					<div class="display-scale" style="transform: scale({displayScale})">
						<div bind:this={displayEl} class="display"></div>
					</div>
				</div>
			</div>
		</section>

		{#if player.javaStatus === 'blocked'}
			<p class="blocked">
				Java is already running in another BrowserCode tab. Close it, then reload this page.
			</p>
		{/if}

		<div class="actions">
			<button type="button" class="ghost" onclick={openPlayground}>
				<Icon icon="mingcute:code-line" width="16" /> Open in Java Playground
			</button>
			<a href={resolve('/learn')} class="ghost">More lessons</a>
		</div>
	</main>
</div>

<style>
	/* px throughout, since the app scales rem down on phones. */
	.live {
		display: flex;
		flex-direction: column;
		width: 100%;
		height: 100%;
		overflow-y: auto;
		color: var(--color-bc-text);
		font-size: 15px;
		/* The IDE editor's font stack (EditorPane.svelte), so lessons look like the editor. */
		--mono: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', ui-monospace, monospace;
	}
	.bar {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 16px;
		border-bottom: 1px solid var(--color-bc-border);
	}
	.home {
		display: flex;
		align-items: center;
		gap: 8px;
		color: var(--color-bc-text);
		font-size: 15px;
		font-weight: 600;
		text-decoration: none;
	}
	.meta {
		flex: 1;
		min-width: 0;
		overflow: hidden;
		color: var(--color-bc-text-muted);
		font-size: 13px;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 12px;
		width: 100%;
		max-width: 760px;
		margin: 0 auto;
		padding: 16px;
	}
	.title {
		margin: 0;
		font-size: 22px;
		font-weight: 650;
		line-height: 1.25;
	}
	.live-caption {
		min-height: 2.8em;
		margin: 0;
		color: var(--color-bc-azure);
		font-size: 17px;
		font-weight: 600;
		line-height: 1.4;
	}
	.live-caption em {
		color: var(--color-bc-green);
		font-style: normal;
	}
	.card {
		overflow: hidden;
		border: 1px solid var(--color-bc-border);
		border-radius: 14px;
		background: var(--color-bc-terminal);
	}
	.card-head {
		display: flex;
		align-items: center;
		gap: 8px;
		min-height: 40px;
		padding: 6px 12px;
		border-bottom: 1px solid var(--color-bc-border);
	}
	.file {
		flex: 1;
		color: var(--color-bc-mist);
		font-family: var(--mono);
		font-size: 13px;
	}
	.result {
		color: var(--color-bc-coral);
		font-size: 13px;
		font-weight: 600;
	}
	.result.right {
		color: var(--color-bc-green);
	}
	.live-code {
		max-height: 70vh;
	}
	.quiz {
		padding: 12px;
		background: var(--color-bc-surface);
	}
	.question {
		margin: 0 0 10px;
		font-size: 15px;
		font-weight: 600;
	}
	.hint {
		margin-left: 6px;
		color: var(--color-bc-text-muted);
		font-weight: 400;
	}
	.live :global(.options) {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 8px;
	}
	.live :global(.option) {
		min-height: 48px;
		font-size: 16px;
		cursor: pointer;
	}
	.live :global(.option:disabled) {
		cursor: default;
	}
	.out {
		position: relative;
	}
	.out-text {
		min-height: 88px;
		padding: 10px 12px;
	}
	.input-row input {
		width: 100%;
		margin-top: 8px;
		padding: 8px 10px;
		border: 1px solid var(--color-bc-border);
		border-radius: 8px;
		background: var(--color-bc-surface);
		color: var(--color-bc-text);
		font-family: var(--mono);
		font-size: 16px;
	}
	.live-display {
		position: absolute;
		inset: 0;
		display: flex;
		justify-content: center;
		overflow: hidden;
		opacity: 0;
		pointer-events: none;
	}
	.live-display.shown {
		position: relative;
		opacity: 1;
		pointer-events: auto;
	}
	.live-display .display-scale {
		transform-origin: top center;
	}
	.display {
		width: 440px;
		height: 440px;
	}
	.blocked {
		margin: 0;
		color: var(--color-bc-gold);
		font-size: 14px;
	}
	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: 8px;
		padding: 4px 0 24px;
	}
	.ghost {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 7px 14px;
		border: 1px solid var(--color-bc-border);
		border-radius: 999px;
		color: var(--color-bc-text);
		font-size: 14px;
		text-decoration: none;
		white-space: nowrap;
	}
	.ghost.small {
		padding: 4px 12px;
		font-size: 13px;
	}
	.ghost:hover {
		border-color: var(--color-bc-azure);
	}
	.run {
		display: inline-flex;
		align-items: center;
		gap: 4px;
		padding: 5px 14px;
		border-radius: 999px;
		background: var(--color-bc-azure);
		color: var(--color-bc-abyss);
		font-size: 14px;
		font-weight: 650;
	}
	.run:disabled {
		opacity: 0.5;
	}
</style>
