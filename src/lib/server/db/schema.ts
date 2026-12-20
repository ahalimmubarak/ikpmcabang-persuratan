import {
	mysqlTable,
	serial,
	varchar,
	text,
	boolean,
	int,
	datetime,
	date,
	json,
	index,
	uniqueIndex
} from 'drizzle-orm/mysql-core';

// Tabel pengguna (satu akun sekretaris)
export const users = mysqlTable('users', {
	id: serial('id').primaryKey(),
	username: varchar('username', { length: 64 }).notNull().unique(),
	passwordHash: varchar('password_hash', { length: 255 }).notNull(),
	mustChangePassword: boolean('must_change_password').notNull().default(true),
	createdAt: datetime('created_at').notNull().$defaultFn(() => new Date()),
	updatedAt: datetime('updated_at').notNull().$defaultFn(() => new Date())
});

// Pengaturan organisasi & format persuratan
export const organizationSettings = mysqlTable('organization_settings', {
	id: serial('id').primaryKey(),
	institutionName: varchar('institution_name', { length: 200 }).notNull(),
	subInstitutionName: varchar('sub_institution_name', { length: 200 }).notNull().default(''),
	institutionCode: varchar('institution_code', { length: 50 }).notNull(),
	address: text('address').notNull(),
	email: varchar('email', { length: 150 }).notNull().default(''),
	website: varchar('website', { length: 150 }).notNull().default(''),
	phone: varchar('phone', { length: 50 }).notNull().default(''),
	logoFileId: int('logo_file_id'),
	appLogoFileId: int('app_logo_file_id'),
	stampFileId: int('stamp_file_id'),
	kopVariant: varchar('kop_variant', { length: 10 }).notNull().default('color'), // 'color' | 'bw'
	numberingMode: varchar('numbering_mode', { length: 20 }).notNull().default('combined'), // 'combined' | 'per_type'
	hijriOffset: int('hijri_offset').notNull().default(0), // -1 | 0 | 1
	bodyFontSizePt: varchar('body_font_size_pt', { length: 8 }).notNull().default('12'), // '11' | '11.5' | '12'
	lastBackupAt: datetime('last_backup_at'),
	updatedAt: datetime('updated_at').notNull().$defaultFn(() => new Date())
});

// Kode Bagian (huruf kapital: A=Pimpinan/Ketua, B=Sekretariat, C=Bendahara)
export const sections = mysqlTable('sections', {
	id: serial('id').primaryKey(),
	code: varchar('code', { length: 10 }).notNull().unique(),
	name: varchar('name', { length: 120 }).notNull(),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: datetime('created_at').notNull().$defaultFn(() => new Date())
});

// Jenis Surat (huruf kecil: a..z)
export const letterTypes = mysqlTable('letter_types', {
	id: serial('id').primaryKey(),
	code: varchar('code', { length: 10 }).notNull().unique(),
	name: varchar('name', { length: 120 }).notNull(),
	defaultPaperSize: varchar('default_paper_size', { length: 10 }).notNull().default('A4'), // 'A4' | 'F4'
	useCombinedNumber: boolean('use_combined_number').notNull().default(true),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: datetime('created_at').notNull().$defaultFn(() => new Date())
});

// Data Penandatangan & Scan TTD
export const signers = mysqlTable('signers', {
	id: serial('id').primaryKey(),
	name: varchar('name', { length: 150 }).notNull(),
	title: varchar('title', { length: 150 }).notNull().default(''),
	positionLabel: varchar('position_label', { length: 150 }).notNull(),
	signatureFileId: int('signature_file_id'),
	isActive: boolean('is_active').notNull().default(true),
	createdAt: datetime('created_at').notNull().$defaultFn(() => new Date()),
	updatedAt: datetime('updated_at').notNull().$defaultFn(() => new Date())
});

// Penghitung nomor urut atomik per tahun & cakupan
export const numberCounters = mysqlTable(
	'number_counters',
	{
		id: serial('id').primaryKey(),
		year: int('year').notNull(),
		scopeKey: varchar('scope_key', { length: 32 }).notNull(), // 'ALL' atau kode jenis surat
		lastNumber: int('last_number').notNull().default(0),
		updatedAt: datetime('updated_at').notNull().$defaultFn(() => new Date())
	},
	(table) => [uniqueIndex('uq_year_scope').on(table.year, table.scopeKey)]
);

// Tabel utama surat (masuk & keluar)
export const letters = mysqlTable(
	'letters',
	{
		id: serial('id').primaryKey(),
		direction: varchar('direction', { length: 16 }).notNull(), // 'incoming' | 'outgoing'
		letterTypeId: int('letter_type_id'),
		sectionId: int('section_id'),
		letterNumber: varchar('letter_number', { length: 120 }),
		sequenceNumber: int('sequence_number'),
		year: int('year').notNull(),
		dateMasehi: date('date_masehi', { mode: 'string' }).notNull(),
		dateHijri: varchar('date_hijri', { length: 80 }).notNull().default(''),
		hijriOffset: int('hijri_offset').notNull().default(0),
		subject: varchar('subject', { length: 300 }).notNull(),
		attachment: varchar('attachment', { length: 150 }).notNull().default('-'),
		party: varchar('party', { length: 250 }).notNull(), // Pengirim (masuk) / Tujuan (keluar)
		contentJson: json('content_json'),
		paperSize: varchar('paper_size', { length: 10 }).notNull().default('A4'), // 'A4' | 'F4'
		status: varchar('status', { length: 32 }).notNull().default('draft'),
		tags: varchar('tags', { length: 255 }).notNull().default(''),
		isManualNumber: boolean('is_manual_number').notNull().default(false),
		verificationToken: varchar('verification_token', { length: 64 }).unique(),
		createdAt: datetime('created_at').notNull().$defaultFn(() => new Date()),
		updatedAt: datetime('updated_at').notNull().$defaultFn(() => new Date())
	},
	(table) => [
		index('idx_letters_direction').on(table.direction),
		index('idx_letters_date').on(table.dateMasehi),
		index('idx_letters_type').on(table.letterTypeId),
		index('idx_letters_status').on(table.status),
		index('idx_letters_subject').on(table.subject),
		index('idx_letters_party').on(table.party),
		index('idx_letters_number').on(table.letterNumber)
	]
);

// Pelacakan khusus Surat Masuk & pelaporan ke Ketua
export const incomingLetterTracking = mysqlTable('incoming_letter_tracking', {
	id: serial('id').primaryKey(),
	letterId: int('letter_id').notNull().unique(),
	agendaNumber: varchar('agenda_number', { length: 64 }).notNull().unique(),
	reportedAt: datetime('reported_at'),
	chairmanNotes: text('chairman_notes').notNull().default(''),
	updatedAt: datetime('updated_at').notNull().$defaultFn(() => new Date())
});

// Metadata berkas upload (scan surat, logo, TTD, stempel)
export const letterFiles = mysqlTable(
	'letter_files',
	{
		id: serial('id').primaryKey(),
		letterId: int('letter_id'),
		category: varchar('category', { length: 32 }).notNull(), // 'scan' | 'logo' | 'signature' | 'stamp' | 'attachment'
		originalName: varchar('original_name', { length: 255 }).notNull(),
		storedName: varchar('stored_name', { length: 255 }).notNull().unique(),
		mimeType: varchar('mime_type', { length: 100 }).notNull(),
		sizeBytes: int('size_bytes').notNull(),
		createdAt: datetime('created_at').notNull().$defaultFn(() => new Date())
	},
	(table) => [index('idx_files_letter').on(table.letterId)]
);

// Agenda kegiatan (dari surat undangan atau agenda manual)
export const events = mysqlTable(
	'events',
	{
		id: serial('id').primaryKey(),
		letterId: int('letter_id'),
		title: varchar('title', { length: 250 }).notNull(),
		eventDate: date('event_date', { mode: 'string' }).notNull(),
		startTime: varchar('start_time', { length: 20 }).notNull().default(''),
		endTime: varchar('end_time', { length: 20 }).notNull().default(''),
		location: varchar('location', { length: 250 }).notNull().default(''),
		notes: text('notes').notNull().default(''),
		createdAt: datetime('created_at').notNull().$defaultFn(() => new Date())
	},
	(table) => [index('idx_events_date').on(table.eventDate)]
);

// Log aktivitas (append-only, tidak bisa diubah/dihapus dari UI)
export const activityLogs = mysqlTable(
	'activity_logs',
	{
		id: serial('id').primaryKey(),
		userId: int('user_id'),
		action: varchar('action', { length: 64 }).notNull(),
		entityType: varchar('entity_type', { length: 64 }).notNull(),
		entityId: varchar('entity_id', { length: 64 }).notNull().default(''),
		summary: text('summary').notNull(),
		ipAddress: varchar('ip_address', { length: 64 }).notNull().default(''),
		createdAt: datetime('created_at').notNull().$defaultFn(() => new Date())
	},
	(table) => [index('idx_logs_created').on(table.createdAt), index('idx_logs_action').on(table.action)]
);
