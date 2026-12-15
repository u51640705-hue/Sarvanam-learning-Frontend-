
import React, { useEffect, useState } from "react";
import { api } from "../../Utils/api";
import SearchInput from "../SearchInput/SearchInput";
import { fuzzyFilterSort } from "../../Utils/fuzzySearch";

import "./CourseManagement.css";

const emptyForm = {
  title: "",
  description: "",
  trainerId: "",
  status: "ACTIVE",
  lessons: [],
};

function CourseManagement({ onBack, role = "Learner" }) {
  const isAdmin = role === "ADMIN";

  const [courses, setCourses] = useState([]);
  const [trainers, setTrainers] = useState([]);
  const [userMap, setUserMap] = useState({});
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(5);

  // Show at most 5 rows per batch; reset whenever search/filter changes
  // (clearing search restores the first 5 default rows).
  useEffect(() => {
    setVisibleCount(5);
  }, [search, statusFilter]);

  // Lesson form state
  const [lessonForm, setLessonForm] = useState({ title: "", description: "" });
  const [editingLessonIndex, setEditingLessonIndex] = useState(-1);

  const loadUsers = async () => {
    try {
      const users = await api.getUsers();
      const userList = users || [];
      const map = {};
      userList.forEach((u) => {
        map[u.id] = u;
      });
      setUserMap(map);
      const activeTrainers = userList.filter(
        (user) => user.role === "TRAINER" && user.status === "ACTIVE"
      );
      setTrainers(activeTrainers);
    } catch (err) {
      setError(err.message || "Failed to load users.");
    }
  };

  const loadCourses = async () => {
    try {
      const data = await api.getCourses();
      setCourses(data || []);
    } catch (err) {
      setError(err.message || "Failed to load courses.");
    }
  };

  useEffect(() => {
    loadUsers();
    loadCourses();
  }, []);

  const activeCourses = courses.filter((course) => course.status === "ACTIVE").length;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((previous) => ({ ...previous, [name]: value }));
  };

  const openAddForm = () => {
    setForm(emptyForm);
    setEditingId(null);
    setError("");
    setMessage("");
    setShowForm(true);
  };

  const openEditForm = async (course) => {
    setError("");
    setMessage("");
    try {
      // Fetch full course with lessons
      const courseWithLessons = await api.getCourseById(course.id);
      setForm({
        title: courseWithLessons.title || "",
        description: courseWithLessons.description || "",
        trainerId: courseWithLessons.trainerId || "",
        status: courseWithLessons.status || "ACTIVE",
        lessons: courseWithLessons.lessons ? [...courseWithLessons.lessons] : [],
      });
      setEditingId(course.id);
      setShowForm(true);
    } catch (err) {
      setError(err.message || "Failed to load course details.");
    }
  };

  // Lesson management functions
  const handleLessonChange = (e) => {
    const { name, value } = e.target;
    setLessonForm((prev) => ({ ...prev, [name]: value }));
  };

  const addLesson = () => {
    const { title, description } = lessonForm;
    if (!title.trim()) {
      setError("Lesson title is required.");
      return;
    }

    const newLesson = {
      id: `temp-${Date.now()}`, // Temporary ID for new lessons
      title: title.trim(),
      description: description.trim(),
      displayOrder: form.lessons.length,
      status: "ACTIVE",
    };

    setForm((prev) => ({
      ...prev,
      lessons: [...prev.lessons, newLesson],
    }));

    setLessonForm({ title: "", description: "" });
    setEditingLessonIndex(-1);
  };

  const editLesson = (index) => {
    const lesson = form.lessons[index];
    setLessonForm({
      title: lesson.title,
      description: lesson.description || "",
    });
    setEditingLessonIndex(index);
  };

  const updateLesson = () => {
    const { title, description } = lessonForm;
    if (!title.trim()) {
      setError("Lesson title is required.");
      return;
    }

    if (editingLessonIndex >= 0 && editingLessonIndex < form.lessons.length) {
      setForm((prev) => {
        const newLessons = [...prev.lessons];
        newLessons[editingLessonIndex] = {
          ...newLessons[editingLessonIndex],
          title: title.trim(),
          description: description.trim(),
        };
        return { ...prev, lessons: newLessons };
      });
    }

    setLessonForm({ title: "", description: "" });
    setEditingLessonIndex(-1);
  };

  const removeLesson = (index) => {
    if (window.confirm("Are you sure you want to remove this lesson?")) {
      setForm((prev) => ({
        ...prev,
        lessons: prev.lessons.filter((_, i) => i !== index).map((l, idx) => ({
          ...l,
          displayOrder: idx,
        })),
      }));
    }
  };

  const moveLessonUp = (index) => {
    if (index > 0) {
      setForm((prev) => {
        const newLessons = [...prev.lessons];
        [newLessons[index - 1], newLessons[index]] = [
          { ...newLessons[index], displayOrder: index - 1 },
          { ...newLessons[index - 1], displayOrder: index },
        ];
        return { ...prev, lessons: newLessons };
      });
    }
  };

  const moveLessonDown = (index) => {
    if (index < form.lessons.length - 1) {
      setForm((prev) => {
        const newLessons = [...prev.lessons];
        [newLessons[index], newLessons[index + 1]] = [
          { ...newLessons[index + 1], displayOrder: index },
          { ...newLessons[index], displayOrder: index + 1 },
        ];
        return { ...prev, lessons: newLessons };
      });
    }
  };

  const cancelLessonEdit = () => {
    setLessonForm({ title: "", description: "" });
    setEditingLessonIndex(-1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const title = form.title.trim();
    const description = form.description.trim();

    if (!title) {
      setError("Course title is required.");
      return;
    }

    if (isAdmin && !form.trainerId.trim()) {
      setError("Trainer is required.");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        title,
        description,
        ...(form.trainerId.trim() && { trainerId: form.trainerId }),
        ...(form.status && { status: form.status }),
        lessons: form.lessons.map((l, idx) => ({
          ...l,
          displayOrder: l.displayOrder !== undefined ? l.displayOrder : idx,
          id: l.id && !l.id.startsWith("temp-") ? l.id : undefined, // Only send real IDs
        })),
      };

      if (editingId) {
        await api.updateCourse(editingId, payload);
        setMessage("Course updated successfully.");
      } else {
        await api.createCourse(payload);
        setMessage("Course created successfully.");
      }

      await loadCourses();
      setShowForm(false);
      setForm(emptyForm);
      setEditingId(null);
    } catch (err) {
      setError(
        (err.data && err.data.message) || err.message || "Something went wrong."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (course) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete the course "${course.title}"?`
    );

    if (!confirmed) return;

    setLoading(true);
    try {
      await api.deleteCourse(course.id);
      await loadCourses();
      setMessage("Course deleted successfully.");
      setError("");
    } catch (err) {
      setError(err.message || "Failed to delete course.");
    } finally {
      setLoading(false);
    }
  };

  const statusFilteredCourses = courses.filter(
    (course) => statusFilter === "All" || course.status === statusFilter
  );
  const filteredCourses = fuzzyFilterSort(
    statusFilteredCourses,
    search,
    (course) => course.title || "",
    (course) => [course.description || ""]
  );

  const getTrainerName = (trainerId) => {
    if (!trainerId) return "Unassigned";
    const user = userMap[trainerId];
    return user ? `${user.name || user.username}` : "Unassigned";
  };

  return (
    <main className="course-management">
      <div className="cm-header">
        <div>
          <button className="cm-back" onClick={onBack}>
            ← Back to Admin
          </button>

          <h1>Course Management</h1>
          <p>
            Manage courses, assign trainers and track course status.
          </p>
        </div>

        {isAdmin && (
          <button
            className="cm-add-button"
            onClick={openAddForm}
            disabled={loading}
          >
            + Add New Course
          </button>
        )}
      </div>

      <div className="cm-stats">
        <div className="cm-stat-card">
          <span>Total Courses</span>
          <strong>{courses.length}</strong>
        </div>

        <div className="cm-stat-card">
          <span>Active Courses</span>
          <strong>{activeCourses}</strong>
        </div>

        <div className="cm-stat-card">
          <span>Available Trainers</span>
          <strong>{trainers.length}</strong>
        </div>
      </div>

      {message && <div className="cm-success">{message}</div>}
      {error && <div className="cm-error">{error}</div>}

      {showForm && (
        <form className="cm-form" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit Course" : "Create New Course"}</h2>

          <div className="cm-form-grid">
            <div className="cm-field">
              <label>Course Title</label>
              <input
                name="title"
                value={form.title}
                onChange={handleChange}
                placeholder="Enter course title"
                required
              />
            </div>

            <div className="cm-field">
              <label>Description</label>
              <textarea
                name="description"
                value={form.description}
                onChange={handleChange}
                placeholder="Enter course description"
                rows={3}
              />
            </div>

            {isAdmin && (
              <div className="cm-field">
                <label>Assign Trainer</label>
                <select
                  name="trainerId"
                  value={form.trainerId}
                  onChange={handleChange}
                  required
                >
                  <option value="">Select a trainer</option>
                  {trainers.map((trainer) => (
                    <option key={trainer.id} value={trainer.id}>
                      {trainer.name || trainer.username} ({trainer.username})
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="cm-field">
              <label>Course Status</label>
              <select
                name="status"
                value={form.status}
                onChange={handleChange}
              >
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </select>
            </div>
          </div>

          {/* Course Lessons Section */}
          {isAdmin && (
            <div className="cm-lessons-section">
              <div className="cm-lessons-header">
                <h3>Course Lessons</h3>
                <p className="cm-lessons-hint">
                  Add, edit, reorder, or remove lessons for this course.
                </p>
              </div>

              <div className="cm-lesson-form">
                {editingLessonIndex >= 0 ? (
                  <div className="cm-lesson-edit-row">
                    <input
                      type="text"
                      name="title"
                      value={lessonForm.title}
                      onChange={handleLessonChange}
                      placeholder="Lesson title"
                      required
                    />
                    <input
                      type="text"
                      name="description"
                      value={lessonForm.description}
                      onChange={handleLessonChange}
                      placeholder="Lesson description (optional)"
                    />
                    <button
                      type="button"
                      className="cm-lesson-save"
                      onClick={updateLesson}
                    >
                      Save
                    </button>
                    <button
                      type="button"
                      className="cm-lesson-cancel"
                      onClick={cancelLessonEdit}
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="cm-lesson-add-row">
                    <input
                      type="text"
                      name="title"
                      value={lessonForm.title}
                      onChange={handleLessonChange}
                      placeholder="Lesson title"
                    />
                    <input
                      type="text"
                      name="description"
                      value={lessonForm.description}
                      onChange={handleLessonChange}
                      placeholder="Lesson description (optional)"
                    />
                    <button
                      type="button"
                      className="cm-lesson-add"
                      onClick={addLesson}
                    >
                      Add Lesson
                    </button>
                  </div>
                )}
              </div>

              <div className="cm-lessons-list">
                {form.lessons.length === 0 ? (
                  <p className="cm-lessons-empty">No lessons added yet.</p>
                ) : (
                  form.lessons.map((lesson, index) => (
                    <div key={lesson.id} className="cm-lesson-item">
                      <span className="cm-lesson-order">{index + 1}</span>
                      <div className="cm-lesson-info">
                        <strong>{lesson.title}</strong>
                        {lesson.description && (
                          <span className="cm-lesson-desc">{lesson.description}</span>
                        )}
                      </div>
                      <div className="cm-lesson-actions">
                        <button
                          type="button"
                          className="cm-lesson-move"
                          onClick={() => moveLessonUp(index)}
                          disabled={index === 0}
                          title="Move up"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          className="cm-lesson-move"
                          onClick={() => moveLessonDown(index)}
                          disabled={index === form.lessons.length - 1}
                          title="Move down"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          className="cm-lesson-edit"
                          onClick={() => editLesson(index)}
                          title="Edit"
                        >
                          ✎
                        </button>
                        <button
                          type="button"
                          className="cm-lesson-delete"
                          onClick={() => removeLesson(index)}
                          title="Remove"
                        >
                          ✕
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          <div className="cm-form-actions">
            <button
              type="submit"
              className="cm-save-button"
              disabled={loading}
            >
              {editingId ? "Update Course" : "Create Course"}
            </button>

            <button
              type="button"
              className="cm-cancel-button"
              onClick={() => setShowForm(false)}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="cm-table-section">
        <div className="cm-table-header">
          <div>
            <h2>All Courses</h2>
            <p>
              {isAdmin
                ? "View and manage all platform courses."
                : "View your assigned courses."}
            </p>
          </div>

          <div className="cm-filters">
            <SearchInput
              placeholder="Search course title..."
              ariaLabel="Search courses"
              value={search}
              onChange={setSearch}
            />

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </select>
          </div>
        </div>

        <div className="cm-table-wrapper">
          <table className="cm-table">
            <thead>
              <tr>
                <th>Title</th>
                <th>Description</th>
                <th>Trainer</th>
                <th>Status</th>
                {isAdmin && <th>Actions</th>}
              </tr>
            </thead>

            <tbody>
              {filteredCourses.length > 0 ? (
                filteredCourses.slice(0, visibleCount).map((course) => (
                  <tr key={course.id}>
                    <td>
                      <div className="cm-course-title">
                        <strong>{course.title}</strong>
                      </div>
                    </td>

                    <td>{course.description || "-"}</td>

                    <td>
                      <div className="cm-trainer">
                        {getTrainerName(course.trainerId) || "Unassigned"}
                      </div>
                    </td>

                    <td>
                      <span
                        className={`cm-status ${
                          course.status === "ACTIVE"
                            ? "cm-active"
                            : "cm-inactive"
                        }`}
                      >
                        {course.status}
                      </span>
                    </td>

                    {isAdmin && (
                      <td>
                        <div className="cm-actions">
                          <button
                            className="cm-edit"
                            onClick={() => openEditForm(course)}
                            disabled={loading}
                          >
                            Edit
                          </button>

                          <button
                            className="cm-delete"
                            onClick={() => handleDelete(course)}
                            disabled={loading}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={isAdmin ? 5 : 4} className="cm-empty">
                    No courses found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredCourses.length > visibleCount && (
          <div className="cm-load-more-wrap">
            <button
              type="button"
              className="cm-load-more"
              onClick={() => setVisibleCount((v) => v + 5)}
            >
              Load More ({filteredCourses.length - visibleCount} more)
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default CourseManagement;
