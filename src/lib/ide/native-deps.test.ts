import assert from 'node:assert/strict';
import { test } from 'node:test';
import { patchClonedManifest } from './native-deps.ts';

const ROLLDOWN_NOTE = 'added devDependencies.@rolldown/binding-wasm32-wasi: *';

function notes(manifest: object): string[] {
	return patchClonedManifest(JSON.stringify(manifest), 'pnpm')?.notes ?? [];
}

function nextDev(next: string, dev: string): string | null {
	const result = patchClonedManifest(
		JSON.stringify({ dependencies: { next }, scripts: { dev } }),
		'pnpm'
	);
	return result && JSON.parse(result.patched).scripts.dev;
}

test('the rolldown binding goes to specs that can install Vite 8.2 or newer', () => {
	for (const vite of ['^8.1.0', '>=8.2.0', '8.2.0', '>=7', 'latest']) {
		assert.deepEqual(notes({ devDependencies: { vite } }), [ROLLDOWN_NOTE], vite);
	}
});

test('an upper bound keeps the rolldown binding out', () => {
	for (const vite of ['<8', '<8.0.0', '>=7.0.0 <8.0.0', '<8.2.0', '>=8.0.0 <8.2', '~8.1.0']) {
		assert.deepEqual(notes({ devDependencies: { vite } }), [], vite);
	}
});

test('Next 16 dev runs on webpack; an earlier Next only drops Turbopack', () => {
	assert.equal(nextDev('^16.0.0', 'next dev'), 'next dev --webpack');
	assert.equal(nextDev('^15.0.0', 'next dev --turbopack'), 'next dev');
	assert.equal(nextDev('>=15 <16', 'next dev'), null);
	assert.equal(nextDev('>=15.0.0 <16.0.0', 'next dev --turbo'), 'next dev');
});
