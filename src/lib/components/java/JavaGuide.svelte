<script lang="ts">
	import type { Snippet } from 'svelte';
	import Icon from '@iconify/svelte';
	import { resolve } from '$app/paths';
	import GuidePage from '$lib/components/GuidePage.svelte';
	import { findDocsEntry } from '$lib/config/docs';
	import { frameworkConfigs } from '$lib/config/frameworks';
	import { findJavaGuide, javaGuides, type JavaGuidePath } from '$lib/config/java-guides';

	let { path, children }: { path: JavaGuidePath; children: Snippet } = $props();

	let guide = $derived(findJavaGuide(path)!);
	const docs = findDocsEntry('/docs/ide/java')!;
</script>

<GuidePage
	{guide}
	guides={javaGuides}
	back={{ href: resolve('/java'), label: 'Java playground' }}
	start={{
		href: `${resolve('/java')}?example=${frameworkConfigs[guide.run].example}`,
		label: 'Run it now'
	}}
	all={{ href: resolve('/java'), label: 'See every Java example' }}
	docs={{ href: resolve('/docs/ide/java'), label: docs.label }}
	embed={{
		title: frameworkConfigs[guide.run].label,
		description: guide.caption,
		query: `runtime=cheerpj&framework=${frameworkConfigs[guide.run].example}`,
		note: 'Starts the example in this page. Only one Java project can run at a time, so close any other BrowserCode tab that is running Java first.'
	}}
	moreHeading="More Java guides"
>
	{@render children()}

	<h2>Examples</h2>
	<div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
		{#each guide.examples as id (id)}
			<a
				href="{resolve('/java')}?example={frameworkConfigs[id].example}"
				data-sveltekit-reload
				class="glass-panel flex items-center gap-2 rounded-lg border border-bc-border px-[12px] py-[8px] text-[13px] text-bc-mist! no-underline transition hover:border-bc-tint/30"
			>
				<Icon icon={frameworkConfigs[id].icon} width="16" height="16" class="shrink-0" />
				<span>{frameworkConfigs[id].label}</span>
			</a>
		{/each}
	</div>

	<h2>Questions</h2>
	<h3>Which Java versions can I use?</h3>
	<p>
		Java 8, 11, 17, 21 and 25. Use the header to switch between them. Examples start on Java 25.
	</p>
	<h3>Do Swing and AWT work?</h3>
	<p>Yes. AWT and Swing windows are drawn in the Display, next to the editor.</p>
	<h3>Can I share my code?</h3>
	<p>
		Yes. <strong>Share</strong> encodes the project in a link, including the files, the Java version and
		the selected main class. Nothing is stored on a server.
	</p>

	<h2>Limits</h2>
	<div class="docs-note">
		<p>
			One Java project at a time. If you open a second Java tab, it offers to take over the session.
		</p>
		<p>
			Java projects have no shell and no package manager yet, so only the standard library is
			available. Dependency support is planned.
		</p>
		<p>
			Projects are stored in your browser. To keep one, download it as a zip from the Files pane, or
			use <strong>Share</strong> to save it as a link.
		</p>
	</div>
</GuidePage>
