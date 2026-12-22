/** Parses the `/embed` query string, so a host page composes an embed entirely from the URL. */
import {
	defaultFrameworkId,
	goRailItems,
	resolveExample,
	resolveFrameworkId,
	resolveRuntimeTemplate,
	type FrameworkId
} from '$lib/config/frameworks';
import { isEnabledTool, type ToolId } from '$lib/config/tools';
import { decodeSharedProject, type SharedProject } from '$lib/java/shared-project';
import { parseGitHubUrl, type RepoSpec } from '$lib/github/parse';
import { decodeProjectLink, type SharedFiles } from '$lib/ide/project-link';
import type { ShellOptions } from '$lib/ide/shell-options';

export type EmbedSource =
	| { kind: 'framework'; id: FrameworkId }
	| { kind: 'repo'; ref: RepoSpec }
	| { kind: 'agent'; id: ToolId }
	| { kind: 'shared-project'; project: SharedProject }
	| { kind: 'files'; project: SharedFiles };

/**
 * `apiKey` is the raw parameter: empty asks for keyless mode, and a host page's own key is not used
 * yet. `autorun` off leaves a project with a Run button waiting for it.
 */
export type EmbedOptions = {
	source: EmbedSource;
	shell: ShellOptions;
	apiKey?: string;
	autorun: boolean;
};

export const VIEWS = ['files', 'search', 'editor', 'terminal', 'preview'] as const;
export type View = (typeof VIEWS)[number];

/** Narrows a raw `view=` entry, so unknown names fall out of the list rather than throwing. */
function isView(value: string): value is View {
	return (VIEWS as readonly string[]).includes(value);
}

/** Null when the URL names a project we cannot boot, so the route can report the bad parameter. */
export function parseEmbedOptions(url: URL): EmbedOptions | null {
	const source = parseSource(url);
	const autorun = url.searchParams.get('autorun') !== '0';
	return (
		source && {
			source,
			shell: parseShell(url),
			apiKey: url.searchParams.get('apiKey') ?? undefined,
			autorun
		}
	);
}

/** `agent`, `language`, `runtime`, a shared hash, `repo`, then `framework`; a bad value is an error. */
function parseSource(url: URL): EmbedSource | null {
	const agent = url.searchParams.get('agent');
	if (agent !== null) return isEnabledTool(agent) ? { kind: 'agent', id: agent } : null;

	const language = url.searchParams.get('language');
	if (language !== null) {
		if (language !== 'go') return null;
		const example = url.searchParams.get('framework') ?? goRailItems[0].example;
		const id = resolveExample('go', example);
		return id ? { kind: 'framework', id } : null;
	}

	const runtime = url.searchParams.get('runtime');
	if (runtime !== null) {
		// A shared project link carries the project in the hash, in place of a template.
		if (url.hash.length > 1) {
			const project = decodeSharedProject(url.hash.slice(1));
			return project && { kind: 'shared-project', project };
		}
		const id = resolveRuntimeTemplate(runtime, url.searchParams.get('framework'));
		return id ? { kind: 'framework', id } : null;
	}

	if (url.hash.length > 1) {
		const project = decodeProjectLink(url.hash.slice(1));
		return project && { kind: 'files', project };
	}

	const repo = url.searchParams.get('repo');
	if (repo) {
		const ref = parseGitHubUrl(repo);
		return ref && { kind: 'repo', ref };
	}
	const framework = url.searchParams.get('framework');
	if (framework === null) return { kind: 'framework', id: defaultFrameworkId };
	const id = resolveFrameworkId(framework);
	return id ? { kind: 'framework', id } : null;
}

/** Turns `view=` into the shell's panes, leaving the playground-only chrome off throughout. */
function parseShell(url: URL): ShellOptions {
	const requested = url.searchParams.get('view');
	const views = requested ? requested.split(',').map((view) => view.trim()) : [...VIEWS];
	const shown = new Set<View>(views.filter(isView));
	// An unrecognised `view` would otherwise render an empty shell.
	if (shown.size === 0) VIEWS.forEach((view) => shown.add(view));

	return {
		// Names the project and open file, which is chrome without an editor.
		header: shown.has('editor'),
		fileTree: shown.has('files'),
		search: shown.has('search'),
		editor: shown.has('editor'),
		terminal: shown.has('terminal'),
		preview: shown.has('preview'),
		tools: false,
		// Attribution is for other sites: `frameElement` is null unless the host page is same-origin.
		brand: window.frameElement === null,
		// An embed is often framed narrower than the mobile breakpoint even on a desktop, which
		// leaves one pane showing. Opening on the running app says what this is far better than
		// an editor does; the tab bar, and its activity cues, lead back to the rest. With
		// autorun=0 the preview holds the Run prompt, which the editor has no way to reach.
		initialPane: 'preview',
		leaveGuard: false
	};
}
