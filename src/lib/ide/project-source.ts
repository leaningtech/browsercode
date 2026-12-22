/**
 * How a project gets onto its runtime. `IdeSession` runs one boot pipeline over these hooks.
 */
import type { RuntimeId } from '$lib/config/frameworks';
import type { EmbedTarget } from '$lib/embed/url';
import type { RepoSpec } from '$lib/github/parse';
import type { JavaVersion } from '$lib/java/versions';
import type { Diagnostic } from './runtime';
import type { WorkspaceFs } from './workspace-fs';

/** Runtime-side handles the hooks work against; the session owns the boot token. */
export type BootContext = {
	fs: WorkspaceFs;
	workdir: string;
	/** Writes raw text to the Output terminal. */
	write: (data: string) => void;
	/**
	 * Runs a program on the runtime, echoed on the Output terminal. A runtime ignores the options
	 * it has no use for.
	 */
	run: (
		command: string,
		args: string[],
		options?: { cwd?: string; color?: boolean }
	) => Promise<void>;
	/** True once the boot was superseded or the session unmounted; a hook must return early. */
	cancelled: () => boolean;
};

/**
 * One program invocation a source asks the runtime to run, as `[program, ...args]`, plus any
 * environment that invocation needs on top of whatever the runtime already sets.
 */
export type ProjectCommand = { command: string[]; env?: string[] };

/** How a compiled project is built, and how its compiler's output reads back as diagnostics. */
export type ProjectBuild = {
	command: ProjectCommand;
	diagnostics: (output: string, workdir: string) => Diagnostic[];
};

/**
 * How a template runs where that isn't pnpm installing it and starting its dev script, in the
 * home directory: what it sets takes the place of the defaults.
 */
export type TemplateProject = Partial<
	Pick<
		ProjectSource,
		| 'workdir'
		| 'userImage'
		| 'env'
		| 'installPrograms'
		| 'installCommands'
		| 'setupLabel'
		| 'build'
		| 'startCommand'
		| 'rendersMarkdown'
	>
>;

export type ProjectSource = {
	/** The runtime the project boots on. */
	runtime: RuntimeId;
	/** Carried into analytics and bug reports as the boot mode. */
	id: string;
	/** Doubles as the filename the project downloads under. */
	label: string;
	/** Names the hydrate step in the preview loader's boot log. */
	hydrateLabel: string;
	/** Names the install step there, where that isn't "installing dependencies". */
	setupLabel?: string;
	/** Where the project lands; runtime paths resolve against it. */
	workdir: string;
	/** Preview is pinned to this port when set. Unknown for an arbitrary repo. */
	appPort?: number;
	/** The program uses the terminal and serves no page, so the preview doesn't wait for one. */
	consoleProgram?: boolean;
	/** Hydrates and installs from the npm registry alone, so a pod without an API key can run it. */
	keyless?: boolean;
	/** The ext2 image a pod mounts on `/home`, for a project whose tools live there. */
	userImage?: string;
	/** `KEY=value` entries every program of the project runs with, on top of the runtime's own. */
	env?: string[];
	/** What this session cloned, for the bug report's repo field. */
	repo?: { url: string; ref: string };
	/** The GitHub URL this session opened, parsed; only a clone has one to make a badge from. */
	repoSpec?: RepoSpec;
	/** Fetched before the runtime boots, so the file tree renders while the project arrives. */
	listFiles: () => Promise<string[]>;
	hydrate: (ctx: BootContext, files: string[]) => Promise<void>;
	/** Replaces the tree after `hydrate`, for a source whose `listFiles` could only guess. */
	relistFiles?: (ctx: BootContext) => Promise<string[]>;
	/** Runs once the files are readable, before the first tab opens. */
	prepare?: (ctx: BootContext) => Promise<void>;
	initialFile: (files: string[]) => string | undefined;
	/**
	 * Puts programs no disk image carries into the pod, as the install stage starts and before
	 * `installCommands`. The page downloads them: see `downloadProgram`.
	 */
	installPrograms?: (ctx: BootContext) => Promise<void>;
	/** Commands run in order before the start command. */
	installCommands: () => ProjectCommand[];
	/**
	 * Command that starts the project, or null when there is nothing to run. A source returning
	 * null has already said so on the terminal.
	 */
	startCommand: (ctx: BootContext) => Promise<ProjectCommand | null>;
	/**
	 * Builds a compiled project before its start command runs the result. Run then builds and
	 * starts it again; a project without one has a dev server that rebuilds on its own.
	 */
	build?: ProjectBuild;
	/**
	 * The project turns its Markdown into pages itself, as a site generator does, so the editor
	 * offers no rendered view of it: the preview shows the real one.
	 */
	rendersMarkdown?: boolean;
	/** What the Run prompt says while the project waits for its first Run, when not the default. */
	runPrompt?: string;
	/** Called once the files are readable, so a boot that dies earlier is not counted. */
	trackBoot: () => void;
	/** The Java CheerpJ boots; absent for a project that isn't Java. */
	javaVersion?: JavaVersion;
	/** The binary name of the class a Java project starts from; absent when it names none. */
	mainClass?: string;
	/** The untouched starter for `java`, where the starter differs between versions. */
	starterFiles?: (java: JavaVersion) => Promise<{ path: string; content: string }[]>;
	/**
	 * What this source originally shipped, for telling an untouched project from an edited one.
	 * Absent where there is nothing to compare against — a clone is patched as it boots, and a
	 * shared link is only ever its own files.
	 */
	pristineFiles?: () => Promise<{ path: string; content: string }[]>;
	/**
	 * How to name this project in a URL, for a project still exactly as it shipped: sharing and
	 * embedding then point at it rather than carrying every file in a hash.
	 */
	embedTarget?: EmbedTarget;
	/**
	 * A link, relative to the site, that reopens `files` with the Java version and main class;
	 * absent where there is no format for one.
	 */
	share?: (
		files: { path: string; content: string }[],
		javaVersion?: JavaVersion,
		mainClass?: string
	) => string;
};
