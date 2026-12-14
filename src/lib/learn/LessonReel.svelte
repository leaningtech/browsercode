<script lang="ts">
	import { tick } from 'svelte';
	import BrowserCodeLogo from '$lib/components/BrowserCodeLogo.svelte';
	import CodeView from './CodeView.svelte';
	import LessonConsole from './LessonConsole.svelte';
	import QuizOptions from './QuizOptions.svelte';
	import { SERIES_LABELS, emphasis, type Lesson } from './lessons';
	import type { LessonPlayer, QuizState } from './player.svelte';

	let {
		lesson,
		player,
		displayEl = $bindable(null)
	}: { lesson: Lesson; player: LessonPlayer; displayEl?: HTMLDivElement | null } = $props();

	// svelte-ignore state_referenced_locally
	const number = `#${lesson.id}`;
	// svelte-ignore state_referenced_locally
	const shortUrl = `browsercode.io/learn/${lesson.id}`;
	// svelte-ignore state_referenced_locally
	const first = lesson.script[0];
	/** The opening question is the reel's hook: larger than the captions after it. */
	const opening = $derived('say' in first && player.caption === first.say);

	/**
	 * The video's code panel fits the lesson's longest file and widest line, so a three-line
	 * puzzle is big rather than lost in an empty editor. Up to 14 lines show at once; longer code
	 * scrolls as it is typed. The font starts from the widest line (28 to 40px); `fitStage`
	 * shrinks it once loading is done if the whole lesson, panels included, is too tall for the
	 * frame. Both count the code as every edit leaves it, since a fix can be longer than the bug.
	 */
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
	const stageRows = Math.max(...stageVersions.map((lines) => lines.length));
	let stageFont = $state(Math.round(Math.max(28, Math.min(40, 860 / ((stageWidest + 4.5) * 0.6)))));
	const stageCode = $derived.by(() => {
		const lineHeight = Math.round(stageFont * 1.5);
		const shown = Math.min(14, Math.max(4, stageRows));
		// Tab, the code's own padding, and the rows.
		return { fontSize: stageFont, height: 62 + stageFont + shown * lineHeight };
	});
	let columnEl = $state<HTMLDivElement | null>(null);
	/** Room for the most output any run prints, typed input included. */
	const stageOutputHeight = $derived.by(() => {
		const runs = lesson.script.flatMap((step) =>
			'run' in step && !step.run.display ? [step.run] : []
		);
		if (!runs.length) return 0;
		const lines = Math.max(
			...runs.map((run) => (run.expect ?? '').split('\n').length + (run.stdin ? 1 : 0))
		);
		return 70 + Math.round(lines * stageCode.fontSize * 1.35);
	});
	/** The first quiz, standing in for the panel's size until a quiz is on screen. */
	const firstQuiz: QuizState | null = (() => {
		const step = lesson.script.find((step) => 'quiz' in step);
		return step && 'quiz' in step
			? { ...step.quiz, remaining: 0, picked: null, revealed: false }
			: null;
	})();
	/** A 400px window, as large as the code panel allows. */
	const stageDisplayScale = $derived(Math.min(1.9, (stageCode.height - 90) / 440));

	/** Room for the lesson's longest caption, so the panels below it never move. */
	let captionHeight = $state(200);
	let captionEl = $state<HTMLParagraphElement | null>(null);

	/**
	 * Fits the lesson above Instagram's caption: the caption box takes the height of the longest
	 * caption, then the code shrinks if it still has to, never below 24px, the smallest that reads
	 * on a phone. A lesson that still doesn't fit is reported for its script to be shortened.
	 */
	export async function fitStage(): Promise<void> {
		if (!columnEl || !captionEl) return;
		await document.fonts.ready;
		const probe = captionEl.cloneNode() as HTMLElement;
		Object.assign(probe.style, {
			position: 'absolute',
			visibility: 'hidden',
			height: 'auto',
			width: `${captionEl.clientWidth}px`,
			fontFamily: getComputedStyle(captionEl).fontFamily
		});
		// Outside the component's own DOM, which Svelte manages.
		document.body.append(probe);
		const heights = lesson.script.flatMap((step, i) => {
			if (!('say' in step)) return [];
			probe.classList.toggle('opening', i === 0);
			probe.textContent = step.say.replace(/\*/g, '');
			return [probe.offsetHeight];
		});
		probe.remove();
		captionHeight = Math.max(0, ...heights);
		await tick();
		while (columnEl.scrollHeight > columnEl.clientHeight && stageFont > 24) {
			stageFont--;
			await tick();
		}
		const overflow = columnEl.scrollHeight - columnEl.clientHeight;
		if (overflow > 0) console.warn(`Lesson ${lesson.id} is ${overflow}px too tall for the frame`);
	}
</script>

<div class="stage">
	<div class="column" bind:this={columnEl}>
		<div class="brand">
			<BrowserCodeLogo size={44} playIntro={false} />
			<span class="series">{SERIES_LABELS[lesson.series]}</span>
			<span class="number">{number}</span>
		</div>

		<p class="caption" class:opening bind:this={captionEl} style="height: {captionHeight}px">
			{#each emphasis(player.caption) as part, i (i)}{#if part.em}<em>{part.text}</em
					>{:else}{part.text}{/if}{/each}
		</p>

		<div class="panel code-panel" style="height: {stageCode.height}px">
			<div class="tab">{player.file}</div>
			<div class="code-body">
				<CodeView
					code={player.code}
					cursor={player.cursor}
					selection={player.selection}
					highlight={player.highlight}
					fontSize={stageCode.fontSize}
					still
				/>
			</div>
			<div class="display-panel" class:shown={player.showDisplay}>
				<div class="display-scale" style="transform: scale({stageDisplayScale})">
					<div bind:this={displayEl} class="display"></div>
				</div>
			</div>
		</div>

		<!-- Panels that appear later keep their room from the start, so nothing jumps. -->
		{#if stageOutputHeight}
			<div
				class="panel output-panel"
				class:invisible={player.showDisplay ||
					(player.output.length === 0 &&
						player.javaStatus !== 'compiling' &&
						!player.quiz?.revealed)}
				style="min-height: {stageOutputHeight}px"
			>
				<div class="label">Output</div>
				<LessonConsole {player} size={stageCode.fontSize} record />
			</div>
		{/if}

		{#if firstQuiz}
			{@const quiz = player.quiz ?? firstQuiz}
			<div class="panel quiz-panel" class:invisible={!player.quiz}>
				<div class="quiz-head">
					<span>{quiz.revealed ? 'The answer' : quiz.question}</span>
					{#if quiz.remaining !== null && !quiz.revealed}
						<span class="countdown">{Math.max(1, Math.ceil(quiz.remaining / 1000))}</span>
					{/if}
				</div>
				<QuizOptions {quiz} disabled />
				<!-- A reel can't take a pick, so its countdown asks for one in the comments. -->
				<p class="comment-prompt" class:invisible={quiz.remaining === null || quiz.revealed}>
					Comment your guess before the reveal 💬
				</p>
			</div>
		{/if}
	</div>

	{#if player.endCard}
		<div class="end-card">
			<BrowserCodeLogo size={140} playIntro={false} />
			<p class="end-title">Run it yourself</p>
			<p class="end-url">{shortUrl}</p>
			<p class="end-note">Free, in your browser. Nothing to install.</p>
		</div>
	{/if}
</div>

<style>
	/* A fixed 1080×1920 frame, kept clear of Instagram's own UI. */
	.stage {
		position: fixed;
		inset: 0 auto auto 0;
		width: 1080px;
		height: 1920px;
		overflow: hidden;
		background: radial-gradient(120% 60% at 50% 0%, #10182a 0%, #07090e 60%);
		color: #f2f4f7;
		font-family: var(--font-display);
		/* The IDE editor's font stack (EditorPane.svelte), so lessons look like the editor. */
		--mono: 'JetBrains Mono', 'Fira Code', 'Cascadia Code', ui-monospace, monospace;
	}
	.stage :global(*) {
		transition: none !important;
		animation: none !important;
	}
	/* Instagram covers about 220px at the top, 420px at the bottom and 120px on the right, and
	   the profile grid crops covers to 3:4, cutting 240px off the top. Content starts at the same
	   height in every lesson, so reels look like one series whether swiped through or side by
	   side; a short lesson leaves room at the bottom, where Instagram's caption sits anyway. */
	.column {
		position: absolute;
		top: 264px;
		left: 60px;
		width: 900px;
		height: 1236px;
		display: flex;
		flex-direction: column;
		gap: 22px;
	}
	.stage :global(.console) {
		line-height: 1.35;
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
	.caption {
		flex: none;
		margin: 0;
		font-size: 56px;
		line-height: 1.2;
		font-weight: 650;
	}
	.caption.opening {
		font-size: 76px;
		line-height: 1.12;
	}
	.caption em {
		color: #b8eef4;
		font-style: normal;
	}
	.panel {
		position: relative;
		flex: none;
		border: 2px solid #273249;
		border-radius: 28px;
		background: #0d0d0f;
		overflow: hidden;
	}
	.code-panel {
		display: flex;
		flex-direction: column;
	}
	.tab {
		padding: 14px 28px;
		border-bottom: 2px solid #273249;
		color: #aeb6c2;
		font-family: var(--mono);
		font-size: 26px;
	}
	.code-body {
		flex: 1;
		min-height: 0;
		padding: 0 12px;
	}
	.code-body :global(.code-view) {
		scrollbar-width: none;
	}
	.output-panel {
		padding: 16px 28px 22px;
	}
	.quiz-panel {
		padding: 20px 24px 24px;
	}
	.label {
		color: #848e9c;
		font-size: 24px;
		margin-bottom: 6px;
	}
	.quiz-head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 34px;
		font-weight: 650;
		margin-bottom: 18px;
		/* The countdown's height before it starts, so the panel doesn't grow when it does. */
		min-height: 60px;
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
	.comment-prompt {
		margin: 18px 0 0;
		color: #b8eef4;
		font-size: 30px;
		font-weight: 600;
		text-align: center;
	}
	.stage :global(.options) {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 16px;
	}
	.stage :global(.option) {
		min-height: 84px;
		padding: 10px 16px;
		border-width: 3px;
		border-radius: 18px;
		font-size: 38px;
	}
	/* Outputs of several lines: smaller and tighter, so a quiz of them still fits the frame. */
	.stage :global(.multiline .option) {
		min-height: 72px;
		padding: 8px 14px;
		font-size: 32px;
		line-height: 1.08;
	}
	.stage :global(.option.idle),
	.stage :global(.option.picked) {
		opacity: 1;
	}
	.display-panel {
		position: absolute;
		inset: 0;
		display: grid;
		place-items: center;
		background: #0d0d0f;
		opacity: 0;
	}
	.display-panel.shown {
		opacity: 1;
	}
	.display {
		width: 440px;
		height: 440px;
	}
	.end-card {
		position: absolute;
		inset: 0;
		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: 28px;
		padding: 0 120px 200px 60px;
		background: #07090ef2;
		text-align: center;
	}
	.end-title {
		margin: 0;
		font-size: 76px;
		font-weight: 700;
	}
	.end-url {
		margin: 0;
		padding: 18px 34px;
		border-radius: 999px;
		background: #b8eef4;
		color: #07090e;
		font-size: 50px;
		font-weight: 700;
	}
	.end-note {
		margin: 0;
		color: #aeb6c2;
		font-size: 34px;
	}
</style>
