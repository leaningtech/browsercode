<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<p>
	BrowserCode is open source and free to use, link to and embed. This page covers the BrowserCode
	license, the usage terms for browsercode.io, and what applies to BrowserPod and CheerpJ, the
	runtimes BrowserCode is built on.
</p>

<h2>BrowserCode license</h2>

<p>
	BrowserCode is licensed under the <strong>Apache License 2.0</strong>. This covers the
	application, the embed view and the templates. You can use, modify and redistribute it, including
	commercially, under the terms in
	<a
		href="https://github.com/leaningtech/browsercode/blob/main/LICENSE.txt"
		target="_blank"
		rel="noopener noreferrer">LICENSE.txt</a
	>.
</p>

<h2>Usage and limits</h2>

<p>These terms apply to browsercode.io, its links and its embeds:</p>

<ul>
	<li>
		<strong>Unlimited usage.</strong> There is no metering, rate limiting or performance degradation of
		any kind, at any volume, and none is planned.
	</li>
	<li>
		<strong>Stable URLs.</strong> BrowserCode URLs are meant to keep working. URL formats stay backward
		compatible, so a link or embed you publish today keeps opening the same project.
	</li>
	<li>
		<strong>No restrictions on where you use them.</strong> You can add BrowserCode links and embeds to
		any site, documentation portal or app, commercial or not, without asking for permission.
	</li>
</ul>

<p>
	For the URL formats covered by this commitment, see
	<a href={resolve('/docs/reference')}>Reference</a>.
</p>

<h2>Self-hosting</h2>

<p>
	A copy of BrowserCode you host yourself runs BrowserPod without a key. To use networking, which
	previews, repo cloning and agents depend on, you need your own
	<a
		href="https://browserpod.io/docs/understanding-browserpod/networking?utm_source=browsercode&utm_medium=referral&utm_content=docs-licensing"
		target="_blank"
		rel="noopener noreferrer">BrowserPod Edge</a
	>
	API key, because browsercode.io's key only works on browsercode.io. Without one, your copy runs in keyless
	mode, with those features unavailable. See
	<a href={resolve('/docs/self-hosting')}>Self-hosting</a>.
</p>

<h2>BrowserPod and CheerpJ</h2>

<p>
	BrowserPod and CheerpJ are Leaning Technologies products with their own licenses. A self-hosted
	copy of BrowserCode loads both runtimes from the Leaning Technologies CDNs. Their standard
	community licenses do not allow you to self-host or vendor the runtimes, that is, to serve them
	from your own servers or include them in your build.
</p>
<p>
	For other uses, see the
	<a
		href="https://browserpod.io/docs/more/licensing?utm_source=browsercode&utm_medium=referral&utm_content=docs-licensing"
		target="_blank"
		rel="noopener noreferrer">BrowserPod licensing</a
	>
	and
	<a href="https://cheerpj.com/licensing/" target="_blank" rel="noopener noreferrer"
		>CheerpJ licensing</a
	> pages.
</p>

<h2>Your code</h2>

<p>
	You own what you write, run or generate in BrowserCode. Your code stays in your browser and is not
	stored on our servers. See the <a href={resolve('/privacy')}>Privacy Policy</a>.
</p>
