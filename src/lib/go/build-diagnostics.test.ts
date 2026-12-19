import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseGoBuildOutput } from './build-diagnostics.ts';

const WORKDIR = '/home/user/project';

test('errors in the main package and in packages below it', () => {
	const output =
		'# example.com/hello\r\n' +
		'./main.go:8:2: declared and not used: x\r\n' +
		'./main.go:9:13: undefined: fmt.Printn\r\n' +
		'# example.com/hello/sub\r\n' +
		'sub/s.go:2:12: undefined: undefinedThing\r\n';
	assert.deepEqual(parseGoBuildOutput(output, WORKDIR), [
		{ path: 'main.go', line: 8, column: 2, severity: 'error', message: 'declared and not used: x' },
		{ path: 'main.go', line: 9, column: 13, severity: 'error', message: 'undefined: fmt.Printn' },
		{
			path: 'sub/s.go',
			line: 2,
			column: 12,
			severity: 'error',
			message: 'undefined: undefinedThing'
		}
	]);
});

test('absolute paths count only inside the project', () => {
	const output =
		`${WORKDIR}/main.go:3:8: package foo is not in std\n` +
		'/home/user/go/pkg/mod/example.com/dep@v1.0.0/dep.go:4:1: syntax error\n' +
		'go: updates to go.mod needed\n';
	assert.deepEqual(parseGoBuildOutput(output, WORKDIR), [
		{ path: 'main.go', line: 3, column: 8, severity: 'error', message: 'package foo is not in std' }
	]);
});
