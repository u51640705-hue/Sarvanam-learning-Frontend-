
const API_BASE_URL =
  process.env.REACT_APP_API_URL || "https://sarvanam-learning-backend-production.up.railway.app/api";

function getToken() {
  if (typeof localStorage === "undefined") return null;
  return localStorage.getItem("sarvanam_token");
}

async function request(endpoint, options = {}) {
  const url = `${API_BASE_URL}${endpoint}`;
  const headers = {
    "Content-Type": "application/json",
    ...options.headers,
  };
  const token = getToken();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  const contentType = res.headers.get("content-type") || "";
  let data;
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    data = await res.text();
  }

  if (!res.ok) {
    // Auto logout on 401 Unauthorized (token expired)
    if (res.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("sarvanam_token");
        localStorage.removeItem("sarvanam_logged_in_user");
        localStorage.removeItem("sarvanam_logged_in_role");
        window.location.href = "/login";
      }
    }
    const err = new Error(
      (data && data.message) || (data && data.error) || "Request failed"
    );
    err.status = res.status;
    err.data = data;
    throw err;
  }

  return data;
}

export { API_BASE_URL };

export const api = {
  login: (email, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),

  signup: (userData) =>
    request("/auth/signup", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  getUsers: () => request("/admin/users"),

  createUser: (userData) =>
    request("/admin/users", {
      method: "POST",
      body: JSON.stringify(userData),
    }),

  updateUser: (id, userData) =>
    request(`/admin/users/${id}`, {
      method: "PUT",
      body: JSON.stringify(userData),
    }),

  deleteUser: (id) =>
    request(`/admin/users/${id}`, {
      method: "DELETE",
    }),

  getCourses: () => request("/admin/courses"),

  getCourseById: (id) => request(`/admin/courses/${id}`),

  createCourse: (courseData) =>
    request("/admin/courses", {
      method: "POST",
      body: JSON.stringify(courseData),
    }),

  updateCourse: (id, courseData) =>
    request(`/admin/courses/${id}`, {
      method: "PUT",
      body: JSON.stringify(courseData),
    }),

  deleteCourse: (id) =>
    request(`/admin/courses/${id}`, {
      method: "DELETE",
    }),

  getTrainingVideos: (params = {}) =>
    request(`/training-videos${new URLSearchParams(params).toString() ? "?" + new URLSearchParams(params).toString() : ""}`),

  getTrainingVideo: (id) => request(`/training-videos/${id}`),

  createTrainingVideo: (data) =>
    request("/training-videos", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  updateTrainingVideo: (id, data) =>
    request(`/training-videos/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  deleteTrainingVideo: (id) =>
    request(`/training-videos/${id}`, {
      method: "DELETE",
    }),

  togglePublish: (id, isPublished) =>
    request(`/training-videos/${id}/publish`, {
      method: "PUT",
      body: JSON.stringify({ isPublished }),
    }),

  getVideosByCourse: (courseId) => request(`/training-videos/course/${courseId}`),

  getLessonsByCourse: (courseId) => request(`/admin/courses/${courseId}/lessons`),

  getCompletedVideos: (username) => request(`/training-videos/completed?username=${encodeURIComponent(username)}`),

  getSupportIssues: (params = {}) =>
    request(`/support-issues${new URLSearchParams(params).toString() ? "?" + new URLSearchParams(params).toString() : ""}`),

  getSupportIssue: (id) => request(`/support-issues/${id}`),

  createSupportIssue: (data) =>
    request("/support-issues", {
      method: "POST",
      body: JSON.stringify(data),
    }),

  createSupportIssuesBatch: (issues) =>
    request("/support-issues/batch", {
      method: "POST",
      body: JSON.stringify({ issues }),
    }),

  updateSupportIssue: (id, data) =>
    request(`/support-issues/${id}`, {
      method: "PUT",
      body: JSON.stringify(data),
    }),

  getNotifications: (params = {}) =>
    request(`/notifications${new URLSearchParams(params).toString() ? "?" + new URLSearchParams(params).toString() : ""}`),

  getUnreadCount: () => request("/notifications/unread-count"),

  markNotificationRead: (id) =>
    request(`/notifications/${id}/read`, { method: "PUT" }),
};

export default api;
