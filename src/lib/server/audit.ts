import { db } from './db/index.js';
import { activityLogs } from './db/schema.js';

export interface AuditInput {
	userId?: number | null;
	action: string;
	entityType: string;
	entityId?: string | number | null;
	summary: string;
	ipAddress?: string;
}

// Catat aktivitas ke database (append-only, tidak bisa diubah/dihapus dari UI)
export async function logActivity(input: AuditInput): Promise<void> {
	try {
		await db.insert(activityLogs).values({
			userId: input.userId ?? null,
			action: input.action,
			entityType: input.entityType,
			entityId: input.entityId !== undefined && input.entityId !== null ? String(input.entityId) : '',
			summary: input.summary,
			ipAddress: input.ipAddress ?? ''
		});
	} catch (err) {
		console.error('[Audit] Gagal mencatat log aktivitas:', err);
	}
}
