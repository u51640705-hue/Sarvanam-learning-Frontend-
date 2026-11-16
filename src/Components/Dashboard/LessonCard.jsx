import "./LessonCard.css";

function LessonCard({ lesson, onClick }) {
  const statusConfig = {
    upcoming: { label: "Upcoming", className: "status-upcoming" },
    published: { label: "Published", className: "status-published" },
    completed: { label: "Completed", className: "status-completed" },
    draft: { label: "Draft", className: "status-draft" },
  };

  const status = statusConfig[lesson.status] || statusConfig.upcoming;
  const accentColor = lesson.accentColor || "#0757c8";

  const formatDate = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr);
    return date.toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
  };

  return (
    <article
      className="lesson-card"
      style={{ borderTopColor: accentColor }}
      onClick={() => onClick?.(lesson)}
    >
      <div className="lesson-header">
        <span className="lesson-sequence" style={{ backgroundColor: accentColor }}>
          {lesson.sequence || lesson.lessonNum || ""}
        </span>
        <span className={`lesson-status ${status.className}`}>
          {status.label}
        </span>
      </div>

      <div className="lesson-body">
        <h3 className="lesson-title">{lesson.title}</h3>
        <p className="lesson-description">{lesson.description}</p>
      </div>

      <div className="lesson-footer">
        {lesson.category && <span className="lesson-category">{lesson.category}</span>}
        {lesson.releaseDate && (
          <span className="lesson-date">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
            {formatDate(lesson.releaseDate)}
          </span>
        )}
      </div>

      {lesson.thumbnail && (
        <div className="lesson-thumbnail" style={{ backgroundImage: `url(${lesson.thumbnail})` }} />
      )}
    </article>
  );
}

export default LessonCard;