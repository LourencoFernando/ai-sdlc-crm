-- CreateTable
CREATE TABLE "company_settings" (
    "id" INTEGER NOT NULL,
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
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "company_settings_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "company_settings_updated_by_id_idx" ON "company_settings"("updated_by_id");

-- AddForeignKey
ALTER TABLE "company_settings" ADD CONSTRAINT "company_settings_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- As for the other tables: no policies, so Supabase's own API returns and changes nothing.
ALTER TABLE "company_settings" ENABLE ROW LEVEL SECURITY;
