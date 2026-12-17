-- AlterTable
ALTER TABLE `recipe` ADD COLUMN `cookedGrams` DECIMAL(12, 4) NULL,
    ADD COLUMN `prepMinutes` INTEGER NULL;
