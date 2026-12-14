
import { useEffect, useMemo, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";

import { markVideoCompleted } from "../../Utils/trainingVideoStorage";
import { api } from "../../Utils/api";
import { COURSE_LESSONS } from "../../Utils/courseLessons";
import {
  detectVideoSource,
  getEmbedUrl,
  isIframeSource,
  getSourceLabel,
} from "../../Utils/videoSourceUtils";

import "./CourseDetails.css";

const COURSE_DETAILS = {
  "Front Office": {
    description:
      "Reservation, Check-in and Check-out",
  },

  "Point of Sale": {
    description:
      "Billing and sales operations",
  },

  Inventory: {
    description:
      "Stock and store management",
  },

  Finance: {
    description:
      "Accounting and transactions",
  },

  "General Setup": {
    description:
      "System configuration",
  },

  Reports: {
    description:
      "Learn report generation, analytics, and data visualization.",
  },
};

// Get upload date from available video properties.
const getUploadTime = (video) => {
  const date =
    video.createdAt ||
    video.CreatedAt ||
    video.uploadedAt ||
    video.uploaded_at;

  if (!date) return null;

  const timestamp = new Date(date).getTime();

  return Number.isNaN(timestamp) ? null : timestamp;
};

// FIFO: oldest uploaded video comes first.
const sortVideosFIFO = (videoList) => {
  return videoList
    .map((video, originalIndex) => ({
      ...video,
      originalIndex,
    }))
    .sort((a, b) => {
      const dateA = getUploadTime(a);
      const dateB = getUploadTime(b);

      if (dateA === null && dateB === null) {
        return a.originalIndex - b.originalIndex;
      }

      if (dateA === null) return 1;
      if (dateB === null) return -1;

      return dateA - dateB || a.originalIndex - b.originalIndex;
    })
    .map(({ originalIndex, ...video }) => video);
};

function CourseDetails() {
  // Route is /courses/:courseName (App.js) - value may be a course ID or a title.
  const { courseName } = useParams();
  const navigate = useNavigate();

  const decodedCourse = decodeURIComponent(courseName || "");
  const course =
    decodedCourse === "undefined" || decodedCourse === "null" ? "" : decodedCourse;

  const [videos, setVideos] = useState([]);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [completedVideoIds, setCompletedVideoIds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [playerError, setPlayerError] = useState(null);
  const [lessons, setLessons] = useState([]);
  const [courseInfo, setCourseInfo] = useState(null);

  // Load published videos and completion records.
  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      setLoading(true);
      setError("");

      try {
        const username = localStorage.getItem("sarvanam_logged_in_user") || "";

        // Find the course by ID (or _id) or title from the backend.
        // Tolerate API/DB failure so known static courses still render.
        const courses = await api.getCourses().catch(() => []);
        const foundCourse = courses.find(
          (c) => (c.id || c._id) === course || c.title === course
        );
        if (mounted && foundCourse) {
          setCourseInfo(foundCourse);
        } else if (
          mounted &&
          (COURSE_DETAILS[course] || COURSE_LESSONS[course])
        ) {
          setCourseInfo({
            title: course,
            description: COURSE_DETAILS[course]?.description || "",
          });
        }
        const resolvedCourseId = foundCourse?.id;
        const sidebarCourseId = `sidebar-${course}`;

            // Fetch lessons from backend if we have a valid courseId
        if (resolvedCourseId) {
          try {
            const lessonsData = await api.getLessonsByCourse(resolvedCourseId);
            if (mounted) {
              setLessons(lessonsData.map(l => l.title));
            }
          } catch (lessonErr) {
            console.error("Failed to fetch lessons:", lessonErr);
            // Fallback to hardcoded lessons
            if (mounted) {
              setLessons(COURSE_LESSONS[course] || []);
            }
          }
        } else {
          // No courseId found, use hardcoded lessons
          if (mounted) {
            setLessons(COURSE_LESSONS[course] || []);
          }
        }

        const [data, completedData] = await Promise.all([
          api.getTrainingVideos(),
          api.getCompletedVideos(username),
        ]);

        if (mounted) {
          // Check for both real courseId and sidebar- prefix (legacy data)
          const publishedVideos = data.filter(
            (video) =>
              video.isPublished &&
              video.videoUrl &&
              video.hidden !== true &&
              (!video.releaseDate || new Date(video.releaseDate) <= new Date()) &&
              (video.courseId === resolvedCourseId ||
                video.courseId === sidebarCourseId ||
                (video.course && video.course === course) ||
                (video.courseTitle && video.courseTitle === course))
          );

          setVideos(sortVideosFIFO(publishedVideos));

          setCompletedVideoIds(
            completedData
              .filter((item) => {
                const videoId = item.videoId || item; // API returns strings, IndexedDB returns objects
                return publishedVideos.some((video) => video.id === videoId);
              })
              .map((item) => item.videoId || item)
          );
        }
      } catch (err) {
        console.error("Unable to load course videos:", err);

        if (mounted) {
          setError("Unable to load course videos.");
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, [course]);

  const courseTitle = courseInfo?.title || course;
  const details = COURSE_DETAILS[courseTitle];

  const videoUrl = useMemo(() => {
    if (!selectedVideo?.videoUrl) return "";

    if (isIframeSource(selectedVideo.videoUrl)) {
      return getEmbedUrl(selectedVideo.videoUrl);
    }

    return selectedVideo.videoUrl;
  }, [selectedVideo]);

  const playerConfig = useMemo(() => {
    if (!selectedVideo?.videoUrl) return null;
    return {
      source: detectVideoSource(selectedVideo.videoUrl),
      isIframe: isIframeSource(selectedVideo.videoUrl),
      label: getSourceLabel(selectedVideo.videoUrl),
      embedUrl: getEmbedUrl(selectedVideo.videoUrl),
      originalUrl: selectedVideo.videoUrl,
    };
  }, [selectedVideo]);

  const playlist = useMemo(() => {
    return videos;
  }, [videos]);

  const currentVideoIndex = playlist.findIndex(
    (video) => video.id === selectedVideo?.id
  );

  // Check whether a video has been completed.
  const isCompleted = (videoId) => {
    return completedVideoIds.includes(videoId);
  };

  // Play selected video.
  const playVideo = (video) => {
    setSelectedVideo(video);
  };

  // Previous video in FIFO sequence.
  const playPreviousVideo = () => {
    if (currentVideoIndex > 0) {
      playVideo(playlist[currentVideoIndex - 1]);
    }
  };

  // Next video in FIFO sequence.
  const playNextVideo = () => {
    if (currentVideoIndex < playlist.length - 1) {
      playVideo(playlist[currentVideoIndex + 1]);
    }
  };

  // Mark current video completed and automatically play next.
  const handleVideoEnded = async () => {
    if (!selectedVideo) return;

    try {
      await markVideoCompleted(selectedVideo);

      setCompletedVideoIds((previous) => {
        if (previous.includes(selectedVideo.id)) {
          return previous;
        }

        return [...previous, selectedVideo.id];
      });
    } catch (err) {
      console.error(
        "Unable to save video completion:",
        err
      );
    }

    // Automatically play the next FIFO video.
    if (currentVideoIndex < playlist.length - 1) {
      playNextVideo();
    }
  };

  // Close video player.
  const closePlayer = () => {
    setSelectedVideo(null);
  };

  // Get videos belonging to a particular lesson.
  const getLessonVideos = (lesson) => {
    return videos.filter((video) => video.lesson === lesson);
  };

  // Course completion summary.
  const totalVideos = videos.length;
  const completedCount = completedVideoIds.length;

  const courseProgress =
    totalVideos > 0
      ? Math.round((completedCount / totalVideos) * 100)
      : 0;

  if (loading) {
    return (
      <div className="course-details-page">
        <h2>Loading course...</h2>
      </div>
    );
  }

  if (!courseInfo) {
    return (
      <div className="course-details-page">
        <h2>Course not found</h2>

        <button onClick={() => navigate("/")}>
          Back to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="course-details-page">

      <button
        className="course-back-button"
        onClick={() => navigate("/")}
      >
        ← Back to Dashboard
      </button>

      {/* Course Header */}
      <div className="course-details-header">

        <span className="course-details-label">
          LEARNING COURSE
        </span>

        <h1>{courseTitle}</h1>

        <p>{courseInfo?.description || details?.description}</p>

        <div className="course-details-stats">

          <div>
            <strong>{lessons.length}</strong>
            <span>Total Lessons</span>
          </div>

          <div>
            <strong>{videos.length}</strong>
            <span>Published Videos</span>
          </div>

          <div>
            <strong>{completedCount}</strong>
            <span>Completed Videos</span>
          </div>

        </div>

        {/* Course Progress */}
        <div className="course-progress-section">

          <div className="course-progress-heading">
            <strong>Course Progress</strong>
            <strong>{courseProgress}%</strong>
          </div>

          <div className="course-progress-bar">
            <div
              className="course-progress-fill"
              style={{ width: `${courseProgress}%` }}
            />
          </div>

          <p>
            {completedCount} of {totalVideos} videos completed
          </p>

        </div>

      </div>

      {/* Course Lessons */}
      <div className="course-lessons-section">

        <h2>Course Lessons</h2>

        <p className="course-lessons-subtitle">
          Select a lesson to watch its training videos.
        </p>

        {loading ? (
          <p className="course-empty-message">
            Loading lessons...
          </p>
        ) : error ? (
          <p className="course-empty-message">
            {error}
          </p>
        ) : (
          lessons.map((lesson, index) => {
            const lessonVideos = getLessonVideos(lesson);

            const lessonCompleted = lessonVideos.filter(
              (video) => isCompleted(video.id)
            ).length;

            return (
              <div
                className="course-lesson-card"
                key={lesson}
              >

                <div className="course-lesson-heading">

                  <div className="course-lesson-number">
                    {index + 1}
                  </div>

                  <div className="course-lesson-info">

                    <h3>{lesson}</h3>

                    <span>
                      {lessonVideos.length}{" "}
                      {lessonVideos.length === 1
                        ? "video"
                        : "videos"}
                      {" "} · {lessonCompleted} completed
                    </span>

                  </div>

                </div>

                {lessonVideos.length > 0 ? (
                  <div className="course-lesson-videos">

                    {lessonVideos.map((video) => (
                      <div
                        className="course-video-item"
                        key={video.id}
                      >

                        <div className="course-video-item-icon">
                          ▶
                        </div>

                        <div className="course-video-item-info">

                          <h4>
                            {video.title}

                            {isCompleted(video.id) && (
                              <span className="video-completed-label">
                                ✓ Completed
                              </span>
                            )}
                          </h4>

                          <p>
                            {video.description || "Training video"}
                          </p>

                        </div>

                        <button
                          className="course-watch-button"
                          onClick={() => playVideo(video)}
                        >
                          Watch
                        </button>

                      </div>
                    ))}

                  </div>
                ) : (
                  <p className="course-lesson-empty">
                    No published videos for this lesson yet.
                  </p>
                )}

              </div>
            );
          })
        )}

      </div>

      {/* Video Player Modal */}
      {selectedVideo && (
        <div
          className="course-video-overlay"
          onClick={closePlayer}
          role="presentation"
        >

          <div
            className="course-video-modal"
            role="dialog"
            aria-modal="true"
            aria-label={selectedVideo.title}
            onClick={(event) => event.stopPropagation()}
          >

            {/* Modal Header */}
            <div className="course-video-modal-header">

              <div>
                <span>{selectedVideo.lesson}</span>
                <h2>{selectedVideo.title}</h2>

                {isCompleted(selectedVideo.id) && (
                  <span className="video-completed-label">
                    ✓ Completed
                  </span>
                )}
              </div>

              <button
                className="course-video-close"
                onClick={closePlayer}
                aria-label="Close video"
              >
                ×
              </button>

            </div>

            <div className="course-video-layout">

              {/* Main Video */}
              <div className="course-video-main">
                <div className="course-video-watermark-container">
                  {playerConfig?.isIframe ? (
                    <div className="course-video-iframe-wrapper">
                      <iframe
                        key={selectedVideo.id}
                        className="course-video-player"
                        src={videoUrl}
                        title={playerConfig.label || "Video"}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        frameBorder="0"
                      />
                      {playerError && (
                        <div className="course-video-error">
                          <p>
                            Unable to embed {playerConfig.label} video. Please
                            check the sharing permissions or try a direct video
                            link.
                          </p>
                        </div>
                      )}
                      <div className="course-video-watermark">
                        <img
                          src={`${process.env.PUBLIC_URL || ""}/logo192.png`}
                          alt="Sarvanam Learning"
                        />
                      </div>
                    </div>
                  ) : (
                    <>
                      <video
                        key={selectedVideo.id}
                        className="course-video-player"
                        src={videoUrl}
                        controls
                        autoPlay
                        onEnded={handleVideoEnded}
                        onError={(e) => {
                          setPlayerError(
                            "Unable to play this video. The file may be unavailable or in an unsupported format."
                          );
                        }}
                      >
                        Your browser does not support video playback.
                      </video>
                      {playerError && !playerConfig?.isIframe && (
                        <div className="course-video-error">
                          <p>{playerError}</p>
                        </div>
                      )}
                      <div className="course-video-watermark">
                        <img
                          src={`${process.env.PUBLIC_URL || ""}/logo192.png`}
                          alt="Sarvanam Learning"
                        />
                      </div>
                    </>
                  )}
                </div>

                {selectedVideo.description && (
                  <p className="course-video-description">
                    {selectedVideo.description}
                  </p>
                )}

                {/* FIFO Navigation */}
                <div className="course-video-navigation">

                  <button
                    type="button"
                    onClick={playPreviousVideo}
                    disabled={currentVideoIndex <= 0}
                  >
                    ← Previous
                  </button>

                  <span>
                    Video {currentVideoIndex + 1} of{" "}
                    {playlist.length}
                  </span>

                  <button
                    type="button"
                    onClick={playNextVideo}
                    disabled={
                      currentVideoIndex === -1 ||
                      currentVideoIndex >= playlist.length - 1
                    }
                  >
                    Next →
                  </button>

                </div>

              </div>

              {/* FIFO Playlist */}
              <aside className="course-video-playlist">

                <h3>Course Playlist</h3>

                <p className="course-playlist-count">
                  {playlist.length} training videos
                </p>

                {playlist.length > 0 ? (
                  playlist.map((video, index) => (
                    <button
                      type="button"
                      key={video.id}
                      className={`course-playlist-item ${
                        selectedVideo.id === video.id
                          ? "active"
                          : ""
                      }`}
                      onClick={() => playVideo(video)}
                    >

                      <span className="course-playlist-number">
                        {index + 1}
                      </span>

                      <div>

                        <strong>{video.title}</strong>

                        <small>{video.lesson}</small>

                        {isCompleted(video.id) && (
                          <small className="video-completed-label">
                            ✓ Completed
                          </small>
                        )}

                      </div>

                      <span className="course-playlist-play">
                        {selectedVideo.id === video.id
                          ? "▶"
                          : "▷"}
                      </span>

                    </button>
                  ))
                ) : (
                  <p>No videos available.</p>
                )}

              </aside>

            </div>

          </div>

        </div>
      )}

    </div>
  );
}

export default CourseDetails;
