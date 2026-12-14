import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { api } from "../../Utils/api";

import "./AllCourses.css";

function AllCourses({ filter }) {
  const navigate = useNavigate();

  const username =
    localStorage.getItem("sarvanam_logged_in_user") || "User";

  const [courses, setCourses] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    const loadCourses = async () => {
      try {
        const [allVideos, completedVideos, allCourses] = await Promise.all([
          api.getTrainingVideos(),
          api.getCompletedVideos(username),
          api.getCourses(),
        ]);

        const now = new Date();

        const releasedVideos = allVideos.filter(
          (v) =>
            v.isPublished &&
            v.videoUrl &&
            (!v.releaseDate || new Date(v.releaseDate) <= now)
        );

        const scheduledVideos = allVideos.filter(
          (v) =>
            v.isPublished &&
            v.videoUrl &&
            v.releaseDate &&
            new Date(v.releaseDate) > now
        );

        const courseMap = {};
        releasedVideos.forEach((v) => {
          if (!courseMap[v.courseId]) {
            courseMap[v.courseId] = { released: [], scheduled: [] };
          }
          courseMap[v.courseId].released.push(v);
        });
        scheduledVideos.forEach((v) => {
          if (!courseMap[v.courseId]) {
            courseMap[v.courseId] = { released: [], scheduled: [] };
          }
          courseMap[v.courseId].scheduled.push(v);
        });

        const COURSE_COLORS = {
          "Front Office": "#0757c8",
          "Point of Sale": "#119c80",
          "Inventory": "#f45135",
          "Finance": "#ff9f1c",
          "General Setup": "#8b5cf6",
          "Application Setup": "#0757c8",
          "Banquet": "#ec4899",
          "Costing": "#06b6d4",
          "Document Center": "#84cc16",
          "House Keeping": "#f97316",
          "Marketing": "#6366f1",
          "Budget": "#14b8a6",
          "Maintainance": "#ef4444",
        };

        const COURSE_ICONS = {
          "Front Office": "▣",
          "Point of Sale": "▤",
          "Inventory": "▦",
          "Finance": "▧",
          "General Setup": "⚙",
          "Application Setup": "▣",
          "Banquet": "▣",
          "Costing": "▤",
          "Document Center": "▦",
          "House Keeping": "▧",
          "Marketing": "⚙",
          "Budget": "▣",
          "Maintainance": "▤",
        };

        let courseList = allCourses.map((c) => {
          const cm = courseMap[c.id] || { released: [], scheduled: [] };
          const completedIds = new Set(
            completedVideos
              .filter((item) => item.courseId === c.id)
              .map((item) => item.videoId)
          );

          const releasedCount = cm.released.length;
          const scheduledCount = cm.scheduled.length;
          const completedCount = cm.released.filter((v) => completedIds.has(v.id)).length;
          const totalCount = releasedCount;

          const percentage =
            totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

          return {
            id: c.id,
            title: c.title,
            description: c.description || "",
            color: COURSE_COLORS[c.title] || "#0757c8",
            icon: COURSE_ICONS[c.title] || "▣",
            releasedCount,
            scheduledCount,
            completedCount,
            totalCount,
            percentage,
          };
        });

        // Apply filter
        if (filter === "running") {
          courseList = courseList.filter((c) => c.releasedCount > 0);
        } else if (filter === "upcoming") {
          courseList = courseList.filter((c) => c.releasedCount === 0 && c.scheduledCount > 0);
        }

        if (mounted) {
          setCourses(courseList);
          setLoading(false);
        }
      } catch (error) {
        console.error("Unable to load courses:", error);
        if (mounted) {
          setLoading(false);
        }
      }
    };

    loadCourses();
  }, [filter, username]);

  const openCourse = (course) => {
    const courseKey =
      (typeof course === "string" ? course : null) ||
      course?.id ||
      course?._id ||
      course?.title;
    if (!courseKey || courseKey === "undefined" || courseKey === "null") return;
    navigate(`/courses/${encodeURIComponent(courseKey)}`);
  };

  const filterLabels = {
    running: "Current Running Courses",
    upcoming: "Upcoming Courses",
    all: "All Courses",
  };

  if (loading) {
    return (
      <main className="all-courses-page">
        <div className="page-loading">Loading courses...</div>
      </main>
    );
  }

  return (
    <main className="all-courses-page">

      <div className="page-header">
        <h1>{filterLabels[filter] || "All Courses"}</h1>
        <p className="page-subtitle">
          {filter === "running"
            ? "Courses with released lessons you can start learning now"
            : filter === "upcoming"
            ? "Courses with scheduled lessons coming soon"
            : "Browse all available courses"}
        </p>
      </div>

      {courses.length > 0 ? (
        <div className="course-list">
          {courses.map((course, index) => (
            <article
              className="course-list-item"
              key={course.id || course.title}
              onClick={() => openCourse(course)}
              style={{ cursor: "pointer" }}
            >

              <div className={`course-icon course-icon-${(index % 5) + 1}`} style={{ backgroundColor: course.color }}>
                {course.icon}
              </div>

              <div className="course-list-text">
                <h3>{course.title}</h3>
                <p>{course.description || "No description"}</p>
                {course.scheduledCount > 0 && course.releasedCount === 0 && (
                  <small style={{ color: "#c16a12" }}>
                    {course.scheduledCount} upcoming lesson(s)
                  </small>
                )}
                {course.releasedCount > 0 && (
                  <small style={{ color: "#15803d" }}>
                    {course.releasedCount} released lesson(s) · {course.percentage}% complete
                  </small>
                )}
                {course.releasedCount === 0 && course.scheduledCount === 0 && (
                  <small style={{ color: "#777" }}>
                    No lessons yet
                  </small>
                )}
              </div>

              <span className="course-arrow">›</span>

            </article>
          ))}
        </div>
      ) : (
        <div className="no-data-message">
          <div className="no-data-icon">
            {filter === "running" ? "▶" : filter === "upcoming" ? "⏳" : "📚"}
          </div>
          <p>
            {filter === "running"
              ? "No running courses available yet."
              : filter === "upcoming"
              ? "No upcoming courses scheduled."
              : "No courses available."}
          </p>
          <small>
            {filter === "running"
              ? "Lessons will appear here when videos are released in Training Video Management."
              : filter === "upcoming"
              ? "Courses will appear here when lessons are scheduled for future release."
              : "Courses will appear here when created in Course Management."}
          </small>
        </div>
      )}

    </main>
  );
}

export default AllCourses;