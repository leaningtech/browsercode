<script lang="ts">
	import { resolve } from '$app/paths';
	import EmbedDemo from '$lib/components/docs/EmbedDemo.svelte';
</script>

<p>
	An embed runs BrowserCode inside your own page: a template, a cloned repo, a coding agent, a Java
	project or a Go project, with the panes you choose. Use it to add a runnable example to a tutorial
	or blog post.
</p>

<div class="docs-note">
	<p>
		Embeds need a page you control. Except for Java embeds, the page must also send two response
		headers. If you cannot change the page, use a link instead. See
		<a href={resolve('/docs/linking')}>Linking to BrowserCode</a>.
	</p>
</div>

<h2>Using the embed builder</h2>

<p>
	The <a href={resolve('/embed/builder')}>embed builder</a> generates the snippet for you. Choose a
	template, a GitHub repo, an agent, a Java or Go example or a shared link. Then select the panes to
	show and copy the snippet. A live preview shows the result. In the IDE, the <strong>Embed</strong> button
	does the same for the open project.
</p>
<p>
	The rest of this page explains what the builder generates, for when you need to adjust the snippet
	by hand or the embed does not run on your page.
</p>

<h2>Choosing a runtime</h2>

<p>The runtime your embed uses determines whether your page needs any changes.</p>
<p>
	A <strong>Java embed</strong> runs on CheerpJ and has no requirements for the host page. It is a plain
	iframe, so it works on hosted blogs and CMSs where you cannot set response headers:
</p>

<pre><code
		>&lt;iframe
  src="https://browsercode.io/embed?runtime=cheerpj"
  style="width: 100%; height: 600px; border: 0"
&gt;&lt;/iframe&gt;</code
	></pre>

<p>
	<strong>All other embeds</strong> run on BrowserPod, which requires
	<code>SharedArrayBuffer</code>. Browsers only enable <code>SharedArrayBuffer</code> on cross-origin
	isolated pages, and an iframe inherits isolation from the top-level page. Your page must send both of
	these headers:
</p>

<pre><code
		>Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp</code
	></pre>

<p>The iframe must also include <code>allow="cross-origin-isolated"</code>:</p>

<pre><code
		>&lt;iframe
  src="https://browsercode.io/embed?framework=vite&amp;view=preview"
  allow="cross-origin-isolated"
  style="width: 100%; height: 600px; border: 0"
&gt;&lt;/iframe&gt;</code
	></pre>

<p>If any of the three is missing, the embed shows what is required.</p>

<div class="docs-note">
	<p>
		<code>require-corp</code> also blocks cross-origin images, fonts and scripts elsewhere on your page
		unless they opt in. Test the whole page, not only the embed.
	</p>
</div>

<h2>Choosing what to show</h2>

<p>
	The query string controls what the embed boots and which panes it shows. You can boot a template,
	a GitHub repo, an agent or a Java example, and show any combination of panes, for example only the
	preview, or the editor and terminal. For the full list of parameters, see
	<a href="{resolve('/docs/reference')}#embed">Reference</a>.
</p>
<p>
	In narrow layouts, such as most blog columns, the panes become tabs and the embed opens on the
	preview. Java embeds open on the Output tab instead, because the Display stays empty until the
	program opens a window, and so do the Go examples that serve no page. Every embed shows a small
	BrowserCode badge that links to browsercode.io.
</p>

<h2>Examples</h2>

<p>
	The embeds below run in this page, using the query string shown on each. Each one starts a
	sandbox, so nothing runs until you select <strong>Run it</strong>.
</p>

<EmbedDemo
	title="Preview only"
	description="Only the running app. Use it to show a finished result."
	query="framework=vite&view=preview"
	height={380}
/>

<EmbedDemo
	title="Editor and preview"
	description="Edit the code and see the result update. A common layout for tutorials."
	query="framework=vite&view=editor,preview"
	height={440}
/>

<EmbedDemo
	title="Terminal only"
	description="A shell with no other panes."
	query="framework=vite&view=terminal"
	height={360}
/>

<EmbedDemo
	title="Full IDE"
	description="Every pane: files, search, editor, terminal and preview."
	query="framework=vite"
	height={480}
/>

<EmbedDemo
	title="Java project"
	description="Runs on CheerpJ, so the host page needs no headers."
	query="runtime=cheerpj"
	height={440}
	note="Starts a sandbox in this page. Only one Java project can run per site, so close any other BrowserCode tab that is running Java first."
/>

<EmbedDemo
	title="Coding agent"
	description="Opens on the terminal, with Claude Code installed and a project ready."
	query="agent=claude&view=terminal"
	height={440}
	note="Starts a sandbox in this page and uses this browser's Claude Code session. Close Claude Code in any other tab first. You need to sign in."
/>

<h2>Embedding your own project</h2>

<p>
	You can embed a project you saved with <strong>Share</strong>. Append the link's hash to the
	<code>/embed</code> URL to run your own files instead of a template. Nothing is stored on a server.
</p>

<div class="docs-note">
	<p>
		If the editor is visible, the embed includes a <strong>Share</strong> button. Chrome and Edge
		only allow copying from an iframe that has <code>allow="clipboard-write"</code>. Without it,
		Share reports that the copy failed. You only need this attribute if Share is visible, and it is
		unrelated to cross-origin isolation.
	</p>
</div>

<h2>Choosing a theme</h2>

<p>
	Embeds on your site are dark unless you add <code>theme</code>. Add <code>theme=light</code> for
	the light theme, or <code>theme=auto</code> to follow the viewer's system setting. An
	<code>auto</code> embed switches along with the system, as most sites with their own light and dark
	modes do. The embed builder adds this parameter for you.
</p>
<p>
	A missing or unknown <code>theme</code> falls back to the theme the viewer picked on browsercode.io.
	An embed can only see that choice on browsercode.io itself, like the demos on this page. On any other
	site, the browser keeps the embed's storage separate, so it is dark.
</p>

<h2>Keyless embeds</h2>

<p>
	By default, embeds use our BrowserPod Edge API key, which provides networking and previews. To run
	an embed without it, add an empty <code>apiKey=</code> parameter. Keyless embeds have no live preview:
	templates still install and run, but cloned repos and agents need a key and show a message instead of
	booting.
</p>
<p>Embeds cannot use your own API key yet, so do not put a key in an embed URL.</p>

<h2>Java embeds</h2>

<p>
	Only one Java embed can run at a time on a site. See
	<a href={resolve('/docs/ide/java')}>Running Java projects</a>.
</p>
