ALTER TABLE `Recipe` ADD COLUMN `retiredAt` DATETIME(3) NULL;

CREATE INDEX `Recipe_ownerId_retiredAt_name_idx` ON `Recipe`(`ownerId`, `retiredAt`, `name`);
