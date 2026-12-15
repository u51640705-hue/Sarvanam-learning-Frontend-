
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IoSearchCircle, IoChatbubbles, IoMenu } from "react-icons/io5";
import { api } from "../../Utils/api";
import "./NavBar.css";

function NavBar({ username, onLogout, onMenuClick }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const requestIdRef = useRef(0);

  // Debounced server-side search (~300ms). Queries under 2 characters never
  // call the API (strict rule). Stale responses are discarded via requestIdRef.
  useEffect(() => {
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setResults([]);
      setLoading(false);
      setError("");
      setHighlighted(-1);
      return;
    }

    const requestId = ++requestIdRef.current;
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await api.getTrainingVideos({ search: trimmed });
        if (requestIdRef.current !== requestId) return;
        const list = Array.isArray(data) ? data : [];
        setResults(list);
        setError("");
        setHighlighted(list.length > 0 ? 0 : -1);
      } catch (err) {
        if (requestIdRef.current !== requestId) return;
        setResults([]);
        setHighlighted(-1);
        setError("Search failed. Please try again.");
      } finally {
        if (requestIdRef.current === requestId) {
          setLoading(false);
        }
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [query]);

  // Close the results panel on outside click.
  useEffect(() => {
    if (!open) return;
    const handler = (event) => {
      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, [open]);

  const openResult = (video) => {
    if (!video) return;
    const rawCourseId = video.courseId || "";
    const isObjectId = /^[0-9a-fA-F]{24}$/.test(rawCourseId);
    const courseKey = isObjectId
      ? rawCourseId
      : video.courseTitle ||
        video.course ||
        String(rawCourseId).replace(/^sidebar-/, "");
    if (!courseKey || courseKey === "undefined" || courseKey === "null") return;
    setOpen(false);
    navigate(
      `/courses/${encodeURIComponent(courseKey)}?videoId=${encodeURIComponent(
        video.id
      )}`
    );
  };

  const clearSearch = () => {
    setQuery("");
    setResults([]);
    setError("");
    setHighlighted(-1);
    setOpen(true);
    if (inputRef.current) inputRef.current.focus();
  };

  const handleKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setOpen(true);
      setHighlighted((prev) =>
        results.length > 0 ? Math.min(prev + 1, results.length - 1) : prev
      );
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setHighlighted((prev) => Math.max(prev - 1, 0));
    } else if (event.key === "Enter") {
      event.preventDefault();
      const target = results[highlighted] || results[0];
      if (target) openResult(target);
    } else if (event.key === "Escape") {
      setOpen(false);
      event.currentTarget.blur();
    }
  };

  return (
    <div className="nav-bar">
      <ul>
        <li className="nav-left">
          {onMenuClick && (
            <button
              type="button"
              className="nav-hamburger"
              aria-label="Open menu"
              onClick={onMenuClick}
            >
              <IoMenu />
            </button>
          )}

          <div className="logo">
            <img
              src="https://play-lh.googleusercontent.com/_ZERH7k48xuMlJiF6rLrUfeVkQd_bIb_GM-lzTi8_nM0iXjngqqukX0l-B3Og84_vQ"
              alt="Sarvanam Logo"
            />
            <a href="/">Sarvanam</a>
          </div>

          <div className="search-box-wrap" ref={searchRef}>
            <div className="search-box">
              <span className="search-input-wrap">
                <input
                  ref={inputRef}
                  type="search"
                  name="search"
                  id="search"
                  placeholder="Search"
                  aria-label="Search videos"
                  value={query}
                  onChange={(e) => {
                    setQuery(e.target.value);
                    setOpen(true);
                  }}
                  onFocus={() => setOpen(true)}
                  onKeyDown={handleKeyDown}
                />
                {query && (
                  <button
                    type="button"
                    className="search-clear-btn"
                    aria-label="Clear search"
                    onClick={clearSearch}
                  >
                    ×
                  </button>
                )}
              </span>
              <IoSearchCircle className="search-icon" />
            </div>

            {open && (
              <div className="search-results" role="listbox" aria-label="Video search results">
                {!query.trim() ? (
                  <p className="search-results-message">
                    Type a video title, course or lesson to search.
                  </p>
                ) : query.trim().length < 2 ? (
                  <p className="search-results-message">
                    Type at least 2 characters to search.
                  </p>
                ) : loading ? (
                  <p className="search-results-message">Searching…</p>
                ) : error ? (
                  <p className="search-results-message">{error}</p>
                ) : results.length === 0 ? (
                  <p className="search-results-message">No videos found</p>
                ) : (
                  <>
                    <p className="search-results-count">
                      {results.length} {results.length === 1 ? "result" : "results"}
                    </p>
                    {results.map((video, index) => (
                    <button
                      type="button"
                      key={video.id}
                      role="option"
                      aria-selected={index === highlighted}
                      className={`search-result-item${
                        index === highlighted ? " highlighted" : ""
                      }`}
                      onMouseEnter={() => setHighlighted(index)}
                      onClick={() => openResult(video)}
                    >
                      {video.thumbnailUrl ? (
                        <img
                          className="search-result-thumb"
                          src={video.thumbnailUrl}
                          alt=""
                        />
                      ) : (
                        <span
                          className="search-result-thumb search-result-thumb-placeholder"
                          aria-hidden="true"
                        >
                          ▶
                        </span>
                      )}
                      <span className="search-result-text">
                        <span className="search-result-title">{video.title}</span>
                        <span className="search-result-meta">
                          {[
                            video.courseTitle || video.course || "",
                            video.lesson || video.lessonTitle || "",
                          ]
                            .filter(Boolean)
                            .join(" • ")}
                        </span>
                      </span>
                    </button>
                    ))}
                  </>
                )}
              </div>
            )}
          </div>
        </li>

        <li className="user-area">
          <span className="navbar-username">
            {username}
          </span>

          <button type="button" aria-label="Open chat">
            <IoChatbubbles />
          </button>

          <button
            type="button"
            className="navbar-logout"
            onClick={onLogout}
          >
            Logout
          </button>
        </li>
      </ul>
    </div>
  );
}

export default NavBar;
