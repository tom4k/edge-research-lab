-- Adds Lab Member logins: a login can be linked to one People entry, and a project records who added it.
-- Existing rows are not changed. Run this before deploying the code that uses it.
BEGIN;

ALTER TABLE "admin_users" ADD COLUMN "person_id" TEXT;
ALTER TABLE "admin_users" ADD CONSTRAINT "admin_users_person_id_fkey"
  FOREIGN KEY ("person_id") REFERENCES "people"("id") ON DELETE SET NULL ON UPDATE CASCADE;
CREATE UNIQUE INDEX "admin_users_person_id_key" ON "admin_users"("person_id");

ALTER TABLE "projects" ADD COLUMN "person_id" TEXT;

COMMIT;
