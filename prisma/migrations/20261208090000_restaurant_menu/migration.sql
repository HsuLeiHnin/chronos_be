-- AlterTable
ALTER TABLE "restaurants" ADD COLUMN     "menu" JSONB NOT NULL DEFAULT '[]';
