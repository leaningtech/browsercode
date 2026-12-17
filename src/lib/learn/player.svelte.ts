/**
 * Plays a lesson's script: types the code, asks the quiz, runs the program for real and explains
 * it, then hands the code to the visitor. The same replay is the video: in record mode a recorder
 * drives the clock frame by frame through `window.__lesson`.
 */
import { Clock } from './clock';
import { LessonJava, type OutputKind } from './java';
import type { EditStep, Lesson, LineRange, QuizStep, RunStep, Step, TypeStep } from './lessons';

export type Mode = 'live' | 'record';

export type QuizState = QuizStep['quiz'] & {
	/** Milliseconds left on the countdown; a visitor gets no countdown. */
	remaining: number | null;
	picked: number | null;
	revealed: boolean;
};

export type OutputChunk = { text: string; kind: OutputKind };

/** Something the soundtrack marks: a keystroke, the quiz, a run starting, the answer, the end. */
export type CueKind = 'key' | 'quiz' | 'run' | 'reveal' | 'card';
export type Cue = { t: number; kind: CueKind };

/** Characters per second for code; indentation appears at once and line ends pause. */
const TYPING_CPS = 40;
const NEWLINE_PAUSE = 3;
/** Long enough to read: a base plus a reading speed, never shorter than the step's `hold`. */
const sayDuration = (text: string) => 1100 + 48 * [...text].length;
const AFTER_TYPING = 500;
const AFTER_RUN = 1400;
const SELECTION_HOLD = 450;
const END_CARD = 3200;
/** A window appears before Swing has painted into it. */
const PAINT_DELAY = 900;
/**
 * A hooked reel's opening: long enough to read the question and the line under it, short of the
 * 3 s where most viewers decide to stay. Then it becomes the editor.
 */
const HOOK = 2500;
const HANDOFF = 600;
/** The pointer's trip to Run, and how long the button stays pressed. */
const POINTER = 550;
const PRESS = 180;

class Cancelled extends Error {}

type ProjectFile = { path: string; content: string };

export class LessonPlayer {
	readonly lesson: Lesson;
	readonly mode: Mode;
	readonly clock = new Clock();
	readonly java: LessonJava;

	/** The file on screen. */
	file = $state('');
	/** The editor's text: the file as far as it has been typed. */
	code = $state('');
	caption = $state('');
	highlight = $state<LineRange | null>(null);
	cursor = $state<number | null>(null);
	selection = $state<[number, number] | null>(null);
	quiz = $state<QuizState | null>(null);
	output = $state<OutputChunk[]>([]);
	javaStatus = $state<'loading' | 'ready' | 'compiling' | 'running' | 'blocked'>('loading');
	/** True while the program waits for input nobody has queued. */
	waiting = $state(false);
	windowOpen = $state(false);
	/** Whether the program's window is shown in place of the console. */
	showDisplay = $state(false);
	/** Index of the step playing; `script.length` once it's over. */
	stepIndex = $state(0);
	/** The script is over and the code is the visitor's. */
	finished = $state(false);
	endCard = $state(false);
	/** True while the recorder must not advance the clock: Java is busy in real time. */
	busy = $state(false);
	done = $state(false);
	/**
	 * A reel with a hook opens on it, then hands over to the browser tab: `handoff` goes from 0 to
	 * 1 as it does. `pointer` is how far the pointer has travelled to Run, null when it's hidden.
	 */
	readonly hooked: boolean;
	phase = $state<'hook' | 'tab'>('tab');
	handoff = $state(1);
	pointer = $state<number | null>(null);
	pressed = $state(false);
	readonly cues: Cue[] = [];

	/** Every file as it stands, edits included; `code` shows a prefix of the one on screen. */
	private files: Record<string, string> = {};
	private typed: Record<string, number> = {};
	/** When the caption on screen has had its reading time; typing may run until then. */
	private readUntil = 0;
	private generation = 0;
	private windowListeners: (() => void)[] = [];
	private waitingListeners: (() => void)[] = [];
	/** Set while a visitor's quiz waits for their pick. */
	private quizAnswered: (() => void) | null = null;

	constructor(lesson: Lesson, mode: Mode) {
		this.lesson = lesson;
		this.mode = mode;
		this.hooked = mode === 'record' && !!lesson.hook;
		this.java = new LessonJava(lesson.java);
		this.java.onOutput = (text, kind) => this.print(text, kind);
		this.java.onWaiting = (waiting) => {
			this.waiting = waiting;
			if (waiting) this.waitingListeners.splice(0).forEach((listener) => listener());
		};
		this.reset();
	}

	get step(): Step | undefined {
		return this.lesson.script[this.stepIndex];
	}

	/** Starts Java in the background; resolves false when another tab holds it. */
	async loadJava(): Promise<boolean> {
		const ok = await this.java.load();
		if (this.javaStatus === 'loading') this.javaStatus = ok ? 'ready' : 'blocked';
		return ok;
	}

	mountDisplay(el: HTMLElement): Promise<void> {
		return this.java.mountDisplay(el, (open) => {
			this.windowOpen = open;
			if (open) this.windowListeners.splice(0).forEach((listener) => listener());
		});
	}

	/** Plays from the start. Resolves when the script is over, or never if it's replaced. */
	async play(): Promise<void> {
		const generation = ++this.generation;
		this.reset();
		try {
			if (this.hooked) await this.playHook(generation);
			for (let i = 0; i < this.lesson.script.length; i++) {
				this.check(generation);
				this.stepIndex = i;
				await this.playStep(this.lesson.script[i], this.lesson.script[i + 1], generation);
			}
			this.check(generation);
			this.stepIndex = this.lesson.script.length;
			this.highlight = null;
			this.cursor = null;
			if (this.mode === 'record') {
				this.endCard = true;
				this.cue('card');
				await this.clock.wait(END_CARD);
				this.done = true;
			} else {
				this.handOver();
			}
		} catch (error) {
			if (!(error instanceof Cancelled)) throw error;
		}
	}

	/** Ends the replay at once on the code as the script leaves it. */
	skip(): void {
		this.generation++;
		this.quiz = null;
		this.selection = null;
		this.handOver();
	}

	/** A visitor's answer; the next run reveals whether it's right. */
	pick(option: number): void {
		if (!this.quiz || this.quiz.revealed || this.quiz.picked !== null) return;
		this.quiz.picked = option;
		this.quizAnswered?.();
	}

	/** The visitor's own run, of the code as they've changed it. */
	async runNow(): Promise<void> {
		if (this.javaStatus === 'compiling') return;
		this.files[this.file] = this.code;
		await this.runFiles({});
	}

	/** Typed into the console by the visitor while the program waits. */
	sendInput(text: string): void {
		this.print(`${text}\n`, 'input');
		this.java.send(`${text}\n`);
	}

	/** Back to the code the lesson starts from, for the visitor to try again. */
	resetCode(): void {
		const start = this.lesson.files.find((f) => f.path === this.file);
		if (start) this.code = start.content;
	}

	/** The project as it stands, for the Java Playground. */
	currentFiles(): ProjectFile[] {
		if (this.finished) this.files[this.file] = this.code;
		return this.lesson.files.map(({ path }) => ({ path, content: this.files[path] ?? '' }));
	}

	dispose(): void {
		this.generation++;
		this.java.dispose();
	}

	private reset(): void {
		this.files = Object.fromEntries(this.lesson.files.map(({ path, content }) => [path, content]));
		this.typed = Object.fromEntries(this.lesson.files.map(({ path }) => [path, 0]));
		this.readUntil = 0;
		this.file = this.lesson.files[0]?.path ?? '';
		this.code = '';
		this.caption = '';
		this.highlight = null;
		this.cursor = null;
		this.selection = null;
		// The puzzle is the hook: its answers show from the start, while the code types. Under a
		// hook they wait for the editor, since they can name output the hook doesn't show.
		const opening = this.hooked ? undefined : this.openingQuiz();
		this.quiz = opening
			? { ...opening.quiz, remaining: null, picked: null, revealed: false }
			: null;
		this.output = [];
		this.showDisplay = false;
		this.stepIndex = 0;
		this.finished = false;
		this.endCard = false;
		this.done = false;
		this.phase = this.hooked ? 'hook' : 'tab';
		this.handoff = this.hooked ? 0 : 1;
		this.pointer = null;
		this.pressed = false;
		this.cues.length = 0;
	}

	/**
	 * The opening question over the hook, then the code appears whole, already typed, with the
	 * hook's line highlighted: the script's opening caption and typing have nothing left to do.
	 */
	private async playHook(generation: number): Promise<void> {
		const hook = this.lesson.hook!;
		const first = this.lesson.script[0];
		if (first && 'say' in first) this.caption = first.say;
		const content = this.files[this.file];
		await this.clock.wait(HOOK);
		this.check(generation);
		this.code = content;
		this.typed[this.file] = content.length;
		this.highlight = hook.highlight ?? lineContaining(content, hook.line);
		this.phase = 'tab';
		await this.clock.animate(HANDOFF, (progress) => (this.handoff = progress));
		this.check(generation);
	}

	/** The pointer goes to Run and presses it, in a hooked reel. */
	private async pressRun(generation: number): Promise<void> {
		this.pointer = 0;
		await this.clock.animate(POINTER, (progress) => (this.pointer = progress));
		this.check(generation);
		this.pressed = true;
		await this.clock.wait(PRESS);
		this.check(generation);
		this.pressed = false;
	}

	private handOver(): void {
		for (const { path } of this.lesson.files) this.typed[path] = this.files[path].length;
		this.code = this.files[this.file] ?? '';
		this.stepIndex = this.lesson.script.length;
		this.caption = '*Your turn:* change the code and press Run.';
		this.highlight = null;
		this.cursor = null;
		this.finished = true;
	}

	private check(generation: number): void {
		if (generation !== this.generation) throw new Cancelled();
	}

	private async playStep(step: Step, next: Step | undefined, generation: number): Promise<void> {
		const hold = (step.hold ?? 0) * 1000;
		// A window covers the code; going back to the code puts it away.
		if ('type' in step || 'edit' in step || ('say' in step && step.highlight)) {
			this.showDisplay = false;
		}
		// A revealed answer stays up through its explanation, until the code changes or runs again.
		if (('edit' in step || 'run' in step || 'type' in step) && this.quiz?.revealed)
			this.quiz = null;
		if ('say' in step) {
			this.caption = step.say;
			// Under a hook the opening caption keeps the hook's line highlighted.
			if (!(this.hooked && this.stepIndex === 0)) this.highlight = step.highlight ?? null;
			const reading = Math.max(hold, sayDuration(step.say));
			// A caption before a block of code that points at none introduces it: it shows while
			// that types rather than stopping the typing. So the opening question shows over code
			// that is already typing, with no still frames to swipe past.
			if (!step.highlight && next && 'type' in next) {
				// Under a hook the opening question had its reading time over the hook.
				this.readUntil = this.hooked && this.stepIndex === 0 ? 0 : this.clock.now + reading;
			} else {
				await this.clock.wait(reading);
			}
		} else if ('type' in step) {
			// The hook already put this file on screen whole.
			if (this.hooked && this.typed[step.type.file] >= this.files[step.type.file].length) return;
			this.highlight = step.highlight ?? null;
			await this.type(step, generation);
			await this.clock.wait(Math.max(hold, AFTER_TYPING, this.readUntil - this.clock.now));
		} else if ('edit' in step) {
			this.pointer = null;
			this.highlight = step.highlight ?? null;
			await this.edit(step, generation);
			await this.clock.wait(Math.max(hold, AFTER_TYPING));
		} else if ('quiz' in step) {
			await this.ask(step, generation);
		} else if ('run' in step) {
			if (step.highlight) this.highlight = step.highlight;
			this.cursor = null;
			if (this.hooked) await this.pressRun(generation);
			await this.runFiles(step.run, generation);
			this.check(generation);
			if (this.quiz && !this.quiz.revealed) {
				this.quiz.revealed = true;
				this.cue('reveal');
			}
			await this.clock.wait(Math.max(hold, AFTER_RUN));
		}
	}

	private async type({ type }: TypeStep, generation: number): Promise<void> {
		this.showFile(type.file);
		const content = this.files[type.file];
		const from = this.typed[type.file];
		// Not the file's last newline: it would put the cursor on a line the panel has no room for.
		const to = type.lines ? endOfLine(content, type.lines[1]) : content.replace(/\n$/, '').length;
		// Each character's weight in typing time: indentation is free, a line end is a pause.
		const weights: number[] = [];
		let lineStart = content.lastIndexOf('\n', from - 1) + 1;
		for (let i = from; i < to; i++) {
			const char = content[i];
			const indenting = char === ' ' && content.slice(lineStart, i).trim() === '';
			weights.push(char === '\n' ? NEWLINE_PAUSE : indenting ? 0 : 1);
			if (char === '\n') lineStart = i + 1;
		}
		const total = weights.reduce((a, b) => a + b, 0);
		let shown = from;
		await this.clock.animate((total / TYPING_CPS) * 1000, (progress) => {
			if (generation !== this.generation) return;
			let budget = progress * total;
			let end = from;
			while (end < to && (weights[end - from] <= budget || weights[end - from] === 0)) {
				budget -= weights[end - from];
				end++;
			}
			if (progress === 1) end = to;
			for (let i = shown; i < end; i++) if (weights[i - from] > 0) this.cue('key');
			shown = end;
			this.typed[type.file] = end;
			this.code = content.slice(0, end);
			this.cursor = end;
		});
		this.check(generation);
		if (!type.lines) this.typed[type.file] = content.length;
	}

	private async edit({ edit }: EditStep, generation: number): Promise<void> {
		this.showFile(edit.file);
		const content = this.files[edit.file];
		const start = content.indexOf(edit.find);
		if (start < 0) throw new Error(`Lesson ${this.lesson.id}: "${edit.find}" not in ${edit.file}`);
		// Edits come once the file is typed in full.
		this.code = content;
		this.selection = [start, start + edit.find.length];
		this.cursor = null;
		await this.clock.wait(SELECTION_HOLD);
		this.check(generation);
		this.selection = null;
		const before = content.slice(0, start);
		const after = content.slice(start + edit.find.length);
		let count = 0;
		this.cue('key');
		await this.clock.animate((edit.replace.length / TYPING_CPS) * 1000, (progress) => {
			if (generation !== this.generation) return;
			const next = Math.round(progress * edit.replace.length);
			for (let i = count; i < next; i++) this.cue('key');
			count = next;
			this.code = before + edit.replace.slice(0, next) + after;
			this.cursor = before.length + next;
		});
		this.check(generation);
		this.files[edit.file] = before + edit.replace + after;
		this.typed[edit.file] = before.length + edit.replace.length + after.length;
	}

	/** A quiz on the code as it is first typed, before anything else happens: shown from the start. */
	private openingQuiz(): QuizStep | undefined {
		for (const step of this.lesson.script) {
			if ('quiz' in step) return step;
			if (!('say' in step || 'type' in step)) return undefined;
		}
	}

	/** The countdown, or a visitor's pick, once the code is typed. */
	private async ask({ quiz, hold }: QuizStep, generation: number): Promise<void> {
		this.cursor = null;
		// The hook's line was highlighted to show where it landed; left on, it would dim the code
		// the quiz is about and point at the bug.
		if (this.hooked) this.highlight = null;
		const seconds = quiz.seconds ?? 3;
		// A visitor may have picked while the code typed, when this quiz was already on screen. Not
		// `this.quiz.options === quiz.options`: $state proxies the array, so that never matches.
		const shown = quiz === this.openingQuiz()?.quiz && !this.quiz?.revealed;
		const picked = shown ? (this.quiz?.picked ?? null) : null;
		this.quiz = {
			...quiz,
			remaining: this.mode === 'record' ? seconds * 1000 : null,
			picked,
			revealed: false
		};
		this.cue('quiz');
		if (this.mode === 'record') {
			await this.clock.animate(seconds * 1000, (progress) => {
				if (this.quiz) this.quiz.remaining = (1 - progress) * seconds * 1000;
			});
		} else if (picked === null) {
			await new Promise<void>((resolve) => (this.quizAnswered = resolve));
			this.quizAnswered = null;
		}
		this.check(generation);
		await this.clock.wait((hold ?? 0) * 1000);
	}

	/**
	 * Builds and runs the files as they stand. During a replay `generation` is set: a window or
	 * the program's exit ends the run, and the script's `stdin` is typed when it asks for input.
	 */
	private async runFiles(run: RunStep['run'], generation?: number): Promise<void> {
		this.busy = true;
		this.output = [];
		this.showDisplay = false;
		this.javaStatus = 'compiling';
		this.cue('run');
		try {
			const opened = run.display ? this.nextWindow() : null;
			const result = await this.java.run(this.currentFiles(), this.lesson.main);
			if (!result.ok) return;
			this.javaStatus = 'running';
			if (generation === undefined) {
				// A visitor's run shows a window when one opens and is otherwise done once started.
				void this.nextWindow().then(() => (this.showDisplay = true));
				void result.exit.then(() => (this.javaStatus = 'ready'));
				return;
			}
			if (opened) {
				await opened;
				await new Promise((resolve) => setTimeout(resolve, PAINT_DELAY));
				this.showDisplay = true;
				return;
			}
			let stdin = run.stdin;
			for (;;) {
				const next = await Promise.race([
					result.exit.then(() => 'exit' as const),
					this.nextRead().then(() => 'read' as const)
				]);
				this.check(generation);
				if (next === 'exit') break;
				if (stdin === undefined) {
					// Nothing scripted to type: a visitor types it, a recording can't go on.
					this.busy = false;
					await result.exit;
					break;
				}
				this.busy = false;
				await this.typeInput(stdin, generation);
				this.busy = true;
				this.java.send(stdin);
				stdin = undefined;
			}
		} finally {
			if (this.javaStatus !== 'running' || generation !== undefined) this.javaStatus = 'ready';
			this.busy = false;
		}
	}

	private async typeInput(text: string, generation: number): Promise<void> {
		const shown = text.replace(/\n$/, '');
		const chunk: OutputChunk = { text: '', kind: 'input' };
		this.output = [...this.output, chunk];
		const index = this.output.length - 1;
		let count = 0;
		await this.clock.animate((shown.length / TYPING_CPS) * 1000 * 1.4, (progress) => {
			if (generation !== this.generation) return;
			const next = Math.round(progress * shown.length);
			for (let i = count; i < next; i++) this.cue('key');
			count = next;
			this.output[index] = { text: shown.slice(0, next), kind: 'input' };
		});
		this.check(generation);
		await this.clock.wait(300);
		this.output[index] = { text: `${shown}\n`, kind: 'input' };
	}

	private nextWindow(): Promise<void> {
		return new Promise((resolve) => this.windowListeners.push(resolve));
	}

	private nextRead(): Promise<void> {
		if (this.waiting) return Promise.resolve();
		return new Promise((resolve) => this.waitingListeners.push(resolve));
	}

	private print(text: string, kind: OutputKind): void {
		const last = this.output.at(-1);
		if (last && last.kind === kind) {
			this.output[this.output.length - 1] = { text: last.text + text, kind };
		} else {
			this.output = [...this.output, { text, kind }];
		}
	}

	private showFile(path: string): void {
		if (this.file === path) return;
		this.file = path;
		this.code = (this.files[path] ?? '').slice(0, this.typed[path]);
	}

	private cue(kind: CueKind): void {
		this.cues.push({ t: this.clock.now, kind });
	}
}

/** The first line (1-based) containing `text`, as a range, or null when none does. */
function lineContaining(content: string, text: string): LineRange | null {
	const index = content.split('\n').findIndex((line) => line.includes(text));
	return index < 0 ? null : [index + 1, index + 1];
}

/** The offset just past line `line` (1-based), its newline included. */
function endOfLine(content: string, line: number): number {
	let offset = 0;
	for (let i = 0; i < line; i++) {
		const next = content.indexOf('\n', offset);
		if (next < 0) return content.length;
		offset = next + 1;
	}
	return offset;
}
