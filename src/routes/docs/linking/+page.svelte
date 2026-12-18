<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<p>
	A link is the simplest way to send someone to BrowserCode. It works anywhere you can paste a URL,
	including places where an iframe cannot be used: a GitHub README, a chat message, a changelog or
	documentation on a site you do not control. Links need no headers, API key or configuration.
</p>
<p>
	To run BrowserCode inside your own page, see
	<a href={resolve('/docs/embedding')}>Embedding BrowserCode</a>.
</p>

<h2>What you can link to</h2>

<ul>
	<li>
		A template: <a href="{resolve('/ide')}?framework=vite">browsercode.io/ide?framework=vite</a>
	</li>
	<li>
		A public GitHub repo, which is cloned and booted. See <a href="#linking-to-a-repo">below</a>.
	</li>
	<li>
		A Java example: <a href="{resolve('/java')}?example=swing">browsercode.io/java?example=swing</a>
	</li>
	<li>
		A Go example: <a href="{resolve('/go')}?example=todo">browsercode.io/go?example=todo</a>
	</li>
	<li>
		A coding agent: <a href={resolve('/agents/claude')}>browsercode.io/agents/claude</a>. The person
		who opens the link has to sign in before using the agent.
	</li>
	<li>
		A project you shared. Select <strong>Share</strong> in the playground and send the link it copies.
		The project is encoded in the link.
	</li>
</ul>

<h2 id="linking-to-a-repo">Linking to a repo</h2>

<p>BrowserCode repo URLs follow the same structure as GitHub URLs:</p>

<pre><code
		>https://github.com/leaningtech/browsercode/tree/main/static
https://browsercode.io/github/leaningtech/browsercode/tree/main/static</code
	></pre>

<p>
	Replace <code>github.com</code> with <code>browsercode.io/github</code>. The rest of the path
	stays the same, including a subdirectory. BrowserCode clones the repo, installs dependencies and
	runs the project's dev script.
</p>

<div class="docs-note">
	<p>
		<code>/tree/&lt;branch&gt;/</code> is optional. A repo's home page URL works on its own, and
		boots the repo's default branch. A pull request URL works the same way: keep the
		<code>/pull/&lt;number&gt;</code> and swap the host. So does a link to a file — keep the
		<code>/blob/&lt;ref&gt;/&lt;file&gt;</code> and that file opens in the editor.
	</p>
</div>

<h2>Link stability</h2>

<ul>
	<li>These URL formats are stable.</li>
	<li>
		An unknown template, Java or Go example name opens the picker with a message that names the
		rejected value. A malformed repo link shows an error. An unknown agent id opens Claude Code.
	</li>
	<li>To make sure readers see the same code you did, link to a tag instead of a branch.</li>
	<li>
		Branch names that contain a slash, such as <code>release/1.0</code>, work. So do commit SHAs,
		written out in full; a shortened one is refused, because GitHub serves a commit by its whole
		name or not at all.
	</li>
	<li>
		A commit link is the one that cannot move. Use <code>/commit/&lt;sha&gt;</code> where a tag would
		still be rewritten, such as alongside a code sample in a blog post.
	</li>
	<li>
		Pull request links keep working after the PR is merged or closed, and work for a PR opened from
		a fork. A link to a PR follows its branch, so it shows later commits too; link to a tag for code
		that cannot move.
	</li>
</ul>

<h2>Adding a badge to a README</h2>

<p>
	The badge is an image that links to your repo on BrowserCode. To generate one for your repo,
	paste its URL on the <a href={resolve('/github')}>Clone &amp; Run page</a> and select
	<strong>Copy badge</strong>. The same button is in the top bar when you open a repo in the IDE.
</p>

<p><img src="/badge.svg" alt="Open in BrowserCode" width="202" height="32" /></p>

<p>In Markdown:</p>

<pre><code
		>[![Open in BrowserCode](https://browsercode.io/badge.svg)](https://browsercode.io/github/you/your-repo?utm_source=badge)</code
	></pre>

<p>In HTML:</p>

<pre><code
		>&lt;a href="https://browsercode.io/github/you/your-repo?utm_source=badge"&gt;
  &lt;img src="https://browsercode.io/badge.svg" alt="Open in BrowserCode" height="32" /&gt;
&lt;/a&gt;</code
	></pre>

<p>
	Replace <code>you/your-repo</code> with your own. Any repo link described above works, so in a
	monorepo you can point the badge at the folder that runs, such as
	<code>you/your-repo/tree/main/examples/demo</code>. Open the link yourself before you publish it,
	to check that the project starts.
</p>

<p>
	<code>?utm_source=badge</code> goes at the end of the link. It tells us that a visit came from a badge,
	sets no cookies and does not identify anyone. The badge works without it.
</p>

<p>For a plain text link, leave out the image:</p>

<pre><code>[Open in BrowserCode](https://browsercode.io/github/you/your-repo)</code></pre>

<h2>URL reference</h2>

<p>
	For every URL format, parameter and accepted value, see
	<a href={resolve('/docs/reference')}>Reference</a>. To have an AI assistant generate links for
	you, give it
	<a href="https://browsercode.io/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt</a>.
</p>
