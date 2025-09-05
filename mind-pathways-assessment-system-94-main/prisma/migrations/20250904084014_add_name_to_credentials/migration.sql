/*
  Warnings:

  - You are about to drop the column `student_id` on the `counselingassessment` table. All the data in the column will be lost.
  - You are about to drop the column `name` on the `student` table. All the data in the column will be lost.
  - You are about to drop the `personalityassessment` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE `counselingassessment` DROP FOREIGN KEY `CounselingAssessment_student_id_fkey`;

-- DropForeignKey
ALTER TABLE `personalityassessment` DROP FOREIGN KEY `PersonalityAssessment_student_id_fkey`;

-- DropIndex
DROP INDEX `CounselingAssessment_student_id_idx` ON `counselingassessment`;

-- AlterTable
ALTER TABLE `counselingassessment` DROP COLUMN `student_id`;

-- AlterTable
ALTER TABLE `credential` ADD COLUMN `name` VARCHAR(191) NULL;

-- AlterTable
ALTER TABLE `student` DROP COLUMN `name`;

-- DropTable
DROP TABLE `personalityassessment`;
