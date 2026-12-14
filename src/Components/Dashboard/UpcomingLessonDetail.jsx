import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect, useMemo } from "react";
import { api } from "../../Utils/api";
import {
  detectVideoSource,
  getEmbedUrl,
  isIframeSource,
  getSourceLabel,
} from "../../Utils/videoSourceUtils";
import "./UpcomingLessonDetail.css";

function UpcomingLessonDetail() {
  const { lessonId } = useParams();
  const navigate = useNavigate();
  const [lesson, setLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [playerError, setPlayerError] = useState(null);
  const [timeUntilRelease, setTimeUntilRelease] = useState(null);

  useEffect(() => {
    const fetchLesson = async () => {
      try {
        setLoading(true);
        const allVideos = await api.getTrainingVideos();
        const found = allVideos.find((v) => v.id === lessonId);
        if (found) {
          setLesson(found);
        } else {
          setError("Lesson not found");
        }
      } catch (err) {
        console.error("Failed to fetch lesson:", err);
        setError(err.message || "Failed to load lesson");
      } finally {
        setLoading(false);
      }
    };

    if (lessonId) {
      fetchLesson();
    }
  }, [lessonId]);

  useEffect(() => {
    if (!lesson?.releaseDate) return;

    const updateTimer = () => {
      const now = new Date();
      const release = new Date(lesson.releaseDate);
      const diff = release - now;

      if (diff <= 0) {
        setTimeUntilRelease("Available now");
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      let text = "";
      if (days > 0) text += `${days}d `;
      if (hours > 0) text += `${hours}h `;
      text += `${minutes}m`;

      setTimeUntilRelease(text);
    };

    updateTimer();
    const interval = setInterval(updateTimer, 60000);
    return () => clearInterval(interval);
  }, [lesson?.releaseDate]);

  const goBack = () => navigate(-1);

  const playerConfig = useMemo(() => {
    if (!lesson?.videoUrl) return null;
    return {
      source: detectVideoSource(lesson.videoUrl),
      isIframe: isIframeSource(lesson.videoUrl),
      label: getSourceLabel(lesson.videoUrl),
      embedUrl: getEmbedUrl(lesson.videoUrl),
      originalUrl: lesson.videoUrl,
    };
  }, [lesson?.videoUrl]);

  if (loading) {
    return (
      <main className="lesson-detail-page">
        <div className="lesson-detail-skeleton">
          <div className="skeleton-back"></div>
          <div className="skeleton-header">
            <div className="skeleton-badge"></div>
            <div className="skeleton-title"></div>
            <div className="skeleton-meta"></div>
          </div>
          <div className="skeleton-video"></div>
          <div className="skeleton-info">
            <div className="skeleton-label"></div>
            <div className="skeleton-text"></div>
            <div className="skeleton-text"></div>
          </div>
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="lesson-detail-page">
        <div className="lesson-detail-error">
          <button className="back-btn" onClick={goBack}>← Back</button>
          <h2>Unable to load lesson</h2>
          <p>{error}</p>
          <button className="retry-btn" onClick={() => window.location.reload()}>
            Try Again
          </button>
        </div>
      </main>
    );
  }

  if (!lesson) {
    return (
      <main className="lesson-detail-page">
        <div className="lesson-detail-error">
          <button className="back-btn" onClick={goBack}>← Back</button>
          <h2>Lesson not found</h2>
          <button className="retry-btn" onClick={goBack}>Go Back</button>
        </div>
      </main>
    );
  }

  const isReleased = lesson.releaseDate && new Date(lesson.releaseDate) <= new Date();
  const releaseDate = lesson.releaseDate ? new Date(lesson.releaseDate).toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) : "TBA";

  const lessonNumber = lesson.lesson
    ? `Lesson ${lesson.lesson.replace(/\D/g, "")}`
    : "Lesson";

  return (
    <main className="lesson-detail-page">
      <button className="back-btn" onClick={goBack}>
        ← Back to Upcoming Lessons
      </button>

      <article className="lesson-detail-card">
        <header className="lesson-header">
          <span className={`lesson-badge ${lesson.status || "upcoming"}`}>
            {isReleased ? "Available" : "Upcoming"}
          </span>
          <h1 className="lesson-title">{lesson.title}</h1>
          <div className="lesson-meta">
            <span className="lesson-course">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
              </svg>
              {lesson.course || lesson.courseTitle || "General"}
            </span>
            <span className="lesson-number">{lessonNumber}</span>
          </div>
        </header>

        <section className="lesson-video-section">
          <div className="video-container">
            {isReleased && lesson.videoUrl ? (
              <div className="video-player">
                <div className="course-video-watermark-container">
                  {playerConfig?.isIframe ? (
                    <>
                      <iframe
                        className="lesson-video"
                        src={playerConfig.embedUrl}
                        title={playerConfig.label || "Video"}
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                        frameBorder="0"
                      />
                      {playerError && (
                        <div className="video-error">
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
                    </>
                  ) : (
                    <>
                      <video
                        controls
                        src={playerConfig?.embedUrl || lesson.videoUrl}
                        poster={lesson.thumbnailUrl}
                        className="lesson-video"
                        onError={(e) => {
                          setPlayerError(
                            "Unable to play this video. The file may be unavailable or in an unsupported format."
                          );
                        }}
                      >
                        Your browser does not support the video tag.
                      </video>
                      {playerError && !playerConfig?.isIframe && (
                        <div className="video-error">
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
              </div>
            ) : (
              <div className="video-placeholder">
                {lesson.thumbnailUrl && (
                  <img src={lesson.thumbnailUrl} alt={lesson.title} className="placeholder-thumbnail" />
                )}
                <div className="placeholder-overlay">
                  <div className="coming-soon-badge">Coming Soon</div>
                  <div className="play-icon">
                    <svg width="64" height="64" viewBox="0 0 24 24" fill="currentColor">
                      <polygon points="5,3 19,12 5,21" />
                    </svg>
                  </div>
                  <p className="release-info">
                    {isReleased ? "Video will be available shortly" : `Releases on ${releaseDate}`}
                  </p>
                  {timeUntilRelease && !isReleased && (
                    <p className="countdown">Available in {timeUntilRelease}</p>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="lesson-info">
          <h2 className="section-label">About this lesson</h2>
          <p className="lesson-description">
            {lesson.description || "No description available for this lesson."}
          </p>

          <div className="lesson-details">
            <div className="detail-item">
              <span className="detail-label">Status</span>
              <span className={`detail-value ${lesson.status || "upcoming"}`}>
                {isReleased ? "Released" : "Scheduled"}
              </span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Release Date</span>
              <span className="detail-value">{releaseDate}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Course</span>
              <span className="detail-value">{lesson.course || lesson.courseTitle || "General"}</span>
            </div>
            <div className="detail-item">
              <span className="detail-label">Lesson</span>
              <span className="detail-value">{lessonNumber}</span>
            </div>
          </div>
        </section>

        {!isReleased && (
          <div className="notify-section">
            <p>This lesson will be available on <strong>{releaseDate}</strong>.</p>
            <button className="notify-btn" disabled>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9" />
                <path d="M13.73 21a2 2 0 0 1-3.46 0" />
              </svg>
              Notify me when available
            </button>
          </div>
        )}
      </article>
    </main>
  );
}

export default UpcomingLessonDetail;