-- Adds the recruitment tables and an optional link on news items. Existing rows are not changed.
-- Run this before deploying the code that uses it.
BEGIN;

-- AlterTable
ALTER TABLE "news_items" ADD COLUMN     "link" TEXT;

-- CreateTable
CREATE TABLE "recruitment_settings" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "accepting_applications" BOOLEAN NOT NULL DEFAULT true,
    "closes_on" TEXT NOT NULL,
    "notice" TEXT NOT NULL DEFAULT '',
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "recruitment_settings_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_applications" (
    "id" TEXT NOT NULL,
    "upload_id" TEXT NOT NULL,
    "post" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "phone" TEXT NOT NULL,
    "qualification" TEXT NOT NULL,
    "branch" TEXT NOT NULL,
    "marks" TEXT NOT NULL,
    "exam" TEXT NOT NULL,
    "exam_details" TEXT NOT NULL,
    "files" JSONB NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'New',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "job_applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "job_applications_upload_id_key" ON "job_applications"("upload_id");

-- CreateIndex
CREATE INDEX "job_applications_created_at_idx" ON "job_applications"("created_at");

COMMIT;
