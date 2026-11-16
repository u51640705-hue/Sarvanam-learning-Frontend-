import { useEffect, useState, useCallback } from "react";
import { api, API_BASE_URL } from "../../Utils/api";
import { getLessonsForCourse, getSidebarCourses } from "../../Utils/courseLessons";

import "./UpcomingVideoManagement.css";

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

function UpcomingVideoManagement({ onBack }) {
    const [videos, setVideos] = useState([]);
    const [courses, setCourses] = useState([]);

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [course, setCourse] = useState("");
    const [lesson, setLesson] = useState(""); // Now stores lesson title, not number
    const [videoUrl, setVideoUrl] = useState("");
    const [thumbnailUrl, setThumbnailUrl] = useState("");
    const [isPublished, setIsPublished] = useState(true);
    const [isScheduled, setIsScheduled] = useState(true); // Default to true for upcoming
    const [releaseDate, setReleaseDate] = useState("");

    // Derived: lessons for selected course
    const lessons = course ? getLessonsForCourse(course) : [];

    const [videoFile, setVideoFile] = useState(null);
    const [thumbnailFile, setThumbnailFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [uploadProgress, setUploadProgress] = useState(0);

    const [editingId, setEditingId] = useState(null);
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState("");

    const now = new Date();

    // Filter to only upcoming (scheduled) videos
    const upcomingVideos = videos.filter(
        (v) => v.isPublished && v.videoUrl && v.releaseDate && new Date(v.releaseDate) > now
    );

    const loadData = useCallback(async () => {
        try {
            // Fetch all videos, we'll filter client-side for upcoming
            const [videosData, coursesData] = await Promise.all([
                api.getTrainingVideos(),
                api.getCourses(),
            ]);
            setVideos(videosData);

            // Combine sidebar courses with API courses
            const sidebarCourses = getSidebarCourses();
            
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

            if (mergedCourses.length > 0 && !course) {
                const firstCourseTitle = mergedCourses[0].title;
                setCourse(firstCourseTitle);
                const firstLessons = getLessonsForCourse(firstCourseTitle);
                if (firstLessons.length > 0) {
                    setLesson(firstLessons[0]);
                }
            }
        } catch (error) {
            console.error("Error loading data:", error);
            setMessage("Unable to load training videos or courses.");
        }
    }, [course]);

    useEffect(() => {
        loadData();
    }, [loadData]);

    const resetForm = () => {
        setTitle("");
        setDescription("");
        if (courses.length > 0) {
            setCourse(courses[0].title);
            const firstLessons = getLessonsForCourse(courses[0].title);
            if (firstLessons.length > 0) {
                setLesson(firstLessons[0]);
            }
        }
        setVideoUrl("");
        setThumbnailUrl("");
        setVideoFile(null);
        setThumbnailFile(null);
        setIsPublished(true);
        setIsScheduled(true);
        setReleaseDate("");
        setEditingId(null);
        setUploadProgress(0);
        setMessage("");
    };

    const handleCourseChange = (value) => {
        setCourse(value);
        const newLessons = getLessonsForCourse(value);
        if (newLessons.length > 0) {
            setLesson(newLessons[0]);
        } else {
            setLesson("");
        }
    };

    const getCourseId = (courseTitle) => {
        // Prefer API course (non-sidebar) over sidebar course when both exist
        const apiCourse = courses.find(c => c.title === courseTitle && !c.isSidebar);
        if (apiCourse) return apiCourse.id;
        
        const sidebarCourse = courses.find(c => c.title === courseTitle && c.isSidebar);
        if (sidebarCourse) return sidebarCourse.id;
        
        return "";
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

        if (!lesson) {
            setMessage("Please select a lesson.");
            return;
        }

        if (isScheduled && !releaseDate) {
            setMessage("Please select a release date for scheduled video.");
            return;
        }

        const hasVideoSource = videoFile || videoUrl.trim() || (editingId && videos.find(v => v.id === editingId)?.videoUrl);
        if (!hasVideoSource) {
            setMessage("Please provide a video file or video URL.");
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
                courseId: getCourseId(course),
                lesson: lesson, // Already in "Lesson N" format
                videoUrl: finalVideoUrl || existingVideo?.videoUrl,
                thumbnailUrl: finalThumbnailUrl || existingVideo?.thumbnailUrl,
                isPublished,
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
                    ? "Upcoming video updated successfully!"
                    : "Upcoming video scheduled successfully!"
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
        
        let lessonNum = 1;
        if (video.lesson) {
            const match = video.lesson.match(/(\d+)/);
            if (match) lessonNum = parseInt(match[1], 10);
        }
        setLesson(lessonNum);
        
        setVideoUrl(video.videoUrl || "");
        setThumbnailUrl(video.thumbnailUrl || "");
        setVideoFile(null);
        setThumbnailFile(null);
        setIsPublished(video.isPublished ?? false);

        const courseTitle = video.course || (video.courseId ? courses.find(c => c.id === video.courseId)?.title : "");
        if (courseTitle) {
            setCourse(courseTitle);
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
            "Are you sure you want to delete this upcoming video?"
        );

        if (!confirmed) return;

        try {
            await api.deleteTrainingVideo(id);
            await loadData();

            if (editingId === id) {
                resetForm();
            }

            setMessage("Upcoming video deleted successfully.");
        } catch (error) {
            console.error("Error deleting video:", error);
            setMessage("Unable to delete upcoming video.");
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

    const navigateToTrainingVideos = () => {
        // This will be handled by parent Admin component
        if (onBack) onBack();
        // Parent should handle navigation to training-videos section
        window.dispatchEvent(new CustomEvent("navigateToTrainingVideos"));
    };

    return (
        <div className="upcoming-admin-page">
            <div className="upcoming-admin-header">
                <div>
                    <button
                        type="button"
                        onClick={onBack}
                        className="upcoming-back-button"
                    >
                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <path d="M19 12H5" />
                            <path d="M12 19l-7-7 7-7" />
                        </svg>
                        Back to Admin Panel
                    </button>
                    <h1>Upcoming Video Management</h1>
                    <p>
                        Schedule and manage upcoming training videos by course and lesson. Videos with future release dates appear here.
                    </p>
                </div>

                <div className="upcoming-admin-count">
                    <strong>{upcomingVideos.length}</strong>
                    <span>Upcoming Videos</span>
                </div>
            </div>

            <div className="upcoming-nav-links">
                <button
                    type="button"
                    className="upcoming-nav-button"
                    onClick={navigateToTrainingVideos}
                >
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                    </svg>
                    View All Videos (Training Video Management)
                </button>
            </div>

            {message && (
                <div className="upcoming-admin-message">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
                        <polyline points="22 4 12 14.01 9 11.01" />
                    </svg>
                    {message}
                </div>
            )}

            <div className="upcoming-admin-form-card">
                <h2>{editingId ? "Edit Upcoming Video" : "Schedule New Video"}</h2>

                <form onSubmit={handleSubmit}>
                    <div className="upcoming-form-grid">
                        <div className="upcoming-form-group">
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

                        <div className="upcoming-form-group">
                            <label>Select Course *</label>
                            <select
                                value={course}
                                onChange={(event) =>
                                    handleCourseChange(event.target.value)
                                }
                                disabled={uploading || courses.length === 0}
                            >
                                {(courses || []).map((item) => (
                                    <option key={item.title} value={item.title}>
                                        {item.title}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="upcoming-form-group">
                            <label>Lesson *</label>
                            {lessons.length > 0 ? (
                                <select
                                    value={lesson}
                                    onChange={(event) => setLesson(event.target.value)}
                                    disabled={uploading}
                                >
                                    <option value="">Select Lesson</option>
                                    {lessons.map((lessonTitle) => (
                                        <option key={lessonTitle} value={lessonTitle}>
                                            {lessonTitle}
                                        </option>
                                    ))}
                                </select>
                            ) : (
                                <div className="no-lessons-placeholder">
                                    <input
                                        type="text"
                                        value={lesson}
                                        onChange={(event) => setLesson(event.target.value)}
                                        disabled={uploading}
                                        placeholder="No lessons defined for this course"
                                    />
                                </div>
                            )}
                        </div>

                        <div className="upcoming-form-group full-width">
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
                                    <strong>Note:</strong> YouTube/Google Drive links need to be direct embeddable URLs (e.g., youtube.com/embed/...).
                                </small>
                            </div>
                        </div>

                        <div className="upcoming-form-group">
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

                        <div className="upcoming-form-group full-width">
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

                    <div className="upcoming-form-group full-width">
                        <label className="upcoming-publish-option">
                            <input
                                type="checkbox"
                                checked={isPublished}
                                onChange={(event) =>
                                    setIsPublished(event.target.checked)
                                }
                                disabled={uploading}
                            />
                            <span>Publish this video (visible to learners when released)</span>
                        </label>
                    </div>

                    <div className="upcoming-form-group full-width">
                        <label className="upcoming-publish-option">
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

                    {isScheduled && (
                        <div className="upcoming-form-group full-width">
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

                    <div className="upcoming-form-actions">
                        <button type="submit" disabled={loading || uploading}>
                            {loading
                                ? "Saving..."
                                : uploading
                                    ? "Uploading..."
                                    : editingId
                                        ? "Update Video"
                                        : "Schedule Video"}
                        </button>

                        {editingId && (
                            <button
                                type="button"
                                className="upcoming-cancel-button"
                                onClick={resetForm}
                                disabled={loading || uploading}
                            >
                                Cancel
                            </button>
                        )}
                    </div>
                </form>
            </div>

            <div className="upcoming-admin-list">
                <div className="upcoming-list-header">
                    <h2>Scheduled Upcoming Videos</h2>
                    <span className="upcoming-count-badge">{upcomingVideos.length} video(s)</span>
                </div>

                {upcomingVideos.length === 0 ? (
                    <div className="upcoming-no-videos">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                            <line x1="16" y1="2" x2="16" y2="6" />
                            <line x1="8" y1="2" x2="8" y2="6" />
                            <line x1="3" y1="10" x2="21" y2="10" />
                        </svg>
                        <p>No upcoming videos scheduled yet</p>
                        <small>Create your first scheduled video using the form above</small>
                    </div>
                ) : (
                    <div className="upcoming-admin-video-grid">
                        {upcomingVideos.map((video) => {
                            const releaseDateTime = new Date(video.releaseDate);
                            const isSoon = releaseDateTime - now < 24 * 60 * 60 * 1000; // Within 24 hours
                            
                            return (
                                <div className="upcoming-admin-video-card" key={video.id}>
                                    <div className="upcoming-admin-video-header">
                                        <div className="upcoming-admin-video-icon">
                                            ⏰
                                        </div>
                                        <div className="upcoming-admin-video-info">
                                            <h3 title={video.title}>{video.title}</h3>
                                            <div className="video-meta">
                                                <span>
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                        <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
                                                    </svg>
                                                    {video.courseId || video.course || "—"}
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

                                    <div className="upcoming-video-status">
                                        <span className="upcoming-status scheduled">
                                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <circle cx="12" cy="12" r="10" />
                                                <polyline points="12 6 12 12 16 14" />
                                            </svg>
                                            Scheduled
                                        </span>
                                        <span className={`upcoming-release-date ${isSoon ? "soon" : ""}`}>
                                            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                                                <line x1="16" y1="2" x2="16" y2="6" />
                                                <line x1="8" y1="2" x2="8" y2="6" />
                                                <line x1="3" y1="10" x2="21" y2="10" />
                                            </svg>
                                            Releases: {releaseDateTime.toLocaleString()}
                                            {isSoon && <span className="soon-badge"> (Soon)</span>}
                                        </span>
                                    </div>

                                    <div className="upcoming-admin-video-actions">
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
                                            className={video.isPublished ? "upcoming-unpublish-button" : "upcoming-publish-button"}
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
                                            className="upcoming-delete-button"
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

export default UpcomingVideoManagement;