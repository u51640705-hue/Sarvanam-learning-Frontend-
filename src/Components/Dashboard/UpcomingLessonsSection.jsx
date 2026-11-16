import { useNavigate } from "react-router-dom";
import { useRef, useEffect } from "react";
import useUpcomingLessons from "./useUpcomingLessons";
import "./UpcomingLessonsSection.css";

function UpcomingLessonsSection({ maxDisplay = 6 }) {
  const navigate = useNavigate();
  const { lessons, loading, error, refetch } = useUpcomingLessons();
  const scrollRef = useRef(null);

  const handleLessonClick = (lesson) => {
    if (lesson.id) {
      navigate(`/lesson/${lesson.id}`);
    }
  };

  const updateScrollIndicator = () => {
    const el = scrollRef.current;
    const indicator = el?.nextElementSibling;
    if (el && indicator) {
      const hasMore = el.scrollHeight > el.clientHeight + 5;
      const atBottom = el.scrollTop + el.clientHeight >= el.scrollHeight - 5;
      indicator.style.opacity = hasMore && !atBottom ? "1" : "0";
    }
  };

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.addEventListener("scroll", updateScrollIndicator);
      updateScrollIndicator();
    }
    window.addEventListener("resize", updateScrollIndicator);
    return () => {
      if (el) el.removeEventListener("scroll", updateScrollIndicator);
      window.removeEventListener("resize", updateScrollIndicator);
    };
  }, [lessons]);

  const renderLessons = () => {
    return lessons.map((lesson, index) => {
      // Assign accent color based on index (4-color cycle)
      const accentColors = ["#f34d3b", "#0866d6", "#00a88f", "#ff9b18"];
      const accentColor = lesson.accentColor || accentColors[index % 4];
      
      return (
        <article
          key={lesson.id}
          className="lesson-card"
          style={{ "--lesson-color": accentColor }}
          onClick={() => handleLessonClick(lesson)}
        >
          <h4>{lesson.title}</h4>
          <p>{lesson.description || "No description available"}</p>
          <span>{lesson.lesson || `Lesson ${lesson.sequence || index + 1}`}</span>
        </article>
      );
    });
  };

  // Loading state
  if (loading) {
    return (
      <section className="upcoming-section">
        <div className="upcoming-header">
          <h3>Upcoming Lessons</h3>
          <span className="lesson-count">Loading...</span>
        </div>
        <div className="upcoming-scroll" ref={scrollRef}>
          {[...Array(maxDisplay)].map((_, i) => (
            <div key={i} className="lesson-card skeleton" style={{ "--lesson-color": "#0866d6" }}>
              <div className="skeleton-title"></div>
              <div className="skeleton-desc"></div>
              <div className="skeleton-lesson"></div>
            </div>
          ))}
        </div>
        <div className="scroll-indicator">
          <span className="arrow">↓</span>
          <span>Scroll to explore more lessons</span>
        </div>
      </section>
    );
  }

  // Error state
  if (error) {
    return (
      <section className="upcoming-section">
        <div className="upcoming-header">
          <h3>Upcoming Lessons</h3>
          <span className="lesson-count">Error</span>
        </div>
        <div className="lessons-empty error">
          <p>Failed to load upcoming lessons</p>
          <button onClick={refetch}>Try Again</button>
        </div>
      </section>
    );
  }

  // Empty state
  if (lessons.length === 0) {
    return (
      <section className="upcoming-section">
        <div className="upcoming-header">
          <h3>Upcoming Lessons</h3>
          <span className="lesson-count">0 Lessons</span>
        </div>
        <div className="lessons-empty">
          <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
            <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
            <line x1="16" y1="2" x2="16" y2="6" />
            <line x1="8" y1="2" x2="8" y2="6" />
            <line x1="3" y1="10" x2="21" y2="10" />
            <path d="M8 14h8M8 18h5" />
          </svg>
          <h3>No Upcoming Lessons</h3>
          <p>Check back soon for new scheduled lessons.</p>
        </div>
      </section>
    );
  }

  return (
    <section className="upcoming-section">
      <div className="upcoming-header">
        <h3>Upcoming Lessons</h3>
        <span className="lesson-count">{lessons.length} Lessons</span>
      </div>

      <div className="upcoming-scroll" ref={scrollRef}>
        {renderLessons()}
      </div>

      <div className="scroll-indicator">
        <span className="arrow">↓</span>
        <span>Scroll to explore more lessons</span>
      </div>
    </section>
  );
}

export default UpcomingLessonsSection;