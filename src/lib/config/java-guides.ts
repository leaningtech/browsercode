import type { FrameworkId } from '$lib/config/frameworks';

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
	/** The example the embed runs and "Run it now" opens. */
	run: FrameworkId;
	/** The line under the embed's title. */
	caption: string;
	examples: FrameworkId[];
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
		caption: 'Compile it, then type your guesses in the Output tab.',
		examples: ['java', 'java-words', 'java-shapes']
	},
	{
		path: '/java/run-in-browser',
		query: 'Run Java in the browser',
		description:
			'Run Java in your browser tab on CheerpJ, a JVM for the browser. There is no JDK to install and no server runs your code. Free, no login.',
		run: 'java-mandelbrot',
		caption: 'Compiled and drawn in this browser tab.',
		examples: ['java', 'java-guess', 'java-sorting']
	},
	{
		path: '/java/swing-online',
		query: 'Java Swing online',
		description:
			'Run Java Swing and AWT programs in your browser tab. Their windows are drawn next to your code. Nothing to install. Free, no login.',
		run: 'java-tictactoe',
		caption: 'A Swing game, played in the Display.',
		examples: ['java-swing', 'java-calculator', 'java-life']
	},
	{
		path: '/java/online-ide',
		query: 'Online Java IDE',
		description:
			'A Java IDE in your browser tab, with an editor, a console and a Display for Swing windows. Java 8 to 25. Free, no login.',
		run: 'java-reflection',
		caption: 'A five-file project that runs its own tests with reflection.',
		examples: ['java-shapes', 'java-maze', 'java-words']
	}
];

export function findJavaGuide(path: string | null): JavaGuide | undefined {
	return javaGuides.find((guide) => guide.path === path);
}
