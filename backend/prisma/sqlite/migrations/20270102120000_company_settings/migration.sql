-- CreateTable
CREATE TABLE "company_settings" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "company_name" TEXT NOT NULL,
    "address" TEXT,
    "email" TEXT,
    "phone" TEXT,
    "tax_label" TEXT,
    "tax_rate" INTEGER,
    "payment_terms_days" INTEGER,
    "quote_prefix" TEXT,
    "invoice_prefix" TEXT,
    "updated_by_id" TEXT NOT NULL,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL,
    CONSTRAINT "company_settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateIndex
CREATE INDEX "company_settings_updated_by_id_idx" ON "company_settings"("updated_by_id");
