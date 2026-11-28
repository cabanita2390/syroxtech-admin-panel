-- CreateTable
CREATE TABLE "sale_status_changes" (
    "id" UUID NOT NULL,
    "sale_id" UUID NOT NULL,
    "from_status" "SaleStatus" NOT NULL,
    "to_status" "SaleStatus" NOT NULL,
    "note" TEXT,
    "user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sale_status_changes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sale_status_changes_sale_id_created_at_idx" ON "sale_status_changes"("sale_id", "created_at");

-- AddForeignKey
ALTER TABLE "sale_status_changes" ADD CONSTRAINT "sale_status_changes_sale_id_fkey" FOREIGN KEY ("sale_id") REFERENCES "sales"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_status_changes" ADD CONSTRAINT "sale_status_changes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
