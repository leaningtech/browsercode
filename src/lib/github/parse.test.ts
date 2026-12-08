import assert from 'node:assert/strict';
import { test } from 'node:test';
import { idePath, parseGitHubUrl, parseRepoSpec, specPath } from './parse.ts';

const SHA = '971edd6c40b450706ea498e37733644a80bb9782';

function accepts(cases: [input: string, path: string][]): void {
	for (const [input, path] of cases) {
		const spec = parseGitHubUrl(input);
		assert.ok(spec, `refused ${JSON.stringify(input)}`);
		assert.equal(specPath(spec), path, JSON.stringify(input));
	}
}

test('a repo, however it is pasted', () => {
	accepts([
		['o/r', 'o/r'],
		['github.com/o/r', 'o/r'],
		['https://github.com/o/r', 'o/r'],
		['http://github.com/o/r', 'o/r'],
		['https://www.github.com/o/r', 'o/r'],
		['https://github.com/o/r/', 'o/r'],
		['https://github.com/o/r///', 'o/r'],
		['github.com/o//r', 'o/r'],
		['  https://github.com/o/r\n ', 'o/r'],
		['https://github.com/o/r#readme', 'o/r'],
		['https://github.com/o/r?tab=readme-ov-file', 'o/r'],
		['https://github.com/o/r.git', 'o/r'],
		['git@github.com:o/r.git', 'o/r'],
		['github.com:o/r', 'o/r'],
		['ssh://git@github.com/o/r.git', 'o/r'],
		['git://github.com/o/r.git', 'o/r'],
		['git+https://github.com/o/r.git', 'o/r'],
		['git+ssh://git@github.com/o/r.git', 'o/r'],
		['https://github.com/o/r.git/', 'o/r'],
		['https://GitHub.com/o/r', 'o/r'],
		['HTTPS://WWW.GITHUB.COM/o/r', 'o/r'],
		['github.com/o-x/r_y', 'o-x/r_y'],
		['github.com/o/r.js', 'o/r.js']
	]);
});

test('a pull request, by URL or shorthand', () => {
	accepts([
		['github.com/o/r/pull/98', 'o/r/pull/98'],
		['github.com/o/r/pull/98/files', 'o/r/pull/98'],
		['github.com/o/r/pull/98/commits/abc', 'o/r/pull/98'],
		['github.com/o/r/pull/98#issuecomment-1', 'o/r/pull/98'],
		['github.com/o/r/pull/007', 'o/r/pull/7'],
		['o/r#98', 'o/r/pull/98'],
		['github.com/o/r#98', 'o/r/pull/98']
	]);
});

test('a branch, tag, commit or folder, kept joined for the remote to split', () => {
	accepts([
		['github.com/o/r/tree/main', 'o/r/tree/main'],
		['github.com/o/r/tree/main/', 'o/r/tree/main'],
		['github.com/o/r/tree/feat/x/src', 'o/r/tree/feat/x/src'],
		['github.com/o/r/tree/v1.0.0', 'o/r/tree/v1.0.0'],
		['github.com/o/r/tree/main/packages/app#readme', 'o/r/tree/main/packages/app'],
		['github.com/o/r/tree/main#5', 'o/r/tree/main'],
		['github.com/o/r/commits/main', 'o/r/tree/main'],
		[`github.com/o/r/commit/${SHA}`, `o/r/tree/${SHA}`],
		[`github.com/o/r/tree/${SHA}/pkg`, `o/r/tree/${SHA}/pkg`]
	]);
});

test('a file, to open once the repo boots', () => {
	accepts([
		['github.com/o/r/blob/main/a.ts', 'o/r/blob/main/a.ts'],
		['github.com/o/r/blob/main/src/a.ts#L42', 'o/r/blob/main/src/a.ts'],
		['github.com/o/r/blob/main/README.md?plain=1#L5', 'o/r/blob/main/README.md'],
		['github.com/o/r/blob/main/.github/workflows/ci.yml', 'o/r/blob/main/.github/workflows/ci.yml'],
		['github.com/o/r/edit/main/a.ts', 'o/r/blob/main/a.ts']
	]);
});

test('anything it cannot boot is refused', () => {
	const refused = [
		'',
		'   ',
		'o',
		'github.com',
		'github.com/',
		'github.com/o',
		'gitlab.com/group/repo',
		'https://gist.github.com/o/abc',
		'github.com/o.x/r',
		'github.com/o/..',
		'github.com/o/.',
		'github.com/o/r$',
		'github.com/o/r/issues/5',
		'github.com/o/r/pulls',
		'github.com/o/r/actions',
		'github.com/o/r/releases/tag/v1',
		'github.com/o/r/pull',
		'github.com/o/r/pull/0',
		'github.com/o/r/pull/abc',
		'o/r#0',
		'github.com/o/r/tree',
		'github.com/o/r/commits',
		'github.com/o/r/blob/main',
		'github.com/o/r/tree/../x',
		'github.com/o/r/tree/main/./x',
		'github.com/o/r/tree/main/a%20b'
	];
	for (const input of refused)
		assert.equal(parseGitHubUrl(input), null, `accepted ${JSON.stringify(input)}`);
});

test('the route parses its own path segments with the same grammar', () => {
	assert.deepEqual(parseRepoSpec(['o', 'r']), { owner: 'o', repo: 'r', kind: 'tree', rest: '' });
	assert.deepEqual(parseRepoSpec(['o', 'r', 'pull', '98', 'files']), {
		owner: 'o',
		repo: 'r',
		kind: 'pull',
		number: 98
	});
	assert.deepEqual(parseRepoSpec(['o', 'r', 'blob', 'main', 'a.ts']), {
		owner: 'o',
		repo: 'r',
		kind: 'blob',
		rest: 'main/a.ts'
	});
	assert.equal(parseRepoSpec([]), null);
	assert.equal(parseRepoSpec(['o']), null);
});

test('idePath is the route a parsed spec boots at', () => {
	const spec = parseGitHubUrl('github.com/o/r/tree/main');
	assert.ok(spec);
	assert.equal(idePath(spec), '/ide/github/o/r/tree/main');
});
