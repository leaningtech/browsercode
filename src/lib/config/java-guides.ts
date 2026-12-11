import type { FrameworkId } from '$lib/config/frameworks';
import compilerShot from '$lib/assets/java-online-compiler.webp';
import browserShot from '$lib/assets/java-run-in-browser.webp';
import swingShot from '$lib/assets/java-swing-online.webp';
import ideShot from '$lib/assets/java-online-ide.webp';

export type JavaGuidePath =
	| '/java/online-compiler'
	| '/java/run-in-browser'
	| '/java/swing-online'
	| '/java/online-ide';

export type JavaGuide = {
	path: JavaGuidePath;
	/** The search the page answers: its <h1> and its title. */
	query: string;
	/** The lead under the <h1>, and the meta description. */
	description: string;
	/** The example "Run it now" opens: the one the screenshot shows, so the click keeps its promise. */
	run: FrameworkId;
	examples: FrameworkId[];
	/** A capture of the playground running `run`, in the dark theme, cropped to what the page claims. */
	screenshot: { src: string; width: number; height: number; alt: string; caption: string };
};

/**
 * Landing pages for Java searches, one query each. One source for each page's heading, its
 * <title> (seo.ts) and the list on /docs/ide/java. /java itself is titled "Java Playground", so no
 * guide targets that query: two pages chasing one search split it.
 */
export const javaGuides: JavaGuide[] = [
	{
		path: '/java/online-compiler',
		query: 'Java online compiler',
		description:
			'Compile and run Java 8 to 25 in your browser tab. Compiler errors are shown in the editor at the line they refer to. Free, no login.',
		run: 'java-guess',
		examples: ['java', 'java-words', 'java-shapes'],
		screenshot: {
			src: compilerShot,
			width: 925,
			height: 828,
			alt: 'The Java Guessing Game in BrowserCode, with a missing semicolon marked on line 30 and the javac error in the Output tab.',
			caption: 'A missing semicolon, marked at the line javac reports.'
		}
	},
	{
		path: '/java/run-in-browser',
		query: 'Run Java in the browser',
		description:
			'Run Java in your browser tab on CheerpJ, a JVM for the browser. There is no JDK to install and no server runs your code. Free, no login.',
		run: 'java-mandelbrot',
		examples: ['java', 'java-guess', 'java-sorting'],
		screenshot: {
			src: browserShot,
			width: 1366,
			height: 828,
			alt: 'The Java Mandelbrot example in BrowserCode: the source in the editor and its Swing window drawing the Mandelbrot set in the Display.',
			caption: 'The Mandelbrot example, compiled and drawn in the browser tab.'
		}
	},
	{
		path: '/java/swing-online',
		query: 'Java Swing online',
		description:
			'Run Java Swing and AWT programs in your browser tab. Their windows are drawn next to your code. Nothing to install. Free, no login.',
		run: 'java-tictactoe',
		examples: ['java-swing', 'java-calculator', 'java-life'],
		screenshot: {
			src: swingShot,
			width: 874,
			height: 768,
			alt: 'A Java Swing tic-tac-toe game in progress in the BrowserCode Display, next to its source code.',
			caption: 'A Swing tic-tac-toe game, played in the Display.'
		}
	},
	{
		path: '/java/online-ide',
		query: 'Online Java IDE',
		description:
			'A Java IDE in your browser tab, with an editor, a console and a Display for Swing windows. Java 8 to 25. Free, no login.',
		run: 'java-reflection',
		examples: ['java-shapes', 'java-maze', 'java-words'],
		screenshot: {
			src: ideShot,
			width: 925,
			height: 828,
			alt: 'A five-file Java project in BrowserCode: the file tree, the editor and test results in the Output tab.',
			caption: 'A five-file project that runs its own tests with reflection.'
		}
	}
];

export function findJavaGuide(path: string | null): JavaGuide | undefined {
	return javaGuides.find((guide) => guide.path === path);
}
