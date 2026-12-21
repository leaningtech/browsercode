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
};

/** One bar at a time: the first match not yet dismissed. */
export const announcements: Announcement[] = [
	{
		id: 'browserpod-4.0',
		lead: 'Read the BrowserPod 4.0 release announcement!',
		text: '',
		href: 'https://browserpod.io/blog/browserpod-40/?utm_source=browsercode&utm_medium=referral&utm_content=announcement'
	}
];
