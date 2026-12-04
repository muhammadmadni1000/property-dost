-- ============================================================
-- PROPERTY DOST - Safe Migration: Property Location Management
-- Target: Supabase PostgreSQL
--
-- Safely adds optional location columns to the existing
-- `properties` table while preserving all existing records.
-- ============================================================

ALTER TABLE public.properties
    ADD COLUMN IF NOT EXISTS address TEXT,
    ADD COLUMN IF NOT EXISTS google_maps_url TEXT,
    ADD COLUMN IF NOT EXISTS latitude DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS longitude DOUBLE PRECISION;

-- Safe coordinate range checks (allows NULL for existing/optional records)
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_properties_latitude_range'
    ) THEN
        ALTER TABLE public.properties
            ADD CONSTRAINT chk_properties_latitude_range
            CHECK (latitude IS NULL OR (latitude >= -90 AND latitude <= 90));
    END IF;

    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint WHERE conname = 'chk_properties_longitude_range'
    ) THEN
        ALTER TABLE public.properties
            ADD CONSTRAINT chk_properties_longitude_range
            CHECK (longitude IS NULL OR (longitude >= -180 AND longitude <= 180));
    END IF;
END $$;

-- Refresh Supabase PostgREST schema cache immediately
NOTIFY pgrst, 'reload schema';
