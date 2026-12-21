// Server-rendered pages (the /java/* landing pages) are built without localStorage: a dismissed bar
// renders there, then drops on hydration.
import { browser } from '$app/environment';
import { SvelteSet } from 'svelte/reactivity';
import { announcements, type Announcement } from '$lib/config/announcements';

const STORAGE_KEY = 'bc-announcements-dismissed';
const OLD_STORAGE_KEY = 'bc-announcement-dismissed';

/** Runs at import time, so it must not throw; blocked storage reads as none dismissed. */
function readDismissed(): string[] {
	if (!browser) return [];
	try {
		localStorage.removeItem(OLD_STORAGE_KEY);
		const stored: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]');
		return Array.isArray(stored) ? stored.filter((x) => typeof x === 'string') : [];
	} catch (error) {
		console.warn('Could not read the dismissed announcements:', error);
		return [];
	}
}

const dismissed = new SvelteSet<string>(readDismissed());

export function currentAnnouncement(routeId: string | null): Announcement | undefined {
	const id = routeId ?? '';
	const covers = (route: string): boolean => id === route || id.startsWith(`${route}/`);
	return announcements.find(
		(a) =>
			(!a.routes || a.routes.some(covers)) && !a.excludeRoutes?.some(covers) && !dismissed.has(a.id)
	);
}

export function dismissAnnouncement(id: string): void {
	dismissed.add(id);
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify([...dismissed]));
	} catch (error) {
		console.warn('Could not persist the dismissed announcement:', error);
	}
}
