import { useEffect, useState } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import { api } from "../../Utils/api";

import "./SlideBar.css";

function SlideBar({ role = "Learner", isOpen = false, onClose }) {
  const navigate = useNavigate();
  const location = useLocation();

  const isAdmin = role === "ADMIN";
  const canManageTraining = isAdmin || role === "TRAINER";

  const [courses, setCourses] = useState([]);

  useEffect(() => {
    const loadCourses = async () => {
      try {
        const data = await api.getCourses();
        setCourses(data);
      } catch (error) {
        console.error("Failed to load courses for sidebar:", error);
      }
    };
    loadCourses();
  }, []);

  const handleNavigation = (item) => {
    if (item === "Dashboard") {
      navigate("/");
    } else if (item === "Administrator") {
      if (canManageTraining) navigate("/admin");
    } else if (item === "SQL") {
      if (canManageTraining) navigate("/sql");
    } else if (item === "Application Setup") {
      // Legacy item - map to General Setup or first course
      const target = courses.find(c => c.title === "General Setup") || courses[0];
      const courseKey = target?.id || target?._id || target?.title || "General Setup";
      navigate(`/courses/${encodeURIComponent(courseKey)}`);
    } else {
      // Try to find matching course; fall back to the title itself so a
      // missing/unloaded course list never produces /courses/undefined.
      const course = courses.find(c => c.title === item);
      const courseKey = course?.id || course?._id || course?.title || item;
      navigate(`/courses/${encodeURIComponent(courseKey)}`);
    }

    if (onClose) onClose();
  };

  const getActivePage = () => {
    if (location.pathname === "/") return "Dashboard";
    if (location.pathname === "/admin") return "Administrator";
    if (location.pathname === "/sql") return "SQL";

    if (location.pathname.startsWith("/courses/")) {
      const course = location.pathname.split("/courses/")[1];
      return decodeURIComponent(course);
    }

    return "";
  };

  const activePage = getActivePage();

  // Original menu items from old UI (with dynamic courses appended if not in list)
  const staticMenuItems = [
    "Dashboard",
    "Administrator",
    "SQL",
    "Application Setup",
    "Front Office",
    "Banquet",
    "Point of Sale",
    "Inventory",
    "Costing",
    "Finance",
    "Document Center",
    "House Keeping",
    "Marketing",
    "Budget",
    "Maintainance",
    "Reports",
  ];

  // Add any dynamic courses not in static list
  const dynamicCourses = courses
    .filter(c => !staticMenuItems.includes(c.title))
    .map(c => c.title);

  const menuItems = [
    ...staticMenuItems,
    ...dynamicCourses,
  ];

  return (
    <div className={`slide-bar${isOpen ? " open" : ""}`}>
      <ul>
        {menuItems.map((item) => {
          if (item === "Administrator" && !canManageTraining) {
            return null;
          }

          if (item === "SQL" && !canManageTraining) {
            return null;
          }

          return (
            <li
              key={item}
              className={activePage === item ? "active" : ""}
              onClick={() => handleNavigation(item)}
            >
              {item}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export default SlideBar;