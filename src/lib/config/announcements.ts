export type Announcement = {
	/** Saved when dismissed: an old id stays hidden for whoever dismissed it, so use a new one. */
	id: string;
	/** Comes first, so it survives truncation on phones. */
	lead: string;
	/** Omit for "New". */
	badge?: string;
	text: string;
	href: string;
	/** Route ids, each also covering the routes under it, e.g. '/java' or '/ide/[framework]'.
	 *  Omit for every page. */
	routes?: string[];
	excludeRoutes?: string[];
};

/** One bar at a time: the first match not yet dismissed. */
export const announcements: Announcement[] = [
	{
		id: 'cheerpj-5.1',
		lead: 'CheerpJ 5.1 is out:',
		badge: 'Release',
		text: 'RuneLite and modern Minecraft in the browser, with Java 25 and WasmGC',
		href: 'https://labs.leaningtech.com/blog/cheerpj-5.1?utm_source=browsercode&utm_medium=referral&utm_content=announcement',
		routes: ['/java']
	},
	{
		id: 'browserpod-5.0',
		lead: 'BrowserPod 5.0 is out:',
		badge: 'Release',
		text: 'run Go applications in the browser, with real threads',
		href: 'https://browserpod.io/blog/browserpod-50/?utm_source=browsercode&utm_medium=referral&utm_content=announcement',
		excludeRoutes: ['/java']
	}
];
