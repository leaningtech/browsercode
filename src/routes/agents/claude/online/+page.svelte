<script lang="ts">
	import AgentGuide from '$lib/components/agents/AgentGuide.svelte';
</script>

<AgentGuide path="/agents/claude/online">
	<h2>Signing in</h2>
	<p>
		Claude Code is already installed, so there is no setup before you sign in. Use a Claude
		subscription, or an Anthropic Console account billed by API usage.
	</p>
	<ol>
		<li>Choose a text style, then a login method.</li>
		<li>Approve the sign-in in the tab that opens.</li>
		<li>Copy the code shown there and paste it into the terminal.</li>
	</ol>
	<p>Your sign-in is stored in your browser. Clearing site data signs you out.</p>

	<h2>What Claude Code can do here</h2>
	<p>
		It has a bash shell, Node.js 22, npm, pnpm and git. It can clone a public GitHub repository,
		edit the code, install packages and run scripts and tests.
	</p>
	<p>When it starts a web server, the page opens in a preview next to the terminal.</p>

	<h2>When to use it</h2>
	<p>
		Use it to try Claude Code before you install it, or on a computer where you cannot install
		software. The sandbox is separate from your machine, so it also suits experiments where you want
		Claude Code to run commands without putting your own files at risk.
	</p>
</AgentGuide>
