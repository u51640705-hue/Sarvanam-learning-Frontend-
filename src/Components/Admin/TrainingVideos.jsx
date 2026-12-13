import { useEffect, useState, useCallback } from "react";
import { api, API_BASE_URL } from "../../Utils/api";
import { getSidebarCourses } from "../../Utils/courseLessons";
import {
  detectVideoSource,
  extractGoogleDriveFileId,
} from "../../Utils/videoSourceUtils";

import "./TrainingVideos.css";

function formatFileSize(bytes) {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
}

function getFileIcon(fileName) {
    const ext = fileName.split(".").pop().toLowerCase();
    if (["mp4", "webm", "ogg", "mov", "avi", "mkv"].includes(ext)) return "🎬";
    if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(ext)) return "🖼️";
    return "📄";
}

function TrainingVideos({ onBack }) {
    const [videos, setVideos] = useState([]);
    const [courses, setCourses] = useState([]);
    const [coursesLoading, setCoursesLoading] = useState(true);
    const [coursesError, setCoursesError] = useState("");

    const [lessons, setLessons] = useState([]);
    const [lessonsLoading, setLessonsLoading] = useState(false);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [course, setCourse] = useState("");
    const [lessonId, setLessonId] = useState(""); // Now stores lesson ID from backend
    const [videoUrl, setVideoUrl] = useState("");
    const [thumbnailUrl, setThumbnailUrl] = useState("");
    const [isPublished, setIsPublished] = useState(true);
    const [isScheduled, setIsScheduled] = useState(false);
    const [releaseDate, setReleaseDate] = useState("");
    const [showHidden, setShowHidden] = useState(false);

    const [videoFile, setVideoFile] = useState(null);
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const getCourseId = useCallback((courseTitle) => {
        // Prefer API course (non-sidebar) over sidebar course when both exist
        const apiCourse = courses.find(c => c.title === courseTitle && !c.isSidebar);
        if (apiCourse) return apiCourse.id;
        
        const sidebarCourse = courses.find(c => c.title === courseTitle && c.isSidebar);
        if (sidebarCourse) return sidebarCourse.id;
        
        return "";
    }, [courses]);

    // Fetch lessons when course changes
    useEffect(() => {
        // Wait for courses to be loaded before fetching lessons
        if (!course || courses.length === 0) return;
        
        const courseId = getCourseId(course);
        if (courseId && !courseId.startsWith("sidebar-")) {
            setLessonsLoading(true);
            api.getLessonsByCourse(courseId)
                .then(data => {
                    setLessons(data);
                    // Auto-select first lesson if none selected
                    setLessonId(prev => prev || (data.length > 0 ? data[0].id : ""));
                })
                .catch(err => {
                    console.error("Failed to load lessons:", err);
                    setLessons([]);
                })
                .finally(() => setLessonsLoading(false));
        } else {
            setLessons([]);
            setLessonId("");
        }
    }, [course, courses.length, getCourseId]);

    const loadData = useCallback(async () => {
        setCoursesLoading(true);
        setCoursesError("");
        try {
            const [videosData, coursesData] = await Promise.all([
                api.getTrainingVideos(),
                api.getCourses(),
            ]);

            // Map videos with course titles for easier display/filtering
            const videosWithCourseTitle = videosData.map(v => ({
                ...v,
                courseTitle: v.courseId
                    ? coursesData.find(c => c.id === v.courseId)?.title
                    : v.course || "Unknown Course",
            }));

            setVideos(videosWithCourseTitle);

            // Combine sidebar courses with API courses
            // Sidebar courses are the primary list (all modules from SlideBar)
            const sidebarCourses = getSidebarCourses();
            
            // Create merged course list: API courses first (real IDs), then sidebar-only courses
            const mergedCourses = [
                ...coursesData.map(c => ({ ...c, isSidebar: false })),
                ...sidebarCourses
                    .filter(title => !coursesData.some(c => c.title === title))
                    .map(title => ({ 
                        id: `sidebar-${title}`, 
                        title,
                        isSidebar: true 
                    }))
            ];

            setCourses(mergedCourses);
        } catch (error) {
            console.error("Error loading data:", error);
            setCoursesError("Unable to load training videos or courses.");
        } finally {
            setCoursesLoading(false);
        }
    }, []);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const resetForm = () => {
        setTitle("");
        setDescription("");
        if (courses.length > 0) {
            const firstCourseTitle = courses[0].title;
            setCourse(firstCourseTitle);
        }
        setLessonId("");
        setVideoUrl("");
        setThumbnailUrl("");
        setVideoFile(null);
        setThumbnailFile(null);
        setIsPublished(true);
        setIsScheduled(false);
        setReleaseDate("");
        setShowHidden(false);
        setEditingId(null);
        setUploadProgress(0);
        setMessage("");
    };

    const handleCourseChange = (value) => {
        setCourse(value);
    };

    const handleVideoFileChange = (event) => {
        const file = event.target.files?.[0];
        if (file) {
            if (!file.type.startsWith("video/")) {
                setMessage("Please select a valid video file.");
                event.target.value = "";
                return;
            }
            if (file.size > 500 * 1024 * 1024) {
                setMessage("Video file must be less than 500MB.");
                event.target.value = "";
                return;
            }
            setVideoFile(file);
            setVideoUrl("");
        } else {
            setVideoFile(null);
        }
    };

    const handleThumbnailFileChange = (event) => {
        const file = event.target.files?.[0];
        if (file) {
            if (!file.type.startsWith("image/")) {
                setMessage("Please select a valid image file.");
                event.target.value = "";
                return;
            }
            if (file.size > 10 * 1024 * 1024) {
                setMessage("Thumbnail must be less than 10MB.");
                event.target.value = "";
                return;
            }
            setThumbnailFile(file);
            setThumbnailUrl("");
        } else {
            setThumbnailFile(null);
        }
    };

    const removeVideoFile = () => {
        setVideoFile(null);
    };

    const removeThumbnailFile = () => {
        setThumbnailFile(null);
    };

    const uploadFile = async (file, type) => {
        const formData = new FormData();
        formData.append(type === "video" ? "video" : "thumbnail", file);

        const token = localStorage.getItem("sarvanam_token");
        const res = await fetch(`${API_BASE_URL}/training-videos/upload/${type}`, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
            },
            body: formData,
        });

        if (!res.ok) {
            const err = await res.json();
            throw new Error(err.message || `Failed to upload ${type}`);
        }

        return res.json();
    };

    const handleSubmit = async (event) => {
        event.preventDefault();
        setMessage("");

        if (!title.trim()) {
            setMessage("Please enter a video title.");
            return;
        }

        if (isScheduled && !releaseDate) {
            setMessage("Please select a release date for scheduled video.");
            return;
        }

        // Validate video source (file or URL)
        const hasVideoSource = videoFile || videoUrl.trim();
        if (!hasVideoSource) {
            setMessage("Please provide a video file or video URL.");
            return;
        }

        // Check if selected course is a sidebar course (not yet created in database)
        const selectedCourseObj = courses.find(c => c.title === course);
        if (selectedCourseObj?.isSidebar) {
            setMessage(`Course "${course}" doesn't exist in database yet. Please create it in Course Management first, then try again.`);
            return;
        }

        // Check if courseId is valid (not a sidebar ID)
        const courseId = getCourseId(course);
        if (!courseId || courseId.startsWith("sidebar-")) {
            setMessage(`Invalid course selection. Please create course "${course}" in Course Management first.`);
            return;
        }

        // Validate lesson selection
        if (!lessonId) {
            setMessage("Please select a lesson.");
            return;
        }

        setLoading(true);
        setUploading(true);

        try {
            const existingVideo = editingId
                ? videos.find((video) => video.id === editingId)
                : null;

            let finalVideoUrl = videoUrl;
            let finalThumbnailUrl = thumbnailUrl;

            // Convert Google Drive sharing links to preview URLs for embedding.
            if (!videoFile && finalVideoUrl) {
              const source = detectVideoSource(finalVideoUrl);
              if (source === "googledrive") {
                const fileId = extractGoogleDriveFileId(finalVideoUrl);
                if (fileId) {
                  finalVideoUrl = `https://drive.google.com/file/d/${fileId}/preview`;
                }
              }
            }

            if (videoFile) {
                setUploadProgress(10);
                const result = await uploadFile(videoFile, "video");
                finalVideoUrl = result.videoUrl;
                setUploadProgress(50);
            }

            if (thumbnailFile) {
                setUploadProgress(60);
                const result = await uploadFile(thumbnailFile, "thumbnail");
                finalThumbnailUrl = result.thumbnailUrl;
                setUploadProgress(90);
            }

            const videoData = {
                title: title.trim(),
                description: description.trim(),
                courseId: courseId,
                lessonId: lessonId,
                videoUrl: finalVideoUrl || existingVideo?.videoUrl,
                thumbnailUrl: finalThumbnailUrl || existingVideo?.thumbnailUrl,
                isPublished,
                hidden: showHidden,
                releaseDate: isScheduled && releaseDate ? new Date(releaseDate).toISOString() : null,
            };

            if (editingId) {
                await api.updateTrainingVideo(editingId, videoData);
            } else {
                await api.createTrainingVideo(videoData);
            }

            await loadData();

            setMessage(
                editingId
                    ? "Training video updated successfully!"
                    : "Training video created successfully!"
            );

            resetForm();
        } catch (error) {
            console.error("Error saving video:", error);
            setMessage(error.message || "Unable to save video.");
        } finally {
            setLoading(false);
            setUploading(false);
            setUploadProgress(0);
        }
    };

    const handleEdit = (video) => {
        setEditingId(video.id);
        setTitle(video.title || "");
        setDescription(video.description || "");
        setVideoUrl(video.videoUrl || "");
        setThumbnailUrl(video.thumbnailUrl || "");
        setVideoFile(null);
        setThumbnailFile(null);
        setIsPublished(video.isPublished ?? false);
        setShowHidden(video.hidden ?? false);

        // Set course from video data
        const courseTitle = video.courseTitle || video.course || "";
        if (courseTitle) {
            setCourse(courseTitle);
        }

        // Set lessonId - prefer video.lessonId if valid ObjectId, otherwise match by title
        const lessonIdFromVideo = video.lessonId;
        const isValidObjectId = (id) => id && /^[0-9a-fA-F]{24}$/.test(id);
        
        if (isValidObjectId(lessonIdFromVideo)) {
            setLessonId(lessonIdFromVideo);
        } else if (video.lesson && lessons.length > 0) {
            // Try to find lesson by title
            const matchedLesson = lessons.find(l => l.title === video.lesson);
            setLessonId(matchedLesson?.id || "");
        } else {
            setLessonId("");
        }

        if (video.releaseDate) {
            setIsScheduled(true);
            const date = new Date(video.releaseDate);
            const localDate = date.toISOString().slice(0, 16);
            setReleaseDate(localDate);
        } else {
            setIsScheduled(false);
            setReleaseDate("");
        }

        window.scrollTo({
            top: 0,
            behavior: "smooth",
        });
    };

    const handleDelete = async (id) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this training video?"
        );

        if (!confirmed) return;

        try {
            await api.deleteTrainingVideo(id);
            await loadData();

            if (editingId === id) {
                resetForm();
            }

            setMessage("Training video deleted successfully.");
        } catch (error) {
            console.error("Error deleting video:", error);
            setMessage(error.message || "Unable to delete training video.");
        }
    };

    const handlePublishToggle = async (video) => {
        try {
            await api.togglePublish(video.id, !video.isPublished);
            await loadData();
            setMessage("Video publication status updated.");
        } catch (error) {
            console.error("Error updating publication:", error);
            setMessage("Unable to update publication status.");
        }
    };

    const getVideoStatus = (video) => {
        if (!video.isPublished) return "unpublished";
        if (video.releaseDate && new Date(video.releaseDate) > new Date()) return "scheduled";
        return "published";
    };

    const getStatusText = (video) => {
        const status = getVideoStatus(video);
        if (status === "unpublished") return "Unpublished";
        if (status === "scheduled") return "Scheduled";
        return "Published";
    };

    return (
        <div className="training-admin-page">
            <div className="training-admin-header">
                <div>
                    <button
                        type="button"
                        onClick={onBack}
                        className="training-back-button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 12H5" />
                            <path d="M12 19l-7-7 7-7" />
                        </svg>
                        Back to Admin Panel
                    </button>
                    <h1>Training Video Management</h1>
                    <p>
                        Upload and organize learning videos by course and lesson. Support for file uploads and external URLs.
                    </p>
                </div>

                <div className="training-admin-count">
                    <strong>{videos.length}</strong>
                    <span>Total Videos</span>
                </div>
            </div>

            <div className="training-nav-links">
                <button
                    type="button"
                    className="training-nav-button"
                    onClick={() => window.dispatchEvent(new CustomEvent("navigateToUpcomingVideos"))}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                        <line x1="16" y1="2" x2="16" y2="6" />
                        <line x1="8" y1="2" x2="8" y2="6" />
                        <line x1="3" y1="10" x2="21" y2="10" />
                    </svg>
                    View Upcoming Videos (Scheduled)
                </button>
            </div>

            {message && (
                <div className="training-admin-message">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    {message}
                </div>
            )}

            <div className="training-admin-form-card">
                <h2>{editingId ? "Edit Training Video" : "Upload New Video"}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="training-form-grid">
                        <div className="training-form-group">
                            <label>Video Title *</label>
                            <input
                                type="text"
                                value={title}
                                onChange={(event) => setTitle(event.target.value)}
                                placeholder="Enter video title"
                                required
                                disabled={uploading}
                            />
                        </div>

                        <div className="training-form-group">
                            <label>Select Course *</label>
                            {coursesLoading ? (
                                <select disabled>
                                    <option>Loading courses...</option>
                                </select>
                            ) : coursesError ? (
                                <div className="training-error-message">{coursesError}</div>
                            ) : courses.length === 0 ? (
                                <select disabled>
                                    <option>No courses available</option>
                                </select>
                            ) : (
                                <select
                                    value={course}
                                    onChange={(event) =>
                                        handleCourseChange(event.target.value)
                                    }
                                    disabled={uploading}
                                >
                                    {(courses || []).map((item) => (
                                        <option key={item.id} value={item.title}>
                                            {item.title}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <div className="training-form-group">
                            <label>Select Lesson *</label>
                            {lessonsLoading ? (
                                <select disabled>
                                    <option>Loading lessons...</option>
                                </select>
                            ) : lessons.length === 0 ? (
                                <select disabled>
                                    <option>No lessons defined for this course</option>
                                </select>
                            ) : (
                                <select
                                    value={lessonId}
                                    onChange={(event) => setLessonId(event.target.value)}
                                    disabled={uploading}
                                >
                                    {lessons.map((lesson) => (
                                        <option key={lesson.id} value={lesson.id}>
                                            {lesson.title}
                                        </option>
                                    ))}
                                </select>
                            )}
                        </div>

                        <div className="training-form-group full-width">
                            <label>Video Source *</label>
                            <div className="file-upload-section">
                                <div className={`file-upload-option ${videoFile ? "has-file" : ""}`}>
                                    <div className="file-upload-option-label">
                                        <span>🎬</span> Upload Video File (max 500MB)
                                    </div>
                                    <input
                                        type="file"
                                        accept="video/*"
                                        onChange={handleVideoFileChange}
                                        disabled={uploading}
                                    />
                                    {videoFile && (
                                        <div className="file-selected-info">
                                            <span className="file-name">
                                                <span>{getFileIcon(videoFile.name)}</span>
                                                {videoFile.name}
                                            </span>
                                            <span className="file-size">{formatFileSize(videoFile.size)}</span>
                                            <button
                                                type="button"
                                                className="file-remove"
                                                onClick={removeVideoFile}
                                                disabled={uploading}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="upload-divider">OR</div>

                                <div className={`file-upload-option ${!videoFile && videoUrl ? "has-file" : ""}`}>
                                    <div className="file-upload-option-label">
                                        <span>🔗</span> Video URL (YouTube, Vimeo, Direct Link, etc.)
                                    </div>
                                    <input
                                        type="url"
                                        value={videoUrl}
                                        onChange={(event) => setVideoUrl(event.target.value)}
                                        placeholder="https://example.com/video.mp4 or https://youtube.com/watch?v=..."
                                        disabled={uploading || !!videoFile}
                                    />
                                    {videoUrl && !videoFile && (
                                        <div className="file-selected-info">
                                            <span className="file-name">Video URL provided</span>
                                            <button
                                                type="button"
                                                className="file-remove"
                                                onClick={() => setVideoUrl("")}
                                                disabled={uploading}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <small style={{ color: "#6b7280", fontSize: "12px" }}>
                                    Provide either a video file upload OR a video URL.
                                    <strong>Note:</strong> YouTube, Vimeo, and Google Drive
                                    sharing links are auto-converted to embeddable URLs.
                                    Direct MP4/WebM links play natively.
                                </small>
                            </div>
                        </div>

                        <div className="training-form-group">
                            <label>Thumbnail (Optional)</label>
                            <div className="file-upload-section">
                                <div className={`file-upload-option ${thumbnailFile ? "has-file" : ""}`}>
                                    <div className="file-upload-option-label">
                                        <span>🖼️</span> Upload Thumbnail Image (max 10MB)
                                    </div>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        onChange={handleThumbnailFileChange}
                                        disabled={uploading}
                                    />
                                    {thumbnailFile && (
                                        <div className="file-selected-info">
                                            <span className="file-name">
                                                <span>{getFileIcon(thumbnailFile.name)}</span>
                                                {thumbnailFile.name}
                                            </span>
                                            <span className="file-size">{formatFileSize(thumbnailFile.size)}</span>
                                            <button
                                                type="button"
                                                className="file-remove"
                                                onClick={removeThumbnailFile}
                                                disabled={uploading}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <div className="upload-divider">OR</div>

                                <div className={`file-upload-option ${!thumbnailFile && thumbnailUrl ? "has-file" : ""}`}>
                                    <div className="file-upload-option-label">
                                        <span>🔗</span> Thumbnail URL
                                    </div>
                                    <input
                                        type="url"
                                        value={thumbnailUrl}
                                        onChange={(event) => setThumbnailUrl(event.target.value)}
                                        placeholder="https://example.com/thumbnail.jpg"
                                        disabled={uploading || !!thumbnailFile}
                                    />
                                    {thumbnailUrl && !thumbnailFile && (
                                        <div className="file-selected-info">
                                            <span className="file-name">Thumbnail URL provided</span>
                                            <button
                                                type="button"
                                                className="file-remove"
                                                onClick={() => setThumbnailUrl("")}
                                                disabled={uploading}
                                            >
                                                Remove
                                            </button>
                                        </div>
                                    )}
                                </div>

                                <small style={{ color: "#6b7280", fontSize: "12px" }}>
                                    Recommended: 1280x720px (16:9 ratio). Will be used as video poster image.
                                </small>
                            </div>
                        </div>

                        <div className="training-form-group full-width">
                            <label>Description</label>
                            <textarea
                                value={description}
                                onChange={(event) =>
                                    setDescription(event.target.value)
                                }
                                placeholder="Enter video description, key topics covered, learning objectives..."
                                rows="4"
                                disabled={uploading}
                            />
                        </div>
                    </div>

                    {uploading && (
                        <div className="upload-progress-container">
                            <div className="upload-progress-label">
                                <span>Uploading files...</span>
                                <span>{uploadProgress}%</span>
                            </div>
                            <div className="upload-progress-bar">
                                <div className="upload-progress-fill" style={{ width: `${uploadProgress}%` }} />
                            </div>
                        </div>
                    )}

                    <div className="training-form-group full-width">
                        <label className="training-publish-option">
                            <input
                                type="checkbox"
                                checked={isPublished}
                                onChange={(event) =>
                                    setIsPublished(event.target.checked)
                                }
                                disabled={uploading}
                            />
                            <span>Publish this video (visible to learners)</span>
                        </label>
                    </div>

                    <div className="training-form-group full-width">
                        <label className="training-publish-option">
                            <input
                                type="checkbox"
                                checked={isScheduled}
                                onChange={(event) =>
                                    setIsScheduled(event.target.checked)
                                }
                                disabled={uploading}
                            />
                            <span>Schedule this video for future release</span>
                        </label>
                    </div>

                    <div className="training-form-group full-width">
                        <label className="training-publish-option">
                            <input
                                type="checkbox"
                                checked={showHidden}
                                onChange={(event) =>
                                    setShowHidden(event.target.checked)
                                }
                                disabled={uploading}
                            />
                            <span>Hide this video (learners cannot see it)</span>
                        </label>
                    </div>

                    {isScheduled && (
                        <div className="training-form-group full-width">
                            <label>Release Date & Time *</label>
                            <input
                                type="datetime-local"
                                value={releaseDate}
                                onChange={(event) => setReleaseDate(event.target.value)}
                                required
                                disabled={uploading}
                                min={new Date().toISOString().slice(0, 16)}
                            />
                            <small>Video will become available to learners at this time (if published). Must be in the future.</small>
                        </div>
                    )}

                    <div className="training-form-actions">
                        <button type="submit" disabled={loading || uploading}>
                            {loading
                                ? "Saving..."
                                : uploading
                                    ? "Uploading..."
                                    : editingId
                                        ? "Update Video"
                                        : "Create Video"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="training-cancel-button"
                                onClick={resetForm}
                                disabled={loading || uploading}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="training-admin-list">
                <h2>Training Videos</h2>

                {videos.length === 0 ? (
                    <div className="training-no-videos">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <polygon points="23 7 16 12 23 17 23 7" />
                            <rect x="1" y="5" width="15" height="14" rx="2" ry="2" />
                        </svg>
                        <p>No training videos uploaded yet</p>
                        <small>Create your first training video using the form above</small>
                    </div>
                ) : (
                    <div className="training-admin-video-grid">
                        {videos.map((video) => {
                            const status = getVideoStatus(video);
                            return (
                                <div className="training-admin-video-card" key={video.id}>
                                    <div className="training-admin-video-header">
                                        <div className="training-admin-video-icon">
                                            ▶
                                        </div>
                                        <div className="training-admin-video-info">
                                            <h3 title={video.title}>{video.title}</h3>
                                            <div className="video-meta">
                                                <span>
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                                                    </svg>
                                                    {video.courseTitle || video.courseId || video.course || "—"}
                                                </span>
                                                <span>
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
                                                        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
                                                    </svg>
                                                    {video.lesson || "General"}
                                                </span>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="training-video-status">
                                        <span className={`training-status ${status}`}>
                                            {getStatusText(video)}
                                        </span>
                                        {video.hidden && (
                                            <span className="training-hidden-badge">
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                    <line x1="1" y1="1" x2="23" y2="23" />
                                                </svg>
                                                Hidden
                                            </span>
                                        )}
                                        {video.releaseDate && (
                                            <span className="training-release-date">
                                                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                                    <line x1="16" y1="2" x2="16" y2="6" />
                                                    <line x1="8" y1="2" x2="8" y2="6" />
                                                    <line x1="3" y1="10" x2="21" y2="10" />
                                                </svg>
                                                {status === "scheduled"
                                                    ? `Scheduled: ${new Date(video.releaseDate).toLocaleString()}`
                                                    : `Released: ${new Date(video.releaseDate).toLocaleString()}`}
                                            </span>
                                        )}
                                    </div>

                                    <div className="training-admin-video-actions">
                                        <button
                                            type="button"
                                            onClick={() => handleEdit(video)}
                                            disabled={uploading}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                                                <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                                            </svg>
                                            Edit
                                        </button>

                                        <button
                                            type="button"
                                            className={video.isPublished ? "training-unpublish-button" : "training-publish-button"}
                                            onClick={() => handlePublishToggle(video)}
                                            disabled={uploading}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                {video.isPublished ? (
                                                    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                                                ) : (
                                                    <>
                                                        <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                                                        <line x1="1" y1="1" x2="23" y2="23" />
                                                    </>
                                                )}
                                            </svg>
                                            {video.isPublished ? "Unpublish" : "Publish"}
                                        </button>

                                        <button
                                            type="button"
                                            className="training-delete-button"
                                            onClick={() => handleDelete(video.id)}
                                            disabled={uploading}
                                        >
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <polyline points="3 6 5 6 21 6" />
                                                <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                            </svg>
                                            Delete
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        </div>
    );
}

export default TrainingVideos;