
import React, { useEffect, useState } from "react";
import { api } from "../../Utils/api";
import SearchInput from "../SearchInput/SearchInput";
import { fuzzyFilterSort } from "../../Utils/fuzzySearch";

import "./UserManagement.css";

const emptyForm = {
  username: "",
  name: "",
  email: "",
  password: "",
  role: "LEARNER",
  status: "ACTIVE",
};

function UserManagement({ onBack, currentUsername = "admin" }) {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("All");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [visibleCount, setVisibleCount] = useState(5);

  // Show at most 5 rows per batch; reset whenever search/filter changes
  // (clearing search restores the first 5 default rows).
  useEffect(() => {
    setVisibleCount(5);
  }, [search, roleFilter]);

  const loadUsers = async () => {
    try {
      const data = await api.getUsers();
      setUsers(data || []);
    } catch (err) {
      setError(err.message || "Failed to load users.");
    }
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const activeUsers = users.filter((user) => user.status === "ACTIVE").length;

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

  const openEditForm = (user) => {
    setForm({
      username: user.username,
      name: user.name || "",
      email: user.email || "",
      password: "",
      role: user.role,
      status: user.status,
    });
    setEditingId(user.id);
    setError("");
    setMessage("");
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    const username = form.username.trim();
    const name = form.name.trim();
    const email = form.email.trim();

    if (!username || !name || !email) {
      setError("Username, name and email are required.");
      return;
    }

    if (!editingId && !form.password.trim()) {
      setError("Password is required.");
      return;
    }

    setLoading(true);
    try {
      if (editingId) {
        await api.updateUser(editingId, {
          username,
          name,
          email,
          ...(form.password.trim() && { password: form.password }),
          role: form.role,
          status: form.status,
        });
        setMessage("User updated successfully.");
      } else {
        await api.createUser({
          username,
          name,
          email,
          password: form.password,
          role: form.role,
          status: form.status,
        });
        setMessage("User created successfully.");
      }

      await loadUsers();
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

  const handleDelete = async (user) => {
    if (user.username === currentUsername) {
      setError("You cannot delete your own account.");
      return;
    }

    const confirmed = window.confirm(
      `Are you sure you want to delete ${user.username}?`
    );

    if (!confirmed) return;

    setLoading(true);
    try {
      await api.deleteUser(user.id);
      await loadUsers();
      setMessage("User deleted successfully.");
      setError("");
    } catch (err) {
      setError(err.message || "Failed to delete user.");
    } finally {
      setLoading(false);
    }
  };

  const roleFilteredUsers = users.filter(
    (user) => roleFilter === "All" || user.role === roleFilter
  );
  const filteredUsers = fuzzyFilterSort(
    roleFilteredUsers,
    search,
    (user) => user.username || "",
    (user) => [user.name || "", user.email || ""]
  );

  return (
    <main className="user-management">
      <div className="um-header">
        <div>
          <button className="um-back" onClick={onBack}>
            ← Back to Admin
          </button>

          <h1>User Management</h1>
          <p>Manage users, account roles and access status.</p>
        </div>

        <button
          className="um-add-button"
          onClick={openAddForm}
          disabled={loading}
        >
          + Add New User
        </button>
      </div>

      <div className="um-stats">
        <div className="um-stat-card">
          <span>Total Users</span>
          <strong>{users.length}</strong>
        </div>

        <div className="um-stat-card">
          <span>Active Users</span>
          <strong>{activeUsers}</strong>
        </div>

        <div className="um-stat-card">
          <span>Trainers</span>
          <strong>
            {users.filter((user) => user.role === "TRAINER").length}
          </strong>
        </div>

        <div className="um-stat-card">
          <span>Learners</span>
          <strong>
            {users.filter((user) => user.role === "LEARNER").length}
          </strong>
        </div>
      </div>

      {message && <div className="um-success">{message}</div>}
      {error && <div className="um-error">{error}</div>}

      {showForm && (
        <form className="um-form" onSubmit={handleSubmit}>
          <h2>{editingId ? "Edit User" : "Create New User"}</h2>

          <div className="um-form-grid">
            <div className="um-field">
              <label>Username</label>
              <input
                name="username"
                value={form.username}
                onChange={handleChange}
                placeholder="Enter username"
                required
              />
            </div>

            <div className="um-field">
              <label>Full Name</label>
              <input
                name="name"
                value={form.name}
                onChange={handleChange}
                placeholder="Enter full name"
                required
              />
            </div>

            <div className="um-field">
              <label>Email</label>
              <input
                name="email"
                type="email"
                value={form.email}
                onChange={handleChange}
                placeholder="Enter email"
                required
              />
            </div>

            <div className="um-field">
              <label>
                Password {editingId && "(Leave blank to keep current password)"}
              </label>
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                placeholder={
                  editingId ? "Optional new password" : "Enter password"
                }
                required={!editingId}
              />
            </div>

            <div className="um-field">
              <label>Role</label>
              <select
                name="role"
                value={form.role}
                onChange={handleChange}
              >
                <option value="ADMIN">Admin</option>
                <option value="TRAINER">Trainer</option>
                <option value="LEARNER">Learner</option>
              </select>
            </div>

            <div className="um-field">
              <label>Account Status</label>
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

          <div className="um-form-actions">
            <button
              type="submit"
              className="um-save-button"
              disabled={loading}
            >
              {editingId ? "Update User" : "Create User"}
            </button>

            <button
              type="button"
              className="um-cancel-button"
              onClick={() => setShowForm(false)}
              disabled={loading}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <section className="um-table-section">
        <div className="um-table-header">
          <div>
            <h2>All Users</h2>
            <p>View and manage registered platform users.</p>
          </div>

          <div className="um-filters">
            <SearchInput
              placeholder="Search username..."
              ariaLabel="Search users"
              value={search}
              onChange={setSearch}
            />

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
            >
              <option value="All">All Roles</option>
              <option value="Admin">Admin</option>
              <option value="Trainer">Trainer</option>
              <option value="Learner">Learner</option>
            </select>
          </div>
        </div>

        <div className="um-table-wrapper">
          <table className="um-table">
            <thead>
              <tr>
                <th>Username</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.slice(0, visibleCount).map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="um-user-name">
                        <div className="um-avatar">
                          {(user.username || "").charAt(0).toUpperCase()}
                        </div>
                        <strong>{user.username}</strong>
                        {user.username === currentUsername && (
                          <span className="um-you">You</span>
                        )}
                      </div>
                    </td>

                    <td>{user.name || "-"}</td>

                    <td>{user.email || "-"}</td>

                    <td>
                      <span className={`um-role um-role-${(user.role || "").toLowerCase()}`}>
                        {user.role}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`um-status ${
                          user.status === "Active"
                            ? "um-active"
                            : "um-inactive"
                        }`}
                      >
                        {user.status}
                      </span>
                    </td>

                    <td>
                      <div className="um-actions">
                        <button
                          className="um-edit"
                          onClick={() => openEditForm(user)}
                          disabled={loading}
                        >
                          Edit
                        </button>

                        <button
                          className="um-delete"
                          onClick={() => handleDelete(user)}
                          disabled={
                            loading || user.username === currentUsername
                          }
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="6" className="um-empty">
                    No users found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {filteredUsers.length > visibleCount && (
          <div className="um-load-more-wrap">
            <button
              type="button"
              className="um-load-more"
              onClick={() => setVisibleCount((v) => v + 5)}
            >
              Load More ({filteredUsers.length - visibleCount} more)
            </button>
          </div>
        )}
      </section>
    </main>
  );
}

export default UserManagement;
