<script lang="ts">
	import { resolve } from '$app/paths';
	import { NEW_ISSUE_URL } from '$lib/utils/bug-report';
</script>

<p>
	BrowserCode is open source under the Apache License 2.0. You can clone it, modify it and run your
	own copy, for example to add or remove agents or to replace the templates with your own. For how
	the license applies, including to BrowserPod and CheerpJ, see
	<a href={resolve('/docs/licensing')}>Licensing</a>.
</p>

<h2>Running locally</h2>

<p>
	You need Node.js 20.19+ or 22.12+, which the build tools require. The repo does not check the
	version, so older versions fail with unclear errors.
</p>

<pre><code
		>git clone https://github.com/leaningtech/browsercode.git
cd browsercode
npm install</code
	></pre>

<p>
	BrowserPod itself needs no key. Networking does: previews, repo cloning and agents use
	<a
		href="https://browserpod.io/docs/understanding-browserpod/networking?utm_source=browsercode&utm_medium=referral&utm_content=docs-self-hosting"
		target="_blank"
		rel="noopener noreferrer">BrowserPod Edge</a
	>, which requires an API key. Get one from the
	<a
		href="https://console.browserpod.io/?utm_source=browsercode&utm_medium=referral&utm_content=docs-self-hosting"
		target="_blank"
		rel="noopener noreferrer">BrowserPod console</a
	>
	and add it to a <code>.env</code> file. The key is read at build time and included in the built JavaScript,
	so anyone who opens your copy can read it.
</p>

<pre><code
		>echo "VITE_API_KEY=your-key-here" &gt; .env
npm run dev</code
	></pre>

<p>
	Open the URL that the dev server prints, in a browser that supports BrowserPod. The dev server
	sends the cross-origin isolation headers, so no further setup is needed.
</p>

<div class="docs-note">
	<p>
		<strong>Use port 5173 to run Codex.</strong> BrowserCode downloads the Codex binary at runtime,
		from a host that only accepts requests from <code>browsercode.io</code> and
		<code>localhost:5173</code>. On any other port, Codex fails to install with "Failed to fetch".
		The <code>PORT</code> environment variable changes the dev server's port, so make sure it is not set.
	</p>
</div>

<h2>Running without an Edge key</h2>

<p>Without an Edge API key, BrowserCode runs in keyless mode, with reduced functionality:</p>

<ul>
	<li>
		Templates install and run, but have no live preview, because previews use BrowserPod portals.
	</li>
	<li>Cloning a repo and running an agent require a key, and show a message instead of booting.</li>
	<li>Java is unaffected, because it runs on CheerpJ.</li>
</ul>

<h2>Customizing</h2>

<p>Most changes start in two files:</p>

<ul>
	<li>
		<code>src/lib/config/tools.ts</code> defines the agents: which ones appear, what each one runs and
		how it signs in.
	</li>
	<li>
		<code>src/lib/config/frameworks.ts</code> defines the templates. Their files are in
		<code>static/templates/</code>.
	</li>
</ul>

<div class="docs-note">
	<p>
		Each template includes its own copy of the WebAssembly overrides that cloned repos get
		automatically. The build checks that these copies match and fails if one differs, so a template
		that cannot install is caught before you deploy it.
	</p>
</div>

<h2>Deploying</h2>

<p>
	<code>npm run build</code> outputs a static site to <code>dist/</code>, which you can deploy to
	any static host. The host must:
</p>

<ul>
	<li>
		Send <code>Cross-Origin-Opener-Policy: same-origin</code> and
		<code>Cross-Origin-Embedder-Policy: require-corp</code>. Without these headers, BrowserPod
		cannot use <code>SharedArrayBuffer</code> and only Java projects run. The repo includes a
		<code>static/_headers</code> file for Cloudflare Pages. On other hosts, set the headers in the host's
		configuration.
	</li>
	<li>
		Serve the SPA fallback, <code>404.html</code>, for paths it does not recognize, with a 200
		status for <code>/ide/github/…</code>. Repo clone URLs are resolved at runtime, so without it
		they fail. <code>static/_redirects</code> does this on Cloudflare Pages.
	</li>
</ul>

<p>Other scripts:</p>

<ul>
	<li><code>npm run preview</code> serves the built site.</li>
	<li><code>npm run check</code> runs the type checker.</li>
	<li><code>npm run lint</code> and <code>npm run format</code> run ESLint and Prettier.</li>
</ul>

<h2>Contributing</h2>

<p>
	Report bugs and suggest features in
	<!-- The tracker is an external URL, so resolve() does not apply here. -->
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a href={NEW_ISSUE_URL} target="_blank" rel="noopener noreferrer">the issue tracker</a>. If you
	found the bug in a modified copy, describe what you changed, because a modified build can fail
	differently from browsercode.io.
</p>
