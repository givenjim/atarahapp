-- P3-M2 contextual AI features: record when text on the member's profile or project came from an applied AI suggestion.
-- Both tables already have RLS enabled; adding a column does not change their policies.
ALTER TABLE "creative_profiles" ADD COLUMN "bioAiAssisted" BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE "projects" ADD COLUMN "descriptionAiAssisted" BOOLEAN NOT NULL DEFAULT false;
