CREATE TABLE IF NOT EXISTS `training_sessions` (
	`session` integer PRIMARY KEY NOT NULL,
	`activity_id` integer,
	`done_at` integer NOT NULL
);
