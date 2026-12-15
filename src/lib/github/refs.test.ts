import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseLsRemote, shaPrefix, splitRest, type RemoteRefs } from './refs.ts';

const SHA = '971edd6c40b450706ea498e37733644a80bb9782';

const refs = parseLsRemote(
	[
		'ref: refs/heads/trunk\tHEAD',
		`${SHA}\tHEAD`,
		`${SHA}\trefs/heads/trunk`,
		`${SHA}\trefs/heads/feat`,
		`${SHA}\trefs/heads/feat/x`,
		`${SHA}\trefs/tags/v1`,
		`${SHA}\trefs/tags/v1^{}`,
		`${SHA}\trefs/pull/98/head`,
		''
	].join('\n')
);

test('parseLsRemote reads the default branch, branch and tag names, and pull requests', () => {
	assert.equal(refs.defaultBranch, 'trunk');
	assert.deepEqual([...refs.names].sort(), ['feat', 'feat/x', 'trunk', 'v1']);
	assert.deepEqual([...refs.pulls], [98]);
});

test('parseLsRemote skips what is not a bootable name', () => {
	const parsed = parseLsRemote(
		[
			`${SHA}\trefs/tags/v2^{}`,
			`${SHA}\trefs/pull/7/merge`,
			`${SHA}\trefs/changes/01/1/1`,
			`${SHA}\trefs/remotes/origin/main`,
			'not a ref line'
		].join('\n')
	);
	assert.deepEqual(parsed, { defaultBranch: null, names: [], pulls: new Set() });
});

test('parseLsRemote handles a slashed default branch, CRLF and empty output', () => {
	const crlf = parseLsRemote(
		`ref: refs/heads/release/1.0\tHEAD\r\n${SHA}\trefs/heads/release/1.0\r\n`
	);
	assert.equal(crlf.defaultBranch, 'release/1.0');
	assert.deepEqual(crlf.names, ['release/1.0']);
	assert.deepEqual(parseLsRemote(''), { defaultBranch: null, names: [], pulls: new Set() });
});

test('splitRest takes the longest name that starts the path', () => {
	assert.deepEqual(splitRest('', refs), { ref: 'trunk', dir: '', commit: false });
	assert.deepEqual(splitRest('feat', refs), { ref: 'feat', dir: '', commit: false });
	assert.deepEqual(splitRest('feat/x', refs), { ref: 'feat/x', dir: '', commit: false });
	assert.deepEqual(splitRest('feat/x/src', refs), { ref: 'feat/x', dir: 'src', commit: false });
	assert.deepEqual(splitRest('feat/y/z', refs), { ref: 'feat', dir: 'y/z', commit: false });
	assert.deepEqual(splitRest('v1/docs', refs), { ref: 'v1', dir: 'docs', commit: false });
});

test('splitRest falls back to a full SHA, and only after every name', () => {
	assert.deepEqual(splitRest(SHA, refs), { ref: SHA, dir: '', commit: true });
	assert.deepEqual(splitRest(`${SHA.toUpperCase()}/pkg`, refs), {
		ref: SHA,
		dir: 'pkg',
		commit: true
	});
	const shaNamed: RemoteRefs = { defaultBranch: 'main', names: [SHA], pulls: new Set() };
	assert.deepEqual(splitRest(SHA, shaNamed), { ref: SHA, dir: '', commit: false });
});

test('splitRest returns null when nothing in the repo matches', () => {
	assert.equal(splitRest('feature', refs), null);
	assert.equal(splitRest('trunkx/src', refs), null);
	assert.equal(splitRest('971edd6', refs), null);
	assert.equal(splitRest('', { defaultBranch: null, names: ['x'], pulls: new Set() }), null);
});

test('shaPrefix tells a whole SHA from a shortened one and from a name', () => {
	assert.equal(shaPrefix(SHA), 'full');
	assert.equal(shaPrefix(`${SHA.toUpperCase()}/pkg`), 'full');
	assert.equal(shaPrefix('971edd6/x'), 'short');
	assert.equal(shaPrefix(SHA.slice(0, 39)), 'short');
	assert.equal(shaPrefix('971edd'), null);
	assert.equal(shaPrefix(`${SHA}0`), null);
	assert.equal(shaPrefix('main'), null);
	assert.equal(shaPrefix(''), null);
});
