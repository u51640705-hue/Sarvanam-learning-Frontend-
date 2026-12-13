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

