<script lang="ts">
	import JavaGuide from '$lib/components/java/JavaGuide.svelte';
</script>

<JavaGuide path="/java/online-ide">
	<h2>Panes</h2>
	<ul>
		<li>
			<strong>Files</strong> and <strong>Search</strong> browse and search the project, so it can have
			several classes.
		</li>
		<li>
			<strong>Editor</strong> is Monaco, the editor used in VS Code. Compiler errors and warnings are
			shown at the line and column they refer to.
		</li>
		<li>
			<strong>Output</strong> is a terminal for your program. Input you type goes to
			<code>System.in</code>.
		</li>
		<li><strong>Display</strong> is where AWT and Swing windows are drawn.</li>
	</ul>
	<p>The header switches between Java 8, 11, 17, 21 and 25.</p>

	<h2>Starting from an example</h2>
	<p>
		The Java playground has examples for the basics, Swing graphics, algorithms and language
		features such as reflection. Open one, edit it and select <strong>Run</strong>.
	</p>

	<h2>Where it runs</h2>
	<p>
		The editor, the compiler and your program all run in your browser tab on
		<a href="https://cheerpj.com" target="_blank" rel="noopener noreferrer">CheerpJ</a>, a JVM for
		the browser. There is nothing to install and no account to create.
	</p>
</JavaGuide>
