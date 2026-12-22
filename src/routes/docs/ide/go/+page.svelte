<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<p>
	Go projects run on BrowserPod, with the Go toolchain built for WebAssembly: <code>go build</code>
	compiles your program in the browser tab, and the program runs there too. Like JavaScript projects,
	they need a browser that can run BrowserPod.
</p>
<p>
	Start from the <a href={resolve('/go')}>Go playground</a>. Its
	<a href="{resolve('/go')}?example=todo">Todo List</a> example is a web server written with the
	standard library that serves a page from an <code>html/template</code> file. There is also a
	<a href="{resolve('/go')}?example=api">JSON API</a>, and three programs that use only the
	terminal:
	<a href="{resolve('/go')}?example=hello">Hello World</a>,
	<a href="{resolve('/go')}?example=goroutines">Goroutines</a> and
	<a href="{resolve('/go')}?example=guess">Guessing Game</a>. The same examples are listed in the
	sidebar, under the IDE entry.
</p>

<h2>Running your code</h2>

<p>
	<strong>Run</strong> stops the program, builds the project with <code>go build</code> and starts what
	it built. The build's output shows on the Output tab. Compiler errors are shown in the editor at the
	line and column they refer to, until the next build, and a failed build leaves nothing running. The
	preview shows the page your program serves. A program that reads its input, such as Guessing Game, takes
	what you type in the Output tab.
</p>
<p>
	The terminal has the Go toolchain, so <code>go test</code>, <code>go vet</code>,
	<code>gofmt</code> and <code>go get</code> work there. Go commands use the toolchain the project
	booted with: a <code>go.mod</code> that asks for a newer Go is not upgraded.
</p>

<div class="docs-note">
	<p>
		Sharing Go projects and running Go repos from GitHub are not available yet. To show an example
		in your own page, embed it.
	</p>
</div>

<p>
	To link to an example or embed one, see <a href={resolve('/docs/linking')}
		>Linking to BrowserCode</a
	>
	and <a href={resolve('/docs/embedding')}>Embedding BrowserCode</a>.
</p>
