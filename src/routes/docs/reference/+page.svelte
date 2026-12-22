<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<p>
	Every URL that BrowserCode accepts, with its parameters and their values. All URLs are relative to <code
		>https://browsercode.io</code
	>. The formats on this page are stable.
</p>

<h2>URLs</h2>

<table>
	<thead>
		<tr><th>Path</th><th>Opens</th></tr>
	</thead>
	<tbody>
		<tr><td><code>/ide</code></td><td>The JavaScript template picker and clone field.</td></tr>
		<tr
			><td><code>/ide?framework=&lt;id&gt;</code></td><td
				>A JavaScript template. See <a href="#ide">/ide</a>.</td
			></tr
		>
		<tr><td><code>/ide#&lt;project&gt;</code></td><td>A shared JavaScript project.</td></tr>
		<tr
			><td><code>/github/&lt;owner&gt;/&lt;repo&gt;/tree/&lt;ref&gt;/&lt;dir&gt;</code></td><td
				>A cloned GitHub repo. See <a href="#ide-github">/github</a>.</td
			></tr
		>
		<tr
			><td><code>/github/&lt;owner&gt;/&lt;repo&gt;/blob/&lt;ref&gt;/&lt;file&gt;</code></td><td
				>A cloned repo with one file open. See <a href="#ide-github">/github</a>.</td
			></tr
		>
		<tr
			><td><code>/github/&lt;owner&gt;/&lt;repo&gt;/commit/&lt;sha&gt;</code></td><td
				>A repo at one commit. See <a href="#ide-github">/github</a>.</td
			></tr
		>
		<tr
			><td><code>/github/&lt;owner&gt;/&lt;repo&gt;/pull/&lt;number&gt;</code></td><td
				>A cloned pull request. See <a href="#ide-github">/github</a>.</td
			></tr
		>
		<tr><td><code>/java</code></td><td>The Java example picker.</td></tr>
		<tr
			><td><code>/java?example=&lt;name&gt;</code></td><td
				>A Java example. See <a href="#java">/java</a>.</td
			></tr
		>
		<tr><td><code>/java#&lt;project&gt;</code></td><td>A shared Java project.</td></tr>
		<tr><td><code>/go</code></td><td>The Go example picker.</td></tr>
		<tr
			><td><code>/go?example=&lt;name&gt;</code></td><td
				>A Go example. See <a href="#go">/go</a>.</td
			></tr
		>
		<tr><td><code>/agents</code></td><td>The agent picker.</td></tr>
		<tr
			><td><code>/agents/&lt;tool&gt;</code></td><td
				>A coding agent. See <a href="#agents">/agents</a>.</td
			></tr
		>
		<tr
			><td><code>/embed?&lt;parameters&gt;</code></td><td
				>The embeddable view. See <a href="#embed">/embed</a>.</td
			></tr
		>
		<tr><td><code>/embed/builder</code></td><td>The embed builder.</td></tr>
		<tr><td><code>/llms.txt</code></td><td>This reference in plain text, for AI agents.</td></tr>
	</tbody>
</table>

<h2 id="ide">/ide</h2>

<table>
	<thead>
		<tr><th>Parameter</th><th>Value</th></tr>
	</thead>
	<tbody>
		<tr
			><td><code>framework</code></td><td
				>A template id. Case and surrounding whitespace are ignored.</td
			></tr
		>
		<tr
			><td><code>#&lt;project&gt;</code></td><td
				>A project encoded by <strong>Share</strong>. Contains every file except lockfiles. Images
				are included as empty files.</td
			></tr
		>
	</tbody>
</table>

<h3>Template ids</h3>

<table>
	<thead>
		<tr><th>Id</th><th>Template</th><th>Also accepted</th></tr>
	</thead>
	<tbody>
		<tr
			><td><code>vite</code></td><td>Vite</td><td><code>vite.js</code>, <code>vitejs</code></td></tr
		>
		<tr
			><td><code>react</code></td><td>Vite + React</td><td
				><code>react.js</code>, <code>reactjs</code></td
			></tr
		>
		<tr
			><td><code>svelte</code></td><td>Vite + Svelte</td><td
				><code>svelte.js</code>, <code>sveltejs</code></td
			></tr
		>
		<tr
			><td><code>vue</code></td><td>Vite + Vue</td><td
				><code>vue.js</code>, <code>vuejs</code>, <code>vue3</code></td
			></tr
		>
		<tr
			><td><code>solid</code></td><td>Vite + Solid</td><td
				><code>solid.js</code>, <code>solidjs</code></td
			></tr
		>
		<tr><td><code>lit</code></td><td>Vite + Lit</td><td></td></tr>
		<tr
			><td><code>tanstack-router</code></td><td>Vite + TanStack Router</td><td
				><code>tanstackrouter</code>, <code>tanstack-react-router</code></td
			></tr
		>
		<tr
			><td><code>nextjs</code></td><td>Next.js</td><td><code>next</code>, <code>next.js</code></td
			></tr
		>
		<tr
			><td><code>nuxt</code></td><td>Nuxt</td><td><code>nuxt.js</code>, <code>nuxtjs</code></td></tr
		>
		<tr
			><td><code>express</code></td><td>Express</td><td
				><code>express.js</code>, <code>expressjs</code></td
			></tr
		>
		<tr
			><td><code>hono</code></td><td>Hono</td><td><code>hono.js</code>, <code>honojs</code></td></tr
		>
		<tr><td><code>hugo</code></td><td>Hugo</td><td></td></tr>
	</tbody>
</table>

<p>An unknown id opens the picker, with a message that names the rejected value.</p>

<h2 id="ide-github">/github</h2>

<p>Links in the older <code>/ide/github/…</code> form redirect here.</p>

<pre><code
		>/github/&lt;owner&gt;/&lt;repo&gt;
/github/&lt;owner&gt;/&lt;repo&gt;/tree/&lt;ref&gt;/&lt;dir&gt;
/github/&lt;owner&gt;/&lt;repo&gt;/blob/&lt;ref&gt;/&lt;file&gt;
/github/&lt;owner&gt;/&lt;repo&gt;/commit/&lt;sha&gt;
/github/&lt;owner&gt;/&lt;repo&gt;/pull/&lt;number&gt;</code
	></pre>

<p>
	GitHub's other spellings of these pages are read the same way, so a URL copied from any of them
	works unedited: <code>/commits/&lt;ref&gt;</code>, the history page, is read as
	<code>/tree/&lt;ref&gt;</code>, and <code>/edit/&lt;ref&gt;/&lt;file&gt;</code> as
	<code>/blob/&lt;ref&gt;/&lt;file&gt;</code>.
</p>

<table>
	<thead>
		<tr><th>Segment</th><th>Required</th><th>Value</th></tr>
	</thead>
	<tbody>
		<tr><td><code>owner</code></td><td>Yes</td><td>GitHub user or organization.</td></tr>
		<tr><td><code>repo</code></td><td>Yes</td><td>Repository name. Public repos only.</td></tr>
		<tr
			><td><code>ref</code></td><td>No</td><td
				>Branch, tag or full 40-character commit SHA; a branch name may contain <code>/</code>.
				Defaults to the repo's default branch. A branch or tag always wins over a SHA.</td
			></tr
		>
		<tr
			><td><code>dir</code></td><td>No</td><td
				>Subdirectory to boot from. Defaults to the repo root.</td
			></tr
		>
		<tr
			><td><code>file</code></td><td>Yes, after <code>/blob/</code></td><td
				>File to open in the editor, below the ref. The project is still rooted at the repo, since a
				file's URL says nothing about where the project starts. A file the clone does not have falls
				back to the README. A <code>#L42</code> line anchor is ignored.</td
			></tr
		>
		<tr
			><td><code>sha</code></td><td>Yes, after <code>/commit/</code></td><td
				>Full 40-character commit SHA, optionally followed by a subdirectory. A shortened SHA is
				refused: GitHub serves a commit by its whole name or not at all. The commit need not still
				be on a branch. Same as <code>/tree/&lt;sha&gt;</code>.</td
			></tr
		>
		<tr
			><td><code>number</code></td><td>Yes, after <code>/pull/</code></td><td
				>Pull request number, booted at the commit its author pushed. Works for a PR opened from a
				fork, and for one already merged or closed. Replaces <code>/tree/</code>, not added to it.</td
			></tr
		>
	</tbody>
</table>

<p>Boot behavior:</p>

<ul>
	<li>
		Package manager: pnpm if the <code>package.json</code> names pnpm in
		<code>packageManager</code> or has a <code>workspace:</code> dependency, or, when booting from
		the root, if <code>pnpm-workspace.yaml</code> exists. Otherwise npm.
	</li>
	<li>
		Script: <code>dev</code>, or <code>start</code> if there is no <code>dev</code>. If neither
		exists, the boot stops with an error.
	</li>
	<li>
		Native packages are overridden before install. See
		<a href="{resolve('/docs/ide/javascript')}#native-binaries">Native binaries</a>.
	</li>
</ul>

<h2 id="java">/java</h2>

<table>
	<thead>
		<tr><th>Parameter</th><th>Value</th></tr>
	</thead>
	<tbody>
		<tr
			><td><code>example</code></td><td
				>An example name or id. Examples start on Java 25. An unknown value opens the picker.</td
			></tr
		>
		<tr
			><td><code>#&lt;project&gt;</code></td><td
				>A project encoded by <strong>Share</strong>. Contains the files, the Java version and the
				main class. Projects with no version run on Java 8.</td
			></tr
		>
	</tbody>
</table>

<h3>Java examples</h3>

<table>
	<thead>
		<tr><th>Name</th><th>Id</th><th>Example</th><th>Group</th></tr>
	</thead>
	<tbody>
		<tr
			><td><code>helloworld</code></td><td><code>java</code></td><td>Hello World</td><td>Basics</td
			></tr
		>
		<tr
			><td><code>guess</code></td><td><code>java-guess</code></td><td>Guessing Game</td><td
				>Basics</td
			></tr
		>
		<tr
			><td><code>words</code></td><td><code>java-words</code></td><td>Word Count</td><td>Basics</td
			></tr
		>
		<tr
			><td><code>calculator</code></td><td><code>java-calculator</code></td><td>Calculator</td><td
				>Basics</td
			></tr
		>
		<tr
			><td><code>swing</code></td><td><code>java-swing</code></td><td>Swing</td><td>Graphics</td
			></tr
		>
		<tr
			><td><code>mandelbrot</code></td><td><code>java-mandelbrot</code></td><td>Mandelbrot</td><td
				>Graphics</td
			></tr
		>
		<tr
			><td><code>shapes</code></td><td><code>java-shapes</code></td><td>Shapes</td><td>Graphics</td
			></tr
		>
		<tr
			><td><code>life</code></td><td><code>java-life</code></td><td>Game of Life</td><td
				>Graphics</td
			></tr
		>
		<tr
			><td><code>tictactoe</code></td><td><code>java-tictactoe</code></td><td>Tic-Tac-Toe</td><td
				>Algorithms</td
			></tr
		>
		<tr
			><td><code>sorting</code></td><td><code>java-sorting</code></td><td>Sorting</td><td
				>Algorithms</td
			></tr
		>
		<tr
			><td><code>maze</code></td><td><code>java-maze</code></td><td>Maze</td><td>Algorithms</td></tr
		>
		<tr
			><td><code>reflection</code></td><td><code>java-reflection</code></td><td>Reflection</td><td
				>Language features</td
			></tr
		>
	</tbody>
</table>

<h3>Java versions</h3>

<p>
	8, 11, 17, 21 and 25. <code>helloworld</code> has a classic variant for versions below 25, and
	<code>shapes</code> for versions below 21.
</p>

<h2 id="go">/go</h2>

<table>
	<thead>
		<tr><th>Parameter</th><th>Value</th></tr>
	</thead>
	<tbody>
		<tr
			><td><code>example</code></td><td
				>An example name or id. An unknown value opens the picker.</td
			></tr
		>
	</tbody>
</table>

<h3>Go examples</h3>

<table>
	<thead>
		<tr><th>Name</th><th>Id</th><th>Example</th></tr>
	</thead>
	<tbody>
		<tr><td><code>todo</code></td><td><code>go-todo</code></td><td>Todo List</td></tr>
		<tr><td><code>hello</code></td><td><code>go-hello</code></td><td>Hello World</td></tr>
		<tr><td><code>goroutines</code></td><td><code>go-goroutines</code></td><td>Goroutines</td></tr>
		<tr><td><code>guess</code></td><td><code>go-guess</code></td><td>Guessing Game</td></tr>
		<tr><td><code>api</code></td><td><code>go-api</code></td><td>JSON API</td></tr>
	</tbody>
</table>

<h2 id="agents">/agents</h2>

<table>
	<thead>
		<tr><th>Tool</th><th>Agent</th><th>Sign-in</th></tr>
	</thead>
	<tbody>
		<tr
			><td><code>claude</code></td><td>Claude Code</td><td
				>Claude account, with a pasted code. See <a href={resolve('/docs/agents/claude')}
					>Claude Code</a
				>.</td
			></tr
		>
		<tr
			><td><code>codex</code></td><td>Codex CLI</td><td
				>OpenAI API key. See <a href={resolve('/docs/agents/codex')}>Codex CLI</a>.</td
			></tr
		>
		<tr
			><td><code>pi</code></td><td>Pi</td><td
				><code>/login</code>, or a provider API key. See
				<a href={resolve('/docs/agents/pi')}>Pi</a>.</td
			></tr
		>
	</tbody>
</table>

<p>An unknown tool opens Claude Code.</p>

<h2 id="embed">/embed</h2>

<table>
	<thead>
		<tr><th>Parameter</th><th>Value</th></tr>
	</thead>
	<tbody>
		<tr><td><code>framework</code></td><td>A template id. See <a href="#ide">/ide</a>.</td></tr>
		<tr
			><td><code>repo</code></td><td
				>A GitHub URL, a clone URL or <code>owner/repo</code>, optionally followed by
				<code>/tree/&lt;ref&gt;/&lt;dir&gt;</code>, <code>/blob/&lt;ref&gt;/&lt;file&gt;</code>,
				<code>/commit/&lt;sha&gt;</code> or <code>/pull/&lt;number&gt;</code>. Without any of those,
				the repo's default branch is cloned.</td
			></tr
		>
		<tr
			><td><code>agent</code></td><td
				><code>claude</code>, <code>codex</code> or <code>pi</code>.</td
			></tr
		>
		<tr
			><td><code>language</code></td><td
				><code>go</code> for Go. <code>framework</code> then takes a Go example name or id, and
				defaults to <code>todo</code>.</td
			></tr
		>
		<tr
			><td><code>runtime</code></td><td
				><code>cheerpj</code> for Java. <code>framework</code> then takes a Java example name or id,
				and defaults to <code>helloworld</code>.</td
			></tr
		>
		<tr
			><td><code>view</code></td><td
				>Comma-separated panes: <code>files</code>, <code>search</code>, <code>editor</code>,
				<code>terminal</code>, <code>preview</code>. Defaults to all. Unknown names are ignored.</td
			></tr
		>
		<tr
			><td><code>apiKey</code></td><td
				>Empty (<code>apiKey=</code>) for keyless mode. Other values are not supported. Ignored by
				Java embeds.</td
			></tr
		>
		<tr
			><td><code>autorun</code></td><td
				><code>0</code> to wait for Run: the embed shows the project, and the first Run installs, builds
				and starts it. For Go and Java; templates with a dev server ignore it.</td
			></tr
		>
		<tr
			><td><code>theme</code></td><td
				><code>dark</code>, <code>light</code>, or <code>auto</code> to follow the viewer's system setting.
				Without one of these, an embed on your site is dark. On browsercode.io itself, it follows the
				viewer's BrowserCode theme instead.</td
			></tr
		>
		<tr
			><td><code>#&lt;project&gt;</code></td><td
				>A shared project, in place of <code>framework</code> or <code>repo</code>. For a Java
				project, also pass <code>runtime=cheerpj</code>.</td
			></tr
		>
	</tbody>
</table>

<p>Rules:</p>

<ul>
	<li>
		The source is the first of these that is present: <code>agent</code>, <code>language</code>,
		<code>runtime</code>, the hash, <code>repo</code>, <code>framework</code>. With none, the
		<code>express</code> template boots.
	</li>
	<li>A value that cannot be resolved shows an error instead of booting.</li>
	<li>
		Below 768px wide, the panes become tabs. The embed opens on the preview, or on the Output tab
		for Java and for Go examples that serve no page.
	</li>
	<li>Agents open on the terminal. For them, <code>view</code> only controls the preview pane.</li>
</ul>

<h3>Host page requirements</h3>

<table>
	<thead>
		<tr
			><th>Embed</th><th>Runtime</th><th>Response headers</th><th>iframe <code>allow</code></th></tr
		>
	</thead>
	<tbody>
		<tr><td><code>runtime=cheerpj</code></td><td>CheerpJ</td><td>None</td><td>None</td></tr>
		<tr
			><td>All others</td><td>BrowserPod</td><td
				><code>Cross-Origin-Opener-Policy: same-origin</code><br /><code
					>Cross-Origin-Embedder-Policy: require-corp</code
				></td
			><td><code>cross-origin-isolated</code></td></tr
		>
	</tbody>
</table>

<p>
	To use <strong>Share</strong> inside an embed in Chrome and Edge, also add
	<code>clipboard-write</code> to <code>allow</code>. See
	<a href={resolve('/docs/embedding')}>Embedding BrowserCode</a>.
</p>

<h2>Runtime limits</h2>

<table>
	<thead>
		<tr><th></th><th>BrowserPod</th><th>CheerpJ</th></tr>
	</thead>
	<tbody>
		<tr
			><td>Browsers</td><td>Chrome and Edge 137+, Firefox 153+, Safari 27+. Not iOS or iPadOS.</td
			><td>All modern browsers, including mobile.</td></tr
		>
		<tr
			><td>Languages</td><td
				>Node.js 22, <code>python3</code> (standard library only), prebuilt Rust programs, Go in Go projects.</td
			><td>Java 8, 11, 17, 21, 25.</td></tr
		>
		<tr
			><td>Tools</td><td>bash, git, npm, pnpm, curl, wget, tar, unzip, ripgrep, fd, coreutils.</td
			><td>None. No shell.</td></tr
		>
		<tr><td>Network</td><td>npm registry, GitHub and AI provider APIs only.</td><td>—</td></tr>
		<tr><td>Native binaries</td><td>Not supported.</td><td>Not applicable.</td></tr>
		<tr
			><td>Concurrency</td><td>One session per agent per browser.</td><td
				>One Java project per site.</td
			></tr
		>
	</tbody>
</table>
