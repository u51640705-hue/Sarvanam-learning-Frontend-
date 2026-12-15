import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { api } from "../../Utils/api";
import UpcomingLessonsSection from "./UpcomingLessonsSection";

import "./Dashboard.css";

// Collapse duplicate notifications for the same video (e.g. a NEW_VIDEO and
// a RELEASED entry, whose messages differ) into a single entry, keeping the
// first (newest) occurrence. Falls back to the normalized message text.
function dedupeNotifications(list) {
  const seen = new Set();
  const unique = [];
  for (const notif of list || []) {
    const key =
      notif.videoId ||
      (notif.message || notif.title || "").trim().toLowerCase().replace(/\s+/g, " ") ||
      notif.id;
    if (seen.has(key)) continue;
    seen.add(key);
    unique.push(notif);
  }
  return unique;
}

function Dashboard() {
  const navigate = useNavigate();

  const username =
    localStorage.getItem("sarvanam_logged_in_user") || "admin";

  const [courseProgress, setCourseProgress] = useState({});
  const [loadingProgress, setLoadingProgress] = useState(true);
  const [courses, setCourses] = useState([]);
  const [runningCourses, setRunningCourses] = useState([]);
  const [notifications, setNotifications] = useState([]);
  const [loadingNotifications, setLoadingNotifications] = useState(true);

  const openCourse = (course) => {
    const courseKey =
      (typeof course === "string" ? course : null) ||
      course?.id ||
      course?._id ||
      course?.title;
    if (!courseKey || courseKey === "undefined" || courseKey === "null") return;
    navigate(`/courses/${encodeURIComponent(courseKey)}`);
  };

  useEffect(() => {
    let mounted = true;

    const loadDashboardData = async () => {
      try {
        const [allVideos, completedVideos, allCourses, notifData] = await Promise.all([
          api.getTrainingVideos(),
          api.getCompletedVideos(username).catch(() => []),
          api.getCourses(),
          api.getNotifications({ limit: 30 }).catch(() => []),
        ]);

        const now = new Date();

        // Filter published + released videos for learners (exclude hidden)
        const releasedVideos = allVideos.filter(
          (v) =>
            v.isPublished &&
            v.videoUrl &&
            v.hidden !== true &&
            (!v.releaseDate || new Date(v.releaseDate) <= now)
        );

        // Upcoming (scheduled) videos (exclude hidden)
        const scheduledVideos = allVideos.filter(
          (v) =>
            v.isPublished &&
            v.videoUrl &&
            v.hidden !== true &&
            v.releaseDate &&
            new Date(v.releaseDate) > now
        );

        // Course color mapping
        const COURSE_COLORS = {
          "Front Office": "#0757c8",
          "Point of Sale": "#f45135",
          "Inventory": "#ef4444",
          "Finance": "#06b6d4",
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

        // Build a lookup for course title by courseId (for API courses)
        const courseIdToTitle = {};
        allCourses.forEach(c => { courseIdToTitle[c.id] = c.title; });

        // Group videos by course title
        const courseMap = {};
        
        const getCourseTitleFromVideo = (v) => {
          // For sidebar courses, courseId is like "sidebar-Reports"
          // For API courses, courseId is the actual ID
          if (v.courseId && v.courseId.startsWith("sidebar-")) {
            return v.courseId.replace("sidebar-", "");
          }
          // Fallback: use course field or lookup by courseId
          return v.course || courseIdToTitle[v.courseId] || "";
        };

        releasedVideos.forEach((v) => {
          const courseTitle = getCourseTitleFromVideo(v);
          if (!courseTitle) return;
          if (!courseMap[courseTitle]) {
            courseMap[courseTitle] = { released: [], scheduled: [] };
          }
          courseMap[courseTitle].released.push(v);
        });
        
        scheduledVideos.forEach((v) => {
          const courseTitle = getCourseTitleFromVideo(v);
          if (!courseTitle) return;
          if (!courseMap[courseTitle]) {
            courseMap[courseTitle] = { released: [], scheduled: [] };
          }
          courseMap[courseTitle].scheduled.push(v);
        });

        // Build course list from API courses only
        const courseList = allCourses.map((c) => {
          const cm = courseMap[c.title] || { released: [], scheduled: [] };
          const completedIds = new Set(
            completedVideos
              .filter((item) => {
                const itemCourseTitle = getCourseTitleFromVideo({ courseId: item.courseId, course: item.course });
                return itemCourseTitle === c.title;
              })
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
            nextRelease: cm.scheduled.length > 0
              ? Math.min(...cm.scheduled.map((s) => new Date(s.releaseDate).getTime()))
              : null,
          };
        });

        // Running courses: at least 1 released video
        const running = courseList.filter((c) => c.releasedCount > 0);

        // Upcoming lessons grouped by course with lesson numbers
        const upcomingLessonsByCourse = {};
        scheduledVideos.forEach((v) => {
          const courseTitle = getCourseTitleFromVideo(v);
          if (!courseTitle) return;
          
          // Find the API course for this title
          const course = allCourses.find(c => c.title === courseTitle);
          if (!course) return;

          if (!upcomingLessonsByCourse[course.id]) {
            upcomingLessonsByCourse[course.id] = {
              courseId: course.id,
              courseTitle: course.title,
              courseDescription: course.description || "",
              color: COURSE_COLORS[course.title] || "#0757c8",
              lessons: [],
            };
          }
          
          // Extract lesson number from lesson field (e.g., "Lesson 1" -> 1)
          let lessonNum = 1;
          if (v.lesson) {
            const match = v.lesson.match(/(\d+)/);
            if (match) lessonNum = parseInt(match[1], 10);
          }
          
          upcomingLessonsByCourse[course.id].lessons.push({
            title: v.title,
            lesson: v.lesson || `Lesson ${lessonNum}`,
            lessonNum,
            releaseDate: v.releaseDate,
            color: COURSE_COLORS[course.title] || "#0757c8",
          });
        });

        // Sort lessons by lesson number
        Object.values(upcomingLessonsByCourse).forEach(course => {
          course.lessons.sort((a, b) => a.lessonNum - b.lessonNum);
        });

        if (mounted) {
          setCourses(courseList);
          setRunningCourses(running);
          setNotifications(dedupeNotifications(Array.isArray(notifData) ? notifData : []).slice(0, 10));

          // Progress for display cards
          const progressData = {};
          courseList.forEach((c) => {
            progressData[c.title] = {
              percentage: c.percentage,
              completedCount: c.completedCount,
              totalCount: c.totalCount,
            };
          });
          setCourseProgress(progressData);
          setLoadingProgress(false);
          setLoadingNotifications(false);
        }
      } catch (error) {
        console.error("Unable to load dashboard data:", error);
        if (mounted) {
          setLoadingProgress(false);
          setLoadingNotifications(false);
        }
      }
    };

    loadDashboardData();

    const handleProgressUpdate = () => {
      loadDashboardData();
    };

    window.addEventListener("trainingProgressUpdated", handleProgressUpdate);

    return () => {
      mounted = false;
      window.removeEventListener("trainingProgressUpdated", handleProgressUpdate);
    };
  }, [username]);

  // Default courses to show if no running courses (matching reference UI exactly)
  const defaultRunningCourses = [
    { title: "Front Office", description: "Reservation and guest management", color: "#0757c8", icon: "▣", percentage: 0, completedCount: 0, totalCount: 0 },
    { title: "Point of Sale", description: "Billing and sales operations", color: "#f45135", icon: "▤", percentage: 0, completedCount: 0, totalCount: 0 },
    { title: "Inventory", description: "Stock and GRN management", color: "#ef4444", icon: "▦", percentage: 0, completedCount: 0, totalCount: 0 },
    { title: "Finance", description: "Vouchers and financial reports", color: "#06b6d4", icon: "▧", percentage: 0, completedCount: 0, totalCount: 0 },
  ];

  // Default course navigation if no courses (matching reference UI exactly - middle column)
  const defaultCourseNavigation = [
    { title: "Front Office", description: "Reservation, Check-in and Check-out", color: "#0757c8", icon: "▣" },
    { title: "Point of Sale", description: "Billing and sales operations", color: "#f45135", icon: "▤" },
    { title: "Inventory", description: "Stock and store management", color: "#ef4444", icon: "▦" },
    { title: "Finance", description: "Accounting and transactions", color: "#06b6d4", icon: "▧" },
    { title: "General Setup", description: "System configuration", color: "#8b5cf6", icon: "⚙" },
  ];

  return (
    <main className="dashboard">

      {/* Welcome Section */}
      <section className="welcome-dashboard">
        <div>
          <h1>Welcome, {username}!</h1>

          <p>
            Welcome to Sarvanam Learning Platform.
            Learn more and improve your skills every day.
          </p>
        </div>

        <div className="welcome-decoration">✦</div>
      </section>

      {/* Current Running Courses */}
      <section className="courses-section">

<div className="section-heading">
          <h2>Current Running Courses</h2>
        </div>

        <div className="course-grid-wrapper">
          <div className="course-grid">
            {(runningCourses.length > 0 ? runningCourses : defaultRunningCourses).map((course) => {
            const progress = courseProgress[course.title] || {
              percentage: course.percentage || 0,
              completedCount: course.completedCount || 0,
              totalCount: course.totalCount || 0,
            };

            return (
              <article
                className="course-card"
                key={course.id || course.title}
                onClick={() => openCourse(course)}
                style={{ cursor: "pointer" }}
              >

                <div
                  className="course-label"
                  style={{ backgroundColor: course.color }}
                >
                  {course.title}
                </div>

                <h3>{course.description}</h3>

                <div className="course-footer">
                  <span>Learning progress</span>

                  <strong>
                    {loadingProgress
                      ? "..."
                      : `${progress.percentage}%`}
                  </strong>
                </div>

                <div className="progress-track">
                  <div
                    className="progress-fill"
                    style={{
                      width: `${progress.percentage}%`,
                      backgroundColor: course.color,
                    }}
                  />
                </div>

                <small className="course-progress-count">
                  {loadingProgress
                    ? "Loading progress..."
                    : `${progress.completedCount} of ${progress.totalCount} videos completed`}
                </small>

              </article>
            );
          })}

        </div>
      </div>
    </section>

      {/* Dashboard Bottom Sections - 3 columns */}
      <section className="dashboard-bottom">

        {/* Upcoming Lessons - Left Column */}
        <div className="dashboard-panel upcoming-panel">
          <UpcomingLessonsSection maxDisplay={6} />
        </div>

{/* Course Navigation - Middle Column */}
        <div className="dashboard-panel course-panel">
          <div className="course-section">
            <div className="section-header">
              <h3>Course</h3>
              <span className="course-count">
                {(courses.length > 0 ? courses : defaultCourseNavigation).length} Courses
              </span>
            </div>

            <div className="course-scroll">
              {(courses.length > 0 ? courses : defaultCourseNavigation).map((course, index) => (
                <article
                  className="course-list-item"
                  key={course.id || course.title}
                  onClick={() => openCourse(course)}
                  style={{ cursor: "pointer" }}
                >
                  <div className="course-icon">
                    {course.icon}
                  </div>
                  <div className="course-list-text">
                    <h3>{course.title}</h3>
                    <p>{course.description || "No description"}</p>
                  </div>
                  <span className="course-arrow">›</span>
</article>
              ))}

            </div>

            <div className="scroll-hint">
              <span>↓</span> Scroll down
            </div>
          </div>
        </div>

      {/* Recent Notifications - Right Column */}
        <div className="dashboard-panel notification-panel">
          <div className="section-heading">
            <h2>Recent Notifications</h2>
            <span className="course-count">
              {notifications.length}{" "}
              {notifications.length === 1 ? "Notification" : "Notifications"}
            </span>
          </div>

          <div className="notification-scroll">
            {loadingNotifications ? (
              <p className="notification-empty">Loading notifications...</p>
            ) : notifications.length === 0 ? (
              <p className="notification-empty">No notifications yet.</p>
            ) : (
              notifications.map((notif, index) => (
                <article
                  className="notification-item"
                  key={notif.id || index}
                  onClick={() => notif.link && (window.location.href = notif.link)}
                  style={{ cursor: notif.link ? "pointer" : "default", opacity: notif.isRead ? 0.6 : 1 }}
                >
                  <div className="notification-icon">
                    <span>🔔</span>
                  </div>
                  <div className="notification-text">
                    <p>{notif.message || notif.title}</p>
                    <small>
                      {notif.createdAt
                        ? new Date(notif.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
                        : ""}
                    </small>
                  </div>
                  {notif.link && <span className="notification-arrow">›</span>}
                </article>
              ))
            )}
          </div>

          {notifications.length > 0 && (
            <div className="scroll-hint">
              <span>↓ </span> Scroll down
            </div>
          )}

        </div>

      </section>

    </main>
  );
}

export default Dashboard;