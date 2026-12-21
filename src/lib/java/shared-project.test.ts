import assert from 'node:assert/strict';
import { test } from 'node:test';
import LZString from 'lz-string';
import { decodeSharedProject, encodeSharedProject, type SharedProject } from './shared-project.ts';

const PROJECT: SharedProject = {
	title: 'Hello',
	updated: '2026-01-01T00:00:00.000Z',
	files: [
		{
			path: 'Main.java',
			content:
				'public class Main {\n\tpublic static void main(String[] args) {\n\t\tSystem.out.println("Hi");\n\t}\n}\n'
		}
	]
};

/** A link in the format from before the `java` and `main` keys, which every shared link still uses. */
const LINK =
	'N4IgLglmA2CmIC4QAlbWgexAGhAVwAcATAQzFiMRACYAGagNgFpaBGF1gFVtoR79oA6HrQBaOEADMIcAM6IA2qAJkAFlQCyJCADtBAKxIA3EhIDGGHeStUCeAEbQIZgARnoJWbJdbdL4AA6OgFgdo7OLrJgZBFGGBBELgC22joAFADKYABOugDmCgC6LiTZebIAlP5BISEZAJ5RsEmCGHhgggS5VtDpASgQ-RUA3DVgAL5Bkzog44XjQA';

/** A link carrying `files`, encoded raw so the decoder alone decides whether to refuse it. */
function linkWith(files: unknown): string {
	return LZString.compressToEncodedURIComponent(JSON.stringify({ title: 'T', files }));
}

test('a link already shared still opens, and a Java 8 project encodes to the same bytes', () => {
	assert.deepEqual(decodeSharedProject(LINK), PROJECT);
	assert.equal(encodeSharedProject(PROJECT), LINK);
	assert.equal(encodeSharedProject({ ...PROJECT, java: 8 }), LINK);
});

test('a Java version and main class survive the round trip', () => {
	const project = { ...PROJECT, java: 17 as const, main: 'app.Main' };
	assert.deepEqual(decodeSharedProject(encodeSharedProject(project)), project);
});

test('paths that leave the project, unknown versions and junk are refused', () => {
	for (const path of ['../x', '/x', 'a//b', './a', 'a/../b', 'a/']) {
		assert.equal(decodeSharedProject(linkWith([{ path, content: '' }])), null, path);
	}
	const unknownJava = LZString.compressToEncodedURIComponent(
		JSON.stringify({ title: 'T', files: [], java: 9 })
	);
	assert.equal(decodeSharedProject(unknownJava), null);
	assert.equal(decodeSharedProject('not-a-link'), null);
});
