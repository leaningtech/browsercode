<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<p>
	The playground has one page per language: <a href={resolve('/ide')}>JavaScript</a>, which also has
	a field for cloning a GitHub repo, and <a href={resolve('/java')}>Java</a>. Use the switcher at
	the top of either page to move between them. When you pick a starting point, BrowserCode installs
	dependencies, starts the dev server and shows the result. The commands it runs are listed in the
	terminal's Output tab.
</p>
<p>
	The two languages use different runtimes, so each has its own page:
	<a href={resolve('/docs/ide/javascript')}>Running JavaScript projects</a> and
	<a href={resolve('/docs/ide/java')}>Running Java projects</a>. Support for Rust and Python is
	planned.
</p>

<h2>Starting a project</h2>

<ul>
	<li>
		A <a href={resolve('/ide')}>JavaScript template</a>: Vite on its own or with
		<a href="{resolve('/ide')}?framework=react">React</a>,
		<a href="{resolve('/ide')}?framework=svelte">Svelte</a>,
		<a href="{resolve('/ide')}?framework=vue">Vue</a>,
		<a href="{resolve('/ide')}?framework=solid">Solid</a>,
		<a href="{resolve('/ide')}?framework=lit">Lit</a> or
		<a href="{resolve('/ide')}?framework=tanstack-router">TanStack Router</a>, plus
		<a href="{resolve('/ide')}?framework=nextjs">Next.js</a>,
		<a href="{resolve('/ide')}?framework=nuxt">Nuxt</a>,
		<a href="{resolve('/ide')}?framework=express">Express</a> and
		<a href="{resolve('/ide')}?framework=hono">Hono</a>.
	</li>
	<li>
		A <a href={resolve('/java')}>Java example</a>, from
		<a href="{resolve('/java')}?example=helloworld">Hello World</a> to Swing programs such as the
		<a href="{resolve('/java')}?example=mandelbrot">Mandelbrot</a> explorer, algorithm demos and examples
		of records and streams.
	</li>
	<li>
		A <a href={resolve('/github')}>public GitHub repo</a>. Paste its URL on the
		<strong>Clone &amp; Run</strong> page, which the GitHub entry in the sidebar opens, or into the clone
		field on the JavaScript page.
	</li>
</ul>

<h2>Panes</h2>

<ul>
	<li><strong>Files</strong> and <strong>Search</strong> browse and search the project.</li>
	<li>
		<strong>Editor</strong> is Monaco, the editor used in VS Code. Themes are in the settings menu. Edits
		are saved as you type.
	</li>
	<li>
		<strong>Terminal</strong> opens on an Output tab that lists the commands BrowserCode ran to boot your
		project. In JavaScript projects you can open more tabs, each with its own shell. In Java projects
		the terminal handles the program's input and output.
	</li>
	<li>
		<strong>Preview</strong> shows your running app. In Java projects it is replaced by the Display, where
		Swing windows are drawn.
	</li>
</ul>

<p>
	In a narrow window the panes become tabs. A tab shows an indicator when its content changes while
	it is hidden.
</p>

<h2>Exporting your work</h2>

<p>
	Projects are stored in your browser, so export anything you want to keep. To download the whole
	project as a zip, use the download button in the Files pane header. To download a single file, use
	its menu in the file tree.
</p>

<div class="docs-note">
	<p>
		The zip contains the files shown in the file tree. Files you create from the terminal are not
		included, so copy them out from the shell.
	</p>
</div>

<p>
	<strong>Share</strong> copies a link that reopens your project. An unchanged starter links to its template
	or example. For an edited JavaScript project, the URL contains the current files from the file tree.
	Lockfiles and files created only in the terminal are left out. Binary files open empty. Share again
	after making changes.
</p>

<p>
	<strong>Embed</strong> generates an iframe snippet for the open project, with a preview of the
	result. See <a href={resolve('/docs/embedding')}>Embedding BrowserCode</a>. To send someone a URL
	instead, see <a href={resolve('/docs/linking')}>Linking to BrowserCode</a>.
</p>

<h3>Check what a recipient sees</h3>

<p>
	Open the copied link in a fresh browser profile. Wait for the Preview pane to start, then check
	for something specific to your edit, such as a changed heading. If your local browser cannot run
	the <a href={resolve('/docs')}>JavaScript runtime</a>, you can open the link inside a
	<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -->
	<a href="https://cloudbrowser.tv/browser-in-browser" target="_blank" rel="noopener noreferrer"
		>remote desktop Chrome session</a
	> and check the same heading there.
</p>
