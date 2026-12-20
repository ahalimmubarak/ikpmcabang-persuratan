import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { eq } from 'drizzle-orm';
import { db } from './db/index.js';
import { letterFiles } from './db/schema.js';

export function getUploadDir(): string {
	return path.resolve(process.env.UPLOAD_DIR || '/app/data/uploads');
}

const ALLOWED_TYPES = {
	pdf: { mime: 'application/pdf', ext: '.pdf' },
	png: { mime: 'image/png', ext: '.png' },
	jpg: { mime: 'image/jpeg', ext: '.jpg' },
	webp: { mime: 'image/webp', ext: '.webp' }
} as const;

type AllowedKey = keyof typeof ALLOWED_TYPES;

// Validasi tipe file menggunakan magic bytes agar tidak bisa dipalsukan lewat ekstensi
export function detectFileTypeFromMagicBytes(buf: Buffer): AllowedKey | null {
	if (buf.length < 12) return null;

	// PDF: %PDF-
	if (buf[0] === 0x25 && buf[1] === 0x50 && buf[2] === 0x44 && buf[3] === 0x46) {
		return 'pdf';
	}
	// PNG: 89 50 4E 47 0D 0A 1A 0A
	if (
		buf[0] === 0x89 &&
		buf[1] === 0x50 &&
		buf[2] === 0x4e &&
		buf[3] === 0x47 &&
		buf[4] === 0x0d &&
		buf[5] === 0x0a &&
		buf[6] === 0x1a &&
		buf[7] === 0x0a
	) {
		return 'png';
	}
	// JPEG: FF D8 FF
	if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
		return 'jpg';
	}
	// WEBP: RIFF....WEBP
	if (
		buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
		buf.subarray(8, 12).toString('ascii') === 'WEBP'
	) {
		return 'webp';
	}

	return null;
}

export function resolveSafeUploadPath(storedName: string): string {
	const baseDir = getUploadDir();
	const safeName = path.basename(storedName);
	const resolved = path.resolve(baseDir, safeName);
	if (!resolved.startsWith(baseDir + path.sep) && resolved !== baseDir) {
		throw new Error('Path traversal terdeteksi.');
	}
	return resolved;
}

export async function saveUploadedFile(params: {
	file: File;
	category: 'scan' | 'logo' | 'signature' | 'stamp' | 'attachment';
	letterId?: number | null;
	allowedKinds?: AllowedKey[];
	maxBytes?: number;
	transformBuffer?: (buffer: Buffer, detectedKind: AllowedKey) => Promise<Buffer>;
}) {
	const maxBytes = params.maxBytes ?? 15 * 1024 * 1024; // default 15MB
	if (params.file.size <= 0) {
		throw new Error('Berkas kosong.');
	}
	if (params.file.size > maxBytes) {
		throw new Error(`Ukuran berkas melebihi batas maksimal (${Math.round(maxBytes / 1024 / 1024)} MB).`);
	}

	const arrayBuf = await params.file.arrayBuffer();
	let buffer: Buffer = Buffer.from(arrayBuf);
	const detected = detectFileTypeFromMagicBytes(buffer);
	if (!detected) {
		throw new Error('Format berkas tidak didukung. Gunakan PDF, PNG, JPG, atau WEBP.');
	}

	if (params.allowedKinds && !params.allowedKinds.includes(detected)) {
		throw new Error(`Format berkas harus berupa: ${params.allowedKinds.join(', ').toUpperCase()}.`);
	}

	if (params.transformBuffer) {
		buffer = await params.transformBuffer(buffer, detected);
	}

	const typeInfo = ALLOWED_TYPES[detected];
	const storedName = `${params.category}-${crypto.randomUUID()}${typeInfo.ext}`;
	const uploadDir = getUploadDir();
	await fs.mkdir(uploadDir, { recursive: true });

	const targetPath = resolveSafeUploadPath(storedName);
	await fs.writeFile(targetPath, buffer);

	const [inserted] = await db
		.insert(letterFiles)
		.values({
			letterId: params.letterId ?? null,
			category: params.category,
			originalName: params.file.name.slice(0, 250),
			storedName,
			mimeType: typeInfo.mime,
			sizeBytes: buffer.length
		})
		.$returningId();

	return {
		id: inserted.id,
		storedName,
		mimeType: typeInfo.mime,
		sizeBytes: buffer.length,
		originalName: params.file.name
	};
}

export async function getFileRecordAndBuffer(fileId: number) {
	const [record] = await db.select().from(letterFiles).where(eq(letterFiles.id, fileId)).limit(1);
	if (!record) return null;

	const filePath = resolveSafeUploadPath(record.storedName);
	try {
		const buffer = await fs.readFile(filePath);
		return { record, buffer };
	} catch {
		return null;
	}
}
