<script lang="ts">
	import type { QuizState } from './player.svelte';

	let {
		quiz,
		disabled = false,
		marks = true,
		onpick
	}: {
		quiz: QuizState;
		disabled?: boolean;
		/** Marks the answer and a wrong pick with a tick and a cross, besides their colours. */
		marks?: boolean;
		onpick?: (option: number) => void;
	} = $props();

	function optionState(index: number): 'right' | 'wrong' | 'picked' | 'idle' {
		if (quiz.revealed && index === quiz.answer) return 'right';
		if (quiz.revealed && index === quiz.picked) return 'wrong';
		if (index === quiz.picked) return 'picked';
		return 'idle';
	}
</script>

<div
	class="options"
	class:multiline={quiz.options.some((option) => option.includes('\n'))}
	role="group"
	aria-label={quiz.question}
>
	{#each quiz.options as option, i (i)}
		{@const state = optionState(i)}
		<button
			type="button"
			class="option {state}"
			disabled={disabled || quiz.picked !== null || quiz.revealed}
			onclick={() => onpick?.(i)}
		>
			{#if marks && (state === 'right' || state === 'wrong')}
				<svg class="mark" viewBox="0 0 16 16" aria-hidden="true">
					<path d={state === 'right' ? 'M3 8.5l3.2 3.2L13 5' : 'M4 4l8 8M12 4l-8 8'} />
				</svg>
			{/if}<span>{option}</span>
		</button>
	{/each}
</div>

<style>
	.option {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 0.4em;
		padding: 6px 10px;
		border: 2px solid #273249;
		border-radius: 12px;
		background: #12161f;
		color: #f2f4f7;
		font-family: var(--mono);
		white-space: pre-line;
		line-height: 1.15;
	}
	.option.picked {
		border-color: #b8eef4;
	}
	.option.right {
		border-color: #87d68d;
		background: #87d68d26;
	}
	.option.wrong {
		border-color: #f27474;
		background: #f2747426;
	}
	.mark {
		flex: none;
		width: 0.85em;
		height: 0.85em;
		fill: none;
		stroke-width: 2.4;
		stroke-linecap: round;
		stroke-linejoin: round;
	}
	.right .mark {
		stroke: #87d68d;
	}
	.wrong .mark {
		stroke: #f27474;
	}
</style>
