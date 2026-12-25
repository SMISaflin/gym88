-- AlterTable
ALTER TABLE `member_profiles` ADD COLUMN `address` TEXT NULL,
    MODIFY `gender` ENUM('MALE', 'FEMALE') NULL DEFAULT 'MALE';

-- AlterTable
ALTER TABLE `users` ADD COLUMN `image` VARCHAR(191) NULL;
