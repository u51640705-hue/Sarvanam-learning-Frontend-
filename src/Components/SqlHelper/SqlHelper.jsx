import "./SqlHelper.css";

// HMS Support Query Helper (standalone static page in public/) embedded
// full-screen. Route access is gated to ADMIN/TRAINER in App.js.
function SqlHelper() {
  return (
    <main className="sql-helper">
      <iframe
        className="sql-helper-frame"
        src="/hms_support_query_helper.html"
        title="HMS Support Query Helper"
      />
    </main>
  );
}

export default SqlHelper;
