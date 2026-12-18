import assert from 'node:assert/strict';
import { test } from 'node:test';
import { badgeSnippet } from './badge.ts';
import { parseGitHubUrl } from './parse.ts';

function snippet(input: string): string {
	const spec = parseGitHubUrl(input);
	assert.ok(spec, `refused ${JSON.stringify(input)}`);
	return badgeSnippet(spec, 'https://browsercode.io');
}

test('a badge links the image to the repo, with the tag last', () => {
	assert.equal(
		snippet('https://github.com/o/r'),
		'[![Open in BrowserCode](https://browsercode.io/badge.svg)](https://browsercode.io/github/o/r?utm_source=badge)'
	);
});

test('a badge keeps the folder or pull request the URL names', () => {
	assert.match(
		snippet('github.com/o/r/tree/main/examples/demo'),
		/\(https:\/\/browsercode\.io\/github\/o\/r\/tree\/main\/examples\/demo\?utm_source=badge\)$/
	);
	assert.match(snippet('o/r#12'), /\/github\/o\/r\/pull\/12\?utm_source=badge\)$/);
});
