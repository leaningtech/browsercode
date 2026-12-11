/**
 * Lets a page on this site ask an embed it hosts for the project's Share link, so "Open in the
 * IDE" can carry the embed's edits over. Only same-origin frames and hosts take part: the link
 * holds the project's code.
 */
import { shareLink, MAX_LINK_LENGTH } from '$lib/ide/share';
import type { IdeSession } from '$lib/ide/session.svelte';

const REQUEST = 'browsercode:share-link-request';
const REPLY = 'browsercode:share-link';

type Request = { type: typeof REQUEST; id: string };
type Reply = { type: typeof REPLY; id: string; url: string | null };

/** In the embed: answers requests from the host page. Returns the cleanup. */
export function answerShareRequests(session: IdeSession): () => void {
	async function onMessage(event: MessageEvent): Promise<void> {
		const data = event.data as Partial<Request> | null;
		if (event.origin !== location.origin || data?.type !== REQUEST || !event.source) return;
		let url: string | null = null;
		try {
			const link = await shareLink(session);
			if (link && link.url.length <= MAX_LINK_LENGTH) url = link.url;
		} catch (error) {
			console.error('Failed to build a share link for the host page:', error);
		}
		const reply: Reply = { type: REPLY, id: data.id ?? '', url };
		(event.source as Window).postMessage(reply, location.origin);
	}
	window.addEventListener('message', onMessage);
	return () => window.removeEventListener('message', onMessage);
}

/**
 * On the host page: the embed's Share link, or null when it has none, is still booting, or
 * doesn't answer within `timeoutMs`.
 */
export function requestShareLink(
	frame: HTMLIFrameElement,
	timeoutMs = 2000
): Promise<string | null> {
	const target = frame.contentWindow;
	if (!target) return Promise.resolve(null);
	const id = crypto.randomUUID();
	return new Promise((resolve) => {
		const timer = setTimeout(() => finish(null), timeoutMs);
		function finish(url: string | null): void {
			clearTimeout(timer);
			window.removeEventListener('message', onMessage);
			resolve(url);
		}
		function onMessage(event: MessageEvent): void {
			const data = event.data as Partial<Reply> | null;
			if (event.origin !== location.origin || event.source !== target) return;
			if (data?.type === REPLY && data.id === id) finish(data.url ?? null);
		}
		window.addEventListener('message', onMessage);
		const request: Request = { type: REQUEST, id };
		target.postMessage(request, location.origin);
	});
}
