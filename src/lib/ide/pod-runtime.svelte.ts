/**
 * The BrowserPod runtime: a Linux pod with npm, a real shell and portals. Sources hydrate it by
 * writing files or running git, then it installs and starts the project's dev server, or builds
 * a compiled project and starts the program it built.
 */
import type { BrowserPod, Terminal } from '@leaningtech/browserpod';
import { podNetworkOptions } from '$lib/pod/api-key';
import { onTerminalOutput, typeIntoTerminal, writePodFile, writeToTerminal } from '$lib/pod/fs';
import { podBlocker, type PodBlocker } from '$lib/utils/platform';
import { PodFs } from './pod-fs';
import {
	ANSI,
	BP_RC,
	BP_RC_PATH,
	NODE_PRELOAD,
	NODE_PRELOAD_ENV,
	NODE_PRELOAD_PATH
} from './shell-rc';
import type { BootContext, ProjectBuild, ProjectCommand, ProjectSource } from './project-source';
import { SETUP, STARTING, type Diagnostic, type IdeRuntime, type RuntimeEnv } from './runtime';
import type { WorkspaceFs } from './workspace-fs';

/** Force color: npm/vite print plain text with no TTY in the pod. */
const COLOR_ENV = ['FORCE_COLOR=3', 'COLORTERM=truecolor'];

const STOP_TIMEOUT_MS = 5_000;

export class PodRuntime implements IdeRuntime {
	readonly stages: readonly string[];
	diagnostics = $state.raw<readonly Diagnostic[]>([]);
	/** Builds and starts a compiled project again; a dev server rebuilds on its own. */
	readonly run?: () => Promise<void>;

	private pod: BrowserPod | null = null;
	/** Created with the pod, so it never sees a pod that is not there. */
	private podFs: PodFs | null = null;
	private outputTerminal: Terminal | null = null;
	/** Set by `boot`; every later hook runs against the boot that set it. */
	private env: RuntimeEnv | null = null;
	/** Empty until the preload is on disk: NODE_OPTIONS naming a missing file stops Node starting. */
	private nodeEnv: string[] = [];
	/** Carries builds, so their output can be read as well as shown on the Output terminal. */
	private buildTerminal: Terminal | null = null;
	private buildOutput = '';
	private readonly buildDecoder = new TextDecoder();
	/** The program a build last started, until it exits. */
	private program: Promise<void> | null = null;
	/** Counts one that ignored Ctrl+C too, which `program` no longer tracks once the next starts. */
	private runningPrograms = $state(0);

	constructor(
		private readonly source: ProjectSource,
		private readonly apiKey: string | undefined
	) {
		const { build } = source;
		this.stages = [
			'booting BrowserPod',
			source.hydrateLabel,
			source.setupLabel ?? 'installing dependencies',
			build ? 'building and running' : 'starting dev server'
		];
		if (build) this.run = () => this.buildAndStart(build);
	}

	get fs(): WorkspaceFs {
		if (!this.podFs) throw new Error('Pod is not ready yet');
		return this.podFs;
	}

	get previewUnavailable(): boolean {
		return !this.apiKey;
	}

	get stopped(): boolean | undefined {
		return this.source.build ? this.runningPrograms === 0 : undefined;
	}

	blocker(): PodBlocker | null {
		return podBlocker(this.apiKey, this.source.keyless);
	}

	/** Boots the pod and attaches the Output terminal, with the banner and branded shell rc. */
	async boot(env: RuntimeEnv): Promise<BootContext | null> {
		this.env = env;
		const { BrowserPod } = await import('@leaningtech/browserpod');
		if (env.cancelled()) return null;

		const pod = await BrowserPod.boot({
			...(await podNetworkOptions(BrowserPod, this.apiKey)),
			userImage: this.source.userImage
		});
		if (env.cancelled()) {
			void shutdownPod(pod);
			return null;
		}
		this.pod = pod;
		this.podFs = new PodFs(pod);

		this.outputTerminal = await pod.createDefaultTerminal(env.outputEl);
		onTerminalOutput(this.outputTerminal, env.onOutput);
		this.writeBanner();
		await this.writeShellRc(pod);
		await this.writeNodePreload(pod);
		if (env.cancelled()) return null;

		pod.onPortal(({ url, port }) => {
			if (env.cancelled()) return;
			const portNumber = Number(port);
			if (!Number.isInteger(portNumber) || portNumber <= 0) return;
			const trimmedUrl = typeof url === 'string' ? url.trim() : '';
			const active = trimmedUrl.length > 0;
			env.onPortal({ port: portNumber, url: active ? trimmedUrl : null, active });
		});

		return this.context();
	}

	/** Installs, then starts the dev server, or builds and starts the program. */
	async launch(): Promise<void> {
		const ctx = this.context();
		this.env?.onStage(SETUP);
		await this.source.installPrograms?.(ctx);
		for (const { command, env } of this.source.installCommands()) {
			if (ctx.cancelled()) return;
			await this.runCommand(command, env);
		}
		if (ctx.cancelled()) return;
		if (this.source.build) return this.buildAndStart(this.source.build);

		const start = await this.source.startCommand(ctx);
		if (ctx.cancelled() || !start) return;

		this.env?.onStage(STARTING);
		await this.runCommand(start.command, start.env);
	}

	/**
	 * Spawns an interactive bash shell into a freshly mounted terminal element. The shell runs
	 * until pod teardown even if its tab is closed.
	 */
	async startBash(el: HTMLElement): Promise<void> {
		if (!this.pod) return;
		try {
			const terminal = await this.pod.createDefaultTerminal(el);
			// --rcfile picks up the branded prompt/banner written by writeShellRc at boot.
			void this.pod.run('bash', ['--rcfile', BP_RC_PATH, '-i'], {
				terminal,
				cwd: this.source.workdir,
				env: this.source.env
			});
		} catch (error) {
			console.error('Failed to start bash:', error);
		}
	}

	shutdown(): void {
		if (this.pod) void shutdownPod(this.pod);
	}

	/** All a source gets of the pod; `cancelled` stays bound to the boot that set `env`. */
	private context(): BootContext {
		const { source } = this;
		return {
			fs: this.fs,
			// A getter, not a value: a clone resolves its sub-directory part-way through hydrate.
			get workdir() {
				return source.workdir;
			},
			write: (data) => this.termWrite(data),
			run: async (command, args, options) => {
				await this.runInOutput(command, args, options);
			},
			cancelled: () => this.env?.cancelled() ?? true
		};
	}

	/**
	 * Stops the program the last build started, builds the project, and starts what it built. A
	 * failed build leaves nothing running, and its errors in `diagnostics`.
	 */
	private async buildAndStart(build: ProjectBuild): Promise<void> {
		const ctx = this.context();
		this.env?.onStage(STARTING);
		// Cleared up front, so a build that stops early doesn't leave the last one's marks.
		this.diagnostics = [];
		await this.stopProgram();
		if (ctx.cancelled()) return;
		const { exitCode, output } = await this.runBuild(build.command);
		if (ctx.cancelled()) return;
		this.diagnostics = build.diagnostics(output, this.source.workdir);
		if (exitCode !== 0) return;

		const start = await this.source.startCommand(ctx);
		if (ctx.cancelled() || !start) return;
		const program: Promise<void> = this.runCommand(start.command, start.env)
			.then(
				(code) => this.termWrite(`\r\n${ANSI.dim}Exited with code ${code}${ANSI.reset}\r\n`),
				// Interrupted by the next build.
				() => undefined
			)
			.finally(() => {
				this.runningPrograms--;
				if (this.program === program) this.program = null;
			});
		this.program = program;
		this.runningPrograms++;
	}

	/**
	 * Interrupts the running program, as Ctrl+C on the Output terminal would, until it exits or
	 * `STOP_TIMEOUT_MS` passes: a program that ignores Ctrl+C must not keep Run waiting for good.
	 */
	private async stopProgram(): Promise<void> {
		if (!this.program || !this.outputTerminal) return;
		typeIntoTerminal(this.outputTerminal, '\x03');
		const stopped = await Promise.race([
			this.program.then(() => true),
			new Promise<false>((resolve) => setTimeout(() => resolve(false), STOP_TIMEOUT_MS))
		]);
		if (!stopped)
			this.termWrite(
				`\r\n${ANSI.dim}The program ignored Ctrl+C and is still running.${ANSI.reset}\r\n`
			);
	}

	/** Runs a build on its own terminal, which shows its output on the Output terminal too. */
	private async runBuild({
		command: [program, ...args],
		env = []
	}: ProjectCommand): Promise<{ exitCode: number; output: string }> {
		if (!this.pod) return { exitCode: -1, output: '' };
		this.buildTerminal ??= await this.pod.createCustomTerminal({
			onOutput: (chunk) => {
				// Backed by a growable SharedArrayBuffer, which TextDecoder refuses; this copies it.
				const bytes = new Uint8Array(chunk);
				this.buildOutput += this.buildDecoder.decode(bytes, { stream: true });
				this.outputTerminal?.write(bytes);
			}
		});
		this.buildOutput = '';
		const exitCode = await this.runInOutput(program, args, { env, terminal: this.buildTerminal });
		return { exitCode, output: this.buildOutput };
	}

	/** Runs a source's `[program, ...args]`, with the environment that command asked for. */
	private runCommand(command: string[], env?: string[]): Promise<number> {
		const [program, ...args] = command;
		return this.runInOutput(program, args, { env });
	}

	/**
	 * Echoes the command with the branded ❯ prompt, then runs it against the Output terminal, or
	 * `terminal`, and resolves with its exit code.
	 */
	private async runInOutput(
		command: string,
		args: string[],
		{
			cwd = this.source.workdir,
			color = true,
			env = [],
			terminal = this.outputTerminal
		}: { cwd?: string; color?: boolean; env?: string[]; terminal?: Terminal | null } = {}
	): Promise<number> {
		if (!this.pod || !terminal) return -1;
		this.logCommand(command, args);
		const fullEnv = [
			...this.nodeEnv,
			...(color ? COLOR_ENV : []),
			...(this.source.env ?? []),
			...env
		];
		return await this.pod.run(command, args, {
			echo: false,
			terminal,
			cwd,
			...(fullEnv.length > 0 ? { env: fullEnv } : {})
		});
	}

	/** Writes raw text to the Output terminal. */
	private termWrite(data: string): void {
		writeToTerminal(this.outputTerminal, data);
	}

	/** Echo a real command with the interactive tabs' blue ❯ */
	private logCommand(command: string, args: string[]): void {
		const line = [command, ...args].join(' ');
		this.termWrite(`\r\n${ANSI.blue}❯${ANSI.reset} ${line}\r\n`);
	}

	/** The only text the Output tab injects; everything below is real commands. */
	private writeBanner(): void {
		this.termWrite(
			`\r\n  ${ANSI.bold}BrowserCode${ANSI.reset}\r\n` +
				`  ${ANSI.dim}Booting your workspace with ${ANSI.blue}BrowserPod${ANSI.reset}\r\n`
		);
	}

	/** Best-effort write of the branded shell rc; a failure never blocks boot. */
	private async writeShellRc(pod: BrowserPod): Promise<void> {
		try {
			await writePodFile(pod, BP_RC_PATH, BP_RC);
		} catch (error) {
			console.warn('Could not write shell rc:', error);
		}
	}

	/** Best-effort: a failed write only skips the polyfill. */
	private async writeNodePreload(pod: BrowserPod): Promise<void> {
		try {
			await writePodFile(pod, NODE_PRELOAD_PATH, NODE_PRELOAD);
			this.nodeEnv = [NODE_PRELOAD_ENV];
		} catch (error) {
			console.warn('Could not write Node preload:', error);
		}
	}
}

// shutdown() is not part of the published type definitions yet.
async function shutdownPod(pod: BrowserPod): Promise<void> {
	try {
		await (pod as BrowserPod & { shutdown?: () => Promise<void> }).shutdown?.();
	} catch (error) {
		console.error('Failed to shut down pod:', error);
	}
}
