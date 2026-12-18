/**
 * Programs a pod runs that no disk image carries, fetched by the page rather than the pod: the
 * pod's network only reaches allowlisted hosts, and this way the download can report progress.
 */

/**
 * Downloads the program at `url`, printing its progress through `write`, and rejects unless it
 * matches `sha512`: the pin stands in for the review a disk image's contents get.
 *
 * `options.compression` names the format of a compressed file at `url`. The page decompresses the
 * file. `sha512` is then the digest of the decompressed program.
 *
 * NOTE: opt.browserpod.io only sends CORS headers to browsercode.io, *.browsercode.pages.dev and
 * localhost:5173, so a dev server on any other port fails the download with "Failed to fetch".
 */
export async function downloadProgram(
	url: string,
	sha512: string,
	write: (data: string) => void,
	options: { compression?: CompressionFormat } = {}
): Promise<ArrayBuffer> {
	const binary = await download(url, options.compression, (received, total) => {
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
	compression: CompressionFormat | undefined,
	onProgress: (received: number, total: number | null) => void
): Promise<ArrayBuffer> {
	const response = await fetch(url);
	if (!response.ok || !response.body) {
		throw new Error(`Failed to download "${url}" (${response.status} ${response.statusText})`);
	}
	const total = Number(response.headers.get('content-length')) || null;
	let received = 0;
	const counted = response.body.pipeThrough(
		new TransformStream<Uint8Array<ArrayBuffer>, BufferSource>({
			transform(chunk, controller) {
				received += chunk.byteLength;
				onProgress(received, total);
				controller.enqueue(chunk);
			}
		})
	);
	const body = compression ? counted.pipeThrough(new DecompressionStream(compression)) : counted;
	return new Response(body).arrayBuffer();
}

async function sha512Hex(data: ArrayBuffer): Promise<string> {
	const digest = new Uint8Array(await crypto.subtle.digest('SHA-512', data));
	return Array.from(digest, (byte) => byte.toString(16).padStart(2, '0')).join('');
}

function formatMB(bytes: number): string {
	return `${(bytes / 1_000_000).toFixed(1)} MB`;
}
