CREATE TABLE `activity_logs` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`user_id` int,
	`action` varchar(64) NOT NULL,
	`entity_type` varchar(64) NOT NULL,
	`entity_id` varchar(64) NOT NULL DEFAULT '',
	`summary` text NOT NULL,
	`ip_address` varchar(64) NOT NULL DEFAULT '',
	`created_at` datetime NOT NULL,
	CONSTRAINT `activity_logs_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `events` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`letter_id` int,
	`title` varchar(250) NOT NULL,
	`event_date` date NOT NULL,
	`start_time` varchar(20) NOT NULL DEFAULT '',
	`end_time` varchar(20) NOT NULL DEFAULT '',
	`location` varchar(250) NOT NULL DEFAULT '',
	`notes` text NOT NULL DEFAULT (''),
	`created_at` datetime NOT NULL,
	CONSTRAINT `events_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `incoming_letter_tracking` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`letter_id` int NOT NULL,
	`agenda_number` varchar(64) NOT NULL,
	`reported_at` datetime,
	`chairman_notes` text NOT NULL DEFAULT (''),
	`updated_at` datetime NOT NULL,
	CONSTRAINT `incoming_letter_tracking_id` PRIMARY KEY(`id`),
	CONSTRAINT `incoming_letter_tracking_letter_id_unique` UNIQUE(`letter_id`),
	CONSTRAINT `incoming_letter_tracking_agenda_number_unique` UNIQUE(`agenda_number`)
);
--> statement-breakpoint
CREATE TABLE `letter_files` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`letter_id` int,
	`category` varchar(32) NOT NULL,
	`original_name` varchar(255) NOT NULL,
	`stored_name` varchar(255) NOT NULL,
	`mime_type` varchar(100) NOT NULL,
	`size_bytes` int NOT NULL,
	`created_at` datetime NOT NULL,
	CONSTRAINT `letter_files_id` PRIMARY KEY(`id`),
	CONSTRAINT `letter_files_stored_name_unique` UNIQUE(`stored_name`)
);
--> statement-breakpoint
CREATE TABLE `letter_types` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`code` varchar(10) NOT NULL,
	`name` varchar(120) NOT NULL,
	`default_paper_size` varchar(10) NOT NULL DEFAULT 'A4',
	`use_combined_number` boolean NOT NULL DEFAULT true,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL,
	CONSTRAINT `letter_types_id` PRIMARY KEY(`id`),
	CONSTRAINT `letter_types_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `letters` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`direction` varchar(16) NOT NULL,
	`letter_type_id` int,
	`section_id` int,
	`letter_number` varchar(120),
	`sequence_number` int,
	`year` int NOT NULL,
	`date_masehi` date NOT NULL,
	`date_hijri` varchar(80) NOT NULL DEFAULT '',
	`hijri_offset` int NOT NULL DEFAULT 0,
	`subject` varchar(300) NOT NULL,
	`attachment` varchar(150) NOT NULL DEFAULT '-',
	`party` varchar(250) NOT NULL,
	`content_json` json,
	`paper_size` varchar(10) NOT NULL DEFAULT 'A4',
	`status` varchar(32) NOT NULL DEFAULT 'draft',
	`tags` varchar(255) NOT NULL DEFAULT '',
	`is_manual_number` boolean NOT NULL DEFAULT false,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `letters_id` PRIMARY KEY(`id`),
	CONSTRAINT `letters_letter_number_unique` UNIQUE(`letter_number`)
);
--> statement-breakpoint
CREATE TABLE `number_counters` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`year` int NOT NULL,
	`scope_key` varchar(32) NOT NULL,
	`last_number` int NOT NULL DEFAULT 0,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `number_counters_id` PRIMARY KEY(`id`),
	CONSTRAINT `uq_year_scope` UNIQUE(`year`,`scope_key`)
);
--> statement-breakpoint
CREATE TABLE `organization_settings` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`institution_name` varchar(200) NOT NULL,
	`sub_institution_name` varchar(200) NOT NULL DEFAULT '',
	`institution_code` varchar(50) NOT NULL,
	`address` text NOT NULL,
	`email` varchar(150) NOT NULL DEFAULT '',
	`website` varchar(150) NOT NULL DEFAULT '',
	`phone` varchar(50) NOT NULL DEFAULT '',
	`logo_file_id` int,
	`stamp_file_id` int,
	`kop_variant` varchar(10) NOT NULL DEFAULT 'color',
	`numbering_mode` varchar(20) NOT NULL DEFAULT 'combined',
	`hijri_offset` int NOT NULL DEFAULT 0,
	`last_backup_at` datetime,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `organization_settings_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `sections` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`code` varchar(10) NOT NULL,
	`name` varchar(120) NOT NULL,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL,
	CONSTRAINT `sections_id` PRIMARY KEY(`id`),
	CONSTRAINT `sections_code_unique` UNIQUE(`code`)
);
--> statement-breakpoint
CREATE TABLE `signers` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`name` varchar(150) NOT NULL,
	`title` varchar(150) NOT NULL DEFAULT '',
	`position_label` varchar(150) NOT NULL,
	`signature_file_id` int,
	`is_active` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `signers_id` PRIMARY KEY(`id`)
);
--> statement-breakpoint
CREATE TABLE `users` (
	`id` serial AUTO_INCREMENT NOT NULL,
	`username` varchar(64) NOT NULL,
	`password_hash` varchar(255) NOT NULL,
	`must_change_password` boolean NOT NULL DEFAULT true,
	`created_at` datetime NOT NULL,
	`updated_at` datetime NOT NULL,
	CONSTRAINT `users_id` PRIMARY KEY(`id`),
	CONSTRAINT `users_username_unique` UNIQUE(`username`)
);
--> statement-breakpoint
CREATE INDEX `idx_logs_created` ON `activity_logs` (`created_at`);--> statement-breakpoint
CREATE INDEX `idx_logs_action` ON `activity_logs` (`action`);--> statement-breakpoint
CREATE INDEX `idx_events_date` ON `events` (`event_date`);--> statement-breakpoint
CREATE INDEX `idx_files_letter` ON `letter_files` (`letter_id`);--> statement-breakpoint
CREATE INDEX `idx_letters_direction` ON `letters` (`direction`);--> statement-breakpoint
CREATE INDEX `idx_letters_date` ON `letters` (`date_masehi`);--> statement-breakpoint
CREATE INDEX `idx_letters_type` ON `letters` (`letter_type_id`);--> statement-breakpoint
CREATE INDEX `idx_letters_status` ON `letters` (`status`);--> statement-breakpoint
CREATE INDEX `idx_letters_subject` ON `letters` (`subject`);--> statement-breakpoint
CREATE INDEX `idx_letters_party` ON `letters` (`party`);