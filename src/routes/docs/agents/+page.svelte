<script lang="ts">
	import { resolve } from '$app/paths';
	import { agentGuides } from '$lib/config/agent-guides';
</script>

<p>
	BrowserCode runs unmodified coding CLIs in a browser MicroVM. The agent has a shell, a filesystem
	and Node.js, all inside your browser tab. It cannot access your machine, your files or any host
	outside BrowserCode's allowlist. You can use it to try an agent without installing it, or to let
	one work unsupervised on a disposable project.
</p>

<p>Agents run in a terminal and are keyboard-driven. Click the terminal to focus it, then type.</p>

<h2>Sandbox instructions</h2>

<p>
	Each agent starts with an instructions file that describes the sandbox: native packages do not run
	and which alternatives to use, how previews work and which hosts are reachable. The files are in
	the repository:
</p>

<ul>
	<li>
		<a
			href="https://github.com/leaningtech/browsercode/blob/main/static/project/claude/CLAUDE.md"
			target="_blank"
			rel="noopener noreferrer">CLAUDE.md</a
		> for Claude Code
	</li>
	<li>
		<a
			href="https://github.com/leaningtech/browsercode/blob/main/static/project/codex/AGENTS.md"
			target="_blank"
			rel="noopener noreferrer">AGENTS.md</a
		> for Codex CLI
	</li>
	<li>
		<a
			href="https://github.com/leaningtech/browsercode/blob/main/static/project/pi/AGENTS.md"
			target="_blank"
			rel="noopener noreferrer">AGENTS.md</a
		> for Pi
	</li>
</ul>

<div class="docs-note">
	<p>
		An agent may try its default approach before it reads the file. If it installs a native package
		or contacts a host that is not allowed, ask it to read its instructions file.
	</p>
</div>

<h2>One session per agent</h2>

<p>
	Each agent can run in one tab at a time, because two sessions would write to the same files. If
	you open the same agent in a second tab, a dialog offers to move the session there. Selecting
	<strong>Use here</strong> closes the session in the first tab, and anything unsaved there is lost.
</p>
<p>
	Different agents can run side by side, for example Claude Code in one tab and Codex CLI in
	another.
</p>

<h2>Signing in</h2>

<p>
	Each agent expects to sign in on a local machine, and each needs a different workaround in the
	sandbox. Read the page for your agent before you start:
	<a href={resolve('/docs/agents/claude')}>Claude Code</a>,
	<a href={resolve('/docs/agents/codex')}>Codex CLI</a> or
	<a href={resolve('/docs/agents/pi')}>Pi</a>.
</p>

<div class="docs-note">
	<p>
		Credentials are stored in your browser, not on our servers. Anyone with access to your browser
		profile can read them, so avoid signing in on a shared computer.
	</p>
</div>

<h2>Running servers</h2>

<p>
	Ask the agent to start dev servers in the background. A server running in the foreground blocks
	the agent's turn until it times out.
</p>

<h2>Saving the agent's work</h2>

<p>
	The agent's work is stored in your browser. To keep it, download the project as a zip or use Share
	to save it as a link. Clearing site data deletes the MicroVM, its files and your sign-in.
</p>

<h2>Agent guides</h2>

<p>Short pages on one agent each, with a link to start it:</p>

<ul>
	{#each agentGuides as guide (guide.path)}
		<li><a href={resolve(guide.path)}>{guide.query}</a></li>
	{/each}
</ul>
