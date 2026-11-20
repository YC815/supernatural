CREATE TABLE `divinations` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text,
	`question` text NOT NULL,
	`understanding` text,
	`seed` text NOT NULL,
	`ritual` text,
	`readings` text NOT NULL,
	`failures` text NOT NULL,
	`interpretations` text,
	`integration` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `divinations_profile` ON `divinations` (`profile_id`);--> statement-breakpoint
CREATE TABLE `followups` (
	`id` text PRIMARY KEY NOT NULL,
	`divination_id` text NOT NULL,
	`role` text NOT NULL,
	`content` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`divination_id`) REFERENCES `divinations`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `followups_divination` ON `followups` (`divination_id`);--> statement-breakpoint
CREATE TABLE `natal_readings` (
	`id` text PRIMARY KEY NOT NULL,
	`profile_id` text NOT NULL,
	`engine` text NOT NULL,
	`version` text NOT NULL,
	`reading` text NOT NULL,
	`interpretation` text,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `natal_profile_engine_version` ON `natal_readings` (`profile_id`,`engine`,`version`);--> statement-breakpoint
CREATE TABLE `profiles` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`raw_birth` text NOT NULL,
	`birth` text NOT NULL,
	`created_at` text DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')) NOT NULL,
	`updated_at` text NOT NULL
);
