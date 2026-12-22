/** How a Hugo site runs: `hugo server`, from a binary the page downloads into the pod. */
import type { BootContext, TemplateProject } from '$lib/ide/project-source';
import { downloadProgram } from '$lib/pod/download-program';
import { POD_HOME } from '$lib/pod/fs';

/**
 * Pinned, with the SHA-512 of the decompressed binary. Bump both together. Built by lt-nix's
 * `crossPkgs.hugo`. The file served is compressed with zopfli (`pigz -11 -n`).
 */
const HUGO_VERSION = '0.172.3';
const HUGO_URL = `https://opt.browserpod.io/bin/hugo/${HUGO_VERSION}/hugo.gz`;
const HUGO_SHA512 =
	'75e6c3bcebf6b7b363827bab36f42d87e73f563f3ca4c2601ee1ab49802a33c5c2bde74f1a60f59367488aae48c861baa7454bbfe99f3be9980ac06619e7ed00';

const HUGO_BIN_DIR = `${POD_HOME}/.local/bin`;
const HUGO = `${HUGO_BIN_DIR}/hugo`;

export function hugoProject(): TemplateProject {
	return {
		env: [`PATH=${HUGO_BIN_DIR}:/usr/local/bin:/usr/bin:/bin`],
		installPrograms: installHugo,
		installCommands: () => [],
		rendersMarkdown: true,
		startCommand: async () => ({
			// NOTE: A root-relative base URL without the port, so the site's links and the livereload
			// socket work on the portal's origin. No build lock, which the editor's tree would show.
			command: [
				HUGO,
				'server',
				'--bind=0.0.0.0',
				'--port=1313',
				'--baseURL=/',
				'--appendPort=false',
				'--noBuildLock'
			]
		})
	};
}

/** A pod's disk starts afresh on every boot, so every boot downloads Hugo. */
async function installHugo(ctx: BootContext): Promise<void> {
	ctx.write(`Downloading Hugo ${HUGO_VERSION}...\r\n`);
	const binary = await downloadProgram(HUGO_URL, HUGO_SHA512, ctx.write, { compression: 'gzip' });
	if (ctx.cancelled()) return;
	await ctx.fs.writeBinaryFile(HUGO, binary);
	// NOTE: The file API has no mode argument, so the binary lands non-executable.
	await ctx.run('chmod', ['755', HUGO]);
}
