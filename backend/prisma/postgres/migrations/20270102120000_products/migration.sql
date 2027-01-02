-- CreateTable
CREATE TABLE "products" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "name_key" TEXT NOT NULL,
    "description" TEXT,
    "unit_price_cents" INTEGER NOT NULL,
    "unit" TEXT NOT NULL,
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "added_by_id" TEXT NOT NULL,
    "updated_by_id" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "products_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "products_name_key_key" ON "products"("name_key");

-- CreateIndex
CREATE INDEX "products_added_by_id_idx" ON "products"("added_by_id");

-- CreateIndex
CREATE INDEX "products_updated_by_id_idx" ON "products"("updated_by_id");

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_added_by_id_fkey" FOREIGN KEY ("added_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "products" ADD CONSTRAINT "products_updated_by_id_fkey" FOREIGN KEY ("updated_by_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- As for every other table: no policies, so Supabase's own API gives nothing back.
ALTER TABLE "products" ENABLE ROW LEVEL SECURITY;
