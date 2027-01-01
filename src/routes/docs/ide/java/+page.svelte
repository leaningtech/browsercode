<script lang="ts">
	import { resolve } from '$app/paths';
	import { javaGuides } from '$lib/config/java-guides';
</script>

<p>
	Java projects run on
	<a href="https://cheerpj.com" target="_blank" rel="noopener noreferrer">CheerpJ</a>, a JVM for the
	browser, instead of BrowserPod. CheerpJ does not need the browser features that BrowserPod
	requires, so Java projects work on phones, iPads and browsers that cannot run Node.js projects.
</p>
<p>
	Start from the <a href={resolve('/java')}>Java playground</a>. Its examples are grouped under four
	headings:
</p>

<ul>
	<li>
		<strong>Basics</strong>: from <a href="{resolve('/java')}?example=helloworld">Hello World</a> to programs
		that read console input.
	</li>
	<li>
		<strong>Graphics</strong>: Swing and AWT programs, such as the
		<a href="{resolve('/java')}?example=swing">Swing example</a> and the Game of Life.
	</li>
	<li><strong>Algorithms</strong>: for example, animated sorting and maze search.</li>
	<li><strong>Language features</strong>: for example, reflection and annotations.</li>
</ul>

<p>The same examples are listed in the sidebar, under the IDE entry.</p>

<h2>Choosing a Java version</h2>

<p>
	Use the header to switch between Java 8, 11, 17, 21 and 25. Examples start on Java 25. All
	examples run on every version, but two use newer syntax and have a classic variant: Hello World,
	which uses Java 25 syntax, and Shapes, which needs Java 21.
</p>
<p>
	If you have not edited the example, switching to an older version loads the classic variant. Once
	you edit the code, switching version leaves it unchanged.
</p>

<h2>Running your code</h2>

<p>
	<strong>Run</strong> compiles every <code>.java</code> file in the project and starts the program. Compiler
	errors and warnings are shown in the editor at the line and column they refer to, until the next build.
</p>
<p>
	If one class has a <code>main</code> method, that class runs. If several do, a selector appears
	next to <strong>Run</strong> so you can choose one. The choice is saved in shared links.
</p>

<h3>How code is compiled</h3>

<p>
	BrowserCode compiles your code with <code>javac</code>, the standard compiler from OpenJDK. It
	runs in your browser on CheerpJ, like your program, and uses the same Java version you selected.
	No code is sent to a server. <code>javac</code> runs with <code>-Xlint</code>, which enables all
	recommended warnings.
</p>

<h2>Console and Display</h2>

<p>
	The Output tab is a terminal. Input you type goes to <code>System.in</code>, and
	<kbd>Ctrl+D</kbd> closes the stream.
</p>
<p>
	Java projects show a Display instead of a web preview. AWT and Swing windows are drawn there. The
	Display is empty until your program opens a window, and it is cleared on each run.
</p>
<p>
	If your program opens no window within five seconds of starting, the Display collapses to a strip
	on the right. Click the strip to open it. It opens again by itself when a window opens.
</p>

<div class="docs-note">
	<p>
		Java projects have no shell and no package manager yet, so only the standard library is
		available. Dependency support is planned.
	</p>
</div>

<h2>Sharing a project</h2>

<p>
	<strong>Share</strong> encodes the project in a link, including the files, the Java version and the
	selected main class. Nothing is stored on a server, so the link works as long as browsercode.io is reachable.
</p>

<div class="docs-note">
	<p>
		Large projects produce long links. If a link stops working after you paste it somewhere, it has
		probably exceeded that tool's URL length limit.
	</p>
</div>

<p>
	To link to a built-in example or add a link to a README, see <a href={resolve('/docs/linking')}
		>Linking to BrowserCode</a
	>.
</p>

<h2>One Java project at a time</h2>

<p>
	All Java tabs on a site share one storage area. If you open a second Java tab, it offers to take
	over the session, which closes it in the first tab. Java embeds on different sites do not
	conflict, because browsers keep each site's storage separate. See
	<a href={resolve('/docs/embedding')}>Embedding BrowserCode</a>.
</p>

<h2>Java guides</h2>

<p>Short pages on one topic each, with an example to run:</p>

<ul>
	{#each javaGuides as guide (guide.path)}
		<li><a href={resolve(guide.path)}>{guide.query}</a></li>
	{/each}
</ul>
