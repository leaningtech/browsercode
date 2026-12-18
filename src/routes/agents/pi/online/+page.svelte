<script lang="ts">
	import AgentGuide from '$lib/components/agents/AgentGuide.svelte';
</script>

<AgentGuide path="/agents/pi/online">
	<h2>Choosing a provider</h2>
	<p>
		Pi is an open source coding agent for the terminal that works with models from several
		providers. In BrowserCode you can use Anthropic, OpenAI, Gemini and OpenRouter. Pi lists others
		too, but the sandbox cannot reach them.
	</p>
	<ol>
		<li>Start Pi and type <code>/login</code>.</li>
		<li>Choose to sign in with an account or with an API key.</li>
		<li>Select your provider and follow the steps in the terminal.</li>
	</ol>
	<p>
		For an Anthropic account, select <strong>Copy code login (headless)</strong>. The default
		browser login cannot return to the sandbox.
	</p>

	<h2>What Pi can do here</h2>
	<p>
		Pi reads and edits files and runs commands in a bash shell, with Node.js 22, npm, pnpm and git
		available. When it starts a web server, the page opens in a preview next to the terminal.
	</p>

	<h2>First launch</h2>
	<p>
		Pi is installed from the npm registry the first time you open it and kept in your browser. Later
		launches skip the install.
	</p>
</AgentGuide>
