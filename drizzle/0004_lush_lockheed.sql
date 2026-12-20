ALTER TABLE `letters` DROP INDEX `letters_letter_number_unique`;--> statement-breakpoint
CREATE INDEX `idx_letters_number` ON `letters` (`letter_number`);