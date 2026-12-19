/** How a Go project builds and runs: in a pod booted from the Go image, with the pod's toolchain. */
import { POD_HOME } from '$lib/pod/fs';
import type { TemplateProject } from '$lib/ide/project-source';
import { parseGoBuildOutput } from './build-diagnostics';

/**
 * Mounted on `/home`: the Go toolchain built for the pod in `/home/go`, and the standard library
 * already compiled in the build cache, `/home/user/.cache/go-build`. Built by lt-nix's
 * `browserpodPkgs.go-toolchain-image`.
 */
export const GO_IMAGE = 'wss://disks.browserpod.io/go-toolchain-20261217.ext2';

const GOROOT = '/home/go';
/** NOTE: BrowserPod looks a program up in its own PATH, which lacks the toolchain's. */
const GO = `${GOROOT}/bin/go`;

/** Not the home directory, which holds GOPATH, so `./...` patterns see only the project. */
const GO_WORKDIR = `${POD_HOME}/project`;

/** Outside the project, so the editor's tree never shows it. */
const PROGRAM = '/tmp/browsercode/program';

export function goProject(): TemplateProject {
	return {
		workdir: GO_WORKDIR,
		userImage: GO_IMAGE,
		// NOTE: GOTOOLCHAIN=local, since no release runs on linux/wasm32: a go.mod asking for a newer
		// Go would otherwise have `go` download one that can't. -p=2 since a build that compiles
		// packages from scratch at -p=4 or more, as after `go get`, hangs the whole pod.
		env: [`PATH=${GOROOT}/bin:/bin:/usr/bin`, 'GOTOOLCHAIN=local', 'GOFLAGS=-p=2'],
		/**
		 * NOTE: Downloads the modules `go.mod` requires. Working out whether the packages are stale
		 * also reads what the first build would, which the image fetches as it is read: the `go`,
		 * `compile` and `link` binaries, and the sources and cache entries of every package the
		 * project imports. The template prints nothing.
		 */
		installCommands: () => [{ command: [GO, 'list', '-deps', '-f', '{{if .Stale}}{{end}}', '.'] }],
		build: {
			command: { command: [GO, 'build', '-o', PROGRAM, '.'] },
			diagnostics: parseGoBuildOutput
		},
		startCommand: async () => ({ command: [PROGRAM] })
	};
}
