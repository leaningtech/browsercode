/**
 * Stands in for `@leaningtech/browserpod`, which vite.config.ts aliases here. The package's loader
 * hardcodes `rt.browserpod.io/<version>/browserpod.js`; we load a runtime deployment of our choice
 * instead. Types still come from the package.
 */
import type { BrowserPod as BrowserPodClass } from '@leaningtech/browserpod';

const RUNTIME_URL = 'https://rt.browserpod.io/20261216/browserpod.js';

async function loadRuntime(): Promise<{ BrowserPod: typeof BrowserPodClass | null }> {
	try {
		return await import(/* @vite-ignore */ RUNTIME_URL);
	} catch {
		// Prerendering runs this in Node, which can't import an https URL; same as the package
		return { BrowserPod: null };
	}
}

export const BrowserPod = (await loadRuntime()).BrowserPod as typeof BrowserPodClass;
