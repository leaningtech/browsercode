/**
 * Why BrowserPod cannot run here, or null when it can. `needs-api-key` is a keyless pod asked for
 * more than the npm registry, which is all it reaches.
 */
export type PodBlocker =
	| 'unsupported-platform'
	| 'unsupported-browser'
	| 'not-isolated'
	| 'needs-api-key';

/**
 * BrowserPod's runtime needs Atomics.waitAsync, and fails partway through boot without it. iOS and
 * browsers without WebAssembly JSPI are let through, to find out whether this runtime works there.
 *
 * SharedArrayBuffer is only exposed on cross-origin isolated pages, and isolation is inherited
 * from the top-level document, so an embed fails here when its host page omits the headers.
 *
 * Without an `apiKey` the pod is keyless and reaches only the npm registry, so it is blocked
 * unless the caller says it can run that way (`runsKeyless`).
 */
export function podBlocker(apiKey: string | undefined, runsKeyless = false): PodBlocker | null {
	if (typeof Atomics?.waitAsync !== 'function') return 'unsupported-browser';
	if (!globalThis.crossOriginIsolated) return 'not-isolated';
	if (!apiKey && !runsKeyless) return 'needs-api-key';
	return null;
}
