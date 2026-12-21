/**
 * Reads what `go build` prints back into diagnostics. Every compiler, type checker and module
 * loader error starts `<file>:<line>:<column>: <message>`, the file relative to the directory the
 * build ran in, or absolute outside it. `go build` reports errors only.
 */
import type { Diagnostic } from '$lib/ide/runtime';

/** Lazy up to the first `.go:`, since a message may hold colons of its own. */
const ERROR = /^(.+?\.go):(\d+):(\d+): (.*)$/;

/** Diagnostics for the files under `workdir`, with paths relative to it. */
export function parseGoBuildOutput(output: string, workdir: string): Diagnostic[] {
	return output.split(/\r?\n/).flatMap((text) => {
		const match = text.match(ERROR);
		if (!match) return [];
		const [, file, line, column, message] = match;
		const path = projectPath(file, workdir);
		if (path === null) return [];
		return [{ path, line: Number(line), column: Number(column), severity: 'error', message }];
	});
}

function projectPath(file: string, workdir: string): string | null {
	if (!file.startsWith('/')) return file.replace(/^\.\//, '');
	return file.startsWith(`${workdir}/`) ? file.slice(workdir.length + 1) : null;
}
