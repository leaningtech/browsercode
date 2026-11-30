/**
 * How a workspace file opens in a tab: workspace files have no URL an `<img>` can reach, so an
 * image's bytes are read once and republished as an object URL, owned by the tab that holds it.
 */
import type { WorkspaceFs } from './workspace-fs';

/** The blob decodes to a bitmap several times its size, in a tab that also hosts the runtime. */
export const MAX_IMAGE_BYTES = 10_485_760;

/** `url` stays valid until {@link releaseImage}; null past {@link MAX_IMAGE_BYTES}. */
export type ImagePayload = { url: string | null; bytes: number };

/** Extensions a browser renders in an `<img>`. SVG is absent so it stays editable as text; */
const IMAGE_MIME: Record<string, string> = {
	png: 'image/png',
	apng: 'image/apng',
	jpg: 'image/jpeg',
	jpeg: 'image/jpeg',
	jpe: 'image/jpeg',
	jif: 'image/jpeg',
	jfif: 'image/jpeg',
	gif: 'image/gif',
	webp: 'image/webp',
	avif: 'image/avif',
	bmp: 'image/bmp',
	ico: 'image/x-icon'
};

const extensionOf = (path: string): string => path.slice(path.lastIndexOf('.') + 1).toLowerCase();

/** True when `path` opens as an image tab rather than in the text editor. */
export function isImagePath(path: string): boolean {
	return extensionOf(path) in IMAGE_MIME;
}

/** True when `path` is a Markdown file, which a tab can show rendered. */
export function isMarkdownPath(path: string): boolean {
	return ['md', 'markdown', 'mdown', 'mkd'].includes(extensionOf(path));
}

/**
 * Reads an image a rendered Markdown file references. Unlike {@link loadImage} this takes SVG
 * too: inside an `<img>` its scripts never run. Null for anything that is not an image.
 */
export async function loadEmbeddedImage(
	fs: WorkspaceFs,
	absPath: string
): Promise<ImagePayload | null> {
	if (extensionOf(absPath) === 'svg') {
		const size = await fs.fileSize(absPath);
		if (size > MAX_IMAGE_BYTES) return null;
		// Not a blob: one opened in its own tab runs the SVG's scripts as this site, which holds
		// the Codex API key. A data: URL gets an opaque origin instead.
		const svg = new TextDecoder().decode(await fs.readBinaryFile(absPath));
		return { url: `data:image/svg+xml,${encodeURIComponent(svg)}`, bytes: size };
	}
	if (!isImagePath(absPath)) return null;
	const image = await loadImage(fs, absPath);
	return image.url ? image : null;
}

/** True when the UTF-8 decode lost bytes, so writing the tab back would destroy the file. */
export function isBinaryContent(content: string): boolean {
	return content.includes('\u0000') || content.includes('\uFFFD');
}

/** Reads an image out of the workspace and publishes it as an object URL. */
export async function loadImage(fs: WorkspaceFs, absPath: string): Promise<ImagePayload> {
	const size = await fs.fileSize(absPath);
	if (size > MAX_IMAGE_BYTES) return { url: null, bytes: size };
	const bytes = await fs.readBinaryFile(absPath);
	const blob = new Blob([bytes], { type: IMAGE_MIME[extensionOf(absPath)] });
	return { url: URL.createObjectURL(blob), bytes: bytes.byteLength };
}

/** Releases the object URL; a leaked one pins the whole image in memory. */
export function releaseImage(image: ImagePayload | undefined): void {
	if (image?.url) URL.revokeObjectURL(image.url);
}

const BYTE_UNITS = ['B', 'KB', 'MB'];

/** Byte count for the viewer's status line, e.g. `24.1 KB`. */
export function formatBytes(bytes: number): string {
	let value = bytes;
	let unit = 0;
	while (value >= 1024 && unit < BYTE_UNITS.length - 1) {
		value /= 1024;
		unit++;
	}
	return `${unit === 0 ? value : value.toFixed(1)} ${BYTE_UNITS[unit]}`;
}
