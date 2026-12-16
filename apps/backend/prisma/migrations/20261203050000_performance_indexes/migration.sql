-- P3-M5: indexes found by the EXPLAIN ANALYZE review (docs/PERFORMANCE.md). Indexes only; no data or policy changes.

-- Member search by handle prefix (creatives discovery and search) read creative_profiles with a sequential scan.
-- The handle column is citext; the query casts it to text, so the index is on the same expression.
CREATE INDEX IF NOT EXISTS creative_profiles_handle_trgm
  ON creative_profiles USING gin ((handle::text) gin_trgm_ops);

-- Cleanup of abandoned upload tickets (DEC-029): only unconfirmed tickets are indexed, so the index stays tiny.
CREATE INDEX IF NOT EXISTS media_assets_pending_upload_created_idx
  ON media_assets ("createdAt") WHERE status = 'PENDING_UPLOAD';

-- Foreign keys read by per-course and per-lesson aggregates (enrolment counts, completion rates) and by the
-- cascades that run when a course, lesson or learning item is removed.
CREATE INDEX IF NOT EXISTS "enrolments_courseId_idx" ON enrolments ("courseId");
CREATE INDEX IF NOT EXISTS "lesson_progress_lessonId_idx" ON lesson_progress ("lessonId");
CREATE INDEX IF NOT EXISTS "content_progress_contentId_idx" ON content_progress ("contentId");

-- Foreign keys checked when media or a post is removed (a sequential scan per delete otherwise).
CREATE INDEX IF NOT EXISTS "post_media_mediaAssetId_idx" ON post_media ("mediaAssetId");
CREATE INDEX IF NOT EXISTS "group_pins_postId_idx" ON group_pins ("postId");

-- A mentor's own booking list is read by user id (mentorUserId) from the mentor dashboard and the payout reports.
CREATE INDEX IF NOT EXISTS "mentorship_bookings_mentorUserId_idx" ON mentorship_bookings ("mentorUserId");
