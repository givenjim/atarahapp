-- CreateEnum
CREATE TYPE "MembershipEventType" AS ENUM ('STARTED', 'RENEWED', 'REMINDER_SENT', 'PAST_DUE', 'EXPIRED', 'CANCELLED', 'RESUMED', 'GRANTED', 'REVOKED', 'EXTENDED', 'REFUNDED');

-- CreateEnum
CREATE TYPE "ScholarshipStatus" AS ENUM ('SUBMITTED', 'APPROVED', 'REJECTED', 'WITHDRAWN');

-- CreateEnum
CREATE TYPE "ScholarshipCategory" AS ENUM ('STUDENT', 'PROGRAMME_PARTICIPANT', 'OTHER');

-- AlterTable
ALTER TABLE "memberships" ADD COLUMN     "renewalReminderSentAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "membership_events" (
    "id" UUID NOT NULL,
    "membershipId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "type" "MembershipEventType" NOT NULL,
    "fromStatus" "MembershipStatus",
    "toStatus" "MembershipStatus",
    "periodEnd" TIMESTAMP(3),
    "actorId" UUID,
    "paymentId" UUID,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "membership_events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "scholarship_applications" (
    "id" UUID NOT NULL,
    "applicantId" UUID NOT NULL,
    "category" "ScholarshipCategory" NOT NULL,
    "institution" TEXT NOT NULL,
    "statement" TEXT NOT NULL,
    "evidenceMediaId" UUID,
    "status" "ScholarshipStatus" NOT NULL DEFAULT 'SUBMITTED',
    "reviewerId" UUID,
    "decisionNote" TEXT,
    "grantedMonths" INTEGER,
    "membershipId" UUID,
    "decidedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "scholarship_applications_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "membership_events_paymentId_key" ON "membership_events"("paymentId");

-- CreateIndex
CREATE INDEX "membership_events_membershipId_createdAt_idx" ON "membership_events"("membershipId", "createdAt");

-- CreateIndex
CREATE INDEX "membership_events_userId_createdAt_idx" ON "membership_events"("userId", "createdAt");

-- CreateIndex
CREATE INDEX "scholarship_applications_status_createdAt_idx" ON "scholarship_applications"("status", "createdAt");

-- CreateIndex
CREATE INDEX "scholarship_applications_applicantId_createdAt_idx" ON "scholarship_applications"("applicantId", "createdAt");

-- AddForeignKey
ALTER TABLE "membership_events" ADD CONSTRAINT "membership_events_membershipId_fkey" FOREIGN KEY ("membershipId") REFERENCES "memberships"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "membership_events" ADD CONSTRAINT "membership_events_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "scholarship_applications" ADD CONSTRAINT "scholarship_applications_applicantId_fkey" FOREIGN KEY ("applicantId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- One open application per member.
CREATE UNIQUE INDEX scholarship_one_open_per_member ON "scholarship_applications"("applicantId") WHERE status = 'SUBMITTED';

-- History is append-only.
CREATE OR REPLACE FUNCTION membership_events_immutable() RETURNS trigger AS $$
BEGIN
  RAISE EXCEPTION 'membership_events is append-only';
END;
$$ LANGUAGE plpgsql;
REVOKE ALL ON FUNCTION public.membership_events_immutable() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER membership_events_no_update BEFORE UPDATE ON "membership_events"
  FOR EACH ROW EXECUTE FUNCTION membership_events_immutable();

-- RLS: server-only tables (the API connects with a privileged role; clients never read these directly).
ALTER TABLE "membership_events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "scholarship_applications" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "membership_events" FROM anon, authenticated;
REVOKE ALL ON TABLE "scholarship_applications" FROM anon, authenticated;
