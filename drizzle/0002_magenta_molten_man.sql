ALTER TABLE `letters` ADD `verification_token` varchar(64);--> statement-breakpoint
ALTER TABLE `letters` ADD CONSTRAINT `letters_verification_token_unique` UNIQUE(`verification_token`);