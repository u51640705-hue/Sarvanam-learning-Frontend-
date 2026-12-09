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

## 2026-12-06 — Global Support Issue Management (ADMIN + TRAINER shared)

### Requirement
Support Issue Management is a single shared dataset for ADMIN and TRAINER.
LEARNER must be blocked (403) from all support-issue APIs and must not see the
feature in navigation or routes. No creator/handler/assignee filtering.

### Root cause found
- Backend `support-issues/controller.ts` `buildWhere` restricted TRAINER to
  issues they reported or were assigned to (empty list for trainers when only
  Admin had records).
- `getSupportIssue` / `updateSupportIssue` / `deleteSupportIssue` threw 403 for
  TRAINER on issues they did not own.
- create + batch create forbade TRAINER from assigning to other users.
- Router GET routes lacked `TrainerGuard`, so an authenticated LEARNER could
  read ALL issues (security hole).
- Frontend `NewSupportIssue.jsx` only wrote to `localStorage`, never called the
  backend, so new issues were invisible to other roles.

### Backend changes (`..\backend`)
- `controller.ts`: removed all TRAINER-specific filters/restrictions in
  `buildWhere`, `getSupportIssue`, `updateSupportIssue`, `deleteSupportIssue`,
  `createSupportIssue`, `createSupportIssuesBatch`. ADMIN and TRAINER now share
  the full global dataset with identical permissions. Removed unused
  `ForbiddenException` import and unused `user` locals.
- `router.ts`: added `TrainerGuard` to `GET /` and `GET /:id` so LEARNER (and
  unknown roles) receive 403 Forbidden on every support-issue endpoint.
- Prisma schema unchanged; existing records and relations preserved.

### Frontend changes (`Sarvanam-learning-Frontend`)
- `NewSupportIssue.jsx`: now POSTs to `api.createSupportIssue` (mapping matches
  `SupportIssues.jsx`), with saving state + error handling. Trainer-created
  issues are now visible to Admin and all Trainers.
- Routes already guard `/admin/issues`, `/admin/new-issue`,
  `/trainer/support-issues`, `/trainer/new-issue` behind
  `canAccessTrainingManagement` (ADMIN || TRAINER); LEARNER is redirected.
- Admin "Support Issue Management" card gated by `canManageTraining`.
- UI design unchanged (no `UI-SPEC/` entry exists for support issues).

### Validation
- Backend: `pnpm run type-check` (tsc) → passed, no errors.
- Frontend: `$env:CI="true"; npm run build` → Compiled successfully
  (`main.282e280d.js`, 260.35 kB gz; `main.3ff64d18.css`, 12.54 kB gz).
- Expected behavior (to confirm with existing accounts/records):
  - Admin sees existing records; Ramesh (TRAINER) sees the same records.
  - Trainer adds an issue → Admin sees it.
  - Admin updates an issue → Trainers see the update.
  - Status/category counts identical for Admin and Trainer (same dataset).
  - Excel import/export works for both roles.
  - Learner gets 403 from all support-issue APIs and cannot reach the page.

### Known limitation (out of scope)
- `SupportIssues.jsx` Socket.IO client is hardcoded to `http://localhost:5000`;
  real-time refresh will not connect in production. Manual refresh after each
  operation still works. Not changed to avoid altering unrelated behavior.

## 2026-12-06 — Learner Training-Video Visibility (uploader-independent)

### Problem
Learners could not see some videos uploaded by Admin/Trainers; visibility must
not depend on uploader or trainer assignment.

### Root causes found (backend `training-videos/controller.ts`)
1. **Null releaseDate hidden from learners.** Learner filter used
   `releaseDate: { lte: now() }`, which in Prisma **excludes `releaseDate = null`**.
   Any published video uploaded without a release date was invisible to learners
   (violates "null releaseDate stays visible").
2. **No course-ACTIVE enforcement.** Learner reads did not require the parent
   course to be ACTIVE. `trainingVideo` has no Prisma relation to `course`
   (plain `courseId` string), so this had to be resolved explicitly.
3. Uploader/trainer filters: none existed for learners (already global) — kept
   that way; ADMIN/TRAINER still see the full catalog.

### Backend changes (`..\backend\src\features\training-videos\controller.ts`)
- `buildWhere` is now async and role-scoped:
  - LEARNER: `isPublished=true`, `hidden=false`,
    `OR: [{releaseDate:null},{releaseDate:{lte:now}}]`, and `courseId` restricted
    to ACTIVE courses (via `getActiveCourseIds`). `?courseId=` is honoured only
    if that course is ACTIVE, else an impossible filter is used. Client filters
    (`hidden`/`isPublished`/`upcoming`) are ignored for learners — no bypass.
  - ADMIN/TRAINER: unchanged global catalog (optional `courseId`/`isPublished`/
    `upcoming`/`hidden` filters), no uploader filter.
- `listTrainingVideos` and `getVideosByCourse` now `await buildWhere(...)`.
- `getTrainingVideo`: learner direct-ID lookup now also requires the parent
  course to be ACTIVE (plus existing published/non-hidden/released checks);
  null releaseDate remains visible.
- No schema/prisma changes; no migrations; existing videos/uploader info intact.

### Frontend
- No uploader/trainer filter exists in learner views (`CourseDetails.jsx`,
  `Dashboard.jsx`, `AllCourses.jsx`, `LessonCard.jsx`). `CourseDetails.jsx`
  client filter already treats null releaseDate as visible and does not filter by
  uploader. No frontend change required; `UI-SPEC/` has no video entry.

### Validation
- Backend `pnpm run type-check` (tsc) → passed, 0 errors.
- Frontend `$env:CI="true"; npm run build` → Compiled successfully
  (`main.282e280d.js` 260.35 kB gz; `main.3ff64d18.css` 12.54 kB gz).
- Expected with existing Admin / Ramesh (TRAINER) / Learner accounts:
  - Eligible video uploaded by Admin, by Ramesh, or by another Trainer → visible
    to the learner.
  - Draft (`isPublished=false`), Hidden (`hidden=true`), future-scheduled
    (`releaseDate>now`) → NOT visible to learner.
  - Published + `releaseDate=null` → visible to learner.
  - Admin/Trainers see all videos incl. Draft/Scheduled/Hidden.
  - Learner cannot widen access via query params or by requesting a restricted
    video ID directly (404).
  - Scheduled videos auto-appear for learners once `releaseDate` passes
    (`lte now`), no republish needed.
  - Per-learner completion/progress unaffected (`getCompletedVideos` derives
    username from the token).