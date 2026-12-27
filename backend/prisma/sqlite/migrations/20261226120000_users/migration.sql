-- CreateTable
CREATE TABLE "users" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL
);

-- Nobody was signed in when the existing records were added, so they are credited to "Sample data".
-- An empty database adds nobody, so it still fills itself with the sample data (G4).
INSERT INTO "users" ("id", "name", "created_at", "updated_at")
SELECT '00000000-0000-0000-0000-000000000000', 'Sample data', strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now'), strftime('%Y-%m-%dT%H:%M:%f+00:00', 'now')
WHERE EXISTS (SELECT 1 FROM "organizations")
   OR EXISTS (SELECT 1 FROM "contacts")
   OR EXISTS (SELECT 1 FROM "deals")
   OR EXISTS (SELECT 1 FROM "activities");

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_activities" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "kind" TEXT NOT NULL,
    "contact_id" INTEGER,
    "deal_id" INTEGER,
    "description" TEXT NOT NULL,
    "occurred_on" TEXT NOT NULL,
    "follow_up_on" TEXT,
    "done" BOOLEAN NOT NULL DEFAULT false,
    "from_stage" TEXT,
    "to_stage" TEXT,
    "added_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "activities_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "contacts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "activities_deal_id_fkey" FOREIGN KEY ("deal_id") REFERENCES "deals" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "activities_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "activities_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_activities" ("added_by_id", "updated_by_id", "contact_id", "created_at", "deal_id", "description", "done", "follow_up_on", "from_stage", "id", "kind", "occurred_on", "to_stage", "updated_at") SELECT '00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000', "contact_id", "created_at", "deal_id", "description", "done", "follow_up_on", "from_stage", "id", "kind", "occurred_on", "to_stage", "updated_at" FROM "activities";
DROP TABLE "activities";
ALTER TABLE "new_activities" RENAME TO "activities";
CREATE INDEX "activities_added_by_id_idx" ON "activities"("added_by_id");
CREATE INDEX "activities_updated_by_id_idx" ON "activities"("updated_by_id");
CREATE INDEX "activities_contact_id_idx" ON "activities"("contact_id");
CREATE INDEX "activities_deal_id_idx" ON "activities"("deal_id");
CREATE INDEX "activities_follow_up_on_done_idx" ON "activities"("follow_up_on", "done");
CREATE TABLE "new_contacts" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "first_name" TEXT NOT NULL,
    "last_name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "job_title" TEXT,
    "organization_id" INTEGER,
    "status" TEXT NOT NULL DEFAULT 'lead',
    "added_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "contacts_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "contacts_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "contacts_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_contacts" ("added_by_id", "updated_by_id", "created_at", "email", "first_name", "id", "job_title", "last_name", "organization_id", "phone", "status", "updated_at") SELECT '00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000', "created_at", "email", "first_name", "id", "job_title", "last_name", "organization_id", "phone", "status", "updated_at" FROM "contacts";
DROP TABLE "contacts";
ALTER TABLE "new_contacts" RENAME TO "contacts";
CREATE UNIQUE INDEX "contacts_email_key" ON "contacts"("email");
CREATE INDEX "contacts_added_by_id_idx" ON "contacts"("added_by_id");
CREATE INDEX "contacts_updated_by_id_idx" ON "contacts"("updated_by_id");
CREATE INDEX "contacts_organization_id_idx" ON "contacts"("organization_id");
CREATE TABLE "new_deals" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "organization_id" INTEGER NOT NULL,
    "contact_id" INTEGER,
    "stage" TEXT NOT NULL,
    "value" INTEGER NOT NULL,
    "probability" INTEGER NOT NULL,
    "close_date" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "added_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "deals_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organizations" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "deals_contact_id_fkey" FOREIGN KEY ("contact_id") REFERENCES "contacts" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "deals_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "deals_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_deals" ("added_by_id", "updated_by_id", "close_date", "contact_id", "created_at", "id", "name", "organization_id", "position", "probability", "stage", "updated_at", "value") SELECT '00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000', "close_date", "contact_id", "created_at", "id", "name", "organization_id", "position", "probability", "stage", "updated_at", "value" FROM "deals";
DROP TABLE "deals";
ALTER TABLE "new_deals" RENAME TO "deals";
CREATE INDEX "deals_added_by_id_idx" ON "deals"("added_by_id");
CREATE INDEX "deals_updated_by_id_idx" ON "deals"("updated_by_id");
CREATE INDEX "deals_organization_id_idx" ON "deals"("organization_id");
CREATE INDEX "deals_contact_id_idx" ON "deals"("contact_id");
CREATE INDEX "deals_stage_position_idx" ON "deals"("stage", "position");
CREATE TABLE "new_organizations" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "name" TEXT NOT NULL,
    "website" TEXT,
    "industry" TEXT,
    "notes" TEXT,
    "added_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "organizations_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "organizations_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_organizations" ("added_by_id", "updated_by_id", "created_at", "id", "industry", "name", "notes", "updated_at", "website") SELECT '00000000-0000-0000-0000-000000000000', '00000000-0000-0000-0000-000000000000', "created_at", "id", "industry", "name", "notes", "updated_at", "website" FROM "organizations";
DROP TABLE "organizations";
ALTER TABLE "new_organizations" RENAME TO "organizations";
CREATE INDEX "organizations_added_by_id_idx" ON "organizations"("added_by_id");
CREATE INDEX "organizations_updated_by_id_idx" ON "organizations"("updated_by_id");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
