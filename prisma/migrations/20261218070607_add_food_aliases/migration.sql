-- CreateTable
CREATE TABLE `FoodAlias` (
    `id` VARCHAR(191) NOT NULL,
    `foodId` VARCHAR(191) NOT NULL,
    `value` VARCHAR(180) NOT NULL,
    `normalized` VARCHAR(180) NOT NULL,
    `language` VARCHAR(24) NULL,
    `createdAt` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updatedAt` DATETIME(3) NOT NULL,

    INDEX `FoodAlias_normalized_idx`(`normalized`),
    UNIQUE INDEX `FoodAlias_foodId_normalized_key`(`foodId`, `normalized`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- AddForeignKey
ALTER TABLE `FoodAlias` ADD CONSTRAINT `FoodAlias_foodId_fkey` FOREIGN KEY (`foodId`) REFERENCES `FoodItem`(`id`) ON DELETE CASCADE ON UPDATE CASCADE;
