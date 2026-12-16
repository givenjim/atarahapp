-- P3-M1: AI foundation. Hand-written (DEC-061 convention). Metadata-only usage log, RLS on, client roles get nothing.

CREATE TYPE "AiOutcome" AS ENUM ('OK', 'REFUSED', 'MODERATED_INPUT', 'MODERATED_OUTPUT', 'INVALID_OUTPUT', 'PROVIDER_ERROR', 'RATE_LIMITED', 'CAP_REACHED', 'DISABLED');

CREATE TABLE "ai_interactions" (
    "id" UUID NOT NULL,
    "userId" UUID,
    "capability" TEXT NOT NULL,
    "templateVersion" TEXT NOT NULL,
    "provider" TEXT NOT NULL,
    "model" TEXT NOT NULL,
    "testMode" BOOLEAN NOT NULL DEFAULT false,
    "plan" TEXT NOT NULL,
    "inputTokens" INTEGER NOT NULL DEFAULT 0,
    "outputTokens" INTEGER NOT NULL DEFAULT 0,
    "latencyMs" INTEGER NOT NULL DEFAULT 0,
    "outcome" "AiOutcome" NOT NULL,
    "debugPrompt" TEXT,
    "debugOutput" TEXT,
    "debugExpiresAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ai_interactions_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "ai_interactions_userId_createdAt_idx" ON "ai_interactions"("userId", "createdAt" DESC);
CREATE INDEX "ai_interactions_capability_createdAt_idx" ON "ai_interactions"("capability", "createdAt" DESC);
CREATE INDEX "ai_interactions_createdAt_idx" ON "ai_interactions"("createdAt" DESC);

ALTER TABLE "ai_interactions" ADD CONSTRAINT "ai_interactions_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Row level security: deny-all for the Supabase client roles, full access for the backend role.
ALTER TABLE "ai_interactions" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "ai_interactions" FROM anon, authenticated;
GRANT ALL ON TABLE "ai_interactions" TO atarah_backend;

-- Tunable limits (existing keys are never overwritten; the console changes values, it does not create keys).
INSERT INTO "platform_settings" ("id", "key", "value", "description", "createdAt", "updatedAt") VALUES
  (gen_random_uuid(), 'ai.rate_limit.user_per_minute', '5', 'Most AI requests one member may make per minute.', now(), now()),
  (gen_random_uuid(), 'ai.rate_limit.global_per_minute', '120', 'Most AI requests the whole platform makes per minute.', now(), now()),
  (gen_random_uuid(), 'ai.monthly_cap.free', '20', 'AI requests per calendar month (UTC) for a Free member.', now(), now()),
  (gen_random_uuid(), 'ai.monthly_cap.pro', '200', 'AI requests per calendar month (UTC) for a Pro member.', now(), now()),
  (gen_random_uuid(), 'ai.provider.reference', '"anthropic"', 'Which provider adapter is configured. The API key lives in the secret store (ATARAH_AI_API_KEY), never here.', now(), now()),
  (gen_random_uuid(), 'ai.debug_retention', 'false', 'Keep prompts and outputs for 7 days. Only honoured when ATARAH_ENV is dev; ignored everywhere else.', now(), now())
ON CONFLICT ("key") DO NOTHING;
