<script lang="ts">
	import { resolve } from '$app/paths';
	import { NEW_ISSUE_URL } from '$lib/utils/bug-report';
</script>

<p>
	JavaScript projects run on BrowserPod, in a browser MicroVM with Node.js 22, a shell, npm, pnpm
	and a live preview. You can start from a template or clone a public GitHub repo.
</p>

<h2>Templates</h2>

<p>
	<a href="{resolve('/ide')}?framework=vite">Vite</a> on its own, or with
	<a href="{resolve('/ide')}?framework=react">React</a>,
	<a href="{resolve('/ide')}?framework=svelte">Svelte</a>,
	<a href="{resolve('/ide')}?framework=vue">Vue</a>,
	<a href="{resolve('/ide')}?framework=solid">Solid</a>,
	<a href="{resolve('/ide')}?framework=lit">Lit</a> or
	<a href="{resolve('/ide')}?framework=tanstack-router">TanStack Router</a>, plus
	<a href="{resolve('/ide')}?framework=nextjs">Next.js</a>,
	<a href="{resolve('/ide')}?framework=nuxt">Nuxt</a>,
	<a href="{resolve('/ide')}?framework=express">Express</a> and
	<a href="{resolve('/ide')}?framework=hono">Hono</a>. Templates are preconfigured for BrowserCode,
	so you can start editing right away.
</p>

<div class="docs-note">
	<p>
		The React, Svelte, Vue, Solid and Lit templates are plain Vite projects, not Create React App or
		SvelteKit. To use one of those, clone a starter repo. Next.js and Nuxt have their own templates.
		The TanStack Router template runs in the browser only: TanStack Start, which renders on the
		server, does not run in BrowserCode yet.
	</p>
</div>

<h2>Cloning a repo</h2>

<p>
	Paste a GitHub URL into the clone field on the <a href={resolve('/ide')}>JavaScript page</a>.
	BrowserCode clones the repo, detects whether it uses npm or pnpm, installs dependencies and runs
	the <code>dev</code> script. If there is no <code>dev</code> script it runs <code>start</code>,
	and if neither exists it stops with an error.
</p>
<p>
	You can also link directly to a clone, for example with an "Open in BrowserCode" link in a README.
	The URL follows the structure of the GitHub URL. See
	<a href={resolve('/docs/linking')}>Linking to BrowserCode</a>, which also covers branch names that
	contain a slash, such as <code>release/1.0</code>.
</p>

<h2 id="native-binaries">Native binaries</h2>

<p>
	Your code runs on WebAssembly, not on x64 or arm64. npm packages that ship prebuilt binaries for a
	specific CPU cannot run, and many popular build tools do.
</p>
<p>
	The fix is an override that replaces the package with its WebAssembly build. BrowserCode applies
	the common overrides when it clones a repo, and lists each change in the Output tab:
</p>

<ul>
	<li>
		<code>esbuild</code>, <code>rollup</code> and <code>lightningcss</code> are replaced with their Wasm
		builds.
	</li>
	<li>
		On npm, their entries are removed from <code>package-lock.json</code>, which npm would otherwise
		install over the overrides. In an npm workspace, the whole lockfile is removed.
	</li>
	<li>Vite 8.2+ and Nuxt 4+ get the Rolldown Wasm binding.</li>
	<li>Turbopack is turned off for Next.js, because it is native-only.</li>
</ul>

<div class="docs-note">
	<p>
		BrowserCode does not add <code>@next/swc-wasm-nodejs</code> for Next.js. Add it yourself, at the
		same version as <code>next</code>.
	</p>
</div>

<p>If you add overrides yourself, put them where your package manager reads them:</p>

<ul>
	<li>
		npm reads <code>overrides</code> in <code>package.json</code>, but installs what
		<code>package-lock.json</code> pins over them. Delete the package's entries from the lockfile
		before installing. In an npm workspace, npm reads <code>overrides</code> only from the root
		<code>package.json</code>, and you need to delete <code>package-lock.json</code> instead of editing
		it.
	</li>
	<li>
		pnpm reads <code>overrides</code> in <code>pnpm-workspace.yaml</code> and ignores the
		<code>package.json</code> field.
	</li>
</ul>

<p>
	If an override has no effect, check that it is in the right file and that
	<code>package-lock.json</code> no longer pins the package.
</p>
<p>
	Some packages, such as <code>sharp</code> and <code>bcrypt</code>, have no WebAssembly build and
	do not work in BrowserCode. Use a pure JavaScript alternative instead.
</p>

<h2>Previewing your app</h2>

<p>
	When a dev server starts listening on a port, the Preview pane shows it. This works whether the
	server listens on <code>localhost</code> or <code>0.0.0.0</code>, so templates and cloned repos
	need no changes.
</p>
<p>
	Every port your project listens on gets its own preview URL, so an API and a frontend get one
	each. Do not hardcode <code>http://localhost:3000</code> in client code: that address exists
	inside the MicroVM, not in the browser that displays your app. Use a relative path instead. In the
	terminal, localhost works as usual, so you can <code>curl</code> your own server.
</p>

<h2>Troubleshooting</h2>

<p>
	Most failures come from the project needing something the MicroVM cannot provide. Fix these in the
	project:
</p>

<ul>
	<li>
		An error that names a platform, such as <code>@esbuild/linux-x64</code>, means a native binary.
		Add an override.
	</li>
	<li>
		An override with no effect is probably in the wrong file for your package manager, or still
		pinned in <code>package-lock.json</code>.
	</li>
	<li>
		A frontend that loads but cannot reach its API is probably calling a hardcoded
		<code>localhost</code> URL. Use a relative path.
	</li>
	<li>
		An error resolving a hostname means the host is not on the network allowlist. See the
		<a href={resolve('/docs')}>overview</a>.
	</li>
</ul>

<p>
	If none of these apply,
	<!-- The tracker is an external URL, so resolve() does not apply here. -->
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a href={NEW_ISSUE_URL} target="_blank" rel="noopener noreferrer">open an issue</a> and include
	the repo you were booting. BrowserCode is open source, so you can also inspect the code or
	<a href={resolve('/docs/self-hosting')}>run a modified copy</a>.
</p>
