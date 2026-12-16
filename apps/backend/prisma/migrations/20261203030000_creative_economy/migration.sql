-- P3-M3: Creative economy layer. Hand-written (DEC-061 convention).
-- RLS on, client roles get nothing; the backend role has full access.

CREATE TYPE "OrganisationType" AS ENUM ('GOVERNMENT_AGENCY', 'CREATIVE_SPACE', 'FESTIVAL', 'STUDIO', 'GALLERY', 'VENUE', 'TRAINING_ORGANISATION', 'LABEL', 'NGO', 'OTHER');
CREATE TYPE "OrganisationStatus" AS ENUM ('DRAFT', 'PUBLISHED', 'ARCHIVED');

CREATE TABLE "creative_organisations" (
    "id" UUID NOT NULL,
    "slug" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "OrganisationType" NOT NULL DEFAULT 'OTHER',
    "countyId" UUID,
    "town" TEXT,
    "description" TEXT,
    "website" TEXT,
    "websiteDomain" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "status" "OrganisationStatus" NOT NULL DEFAULT 'DRAFT',
    "publishedAt" TIMESTAMP(3),
    "importedAt" TIMESTAMP(3),
    "createdById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "creative_organisations_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "county_ecosystem_stats" (
    "countyId" UUID NOT NULL,
    "creativesCount" INTEGER NOT NULL DEFAULT 0,
    "organisationsCount" INTEGER NOT NULL DEFAULT 0,
    "openOpportunitiesCount" INTEGER NOT NULL DEFAULT 0,
    "disciplines" JSONB NOT NULL DEFAULT '[]',
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "county_ecosystem_stats_pkey" PRIMARY KEY ("countyId")
);

CREATE TABLE "rising_talent_picks" (
    "id" UUID NOT NULL,
    "profileId" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "pickedById" UUID,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "endedAt" TIMESTAMP(3),
    "endedReason" TEXT,
    "endedById" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "rising_talent_picks_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "rising_talent_picks_reason_check" CHECK (char_length(btrim("reason")) >= 10)
);

CREATE UNIQUE INDEX "creative_organisations_slug_key" ON "creative_organisations"("slug");
CREATE INDEX "creative_organisations_countyId_status_idx" ON "creative_organisations"("countyId", "status");
CREATE INDEX "creative_organisations_status_name_idx" ON "creative_organisations"("status", "name");
CREATE INDEX "rising_talent_picks_active_createdAt_idx" ON "rising_talent_picks"("active", "createdAt" DESC);
CREATE INDEX "rising_talent_picks_profileId_idx" ON "rising_talent_picks"("profileId");
-- One active pick per member.
CREATE UNIQUE INDEX "rising_talent_picks_one_active_per_profile" ON "rising_talent_picks"("profileId") WHERE "active";

ALTER TABLE "creative_organisations" ADD CONSTRAINT "creative_organisations_countyId_fkey" FOREIGN KEY ("countyId") REFERENCES "counties"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "creative_organisations" ADD CONSTRAINT "creative_organisations_createdById_fkey" FOREIGN KEY ("createdById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "county_ecosystem_stats" ADD CONSTRAINT "county_ecosystem_stats_countyId_fkey" FOREIGN KEY ("countyId") REFERENCES "counties"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rising_talent_picks" ADD CONSTRAINT "rising_talent_picks_profileId_fkey" FOREIGN KEY ("profileId") REFERENCES "creative_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE;
ALTER TABLE "rising_talent_picks" ADD CONSTRAINT "rising_talent_picks_pickedById_fkey" FOREIGN KEY ("pickedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "rising_talent_picks" ADD CONSTRAINT "rising_talent_picks_endedById_fkey" FOREIGN KEY ("endedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Row level security: deny-all for the Supabase client roles, full access for the backend role.
ALTER TABLE "creative_organisations" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "creative_organisations" FROM anon, authenticated;
GRANT ALL ON TABLE "creative_organisations" TO atarah_backend;
ALTER TABLE "county_ecosystem_stats" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "county_ecosystem_stats" FROM anon, authenticated;
GRANT ALL ON TABLE "county_ecosystem_stats" TO atarah_backend;
ALTER TABLE "rising_talent_picks" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "rising_talent_picks" FROM anon, authenticated;
GRANT ALL ON TABLE "rising_talent_picks" TO atarah_backend;
