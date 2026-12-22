<script lang="ts">
	import { resolve } from '$app/paths';
	import { NEW_ISSUE_URL } from '$lib/utils/bug-report';
</script>

<p>
	BrowserCode is a development environment that runs in a browser tab. It includes an editor, a
	terminal, npm, git and a live preview. Nothing is installed on your machine, no server runs your
	code and your files stay in your browser.
</p>

<h2>Runtimes</h2>

<p>
	Node.js projects, Go projects, GitHub clones and coding agents run on
	<a
		href="https://browserpod.io/?utm_source=browsercode&utm_medium=referral&utm_content=docs-overview"
		target="_blank"
		rel="noopener noreferrer">BrowserPod</a
	>. BrowserPod runs each project in a browser MicroVM: a Linux-like virtual machine compiled to
	WebAssembly that runs entirely in the tab. Java projects run on
	<a href="https://cheerpj.com" target="_blank" rel="noopener noreferrer">CheerpJ</a>, a JVM for the
	browser.
</p>
<p>The runtime determines where a project can run:</p>

<ul>
	<li>
		BrowserPod requires Chrome or Edge 137+, Firefox 153+ or Safari 27+. It does not run on iOS or
		iPadOS yet.
	</li>
	<li>
		CheerpJ has no such requirements. Java projects run on phones and older browsers, and Java
		embeds work on pages that cannot send cross-origin isolation headers.
	</li>
</ul>

<h2>What's included</h2>

<p>
	Node.js 22 with npm and pnpm, a POSIX filesystem and common command line tools, including git,
	curl, ripgrep and fd. Go projects also have the Go toolchain: <code>go build</code>,
	<code>go test</code>, <code>go vet</code>, <code>gofmt</code> and <code>go get</code>.
</p>

<ul>
	<li>
		<code>python3</code> is available with its standard library only. <code>pip</code> is not installed
		and PyPI is not reachable.
	</li>
	<li>Rust programs run, but no Rust toolchain is included. Build them outside BrowserCode.</li>
</ul>

<div class="docs-note">
	<p>
		<strong>Native binaries do not run.</strong> BrowserPod executes WebAssembly, so npm packages
		that ship prebuilt binaries for x64 or arm64 fail. This is the most common cause of failed
		projects. For workarounds, see
		<a href="{resolve('/docs/ide/javascript')}#native-binaries"
			>Running JavaScript projects with native binaries</a
		>.
	</p>
</div>

<h2>Networking</h2>

<p>
	Outbound connections can only reach an allowlist of hosts: the npm registry, GitHub and the major
	AI provider APIs. Requests to any other host fail to resolve.
</p>
<p>
	When your app listens on a port, BrowserPod creates a
	<a
		href="https://browserpod.io/docs/understanding-browserpod/portals?utm_source=browsercode&utm_medium=referral&utm_content=docs-overview"
		target="_blank"
		rel="noopener noreferrer">Portal</a
	>: a URL that forwards requests to the server running in your tab. BrowserCode shows that URL in
	the Preview pane.
</p>

<h2>Storage</h2>

<p>
	Projects are stored in your browser and are not uploaded anywhere. Clearing site data for
	browsercode.io deletes them. To keep a project, download it as a zip from the Files pane, or use
	Share to save it as a link.
</p>

<h2>Troubleshooting</h2>

<p>Most failures fall into one of two groups:</p>

<ul>
	<li>
		The project needs something a MicroVM cannot provide, usually a package with a native binary.
		Fix these in the project.
	</li>
	<li>
		A bug in BrowserCode. Please
		<!-- The tracker is an external URL, so resolve() does not apply here. -->
		<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
		<a href={NEW_ISSUE_URL} target="_blank" rel="noopener noreferrer">open an issue</a>.
	</li>
</ul>

<p>
	BrowserCode is open source, so you can also read the code or
	<a href={resolve('/docs/self-hosting')}>run your own copy</a>.
</p>

<h2>For AI agents</h2>

<p>
	<a href="https://browsercode.io/llms.txt" target="_blank" rel="noopener noreferrer">llms.txt</a>
	describes BrowserCode for AI agents and assistants: what it can run, its URL formats and its limits.
	Give it to an agent that generates BrowserCode links or embeds. For the same information in these docs,
	see <a href={resolve('/docs/reference')}>Reference</a>.
</p>
