-- Lock every table against Supabase's public data API.
-- Supabase publishes tables in the "public" schema over its REST API, reachable with the
-- publishable (anon) key that anyone can see. Row Level Security with no policies blocks
-- that access completely. The website connects as the database owner ("postgres"), which
-- bypasses RLS, so the app itself is unaffected.
-- IMPORTANT: every new table added in a later migration needs the same line.
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Listing" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Purchase" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Thread" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Message" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SavedListing" ENABLE ROW LEVEL SECURITY;
DO $$ BEGIN
  IF to_regclass('public."_prisma_migrations"') IS NOT NULL THEN
    ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY;
  END IF;
END $$;
