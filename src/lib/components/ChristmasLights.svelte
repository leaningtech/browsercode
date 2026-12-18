<script lang="ts">
	import homeWide from '$lib/assets/lights-home.svg';
	import homeNarrow from '$lib/assets/lights-home-mobile.svg';
	import cloneWide from '$lib/assets/lights-clone.svg';
	import cloneNarrow from '$lib/assets/lights-clone-mobile.svg';

	// Each spot has its own art, drawn to the length of the bar it hangs on.
	const ART = {
		home: { wide: homeWide, narrow: homeNarrow },
		clone: { wide: cloneWide, narrow: cloneNarrow }
	} as const;

	let {
		spot,
		class: className = ''
	}: {
		spot: keyof typeof ART;
		/** Width of the string relative to its parent, e.g. `w-[106%]`. */
		class?: string;
	} = $props();
</script>

<!-- Hangs centred on the top edge of its parent, which must be positioned. It sits over the bar
     rather than in the flow, so the layout doesn't move, and lets clicks through. -->
<picture
	class="pointer-events-none absolute top-0 left-1/2 z-10 -translate-x-1/2 -translate-y-1/2 {className}"
>
	<!-- 640px is Tailwind's `sm` breakpoint. -->
	<source media="(min-width: 640px)" srcset={ART[spot].wide} />
	<img src={ART[spot].narrow} alt="" class="w-full" />
</picture>
