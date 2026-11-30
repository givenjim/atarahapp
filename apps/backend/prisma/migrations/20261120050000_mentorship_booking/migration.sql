-- P2-M5: Mentorship booking, payment and sessions. Hand-written (DEC-061).
-- Two exclusion constraints make double-booking impossible at the database: no two active bookings (PENDING_PAYMENT
-- holds and CONFIRMED sessions) may overlap on one mentor, and none may overlap on one mentee.

CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TYPE "NoShowParty" AS ENUM ('MENTEE', 'MENTOR');
CREATE TYPE "FeedbackVisibility" AS ENUM ('VISIBLE', 'HIDDEN');

CREATE TABLE "mentorship_bookings" (
    "id" UUID NOT NULL,
    "menteeId" UUID NOT NULL,
    "mentorId" UUID NOT NULL,
    "mentorUserId" UUID NOT NULL,
    "sessionTypeId" UUID NOT NULL,
    "sessionName" TEXT NOT NULL,
    "durationMinutes" INTEGER NOT NULL,
    "startsAt" TIMESTAMP(3) NOT NULL,
    "endsAt" TIMESTAMP(3) NOT NULL,
    "objective" TEXT,
    "status" "BookingStatus" NOT NULL DEFAULT 'PENDING_PAYMENT',
    "holdExpiresAt" TIMESTAMP(3),
    "priceMinor" INTEGER NOT NULL,
    "feeMinor" INTEGER NOT NULL DEFAULT 0,
    "totalMinor" INTEGER NOT NULL,
    "currency" CHAR(3) NOT NULL DEFAULT 'KES',
    "menteeTimeZone" TEXT NOT NULL DEFAULT 'Africa/Nairobi',
    "idempotencyKey" TEXT NOT NULL,
    "paymentId" UUID,
    "meetingLink" TEXT,
    "confirmedAt" TIMESTAMP(3),
    "scheduledAt" TIMESTAMP(3),
    "acceptedAt" TIMESTAMP(3),
    "completedAt" TIMESTAMP(3),
    "cancelledAt" TIMESTAMP(3),
    "cancelledById" UUID,
    "cancelReason" TEXT,
    "refundPercent" INTEGER,
    "refundMinor" INTEGER,
    "noShowParty" "NoShowParty",
    "rescheduleCount" INTEGER NOT NULL DEFAULT 0,
    "reminder24SentAt" TIMESTAMP(3),
    "reminder1SentAt" TIMESTAMP(3),
    "version" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentorship_bookings_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mentorship_bookings_times_check" CHECK ("endsAt" > "startsAt"),
    CONSTRAINT "mentorship_bookings_money_check" CHECK ("priceMinor" >= 0 AND "feeMinor" >= 0 AND "totalMinor" = "priceMinor" + "feeMinor"),
    CONSTRAINT "mentorship_bookings_refund_check" CHECK ("refundPercent" IS NULL OR "refundPercent" BETWEEN 0 AND 100),
    CONSTRAINT "mentorship_bookings_mentee_fkey" FOREIGN KEY ("menteeId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "mentorship_bookings_mentor_fkey" FOREIGN KEY ("mentorId") REFERENCES "mentor_profiles"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "mentorship_bookings_mentor_user_fkey" FOREIGN KEY ("mentorUserId") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "mentorship_bookings_session_type_fkey" FOREIGN KEY ("sessionTypeId") REFERENCES "mentor_session_types"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "mentorship_bookings_payment_fkey" FOREIGN KEY ("paymentId") REFERENCES "payments"("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "mentorship_bookings_mentor_no_overlap" EXCLUDE USING gist (
      "mentorId" WITH =, tsrange("startsAt", "endsAt") WITH &&
    ) WHERE ("status" IN ('PENDING_PAYMENT', 'CONFIRMED')),
    CONSTRAINT "mentorship_bookings_mentee_no_overlap" EXCLUDE USING gist (
      "menteeId" WITH =, tsrange("startsAt", "endsAt") WITH &&
    ) WHERE ("status" IN ('PENDING_PAYMENT', 'CONFIRMED'))
);

CREATE TABLE "mentorship_feedback" (
    "id" UUID NOT NULL,
    "bookingId" UUID NOT NULL,
    "menteeId" UUID NOT NULL,
    "mentorId" UUID NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "visibility" "FeedbackVisibility" NOT NULL DEFAULT 'VISIBLE',
    "moderatedById" UUID,
    "moderatedAt" TIMESTAMP(3),
    "moderationNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "mentorship_feedback_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "mentorship_feedback_rating_check" CHECK ("rating" BETWEEN 1 AND 5),
    CONSTRAINT "mentorship_feedback_booking_fkey" FOREIGN KEY ("bookingId") REFERENCES "mentorship_bookings"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mentorship_feedback_mentee_fkey" FOREIGN KEY ("menteeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "mentorship_feedback_mentor_fkey" FOREIGN KEY ("mentorId") REFERENCES "mentor_profiles"("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "mentorship_bookings_menteeId_idempotencyKey_key" ON "mentorship_bookings"("menteeId", "idempotencyKey");
CREATE INDEX "mentorship_bookings_menteeId_startsAt_idx" ON "mentorship_bookings"("menteeId", "startsAt");
CREATE INDEX "mentorship_bookings_mentorId_startsAt_idx" ON "mentorship_bookings"("mentorId", "startsAt");
CREATE INDEX "mentorship_bookings_status_startsAt_idx" ON "mentorship_bookings"("status", "startsAt");
CREATE INDEX "mentorship_bookings_status_holdExpiresAt_idx" ON "mentorship_bookings"("status", "holdExpiresAt");
CREATE UNIQUE INDEX "mentorship_feedback_bookingId_key" ON "mentorship_feedback"("bookingId");
CREATE INDEX "mentorship_feedback_mentorId_visibility_createdAt_idx" ON "mentorship_feedback"("mentorId", "visibility", "createdAt");

ALTER TABLE "mentorship_bookings" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "mentorship_bookings" FROM anon, authenticated;
GRANT ALL ON TABLE "mentorship_bookings" TO atarah_backend;
ALTER TABLE "mentorship_feedback" ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE "mentorship_feedback" FROM anon, authenticated;
GRANT ALL ON TABLE "mentorship_feedback" TO atarah_backend;
