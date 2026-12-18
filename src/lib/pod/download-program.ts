/**
 * Programs a pod runs that no disk image carries, fetched by the page rather than the pod: the
 * pod's network only reaches allowlisted hosts, and this way the download can report progress.
 */

/**
 * Downloads the program at `url`, printing its progress through `write`, and rejects unless it
 * matches `sha512`: the pin stands in for the review a disk image's contents get.
 *
 * NOTE: opt.browserpod.io only sends CORS headers to browsercode.io, *.browsercode.pages.dev and
 * localhost:5173, so a dev server on any other port fails the download with "Failed to fetch".
 */
export async function downloadProgram(
	url: string,
	sha512: string,
	write: (data: string) => void
): Promise<ArrayBuffer> {
	const binary = await download(url, (received, total) => {
		const progress = total ? `${formatMB(received)} / ${formatMB(total)}` : formatMB(received);
		write(`\r\x1b[K${progress}`);
	});
	write('\r\n');

	if ((await sha512Hex(binary)) !== sha512) {
		throw new Error(`${url} failed its checksum; the download may be corrupt.`);
	}
	return binary;
}

async function download(
	url: string,
	onProgress: (received: number, total: number | null) => void
): Promise<ArrayBuffer> {
	const response = await fetch(url);
	if (!response.ok || !response.body) {
		throw new Error(`Failed to download "${url}" (${response.status} ${response.statusText})`);
	}
	const total = Number(response.headers.get('content-length')) || null;
	const chunks: Uint8Array[] = [];
	let received = 0;
	const reader = response.body.getReader();
	for (let chunk = await reader.read(); !chunk.done; chunk = await reader.read()) {
		chunks.push(chunk.value);
		received += chunk.value.byteLength;
		onProgress(received, total);
	}

	const binary = new Uint8Array(received);
	let offset = 0;
	for (const chunk of chunks) {
		binary.set(chunk, offset);
		offset += chunk.byteLength;
	}
	return binary.buffer;
}

async function sha512Hex(data: ArrayBuffer): Promise<string> {
	const digest = new Uint8Array(await crypto.subtle.digest('SHA-512', data));
	return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function formatMB(bytes: number): string {
	return `${(bytes / 1_000_000).toFixed(1)} MB`;
}
