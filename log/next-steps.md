# Next Steps

1. Restart frontend dev server to pick up `.env` removal (CRA reads env at startup).
2. Verify learner dashboard notifications render from API (browser).
3. **Deploy backend to Railway for production.** Railway currently runs STALE code (`GET /api/notifications` → 404). Backend commit 1b07263 is pushed but not live. New upload 413 fix (chunked upload via diskStorage + cloudinary.uploader.upload) is NOT yet committed/pushed — needs commit+deploy to take effect.
4. Configure Railway env vars for Cloudinary (CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET) — already set per user.
5. **Pending (separate task):** Upcoming Lessons / Upcoming Videos dashboard functionality is not working correctly. Do not mix with notification system. Investigate separately.
6. Consider backfilling `hidden=false` on legacy docs or keeping JS filter (current approach).