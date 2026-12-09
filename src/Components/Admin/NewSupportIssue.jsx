
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../../Utils/api";
import "./NewSupportIssue.css";

const FIELDS = [
  "Date",
  "Client Name",
  "Issue",
  "Handler",
  "Contact Person",
  "Contact Number",
  "Status",
  "Is Bug",
  "Forwarded to",
  "Remarks",
  "Extra",
];

const STATUS_OPTIONS = [
  "Solved",
  "Closed",
  "Pending",
  "Incomplete",
  "Resolved",
  "Support Request",
  "Feature Request",
  "Next Update",
  "Feedback",
  "Training Request",
  "Licence Request",
  "Yesterday Request",
];

const normalizeStatus = (status) => {
  const value = String(status ?? "").trim();
  if (!value) return "Unassigned";
  const matched = STATUS_OPTIONS.find(
    (item) => item.toLowerCase() === value.toLowerCase()
  );
  return matched || value;
};

const normalizeBug = (value) => {
  const bug = String(value ?? "").trim().toLowerCase();
  if (["y", "yes", "true", "1"].includes(bug)) return "Y";
  if (["n", "no", "false", "0"].includes(bug)) return "N";
  return "";
};

// Map frontend form to backend payload (matches SupportIssues.jsx mapping)
function toBackendFormat(form) {
  return {
    title: form["Client Name"] || "",
    description: form.Issue || "",
    category: "General",
    priority: "MEDIUM",
    status:
      normalizeStatus(form.Status) === "Unassigned"
        ? "PENDING"
        : normalizeStatus(form.Status),
    assignedTo: form["Forwarded to"] || null,
    handler: form.Handler || "",
    contactPerson: form["Contact Person"] || "",
    contactNumber: form["Contact Number"] || "",
    isBug: normalizeBug(form["Is Bug"]) === "Y",
    remarks: form.Remarks || "",
    date: form.Date || null,
  };
}

function NewSupportIssue() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    Date: "",
    "Client Name": "",
    Issue: "",
    Handler: "",
    "Contact Person": "",
    "Contact Number": "",
    Status: "Pending",
    "Is Bug": "N",
    "Forwarded to": "",
    Remarks: "",
    Extra: "",
  });

  const handleChange = (field, value) => {
    setForm((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();

    if (!form["Client Name"].trim() || !form.Issue.trim()) {
      alert("Please enter Client Name and Issue.");
      return;
    }

    setSaving(true);
    try {
      await api.createSupportIssue(toBackendFormat(form));
      alert("Issue saved successfully!");
      navigate("/admin/issues");
    } catch (err) {
      console.error("Failed to create support issue:", err);
      alert(err.message || "Failed to save issue. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="new-issue-page">
      <div className="new-issue-heading">
        <div>
          <button
            type="button"
            className="new-issue-back"
            onClick={() => navigate("/admin/issues")}
          >
            ← Back to Issues
          </button>

          <h1>Create New Support Issue</h1>
          <p>Enter the support issue details below.</p>
        </div>
      </div>

      <form onSubmit={handleSave}>
        <div className="new-issue-grid">
          {FIELDS.map((field) => (
            <div className="new-issue-field" key={field}>
              <label>{field}</label>

              {field === "Status" ? (
                <select
                  value={form[field]}
                  onChange={(e) => handleChange(field, e.target.value)}
                >
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              ) : field === "Is Bug" ? (
                <select
                  value={form[field]}
                  onChange={(e) => handleChange(field, e.target.value)}
                >
                  <option value="N">N</option>
                  <option value="Y">Y</option>
                </select>
              ) : field === "Issue" || field === "Remarks" || field === "Extra" ? (
                <textarea
                  rows="3"
                  value={form[field]}
                  onChange={(e) => handleChange(field, e.target.value)}
                />
              ) : (
                <input
                  type={field === "Date" ? "date" : "text"}
                  value={form[field]}
                  onChange={(e) => handleChange(field, e.target.value)}
                />
              )}
            </div>
          ))}
        </div>

        <div className="new-issue-footer">
          <button
            type="button"
            className="new-issue-cancel"
            onClick={() => navigate("/admin/issues")}
          >
            Cancel
          </button>

          <button type="submit" className="new-issue-save" disabled={saving}>
            {saving ? "Saving..." : "Save Issue"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default NewSupportIssue;
