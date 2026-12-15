-- Adds email codes and unfinished applications. Existing rows are not changed.
-- Run this before deploying the code that uses it.
BEGIN;

-- CreateTable
CREATE TABLE "applicant_codes" (
    "email" TEXT NOT NULL,
    "code_hash" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "sent_at" TIMESTAMP(3) NOT NULL,
    "window_start" TIMESTAMP(3) NOT NULL,
    "sent_in_window" INTEGER NOT NULL DEFAULT 1,
    "ip_hash" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "applicant_codes_pkey" PRIMARY KEY ("email")
);

-- CreateTable
CREATE TABLE "application_drafts" (
    "email" TEXT NOT NULL,
    "upload_id" TEXT NOT NULL,
    "details" JSONB NOT NULL DEFAULT '{}',
    "files" JSONB NOT NULL DEFAULT '{}',
    "version" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "application_drafts_pkey" PRIMARY KEY ("email")
);

-- CreateIndex
CREATE INDEX "applicant_codes_ip_hash_sent_at_idx" ON "applicant_codes"("ip_hash", "sent_at");

-- CreateIndex
CREATE UNIQUE INDEX "application_drafts_upload_id_key" ON "application_drafts"("upload_id");

COMMIT;
