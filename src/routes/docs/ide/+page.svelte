<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<p>
	The playground has one page per language: <a href={resolve('/ide')}>JavaScript</a>, which also has
	a field for cloning a GitHub repo, <a href={resolve('/java')}>Java</a> and
	<a href={resolve('/go')}>Go</a>. Use the switcher at the top of any of them to move between them.
	When you pick a starting point, BrowserCode installs dependencies, starts the dev server and shows
	the result. The commands it runs are listed in the terminal's Output tab.
</p>
<p>
	Each language has its own page:
	<a href={resolve('/docs/ide/javascript')}>Running JavaScript projects</a>,
	<a href={resolve('/docs/ide/java')}>Running Java projects</a> and
	<a href={resolve('/docs/ide/go')}>Running Go projects</a>. Support for Rust and Python is planned.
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
		A <a href="{resolve('/ide')}?framework=hugo">Hugo site</a>, served by <code>hugo server</code>.
	</li>
	<li>
		A <a href={resolve('/java')}>Java example</a>, from
		<a href="{resolve('/java')}?example=helloworld">Hello World</a> to Swing programs such as the
		<a href="{resolve('/java')}?example=mandelbrot">Mandelbrot</a> explorer, algorithm demos and examples
		of records and streams.
	</li>
	<li>
		A <a href={resolve('/go')}>Go example</a>, such as a
		<a href="{resolve('/go')}?example=todo">todo app</a> served by the standard library.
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
	<strong>Share</strong> creates a link that contains the whole project. The files are encoded in the
	URL, so nothing is stored on a server and the link works for anyone you send it to. Lockfiles are left
	out and images are included as empty files, to keep the URL short.
</p>
<p>
	<strong>Embed</strong> generates an iframe snippet for the open project, with a preview of the
	result. See <a href={resolve('/docs/embedding')}>Embedding BrowserCode</a>. To send someone a URL
	instead, see <a href={resolve('/docs/linking')}>Linking to BrowserCode</a>.
</p>
