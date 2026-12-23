CREATE TABLE `attendance` (
	`id` text PRIMARY KEY NOT NULL,
	`student` text NOT NULL,
	`session` text NOT NULL,
	`entry` integer NOT NULL,
	`exit` integer,
	FOREIGN KEY (`student`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`session`) REFERENCES `sessions`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `one_per_session` ON `attendance` (`student`,`session`);--> statement-breakpoint
CREATE TABLE `challenges` (
	`actor` text PRIMARY KEY NOT NULL,
	`token` text NOT NULL,
	`student` text NOT NULL,
	`version` integer NOT NULL,
	`session` text NOT NULL,
	`action` text NOT NULL,
	`expires` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `loans` (
	`id` text PRIMARY KEY NOT NULL,
	`student` text NOT NULL,
	`title` text NOT NULL,
	`book` text NOT NULL,
	`issued` text NOT NULL,
	`due` text NOT NULL,
	`returned` text,
	FOREIGN KEY (`student`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `student_loans` ON `loans` (`student`);--> statement-breakpoint
CREATE TABLE `portraits` (
	`student` text PRIMARY KEY NOT NULL,
	`jpeg` text NOT NULL,
	`vector` text,
	`consent` integer NOT NULL,
	FOREIGN KEY (`student`) REFERENCES `students`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `roles` (
	`email` text PRIMARY KEY NOT NULL,
	`role` text NOT NULL,
	`scope` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `sessions` (
	`id` text PRIMARY KEY NOT NULL,
	`subject` text NOT NULL,
	`dept` text NOT NULL,
	`batch` text NOT NULL,
	`section` text NOT NULL,
	`room` text NOT NULL,
	`start` integer NOT NULL,
	`end` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `by_start` ON `sessions` (`start`);--> statement-breakpoint
CREATE UNIQUE INDEX `room_slot` ON `sessions` (`room`,`start`);--> statement-breakpoint
CREATE TABLE `students` (
	`id` text PRIMARY KEY NOT NULL,
	`name` text NOT NULL,
	`reg` text NOT NULL,
	`admission` text,
	`email` text,
	`dept` text NOT NULL,
	`course` text NOT NULL,
	`batch` text NOT NULL,
	`section` text NOT NULL,
	`state` text NOT NULL,
	`graduated` text,
	`details` text NOT NULL,
	`fees` integer NOT NULL,
	`paid` integer NOT NULL,
	`card` text,
	`version` integer NOT NULL,
	`updated` integer NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `students_reg_unique` ON `students` (`reg`);--> statement-breakpoint
CREATE UNIQUE INDEX `students_admission_unique` ON `students` (`admission`);--> statement-breakpoint
CREATE UNIQUE INDEX `students_email_unique` ON `students` (`email`);--> statement-breakpoint
CREATE UNIQUE INDEX `students_card_unique` ON `students` (`card`);--> statement-breakpoint
CREATE INDEX `by_cohort` ON `students` (`dept`,`batch`,`section`,`state`);--> statement-breakpoint
CREATE INDEX `by_name` ON `students` (`name`);