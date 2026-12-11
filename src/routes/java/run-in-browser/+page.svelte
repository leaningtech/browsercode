<script lang="ts">
	import JavaGuide from '$lib/components/java/JavaGuide.svelte';
</script>

<JavaGuide path="/java/run-in-browser">
	<h2>How it works</h2>
	<p>
		BrowserCode runs Java on
		<a href="https://cheerpj.com" target="_blank" rel="noopener noreferrer">CheerpJ</a>, a JVM for
		the browser. The compiler and your program both run in your browser tab, on your own device. No
		code is sent to a server.
	</p>
	<p>
		You can use it on a computer where you cannot install a JDK. Open the page, write your code and
		select <strong>Run</strong>.
	</p>

	<h2>Where it runs</h2>
	<p>
		CheerpJ does not need the browser features that BrowserCode's JavaScript projects require, so
		Java projects also run on phones, iPads and older browsers.
	</p>

	<h2>Choosing a Java version</h2>
	<p>
		Use the header to switch between Java 8, 11, 17, 21 and 25. Your code is compiled with the
		<code>javac</code> of the version you selected, so you can check that a program still builds on an
		older release.
	</p>
</JavaGuide>
