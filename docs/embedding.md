# Embedding BrowserCode

BrowserCode runs entirely in the browser. An embed is our page inside your iframe.

The [embed builder](https://browsercode.io/embed/builder) writes the iframe for you: pick a template, Java or Go example, GitHub repo, agent or shared link, choose the panes and copy the snippet.

What your page has to do depends on what the embed runs on:

| Embed                                         | Runs on    | Your page must send             | The iframe must carry           |
| --------------------------------------------- | ---------- | ------------------------------- | ------------------------------- |
| `runtime=cheerpj` (Java)                      | CheerpJ    | nothing                         | nothing                         |
| `framework`, `repo`, `agent` or `language=go` | BrowserPod | the two isolation headers below | `allow="cross-origin-isolated"` |

## Java embeds: any page, no headers

CheerpJ does not need cross-origin isolation, so a Java embed is a plain iframe. It runs on any page: a hosted blog or CMS where you cannot set response headers, an ordinary page that loads third-party scripts and images or a cross-origin isolated page alongside BrowserPod embeds.

```html
<iframe
	src="https://browsercode.io/embed?runtime=cheerpj"
	style="width: 100%; height: 600px; border: 0"
></iframe>
```

## BrowserPod embeds: cross-origin isolation required

BrowserPod needs `SharedArrayBuffer`, which browsers expose only on cross-origin isolated pages. Isolation is inherited from the top-level document, so the embedding page must send both headers itself:

```
Cross-Origin-Opener-Policy: same-origin
Cross-Origin-Embedder-Policy: require-corp
```

The iframe must carry `allow="cross-origin-isolated"`. Without all three the embed reports that the headers are missing.

```html
<iframe
	src="https://browsercode.io/embed?repo=github.com/sveltejs/kit&view=preview"
	allow="cross-origin-isolated"
	style="width: 100%; height: 600px; border: 0"
></iframe>
```

`require-corp` blocks cross-origin resources on your page that do not send `Cross-Origin-Resource-Policy` or use CORS. If your page cannot accept that, or cannot set headers at all, only Java embeds will run on it.

## Keyless mode

Pass an empty `apiKey` to run the embed without a BrowserPod API key:

```
/embed?framework=vite&view=terminal&apiKey=
```

A keyless pod reaches nothing but the npm registry:

- A `framework` template still installs and runs, but has no live preview. The preview pane says so.
- A Go example still builds and runs, with the same limit on its preview.
- `repo` and `agent` embeds need a key to clone or to reach the agent's API. They show a message instead of booting.

Without `apiKey` the embed runs on BrowserCode's own key. Embeds cannot pass their own key yet, so a non-empty `apiKey` is ignored.

Java embeds (`runtime=cheerpj`) do not use BrowserPod and ignore `apiKey`.

## Waiting for Run

A Go or Java project builds and starts as soon as the embed boots, and a Go build first downloads much of the Go toolchain. With `autorun=0`, the embed boots and shows the project, and the preview holds a Run button instead. The first Run installs, builds and starts the project; later ones build and start it again. Beside the button, the prompt warns that the first run downloads the tools the project needs; BrowserCode's own templates can word it for themselves.

```
/embed?language=go&autorun=0
```

Templates that run a dev server have no Run button, so they ignore `autorun`.

## Parameters

| Parameter   | Value                                                                                                                            |
| ----------- | -------------------------------------------------------------------------------------------------------------------------------- |
| `repo`      | Any GitHub URL or `owner/repo`, optionally `.../tree/<ref>/<dir>`. With no `/tree/` part, the `main` branch is cloned            |
| `framework` | A template id (`vite`, `react`, `svelte`, `vue`, `solid`, `lit`, `tanstack-router`, `nextjs`, `nuxt`, `express`, `hono`, `hugo`) |
| `agent`     | A CLI agent id (`claude`, `codex`, `pi`)                                                                                         |
| `runtime`   | `cheerpj`, for a Java project compiled and run in the browser by CheerpJ                                                         |
| `language`  | `go`, for a Go project built and run in the browser by the Go toolchain on BrowserPod                                            |
| `view`      | Comma separated: `files`, `search`, `editor`, `terminal`, `preview`                                                              |
| `apiKey`    | Empty (`apiKey=`) for keyless mode. See **Keyless mode**                                                                         |
| `autorun`   | `0` to wait for Run instead of building and starting at boot. See **Waiting for Run**                                            |

## Behavior

- Pass one of `agent`, `language`, `runtime`, `repo` or `framework`. With none, the default template boots. With `runtime`, `framework` names one of that runtime's templates, and its first when left out. For `cheerpj` those are the Java examples: `helloworld` and `swing`, also known by their ids `java` and `java-swing`. A shared project link's hash takes the place of `framework`: `/embed?runtime=cheerpj#<project>` boots that project. A template or repo project shared with Share embeds the same way without `runtime`: `/embed#<project>`.
- `view` defaults to every pane.
- Agents are terminal first, so `view` only decides whether the preview pane comes with it.
- One session per agent. A second embed of the same agent, or that agent open in another tab, shows the duplicate session dialog, which can move the session there and close it in the other. Two different agents can run at the same time.
- `codex` asks for an OpenAI API key inside the frame.
- `claude` opens a new tab for OAuth sign-in.
- `pi` installs from npm on its first launch and signs in through its own `/login`.
- Controls without meaning are omitted: a preview-only embed has no hide button and no port badge.
- Narrower than 768px, which a column in a blog post often is, desktop or not, the panes become tabs. An embed opens on the preview whenever `view` includes it, since a running app says what this is better than an editor does. The Go examples that serve no page open on Output instead. With `autorun=0`, the preview holds the Run button.
- A tab marks itself when its own pane does something you cannot see from the one you are on: the terminal on new output, the preview once a dev server answers. Opening that tab clears the mark.
- Every embed on another site carries a BrowserCode badge linking back to browsercode.io. It sits in the top bar when the embed shows the editor, and floats in the bottom-right corner otherwise.
- `runtime=cheerpj` compiles every `.java` file with `javac` and runs the project's main class: the one the example or shared project link names, or else the only compiled class with a `main` method. When several have one, a picker beside Run chooses, and Share keeps the choice. `javac` runs with `-Xlint`, and its errors and warnings mark the editor at their line and column until the next build. The Output tab is the program's console: typing feeds `System.in` and Ctrl+D ends it. Its Run button builds and runs again. The preview pane is a Display where AWT and Swing windows draw, showing a placeholder until a window opens; a new run clears it. There is no shell. Narrower than 768px, the embed opens on Output rather than the Display.
- `language=go` boots a Go example: `framework` names it (`todo`, `hello`, `goroutines`, `guess` or `api`); `todo` boots when it is left out. Run stops the program, builds the project with `go build`, whose errors mark the editor at their line and column until the next build, and runs what it built in the Output tab. The page it serves shows in the preview; `hello`, `goroutines` and `guess` serve none and use only the Output tab, where typing feeds the program's input. The terminal has the Go toolchain: `go test`, `go vet`, `gofmt` and `go get`.
- Java runs in one BrowserCode tab or embed at a time, because they all share one storage area. A second Java embed on the same page, or one opened while a browsercode.io tab runs Java, shows a dialog that can move Java there and close it in the other. Browsers keep each site's embeds apart, so Java embeds on different sites don't conflict.
- Share copies a link that reopens the project. Chrome and Edge allow copying from an iframe only when it carries `allow="clipboard-write"`; without it, Share reports that the copy failed.

## Examples

```
/embed?repo=https://github.com/user/repo/tree/main/examples/demo
/embed?framework=vite&view=preview
/embed?framework=nextjs&view=files,editor,terminal
/embed?agent=claude
/embed?agent=codex&view=terminal
/embed?runtime=cheerpj
/embed?runtime=cheerpj&framework=helloworld
/embed?runtime=cheerpj&view=editor,terminal
/embed?runtime=cheerpj&framework=swing
/embed?runtime=cheerpj#N4IgLglmA2CmIC4QgDQgGYTgZ0QbVAAcBDMAC0RAFliIA7AOgCtiA3Y1EAYwHs6xY-SiS4BrYgHNYAAgAmsALY8A3AB066rtGLZs0mvWnB1qsIQCuAI2gQu07GFK3prHhFnSFtOgAoAymAATvQSeAC60sSBEtgAlEYmYKZ+AJ4Oigw85mAMhMH80L6qIAASsNDQPCjSAOo8gdCyAITFsWoaYAC+6t10IJ1hnUA
```
