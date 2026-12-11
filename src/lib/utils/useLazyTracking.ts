type PlausibleProps = Record<string, string | number | boolean>;

type Plausible = ((eventName: string, options?: { props?: PlausibleProps }) => void) & {
	q?: unknown[][];
};

declare global {
	interface Window {
		plausible?: Plausible;
	}
}

export function trackEvent(eventName: string, props: PlausibleProps = {}) {
	if (typeof window === 'undefined') return;
	// Plausible's own queue stub. The deferred script can load after the app hydrates, so an event
	// sent on mount would otherwise be dropped. When the script does load, it replays whatever it
	// finds in `plausible.q`.
	if (!window.plausible) {
		const queue: unknown[][] = [];
		window.plausible = Object.assign((...args: unknown[]) => void queue.push(args), { q: queue });
	}
	window.plausible(eventName, { props });
}
