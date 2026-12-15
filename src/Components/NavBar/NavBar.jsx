
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IoChatbubbles, IoMenu } from "react-icons/io5";
import { api } from "../../Utils/api";
import SearchInput from "../SearchInput/SearchInput";
import "./NavBar.css";

// Backend paginated shape: { results, total, limit, offset, hasMore }.
// Falls back to a bare array for older/other responses.
function unwrapPage(data) {
  if (Array.isArray(data)) {
    return { results: data, total: data.length };
  }
  const list = data?.results || [];
  return {
    results: list,
    total: typeof data?.total === "number" ? data.total : list.length,
  };
}

function NavBar({ username, onLogout, onMenuClick }) {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const [open, setOpen] = useState(false);
  const [highlighted, setHighlighted] = useState(-1);

  const searchRef = useRef(null);
  const inputRef = useRef(null);
  const requestIdRef = useRef(0);

  // Server-side search in batches of 5. Empty query fetches the first 5
  // default (recent) videos; queries of 2+ chars are debounced ~300ms and
  // fuzzy-searched server-side. Stale responses are discarded via requestIdRef.
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    const requestId = ++requestIdRef.current;

    if (trimmed.length === 1) {
      setResults([]);
      setTotal(0);
      setLoading(false);
      setError("");
      setHighlighted(-1);
      return;
    }

    const isDefault = trimmed.length === 0;
    const timer = setTimeout(
      async () => {
        setLoading(true);
        try {
          const data = await api.getTrainingVideos(
            isDefault
              ? { limit: 5, offset: 0 }
              : { search: trimmed, limit: 5, offset: 0 }
          );
          if (requestIdRef.current !== requestId) return;
          const page = unwrapPage(data);
          setResults(page.results);
          setTotal(page.total);
          setError("");
          setHighlighted(page.results.length > 0 ? 0 : -1);
        } catch (err) {
          if (requestIdRef.current !== requestId) return;
          setResults([]);
          setTotal(0);
          setHighlighted(-1);
          setError("Search failed. Please try again.");
        } finally {
          if (requestIdRef.current === requestId) {
            setLoading(false);
          }
        }
      },
      isDefault ? 0 : 300
    );

    return () => clearTimeout(timer);
  }, [query, open]);

  const loadMore = async () => {
    if (loading || loadingMore || results.length >= total) return;
    const trimmed = query.trim();
    if (trimmed.length === 1) return;
    const requestId = ++requestIdRef.current;
    setLoadingMore(true);
    try {
      const data = await api.getTrainingVideos(
        trimmed
          ? { search: trimmed, limit: 5, offset: results.length }
          : { limit: 5, offset: results.length }
      );
      if (requestIdRef.current !== requestId) return;
      const page = unwrapPage(data);
      setResults((prev) => {
        const seen = new Set(prev.map((v) => v.id));
        return [...prev, ...page.results.filter((v) => !seen.has(v.id))];
      });
      setTotal(page.total);
      setError("");
    } catch (err) {
      if (requestIdRef.current !== requestId) return;
      setError("Search failed. Please try again.");
    } finally {
      if (requestIdRef.current === requestId) {
        setLoadingMore(false);
      }
    }
  };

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
              <SearchInput
                id="search"
                name="search"
                placeholder="Search"
                ariaLabel="Search videos"
                value={query}
                onChange={(value) => {
                  setQuery(value);
                  setOpen(true);
                }}
                onClear={clearSearch}
                onFocus={() => setOpen(true)}
                onKeyDown={handleKeyDown}
                inputRef={inputRef}
              />
            </div>

            {open && (
              <div className="search-results" role="listbox" aria-label="Video search results">
                {query.trim().length === 1 ? (
                  <p className="search-results-message">
                    Type at least 2 characters to search.
                  </p>
                ) : loading ? (
                  <p className="search-results-message">
                    {query.trim() ? "Searching…" : "Loading…"}
                  </p>
                ) : error ? (
                  <p className="search-results-message">{error}</p>
                ) : results.length === 0 ? (
                  <p className="search-results-message">No matching results found</p>
                ) : (
                  <>
                    <p className="search-results-count">
                      {query.trim()
                        ? `${total} ${total === 1 ? "result" : "results"}`
                        : "Recent videos"}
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
                    {results.length < total && (
                      <button
                        type="button"
                        className="search-load-more"
                        onClick={loadMore}
                        disabled={loadingMore || loading}
                      >
                        {loadingMore ? "Loading…" : "Load More"}
                      </button>
                    )}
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
