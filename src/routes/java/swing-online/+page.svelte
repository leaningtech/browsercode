<script lang="ts">
	import JavaGuide from '$lib/components/java/JavaGuide.svelte';
</script>

<JavaGuide path="/java/swing-online">
	<h2>Swing windows in the Display</h2>
	<p>
		Java projects show a Display instead of a web preview. When your program opens a
		<code>JFrame</code> or any other AWT or Swing window, it is drawn there, beside the editor.
		Swing components and your own painting in a <code>JPanel</code> both appear and respond to the mouse.
	</p>
	<p>The Display is empty until your program opens a window, and it is cleared on each run.</p>

	<h2>Standard Swing classes</h2>
	<p>
		Your program runs on
		<a href="https://cheerpj.com" target="_blank" rel="noopener noreferrer">CheerpJ</a>, a JVM for
		the browser, with the standard <code>javax.swing</code> and <code>java.awt</code> classes. Code you
		write here also runs on a desktop JDK.
	</p>
</JavaGuide>
