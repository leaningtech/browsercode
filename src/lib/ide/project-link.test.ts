import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateSync, strToU8 } from 'fflate';
import { decodeProjectLink, projectLink } from './project-link.ts';

const FILES = [
	{ path: 'package.json', content: '{"scripts":{"dev":"node index.js"}}' },
	{ path: 'src/index.js', content: 'console.log(1);\n' }
];

/** A link to `FILES` pinned to port 3000, as Share wrote it; every one shared must keep opening. */
const LINK =
	'VYxBCgIxEAS_In1SWNaIt_gU42FJxjUaMiETRAj5u3NR2FN3U3R13GMigb12lKU9YDX8a1lpfgpnTPCcG-WmoDuIr7E0cbA6Ar21OGQOtIs50Ec_DmNgTH-bVH_8sY1Nm3CiOfG6Px0uLmPcJhSuCs_GmPEF';

/** A hash carrying `data`, encoded raw so the decoder alone decides whether to refuse it. */
function hashOf(data: unknown): string {
	const bytes = deflateSync(strToU8(JSON.stringify(data)));
	return btoa(String.fromCharCode(...bytes))
		.replace(/\+/g, '-')
		.replace(/\//g, '_')
		.replace(/=+$/, '');
}

test('a link already shared still opens', () => {
	assert.deepEqual(decodeProjectLink(LINK), { files: FILES, port: 3000 });
});

test('files and port survive the round trip, without lockfiles', () => {
	const files = [...FILES, { path: 'package-lock.json', content: '{}' }];
	const hash = projectLink(files, 5173).slice('/ide#'.length);
	assert.deepEqual(decodeProjectLink(hash), { files: FILES, port: 5173 });
});

test('paths that leave the project, a bad port and junk are refused', () => {
	for (const path of ['../x', '/x', 'a//b', './a', 'a/../b', 'a/']) {
		assert.equal(decodeProjectLink(hashOf({ files: [{ path, content: '' }] })), null, path);
	}
	assert.equal(decodeProjectLink(hashOf({ files: FILES, port: '3000' })), null);
	assert.equal(decodeProjectLink('not-a-link'), null);
});
