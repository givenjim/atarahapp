-- P3-M6: append-only ledger of optional consents (grant and withdrawal). Hand-written (DEC-061 convention).
-- RLS on, client roles get nothing; the backend role has full access.

CREATE TABLE "consent_events" (
    "id" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "purpose" TEXT NOT NULL,
    "granted" BOOLEAN NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'app',
    "ip" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "consent_events_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "consent_events_userId_purpose_createdAt_idx" ON "consent_events"("userId", "purpose", "createdAt");

ALTER TABLE "consent_events" ADD CONSTRAINT "consent_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "consent_events" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "consent_events" FROM anon, authenticated;
GRANT ALL ON TABLE "consent_events" TO atarah_backend;
