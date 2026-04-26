/**
 * Image-upload safety wrapper.
 *
 * Recon images are stored client-side as base64 data URLs and embedded in
 * the recon report payload — there is no server-side multipart endpoint.
 * Even so, we apply the controls a server upload handler would: a hard
 * size cap, magic-byte sniff against the declared MIME, and a randomized
 * client-side identifier so any caller-controlled filename is dropped.
 *
 * This keeps a malicious or mislabelled blob (a renamed `.exe`, a polyglot
 * SVG, an oversized GeoJSON pasted into a file picker) from ever reaching
 * the server.
 */

const MAX_BYTES = 5 * 1024 * 1024; // 5 MiB

const SIGNATURES: ReadonlyArray<{
	mime: string;
	bytes: ReadonlyArray<number | null>; // null = wildcard
}> = [
	// JPEG: FF D8 FF
	{ mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
	// PNG: 89 50 4E 47 0D 0A 1A 0A
	{ mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
	// WebP: 52 49 46 46 ?? ?? ?? ?? 57 45 42 50  (RIFF....WEBP)
	{
		mime: 'image/webp',
		bytes: [0x52, 0x49, 0x46, 0x46, null, null, null, null, 0x57, 0x45, 0x42, 0x50],
	},
];

export class ImageGuardError extends Error {
	code: 'TOO_LARGE' | 'BAD_TYPE' | 'READ_FAILED';
	constructor(code: ImageGuardError['code'], message: string) {
		super(message);
		this.code = code;
	}
}

function matches(view: Uint8Array, sig: ReadonlyArray<number | null>): boolean {
	if (view.length < sig.length) return false;
	for (let i = 0; i < sig.length; i++) {
		const expected = sig[i];
		if (expected === null) continue;
		if (view[i] !== expected) return false;
	}
	return true;
}

function detectMime(view: Uint8Array): string | null {
	for (const s of SIGNATURES) {
		if (matches(view, s.bytes)) return s.mime;
	}
	return null;
}

export interface SafeImage {
	dataUrl: string;
	mime: 'image/jpeg' | 'image/png' | 'image/webp';
	clientId: string;
	bytes: number;
}

/**
 * Validate + read an image file. Resolves with a base64 data URL using the
 * sniffed MIME (NOT the browser-declared one — the file's actual content
 * decides). Rejects with ImageGuardError on size or type violations.
 */
export async function readSafeImage(file: File): Promise<SafeImage> {
	if (file.size > MAX_BYTES) {
		throw new ImageGuardError(
			'TOO_LARGE',
			`Image too large: ${file.size} bytes (max ${MAX_BYTES})`,
		);
	}

	const headerBuf = await file.slice(0, 32).arrayBuffer();
	const header = new Uint8Array(headerBuf);
	const sniffed = detectMime(header);
	if (!sniffed) {
		throw new ImageGuardError(
			'BAD_TYPE',
			'Unsupported image type. Allowed: JPEG, PNG, WebP.',
		);
	}

	const fullBuf = await file.arrayBuffer();
	const bytes = new Uint8Array(fullBuf);

	// Re-encode as base64 with the SNIFFED mime, ignoring file.type. A
	// file labelled image/png that contains an EXE never reaches this
	// branch (sniffed === null above).
	let binary = '';
	for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
	const base64 = btoa(binary);
	const dataUrl = `data:${sniffed};base64,${base64}`;

	const clientId =
		typeof crypto !== 'undefined' && 'randomUUID' in crypto
			? crypto.randomUUID()
			: Math.random().toString(36).slice(2);

	return {
		dataUrl,
		mime: sniffed as SafeImage['mime'],
		clientId,
		bytes: bytes.length,
	};
}

export const IMAGE_GUARD_MAX_BYTES = MAX_BYTES;
