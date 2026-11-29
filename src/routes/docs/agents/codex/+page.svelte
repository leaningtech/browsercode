<p>Codex CLI is installed the first time you open it. Later launches start immediately.</p>

<h2>Signing in</h2>

<p>
	Codex requires an <strong>OpenAI API key</strong>. Signing in with a ChatGPT account does not work
	in the sandbox, so BrowserCode asks for a key before Codex starts.
</p>
<p>
	Codex's own login screen does not appear. BrowserCode configures Codex with a provider that reads
	the key from the environment, because the built-in provider shows the login screen even when a key
	is set.
</p>
<p>
	To create a key, go to <a
		href="https://platform.openai.com/api-keys"
		target="_blank"
		rel="noopener noreferrer">platform.openai.com/api-keys</a
	>
	and select <strong>Create new secret key</strong>. Paste the key into the panel in BrowserCode.
</p>

<div class="docs-note">
	<p>
		The key is stored in your browser and sent to OpenAI when Codex runs. It is not stored on our
		servers. API usage is billed per token to your OpenAI account and is not covered by a ChatGPT
		subscription.
	</p>
</div>

<h2>Changing or removing the key</h2>

<p>
	To change the key, select the key button in the bottom-left corner of the terminal. BrowserCode
	saves the new key and restarts Codex.
</p>
<p>
	To remove the key, clear site data for browsercode.io. To make sure the key can no longer be used,
	also revoke it in the OpenAI dashboard.
</p>
