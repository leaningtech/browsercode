<script lang="ts">
	import type { Snippet } from 'svelte';
	import { resolve } from '$app/paths';
	import GuidePage from '$lib/components/GuidePage.svelte';
	import { agentGuides, findAgentGuide, type AgentGuidePath } from '$lib/config/agent-guides';
	import { toolItems } from '$lib/config/tools';

	let { path, children }: { path: AgentGuidePath; children: Snippet } = $props();

	let guide = $derived(findAgentGuide(path)!);
	let label = $derived(toolItems.find((item) => item.id === guide.tool)!.label);
</script>

<GuidePage
	{guide}
	guides={agentGuides}
	back={{ href: resolve('/agents'), label: 'Agents' }}
	start={{ href: resolve('/agents/[tool]', { tool: guide.tool }), label: `Start ${label}` }}
	docs={{ href: resolve(`/docs/agents/${guide.tool}`), label: `${label} documentation` }}
	embed={{
		title: label,
		description: guide.caption,
		query: `agent=${guide.tool}&view=terminal`,
		note: `Starts ${label} in this page, without the preview. It can run in one tab at a time.`
	}}
	moreHeading="More agent guides"
>
	{@render children()}

	<h2>Questions</h2>
	<h3>Can {label} access my files?</h3>
	<p>
		No. It runs in a
		<a
			href="https://browserpod.io/?utm_source=browsercode&utm_medium=referral&utm_content=agent-guides"
			target="_blank"
			rel="noopener noreferrer">BrowserPod</a
		> sandbox inside the tab, with its own filesystem. It only sees files that are in the sandbox.
	</p>
	<h3>Is it free?</h3>
	<p>
		BrowserCode is free and has no account of its own. The model provider you sign in to may charge
		for usage.
	</p>
	<h3>Is my work saved?</h3>
	<p>
		Yes, in your browser, so it is there when you come back. Clearing site data deletes it. To keep
		a copy elsewhere, push it to a GitHub repository.
	</p>

	<h2>Limits</h2>
	<div class="docs-note">
		<p>
			You need Chrome or Edge 137+, Firefox 153+ or Safari 27+. Agents do not run on iPhone or iPad
			yet.
		</p>
		<p>
			npm packages that ship native binaries do not run. {label} starts with instructions that list WebAssembly
			alternatives.
		</p>
		<p>
			The sandbox can only reach a short list of hosts, including the npm registry, github.com and
			the Anthropic, OpenAI, Gemini and OpenRouter APIs.
		</p>
		<p>{label} can run in one tab at a time. Other agents can run in other tabs.</p>
	</div>
</GuidePage>
