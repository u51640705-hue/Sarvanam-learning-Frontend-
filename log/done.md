# Done

- Learner dashboard video visibility fixed (backend).
- Learner /training-videos now returns 7 eligible videos (Admin 7, Trainer global).
- Hidden legacy-docs issue resolved via JS filtering.
- Null releaseDate videos visible.
- Draft/hidden videos excluded.
- Upcoming (scheduled) videos remain hidden from learners (security rule).
- Cloudinary video upload HTTP 413 fixed:
  - Switched multer from memoryStorage to diskStorage (temp dir, deleted after upload).
  - Replaced upload_stream(buffer) with cloudinary.uploader.upload(filePath) + chunk_size
    for reliable chunked upload of large videos.
  - Temp files deleted after upload — never stored permanently.
  - Error handling surfaces real Cloudinary errors (413 for too-large, 500 for auth, 400 otherwise).
- Notification messages made descriptive:
  - NEW_VIDEO: "A new training video, \"X\", has been added to the Y course. Start watching now!"
  - UPCOMING_VIDEO: "A new training video, \"X\", is scheduled to be available on [date]."
  - RELEASED: "The scheduled video, \"X\", is now available in the Y course. Start learning!"
- Course Not Found bug fixed:
  - All course navigation now uses `course.id` instead of `course.title` in URLs
  - Dashboard.jsx, SlideBar.jsx, AllCourses.jsx, CourseDetails.jsx updated
  - Notification links use `courseId` instead of `courseTitle`

