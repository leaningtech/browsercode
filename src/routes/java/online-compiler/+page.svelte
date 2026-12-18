<script lang="ts">
	import JavaGuide from '$lib/components/java/JavaGuide.svelte';
</script>

<JavaGuide path="/java/online-compiler">
	<h2>Compiling and running</h2>
	<p>
		Write your code in the editor and select <strong>Run</strong>. BrowserCode compiles every
		<code>.java</code> file in the project with <code>javac</code>, the standard compiler from
		OpenJDK, and starts the program. Compiler errors and warnings are shown in the editor at the
		line and column they refer to.
	</p>
	<p>
		<code>javac</code> runs with <code>-Xlint</code>, which enables all recommended warnings. If
		several classes have a <code>main</code> method, a selector appears next to
		<strong>Run</strong> so you can choose one.
	</p>

	<h2>Console input and output</h2>
	<p>
		The Output tab is a terminal. Input you type goes to <code>System.in</code>, so programs that
		read with <code>Scanner</code> work as they do in a console. <kbd>Ctrl+D</kbd> closes the stream.
	</p>

	<h2>Where your code runs</h2>
	<p>
		The compiler and your program both run in your browser tab on
		<a href="https://cheerpj.com" target="_blank" rel="noopener noreferrer">CheerpJ</a>, a JVM for
		the browser. No code is sent to a server, and there is no JDK to install or account to create.
	</p>
</JavaGuide>
