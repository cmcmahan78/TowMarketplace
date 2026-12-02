-- CreateTable
CREATE TABLE "ListingDailyStat" (
    "listingId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "views" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "ListingDailyStat_pkey" PRIMARY KEY ("listingId","day")
);

-- AddForeignKey
ALTER TABLE "ListingDailyStat" ADD CONSTRAINT "ListingDailyStat_listingId_fkey" FOREIGN KEY ("listingId") REFERENCES "Listing"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Lock the new table against Supabase's public data API (see lock_tables_rls).
ALTER TABLE "ListingDailyStat" ENABLE ROW LEVEL SECURITY;
