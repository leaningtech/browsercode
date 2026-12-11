export const stepperState = $state({ open: false, step: 1 });

// The single entry point for opening the tour — always resets to slide 1 first. A plain
// `stepperState.open = true` from outside Stepper.svelte can't reliably trigger a reset from
// inside it: Stepper.svelte's `currentStep` was a local reactive statement watching
// `stepperState.open`, but legacy `$:` blocks in a non-runes component only re-run off their
// component's own `let` dependencies, not off external $state proxy reads — so it missed
// external opens (e.g. from the sidebar's Help menu) after a prior run had advanced past slide 1.
export function openTour() {
	stepperState.step = 1;
	stepperState.open = true;
}

// Steps 3-5 point at sidebar buttons, so the sidebar card rises above the tour's backdrop for
// those (the same way +layout.svelte raises the GitHub ribbon for step 6). Raising the card itself,
// rather than cutting a hole in the backdrop, keeps just the card sharp: its margins and the page
// behind its rounded corners stay dimmed.
export function sidebarAboveTour(): boolean {
	return stepperState.open && stepperState.step >= 3 && stepperState.step <= 5;
}

// While someone is using the sidebar during steps 3-5, its own hover tooltips and menus open
// right where the tour's pointer labels sit, so the labels step aside until it is left alone.
// Set by Sidebar.svelte, read by Stepper.svelte.
export const tourPointer = $state({ yielded: false });
