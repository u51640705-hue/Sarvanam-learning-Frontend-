# Session Log

## 2026-12-09 - Learner Dashboard Video Visibility Fix
- Backend 	raining-videos/controller.ts:
  - Learner filter no longer uses hidden: false in Prisma (legacy docs omit hidden,
    so Prisma's hidden: false excluded ALL of them).
  - hidden filtering moved to JS (.hidden !== true) so absent field counts as not hidden.
  - 
eleaseDate filter uses { lte: now() } which includes null release dates in Prisma MongoDB.
  - Course-ACTIVE check enforced via getActiveCourseIds().
  - getTrainingVideo learner path requires course ACTIVE.
- Verified via direct API call as learner suresh: 7 eligible videos returned.
- Backend type-check: passed.
- Frontend build: passed.

## 2026-12-13 - Cloudinary Video Upload HTTP 413 Fix

- Root cause: `multer.memoryStorage()` buffered the entire video file in `req.file.buffer`,
  then `uploadToCloudinary` sent it all at once via `uploadStream.end(buffer)` — one
  HTTP request to Cloudinary. Files exceeding Cloudinary's per-request limit (~100MB
  free tier) were rejected with HTTP 413. The `chunk_size: 6000000` option was passed
  but `upload_stream` with a complete buffer did not reliably split into chunked requests.
- Fix (`controller.ts`):
  - Switched multer from `memoryStorage()` to `diskStorage()` writing to a temp dir
    (`os.tmpdir()/sarvanam-uploads`), avoiding buffering large files entirely in memory.
  - Replaced `uploadToCloudinary(buffer)` helper with `uploadFileToCloudinary(filePath)`
    using `cloudinary.uploader.upload()` with `chunk_size: 6000000` — Cloudinary's most
    reliable chunked upload method that splits large files into multiple HTTP requests.
  - Temp file deleted after upload attempt (success or failure) — never stored permanently.
  - Error handling now maps Cloudinary errors to user-friendly messages:
    - HTTP 413 / "too large" → "Video file is too large. Please use a smaller video file." (status 413)
    - Cloudinary auth/config errors → "Video upload service is not configured." (status 500)
    - Other errors → real Cloudinary message surfaced (status 400)
- Same fix applied to thumbnail upload.
- Backend type-check: passed.
- Frontend build: passed (no frontend changes needed — already displays err.message).

## 2026-12-14 - Notification Messages + Course Not Found Fix

### Notification Messages (Backend: notifications/controller.ts)
- NEW_VIDEO: message changed from `"${video.title} - ${courseTitle}"` to
  `A new training video, "${video.title}", has been added to the ${courseTitle} course. Start watching now!`
- UPCOMING_VIDEO: message changed from `"${video.title} - ${courseTitle} (releases ${dateStr})"` to
  `A new training video, "${video.title}", is scheduled to be available on ${dateStr}.`
- RELEASED: title changed from "New Video Now Available" to "New Training Video Released";
  message changed from `"${v.title} - ${course.title}"` to
  `The scheduled video, "${v.title}", is now available in the ${course.title} course. Start learning!`
- Notification links changed from `/courses/${encodeURIComponent(courseTitle)}` to
  `/courses/${encodeURIComponent(courseId)}` for all three types.
- `notifyNewVideo` and `notifyUpcomingVideo` now accept `courseId` as a third parameter.
- Callers updated in `training-videos/controller.ts` to pass `courseId`.

### Course Not Found Bug (Root Cause & Fix)
- Root cause: `Dashboard.jsx` `openCourse()` passed `course.title` instead of `course.id`
  in the navigation URL (`/courses/${encodeURIComponent(courseName)}`). `CourseDetails.jsx`
  then looked up courses by title match, which could fail for newly created courses or
  titles with special characters.
- Fix (Frontend):
  - `Dashboard.jsx`: `openCourse(courseId)` navigates by ID; both call sites use `course.id`
  - `CourseDetails.jsx`: reads `courseId` from URL params, looks up course by ID (with
    title fallback for legacy data), filters videos by resolved course ID
  - `SlideBar.jsx`: both navigation calls use `course.id` instead of `course.title`
  - `AllCourses.jsx`: `openCourse(courseId)` navigates by ID; call site uses `course.id`
- Backend type-check: passed.
- Frontend build: passed.

