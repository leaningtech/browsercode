<script lang="ts">
	import AgentGuide from '$lib/components/agents/AgentGuide.svelte';
</script>

<AgentGuide path="/agents/codex/online">
	<h2>Using your API key</h2>
	<p>
		Codex CLI needs an OpenAI API key here. Signing in with a ChatGPT account does not work in the
		sandbox.
	</p>
	<ol>
		<li>
			Create a key at
			<a href="https://platform.openai.com/api-keys" target="_blank" rel="noopener noreferrer"
				>platform.openai.com/api-keys</a
			>.
		</li>
		<li>Start Codex CLI and paste the key when BrowserCode asks for it.</li>
		<li>Describe a task at the prompt.</li>
	</ol>
	<p>
		The key is stored in your browser and sent to OpenAI when Codex runs. Usage is billed to your
		OpenAI account and is not covered by a ChatGPT plan.
	</p>

	<h2>What Codex CLI can do here</h2>
	<p>
		It works in a project folder with a bash shell, Node.js 22, npm, pnpm and git. Ask it to build a
		small app, fix a bug in a public GitHub repository or explain code you do not know.
	</p>
	<p>When it starts a web server, the page opens in a preview next to the terminal.</p>

	<h2>First launch</h2>
	<p>
		Codex CLI is downloaded the first time you open it and kept in your browser. Later launches skip
		the download.
	</p>
</AgentGuide>
