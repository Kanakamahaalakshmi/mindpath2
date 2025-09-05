/*
  Warnings:

  - Added the required column `student_id` to the `CounselingAssessment` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE `counselingassessment` ADD COLUMN `student_id` VARCHAR(191) NOT NULL;

-- AlterTable
ALTER TABLE `student` ADD COLUMN `name` VARCHAR(191) NULL;

-- CreateTable
CREATE TABLE `PersonalityAssessment` (
    `id` VARCHAR(191) NOT NULL,
    `student_id` VARCHAR(191) NOT NULL,
    `student_name` VARCHAR(191) NOT NULL,
    `roll_number` VARCHAR(191) NOT NULL,
    `results` JSON NOT NULL,
    `created_at` DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    `updated_at` DATETIME(3) NOT NULL,

    INDEX `PersonalityAssessment_student_id_idx`(`student_id`),
    INDEX `PersonalityAssessment_roll_number_idx`(`roll_number`),
    PRIMARY KEY (`id`)
) DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- CreateIndex
CREATE INDEX `CounselingAssessment_student_id_idx` ON `CounselingAssessment`(`student_id`);

-- AddForeignKey
ALTER TABLE `CounselingAssessment` ADD CONSTRAINT `CounselingAssessment_student_id_fkey` FOREIGN KEY (`student_id`) REFERENCES `Student`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE `PersonalityAssessment` ADD CONSTRAINT `PersonalityAssessment_student_id_fkey` FOREIGN KEY (`student_id`) REFERENCES `Student`(`id`) ON DELETE RESTRICT ON UPDATE CASCADE;
