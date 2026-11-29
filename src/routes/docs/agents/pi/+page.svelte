<p>
	Pi is installed from the npm registry the first time you open it, so the first launch takes longer
	than later ones.
</p>

<h2>Signing in</h2>

<p>
	Pi signs in with its <code>/login</code> command and supports Anthropic, OpenAI, Gemini and OpenRouter.
	You can also use an API key for any of them.
</p>

<div class="docs-note">
	<p>
		To sign in with an Anthropic account, select <strong>Copy code login (headless)</strong>, not
		<strong>Browser login (default)</strong>. Browser login redirects to a localhost address on the
		machine running Pi, which is the MicroVM in your tab, so your browser cannot complete it.
		BrowserCode shows a tip about this when Pi starts.
	</p>
</div>

<h2>Other providers</h2>

<p>
	Only these four providers are reachable from the sandbox. If <code>/login</code> or a model request
	to another provider fails to resolve, the provider's host is not on the allowlist, and your key is not
	the cause. Use one of the four supported providers.
</p>

<h2>Updates</h2>

<p>
	BrowserCode pins Pi to a specific version. <code>pi update</code> cannot replace a copy it did not install,
	so Pi's update check is turned off.
</p>
