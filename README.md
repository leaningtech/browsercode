<a id="readme-top"></a>

<div align="center">
  <img
    src="./static/readme/browsercode-wordmark.svg"
    alt="BrowserCode logo"
    width="400"
  />

<br>

[![Discord server](https://img.shields.io/discord/988743885121548329?color=%235865F2&logo=discord&logoColor=%23fff)](https://discord.gg/8ySMrQv6X)
[![Issues](https://img.shields.io/github/issues/leaningtech/browsercode)](https://github.com/leaningtech/browsercode/issues)
![Version](https://img.shields.io/badge/version-3.0.0-blue)

  <h1>Run AI coding CLIs and frameworks in the browser</h1>

  <p>
 BrowserCode is a browser-based playground for fast-prototyping full-stack apps and sharing them instantly. It runs on <a href="https://browserpod.io">BrowserPod</a>, a multi-language WebAssembly sandbox (Node.js and Go, with Rust and Python in preview), with no installs, no servers and no cloud compute.
  </p>
</div>

<h2 id="table-of-contents">Table of contents</h2>

- [What is BrowserCode?](#about)
- [Quickstart](#quickstart)
- [Make it your own](#make-it-your-own)
- [Embedding](#embedding)
- [For AI assistants](#for-ai-assistants)
- [Breaking BrowserCode](#breaking-browsercode)
- [Roadmap](#roadmap)

<h2 id="about">What is BrowserCode?</h2>

BrowserCode is a browser-based coding sandbox. It's a working example of BrowserPod, and includes:

- Node.js v22 and Go, with Rust and Python in preview, running in the browser via WebAssembly (more runtimes coming)
- A browser-contained, POSIX-like filesystem
- Command line tools: bash, git, node, npm, pnpm, curl, wget, tar, unzip, ripgrep (`rg`), fd and the standard coreutils
- Browser sandbox isolation from the user's operating system
- Restricted outbound networking: only to an allowlist that includes the npm registry, Yarn 2+, GitHub (`github.com` and `raw.githubusercontent.com`) and the major AI provider APIs
- Instant previews over URL via BrowserPod's portal function
- Support for Vite, Express.js, Hono, Svelte, Next, Nuxt, React, Vue, Solid, Lit and TanStack Router (with Wasm overrides)
- Hugo sites, served by `hugo server`
- Java projects compiled and run in the browser by [CheerpJ](https://cheerpj.com/), in their own Java playground and through embeds
- Go projects built and run in the browser by the Go toolchain on BrowserPod, in their own Go playground and through embeds

BrowserCode started out as a way to run AI coding CLIs entirely client-side. It's since grown into a full IDE: alongside the CLIs, it can boot and preview web frameworks directly in the browser, so you can prototype an agent's output without ever leaving the tab.

BrowserCode 3.0.0 is our latest beta release. It runs a full code editor, development environment and unmodified versions of Claude Code, Codex CLI and Pi, completely client-side.

<h2 id="quickstart">Quickstart</h2>

Want to try BrowserCode without installing anything? Use the hosted app.

1. Go to [browsercode.io](https://browsercode.io)
2. BrowserCode will boot instantly, opening with a quick modal tutorial to guide you
3. Pick an agent from the sidebar, or open the IDE playground to boot a framework template
4. Claude Code signs in by copying a code from a separate tab; Codex CLI asks for an OpenAI API key, stored in your browser; Pi signs in to the provider of your choice with its own `/login`

<h2 id="make-it-your-own">Make it your own</h2>

Want to run your own copy, customize the CLIs or contribute? Clone the repo and run it locally.

1. Clone the repository and install dependencies

   ```bash
   git clone https://github.com/leaningtech/browsercode.git
   cd browsercode
   npm install
   ```

2. Get a BrowserPod API key at [browserpod.io](https://browserpod.io/) and expose it to the app as `VITE_API_KEY`

   ```bash
   echo "VITE_API_KEY=your-key-here" > .env
   ```

3. Start the dev server

   ```bash
   npm run dev
   ```

4. Open the printed local URL in a [supported browser](#breaking-browsercode)

Other useful scripts:

- `npm run build` — build a production bundle
- `npm run preview` — preview the production build locally
- `npm run check` — type-check the project
- `npm run lint` / `npm run format` — lint and format with Prettier + ESLint

CLI availability and behavior are configured in [`src/lib/config/tools.ts`](src/lib/config/tools.ts) — this is the place to start if you want to add or tweak a CLI.

<h2 id="embedding">Embedding</h2>

BrowserCode can run inside another site's page through `/embed`, composed entirely from the query string.

Java embeds (`runtime=cheerpj`) run on CheerpJ, which does not need cross-origin isolation. They are a plain iframe and can be embedded in any page, with no headers to set:

```html
<iframe
	src="https://browsercode.io/embed?runtime=cheerpj"
	style="width: 100%; height: 600px; border: 0"
></iframe>
```

Node.js projects, Go projects (`language=go`), repo clones and agents run on BrowserPod, which needs `SharedArrayBuffer` and therefore cross-origin isolation. For those, the embedding page must send `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`, and the iframe must carry `allow="cross-origin-isolated"`:

```html
<iframe
	src="https://browsercode.io/embed?framework=vite&view=preview"
	allow="cross-origin-isolated"
	style="width: 100%; height: 600px; border: 0"
></iframe>
```

Parameters, panes and further detail are in [`docs/embedding.md`](docs/embedding.md).

<h2 id="for-ai-assistants">For AI assistants</h2>

If you are an assistant helping someone use BrowserCode, read
[browsercode.io/llms.txt](https://browsercode.io/llms.txt). One page, no crawling. It covers:

- the URL grammar for templates, repo clones, Java, Go and agent sessions
- the embed snippets and which of them need the host page to send isolation headers
- the sandbox constraints that decide whether BrowserCode suits a given project at all

<h2 id="breaking-browsercode">Breaking BrowserCode</h2>

This is BrowserCode beta. Don't be kind to it. Stretch it, bend it, find out what breaks. Here are a few walls you might hit:

- At launch, each agent is given an instructions file (`CLAUDE.md` for Claude Code, `AGENTS.md` for Codex CLI and Pi) so it understands it is running in a custom environment. However, it may first attempt its default behavior before referencing the file
- Pi is installed from npm on its first launch. For Anthropic, pick **Copy code login** in `/login`: the default browser login redirects to a `localhost` callback that can't reach the pod
- BrowserCode doesn't yet support native binaries. For more information, see the [BrowserPod documentation](https://browserpod.io/docs/guides/working-around-native-npm-dependencies)
- Templates install and run with pnpm. A cloned repo uses pnpm when the `package.json` it boots from names pnpm in `packageManager` or declares a `workspace:` dependency; failing that, a repo booted at its root uses pnpm if `pnpm-workspace.yaml` sits there, while one booted into a subdirectory (`/tree/<ref>/<dir>`) ignores the clone root's `pnpm-workspace.yaml` and uses npm. Either way, BrowserCode swaps `esbuild`, `rollup` and `lightningcss` for their WebAssembly builds where that package manager reads overrides: `overrides` in `package.json` for npm, and `overrides` in `pnpm-workspace.yaml` for pnpm, which ignores the `package.json` field. npm keeps what `package-lock.json` pins over `overrides`, so BrowserCode also removes those packages' entries from the project's lockfile, and leaves everything else locked. For a project inside an npm workspace, it writes the overrides to the workspace root's `package.json`, the only one npm reads them from, and deletes the workspace's lockfile instead, since npm doesn't refill entries removed from it. Add your own overrides in the same place
- Outbound connections only reach allowlisted hosts; anything else fails to resolve. HTTP, HTTPS, SSH (so `git@github.com` remotes, given a key) and other ports all work to allowed hosts. A pod can reach its own servers on `localhost`, and servers can bind `localhost` or `0.0.0.0`. Portals expose servers you start in a pod
- Agents, Node.js projects and Go projects require WebAssembly JSPI: Chrome and Edge 137+, Firefox 153+ or Safari 27+. They also don't run on iOS or iPadOS yet, on any browser. Java projects run on CheerpJ and need neither. For maximum compatibility, please use a Chromium browser on the desktop

<h2 id="roadmap">Roadmap</h2>

|                                                                                        | CLI             | Status           |
| :------------------------------------------------------------------------------------: | --------------- | ---------------- |
|   <img src="./static/readme/claude.webp" alt="Claude Code" width="32" height="32" />   | **Claude Code** | ✅ Beta open now |
|    <img src="./static/readme/codex.webp" alt="Codex CLI" width="32" height="32" />     | **Codex CLI**   | ✅ Beta open now |
|          <img src="./static/readme/pi.svg" alt="Pi" width="32" height="32" />          | **Pi**          | ✅ Beta open now |
| <img src="./static/readme/antigravity.svg" alt="Antigravity" width="32" height="32" /> | **Antigravity** | 🚧 Coming soon   |
|   <img src="./static/readme/opencode.webp" alt="OpenCode" width="32" height="32" />    | **OpenCode**    | 🚧 Coming soon   |

Cloning GitHub repos directly into your BrowserCode workspace is available in beta from the IDE landing page.

<p align="right">(<a href="#readme-top">back to top</a>)</p>
