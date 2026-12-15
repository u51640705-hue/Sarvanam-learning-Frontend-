import { IoSearchCircle } from "react-icons/io5";
import "./SearchInput.css";

// Shared search box used across the application (NavBar, CourseManagement,
// UserManagement). One consistent size/style: 42px height, 6px radius,
// 16px font, search icon right, clear (×) inside the field when non-empty.
// onChange receives the new string value (not the event).
function SearchInput({
  value = "",
  onChange,
  onClear,
  placeholder = "Search",
  ariaLabel = "Search",
  className = "",
  inputRef,
  onKeyDown,
  onFocus,
  id,
  name,
}) {
  const handleClear = () => {
    if (onClear) onClear();
    else if (onChange) onChange("");
  };

  return (
    <div className={`search-input ${className}`}>
      <span className="search-input-wrap">
        <input
          ref={inputRef}
          type="search"
          id={id}
          name={name}
          className="search-input-field"
          placeholder={placeholder}
          aria-label={ariaLabel}
          autoComplete="off"
          value={value}
          onChange={(e) => onChange && onChange(e.target.value)}
          onKeyDown={onKeyDown}
          onFocus={onFocus}
        />
        {value && (
          <button
            type="button"
            className="search-input-clear"
            aria-label="Clear search"
            onClick={handleClear}
          >
            ×
          </button>
        )}
      </span>
      <IoSearchCircle className="search-input-icon search-icon" />
    </div>
  );
}

export default SearchInput;
