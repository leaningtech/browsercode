<script lang="ts">
	import { onDestroy, onMount, tick } from 'svelte';
	import { loadHighlighter } from './highlight';
	import LessonPage from './LessonPage.svelte';
	import LessonReel from './LessonReel.svelte';
	import LessonReelTab from './LessonReelTab.svelte';
	import type { Lesson } from './lessons';
	import { LessonPlayer, type Mode } from './player.svelte';

	let { lesson, mode }: { lesson: Lesson; mode: Mode } = $props();

	// The lesson and mode are fixed for the page's life: the route keys a new player per lesson.
	// svelte-ignore state_referenced_locally
	const player = new LessonPlayer(lesson, mode);
	// svelte-ignore state_referenced_locally
	const record = mode === 'record';

	let displayEl = $state<HTMLDivElement | null>(null);
	let reel = $state<{ fitStage: () => Promise<void> } | null>(null);
	let ready = $state(false);

	onMount(() => {
		let frame = 0;
		void (async () => {
			await tick();
			const loading = Promise.all([
				loadHighlighter(),
				displayEl ? player.mountDisplay(displayEl) : player.loadJava()
			]);
			void player.loadJava();
			if (record) {
				await loading;
				await reel?.fitStage();
				ready = true;
				return;
			}
			ready = true;
			void player.play();
			// A visitor's replay runs on real time; a recording's on the recorder's frames.
			let last = performance.now();
			let advancing = false;
			const loop = (now: number) => {
				const elapsed = Math.min(100, now - last);
				last = now;
				if (!advancing) {
					advancing = true;
					void player.clock.advance(elapsed).finally(() => (advancing = false));
				}
				frame = requestAnimationFrame(loop);
			};
			frame = requestAnimationFrame(loop);
		})();

		if (record) {
			(window as unknown as { __lesson: unknown }).__lesson = {
				get ready() {
					return ready;
				},
				get busy() {
					return player.busy;
				},
				get done() {
					return player.done;
				},
				get cues() {
					return player.cues;
				},
				start: () => void player.play(),
				/** Advances the replay by `ms`, resolving once the page shows the new state. */
				tick: async (ms: number) => {
					await player.clock.advance(ms);
					await tick();
				}
			};
		}
		return () => cancelAnimationFrame(frame);
	});

	onDestroy(() => player.dispose());
</script>

{#if record && lesson.hook}
	<LessonReelTab bind:this={reel} {lesson} {player} bind:displayEl />
{:else if record}
	<LessonReel bind:this={reel} {lesson} {player} bind:displayEl />
{:else}
	<LessonPage {lesson} {player} bind:displayEl />
{/if}
