# Responsive Design Log

## 2026-12-04 — Mobile responsive shell (hamburger drawer)

### Source of truth
- `UI-SPEC/` folder was **not present** in the repository. Per the requirement to
  "preserve the current UI" and "do not redesign", the existing desktop UI was
  treated as the source of truth. No redesign was performed.

### Changes
- **App.jsx** (`MainLayout`): added `sidebarOpen` state; passes `onMenuClick` to
  `NavBar`, `isOpen`/`onClose` to `SlideBar`; renders a `.sidebar-backdrop` that
  closes the drawer on click.
- **NavBar.jsx**: added optional hamburger button (`.nav-hamburger`, `IoMenu`
  icon) shown only when `onMenuClick` is provided (mobile only via CSS).
- **SlideBar.jsx**: accepts `isOpen`/`onClose`; adds `open` class when open;
  calls `onClose()` after selecting a navigation item (close-on-navigate).
- **App.css**: `overflow-x: hidden` on `.app` to prevent horizontal page
  overflow; `.nav-hamburger` hidden on desktop; mobile drawer styles
  (`position: fixed`, `translateX(-100%)` -> `0` on `.open`, backdrop) inside
  `@media (max-width: 768px)`. Desktop layout untouched.
- **NavBar.css**: tablet (<=768px) shrinks search (280->160px), tightens spacing,
  truncates username; phone (<=480px) hides search box and username.

### Reviewed (already responsive, no changes needed)
- Dashboard.css, AllCourses.css, LessonCard.css, UpcomingLessonDetail.css,
  UpcomingLessonsSection.css, Login.css, CourseDetails.css,
  CourseManagement.css, UserManagement.css, TrainingVideos.css,
  UpcomingVideoManagement.css, SupportIssues.css, NewSupportIssue.css.
- Tables already wrap in `overflow-x: auto` containers
  (`.cm-table-wrapper`, `.um-table-wrapper`, `.table-scroll`), so wide tables
  (e.g. `.issues-table` min-width 1250px) scroll inside their container and do
  not cause page-level horizontal overflow.

### Build validation
- Command: `$env:CI="true"; npm run build`
- Result: **Compiled successfully** (no ESLint warnings-as-errors).
- Bundle: `main.3d0f12ee.js` (260.15 kB gz), `main.3ff64d18.css` (12.54 kB gz).

### Test matrix (expected behavior by width)
| Width | Sidebar | Navbar search | Username | Notes |
|-------|---------|---------------|----------|-------|
| 320px | Hidden drawer (hamburger opens) | Hidden | Hidden | Phone layout, no overflow |
| 375px | Hidden drawer | Hidden | Hidden | Phone layout |
| 480px | Hidden drawer | Hidden (<=480) | Hidden | Breakpoint edge |
| 768px | Hidden drawer (hamburger) | Shrunk 160px | Truncated | Drawer breakpoint |
| 1024px | Fixed 250px (desktop) | Full 280px | Full | Desktop unchanged |
| 1440px | Fixed 250px (desktop) | Full 280px | Full | Desktop unchanged |

> Note: visual verification across widths should be confirmed in a browser /
> device toolbar; the build and CSS logic are validated programmatically.