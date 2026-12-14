# SARVANAM LEARNING - UI DESIGN SPECIFICATION (LOCKED)
# ============================================================
# THIS FILE DOCUMENTS THE FINALIZED UI DESIGNS THAT MUST NOT BE CHANGED
# WITHOUT EXPLICIT USER APPROVAL. ALL FUTURE CHANGES MUST PRESERVE THESE SPECS.
# ============================================================

# LAST UPDATED: 2026-12-14
# VERSION: 1.2 (LOCKED)

---

## COMPONENT 1: COURSE NAVIGATION (Dashboard Middle Column)
### File: src/Components/Dashboard/Dashboard.jsx + Dashboard.css

### DESIGN SPECIFICATION (REFERENCE DESIGN - LOCKED)

#### Container (.course-section)
- Background: #ffffff
- Padding: 20px
- Border Radius: 14px
- Box Shadow: 0 4px 18px rgba(30, 65, 110, 0.07)
- Max Width: 520px

#### Header (.section-header)
- Display: flex, justify-content: space-between, align-items: center
- Margin Bottom: 16px

#### Title (.section-header h3)
- Margin: 0
- Font Size: 19px
- Font Weight: 700
- Color: #17375e

#### Course Count Badge (.course-count)
- Background: #eaf2ff
- Color: #0755c7
- Padding: 5px 11px
- Border Radius: 20px
- Font Size: 11px
- Font Weight: 600
- Dynamic Text: "{count} Courses"

#### Scroll Container (.course-scroll)
- Height: 344px (fixed)
- Overflow: auto (y), hidden (x)
- Display: flex, flex-direction: column, gap: 12px
- Padding: 3px 7px 8px 3px
- Scroll Behavior: smooth
- Scroll Snap Type: y mandatory
- Overscroll Behavior: contain
- Scrollbar: hidden by default, appears on hover
  - Width: 5px
  - Track: transparent
  - Thumb: transparent (default), #8bb7ee (hover)
  - Transition: scrollbar-color 0.3s ease

#### Course Card (.course-list-item)
- Flex: 0 0 71px (fixed height)
- Min Height: 71px
- Display: flex, align-items: center, gap: 13px
- Padding: 11px 14px
- Background: #ffffff
- Border: 1px solid #e9eef6
- Border Left: 4px solid (accent color by nth-child)
- Border Radius: 10px
- Box Shadow: 0 2px 7px rgba(20, 50, 90, 0.04)
- Scroll Snap Align: start
- Cursor: pointer
- Transitions: transform 0.3s, box-shadow 0.3s, border-color 0.3s, background 0.3s

#### Accent Colors (nth-child cycle - LOCKED ORDER)
1. nth-child(4n+1): #0866d6 (Blue)
2. nth-child(4n+2): #ff9b18 (Orange)
3. nth-child(4n+3): #00a88f (Teal)
4. nth-child(4n+4): #f34d3b (Red)

#### Hover State (.course-list-item:hover)
- Transform: translateX(5px)
- Background: #f8fbff
- Box Shadow: 0 6px 16px rgba(20, 75, 145, 0.12)
- Border Color: #c8ddf8

#### Course Icon (.course-icon)
- Size: 43px x 43px (fixed)
- Flex Shrink: 0
- Display: flex, center/center
- Border Radius: 9px
- Font Size: 19px
- Transition: transform 0.3s ease

#### Icon Background Colors (matching nth-child cycle)
1. 4n+1: bg #eaf2ff, color #0866d6
2. 4n+2: bg #fff3df, color #ff9915
3. 4n+3: bg #e2f8f2, color #00a88f
4. 4n+4: bg #ffebe7, color #f34d3b

#### Icon Hover
- Transform: scale(1.1) rotate(-4deg)

#### Course Info (.course-list-text)
- Flex: 1
- Min Width: 0 (allows text truncation)

#### Course Title (.course-list-text h3)
- Margin: 0 0 5px
- Font Size: 13px
- Font Weight: 650
- Color: #17375e

#### Course Description (.course-list-text p)
- Margin: 0
- Font Size: 11px
- Color: #8492a6

#### Arrow (.course-arrow)
- Color: #8da2bc
- Font Size: 20px
- Transition: transform 0.3s ease
- Hover: transform translateX(4px), color #0866d6

#### Scroll Hint (.scroll-hint)
- Text Align: center
- Font Size: 11px
- Color: #8b9bb0
- Padding Top: 11px
- Animation: hintPulse 2s infinite

#### Scroll Hint Arrow (.scroll-hint span)
- Display: inline-block
- Margin Right: 5px
- Animation: moveDown 1.2s infinite

#### Animations
@keyframes moveDown {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(4px); }
}

@keyframes hintPulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

#### Responsive (< 600px)
- .course-section padding: 14px
- .course-scroll height: 280px

---

## COMPONENT 2: UPCOMING LESSONS SECTION (Dashboard Left Column)
### File: src/Components/Dashboard/UpcomingLessonsSection.jsx + UpcomingLessonsSection.css

### DESIGN SPECIFICATION (REFERENCE DESIGN - LOCKED)

#### Container (.upcoming-section)
- Width: 100%
- Max Width: 550px
- Background: transparent
- Padding: 0
- Border Radius: 0

#### Header (.upcoming-header)
- Display: flex, align-items: center, justify-content: space-between
- Margin Bottom: 12px

#### Title (.upcoming-header h3)
- Margin: 0
- Font Size: 16px
- Font Weight: 700
- Color: #17375e

#### Lesson Count Badge (.lesson-count)
- Padding: 5px 11px
- Border Radius: 20px
- Background: #e8f1ff
- Color: #0866d6
- Font Size: 11px
- Font Weight: 600
- Dynamic Text: "{count} Lessons"

#### Scroll Container (.upcoming-scroll)
- Height: 365px (fixed)
- Overflow: auto (y), hidden (x)
- Display: flex, flex-direction: column, gap: 12px
- Padding: 3px 5px 5px 0
- Scroll Behavior: smooth
- Scroll Snap Type: y mandatory
- Overscroll Behavior: contain
- Scrollbar: COMPLETELY HIDDEN (scrollbar-width: none, -ms-overflow-style: none, ::-webkit-scrollbar display: none)

#### Lesson Card (.lesson-card)
- Flex: 0 0 86px (fixed height)
- Min Height: 86px
- Background: #ffffff
- Border: 1px solid #e9eef6
- Border Top: 4px solid var(--lesson-color) (dynamic via CSS variable)
- Border Radius: 9px
- Padding: 12px 14px
- Box Shadow: 0 3px 10px rgba(30, 60, 100, 0.04)
- Scroll Snap Align: start
- Cursor: pointer
- Position: relative
- Transitions: transform 0.3s, box-shadow 0.3s, background 0.3s

#### Accent Colors (4-color cycle via CSS variable --lesson-color)
1. Index 0, 4, 8...: #f34d3b (Red)
2. Index 1, 5, 9...: #0866d6 (Blue)
3. Index 2, 6, 10...: #00a88f (Teal)
4. Index 3, 7, 11...: #ff9b18 (Orange)

#### Hover State (.lesson-card:hover)
- Transform: translateY(-3px)
- Box Shadow: 0 7px 18px rgba(30, 60, 100, 0.12)
- Background: #fbfdff

#### Active State (.lesson-card:active)
- Transform: translateY(-1px)

#### Card Title (.lesson-card h4)
- Margin: 0 0 7px
- Font Size: 13px
- Font Weight: 650
- Color: #17375e

#### Card Description (.lesson-card p)
- Margin: 0 0 9px
- Font Size: 11px
- Color: #71839c

#### Lesson Label (.lesson-card span)
- Font Size: 11px
- Font Weight: 600
- Color: #0866d6

#### Scroll Indicator (.scroll-indicator)
- Display: flex, center/center, gap: 6px
- Padding Top: 9px
- Color: #8b9bb0
- Font Size: 11px
- Transition: opacity 0.3s ease
- Hidden when: no overflow OR scrolled to bottom

#### Scroll Arrow (.scroll-indicator .arrow)
- Animation: arrowMove 1.2s infinite

#### Animations
@keyframes arrowMove {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(4px); }
}

#### Skeleton Loading (.lesson-card.skeleton)
- Pointer Events: none
- Child elements: .skeleton-title, .skeleton-desc, .skeleton-lesson
- Shimmer animation: skeleton-loading 1.5s infinite
- Gradient: linear-gradient(90deg, #e9eef6 25%, #f1f5fb 50%, #e9eef6 75%)
- Background Size: 200% 100%

#### Responsive (< 600px)
- .upcoming-section max-width: 100%
- .lesson-card flex: 0 0 80px, min-height: 80px, padding: 10px 12px
- .lesson-card h4 font-size: 12px
- .lesson-card p font-size: 10px
- .lesson-card span font-size: 10px

---

## COMPONENT 3: UPCOMING LESSON DETAIL PAGE
### File: src/Components/Dashboard/UpcomingLessonDetail.jsx + UpcomingLessonDetail.css
### Route: /lesson/:lessonId

### DESIGN SPECIFICATION (LOCKED)

#### Page Container (.lesson-detail-page)
- Padding: 24px
- Max Width: 800px
- Margin: 0 auto

#### Back Button (.back-btn)
- Display: inline-flex, align-items center, gap: 8px
- Background: transparent, Border: none
- Color: #0757c8
- Font Size: 14px, Font Weight: 500
- Cursor: pointer
- Padding: 8px 0
- Margin Bottom: 16px
- Hover: color #053d99, text-decoration underline

#### Detail Card (.lesson-detail-card)
- Background: #ffffff
- Border Radius: 16px
- Box Shadow: 0 4px 24px rgba(30, 65, 110, 0.08)
- Border: 1px solid #e9eef6
- Overflow: hidden

#### Header (.lesson-header)
- Padding: 24px 24px 16px
- Border Bottom: 1px solid #eef2f8

#### Status Badge (.lesson-badge)
- Display: inline-block
- Padding: 4px 12px
- Border Radius: 20px
- Font Size: 11px, Font Weight: 600
- Text Transform: uppercase, Letter Spacing: 0.5px
- Margin Bottom: 12px
- Upcoming: bg #e8f1ff, color #0866d6
- Available: bg #e6f7ed, color #05a85a

#### Title (.lesson-title)
- Margin: 0 0 8px
- Font Size: 24px, Font Weight: 700
- Color: #17375e
- Line Height: 1.3

#### Meta (.lesson-meta)
- Display: flex, flex-wrap wrap, gap: 16px
- Font Size: 13px, Color: #6b7a94

#### Course/Number (.lesson-course, .lesson-number)
- Display: inline-flex, align-items center, gap: 6px

#### Video Section (.lesson-video-section)
- Background: #0d1a2e
- Position: relative

#### Video Container (.video-container)
- Width: 100%, Aspect Ratio: 16/9
- Min Height: 360px
- Position: relative

#### Released State - Video Player (.video-player, .lesson-video)
- Width/Height: 100%
- Object Fit: contain
- Background: #000

#### Unreleased State - Placeholder (.video-placeholder)
- Width/Height: 100%
- Display: flex, center/center
- Position: relative

#### Thumbnail (.placeholder-thumbnail)
- Position: absolute, full cover
- Opacity: 0.4

#### Overlay (.placeholder-overlay)
- Position: relative, z-index: 1
- Text Align: center, Padding: 24px
- Color: #ffffff

#### Coming Soon Badge (.coming-soon-badge)
- Display: inline-block
- Background: rgba(255,255,255,0.15)
- Backdrop Filter: blur(8px)
- Border: 1px solid rgba(255,255,255,0.2)
- Padding: 8px 20px
- Border Radius: 30px
- Font Size: 14px, Font Weight: 600
- Margin Bottom: 16px

#### Play Icon (.play-icon)
- Size: 80px x 80px
- Margin: 0 auto 16px
- Background: rgba(255,255,255,0.2)
- Border Radius: 50%
- Display: flex, center/center
- Color: #ffffff
- Hover: bg rgba(255,255,255,0.3), transform scale(1.05)

#### Release Info (.release-info)
- Margin: 0 0 8px
- Font Size: 15px, Font Weight: 500
- Color: rgba(255,255,255,0.9)

#### Countdown (.countdown)
- Margin: 0
- Font Size: 13px
- Color: rgba(255,255,255,0.7)
- Font Weight: 500

#### Info Section (.lesson-info)
- Padding: 24px

#### Section Label (.section-label)
- Margin: 0 0 12px
- Font Size: 16px, Font Weight: 600
- Color: #17375e

#### Description (.lesson-description)
- Margin: 0 0 24px
- Font Size: 14px, Line Height: 1.6
- Color: #3e4c63

#### Details Grid (.lesson-details)
- Grid: repeat(auto-fit, minmax(180px, 1fr))
- Gap: 16px
- Padding: 20px
- Background: #f8fafc
- Border Radius: 12px
- Border: 1px solid #eef2f8

#### Detail Item (.detail-item)
- Display: flex, flex-direction column, gap: 4px

#### Detail Label (.detail-label)
- Font Size: 11px, Font Weight: 600
- Text Transform: uppercase, Letter Spacing: 0.5px
- Color: #8b9bb0

#### Detail Value (.detail-value)
- Font Size: 14px, Font Weight: 500
- Color: #17375e
- Upcoming: #0866d6
- Available: #05a85a

#### Notify Section (.notify-section)
- Padding: 20px 24px
- Background: #fefce8
- Border Top: 1px solid #fde68a
- Border Radius: 0 0 16px 16px
- Text Align: center
- Only shown when NOT released

#### Notify Text
- Margin: 0 0 12px
- Font Size: 14px
- Color: #854d0e

#### Notify Button (.notify-btn)
- Display: inline-flex, align-items center, gap: 8px
- Background: #ffffff
- Border: 1px solid #fcd34d
- Color: #854d0e
- Padding: 10px 20px
- Border Radius: 8px
- Font Size: 13px, Font Weight: 600
- Cursor: not-allowed, Opacity: 0.6 (DISABLED placeholder)

#### Error State (.lesson-detail-error)
- Text Align: center
- Padding: 60px 24px
- Background: #ffffff
- Border Radius: 16px
- Box Shadow: 0 4px 24px rgba(30, 65, 110, 0.08)
- Border: 1px solid #e9eef6

#### Skeleton Loading (.lesson-detail-skeleton)
- Same card styles as .lesson-detail-card
- Shimmer animation on all placeholder elements
- Elements: .skeleton-back, .skeleton-badge, .skeleton-title, .skeleton-meta, .skeleton-video, .skeleton-label, .skeleton-text

#### Responsive (< 640px)
- Page padding: 16px
- Title font-size: 20px
- Video min-height: 240px
- Details grid: 1fr
- Play icon: 60px x 60px

---

## COMPONENT 4: COURSE VIDEO PLAYER (CourseDetails Modal) — LOCKED 2026-12-14
### File: src/Components/Training/CourseDetails.jsx + CourseDetails.css
### Locked 2026-12-14 by explicit user decision — supersedes the v1.1 watermark lock (821bb52). DO NOT REDESIGN WITHOUT EXPLICIT USER APPROVAL

### DESIGN SPECIFICATION (LOCKED)
- Modal (.course-video-overlay / .course-video-modal): click overlay or × (.course-video-close) closes; dialog aria-modal with video title
- Header (.course-video-modal-header): lesson label, title (h2), "✓ Completed" label when completed, close × button
- Layout (.course-video-layout): grid `minmax(0,1fr) 320px`, gap 22px, padding 22px; playlist sidebar (.course-video-playlist) right; stacks to 1 column under 900px breakpoint rules in CourseDetails.css
- Player (.course-video-player): width 100%, aspect-ratio 16/9, border-radius 8px, background #000, object-fit contain
- Google Drive / YouTube / Vimeo links: rendered as <iframe> (class .course-video-player inside .course-video-iframe-wrapper), src = getEmbedUrl() from src/Utils/videoSourceUtils.js (Drive sharing URL -> https://drive.google.com/file/d/<id>/preview), allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture", allowFullScreen, frameBorder 0, title = source label
- Direct video files: native <video controls autoPlay onEnded=handleVideoEnded>
- NO WATERMARK (LOCKED): CourseDetails player has NO watermark overlay/container/img of any kind (user decision 2026-12-14). Do not re-add .course-video-watermark* to this player. (App.css watermark classes may remain for UpcomingLessonDetail only.)
- Below player: description (.course-video-description), FIFO navigation (.course-video-navigation: ← Previous / "Video X of Y" / Next →), completed marking on video end with auto-play next
- Playlist (.course-video-playlist / .course-playlist-item): Course Playlist heading, "{n} training videos", numbered items with title/lesson/completed label, active item highlighted, click plays video
- Save-time conversion (TrainingVideos.jsx): Google Drive sharing links auto-converted to /preview URLs via videoSourceUtils (detectVideoSource/extractGoogleDriveFileId)

### Protected Elements (DO NOT MODIFY)
- Modal structure/order: header -> layout (main player + playlist) -> description -> FIFO nav
- Iframe-for-Drive/YouTube/Vimeo + <video>-for-direct rendering rule and getEmbedUrl()/isIframeSource() logic
- Absence of watermark overlay in CourseDetails player (do not re-add)
- .course-video-player sizing (100% / 16:9), layout grid (1fr + 320px), FIFO order and auto-next on end

---

## IMPLEMENTATION NOTES (FOR DEVELOPERS)

### Data Flow
1. Dashboard → UpcomingLessonsSection.jsx fetches via useUpcomingLessons hook
2. Hook calls api.getTrainingVideos(), filters for isPublished + videoUrl + future releaseDate
3. Transforms to lesson objects with: id, title, description, sequence, accentColor, category, releaseDate, thumbnail
4. Click on lesson → navigate(`/lesson/${lesson.id}`)
5. UpcomingLessonDetail.jsx fetches same video by ID, shows detail page

### Color Assignment Logic
- Course Navigation: nth-child(4n+1/2/3/4) CSS selectors (NO inline styles needed)
- Upcoming Lessons: CSS variable --lesson-color set inline per card (4-color cycle array)
- Detail Page: derives from lesson.accentColor or course mapping

### State Transitions
- Unreleased: shows thumbnail + "Coming Soon" + release date + countdown timer
- Released: shows video player (if videoUrl exists) or placeholder
- Auto-switches based on releaseDate vs now (checked in component + live countdown interval)

### Protected Elements (DO NOT MODIFY)
- All CSS class names listed above
- All color values, spacing, sizing, animations
- Component structure and DOM hierarchy
- Responsive breakpoints
- nth-child color cycles

---

## CHANGE CONTROL PROCESS
1. Any UI change to these components requires:
   - User explicit request
   - Update to THIS SPECIFICATION FILE
   - Version increment
   - Date stamp

2. Prohibited without approval:
   - Changing colors, spacing, typography
   - Modifying animations/transitions
   - Altering component structure
   - Removing scroll behavior or snap points
   - Changing responsive breakpoints

---

## FILES GOVERNED BY THIS SPEC
- src/Components/Dashboard/Dashboard.jsx (Course Navigation section only)
- src/Components/Dashboard/Dashboard.css (Course Navigation styles only)
- src/Components/Dashboard/UpcomingLessonsSection.jsx
- src/Components/Dashboard/UpcomingLessonsSection.css
- src/Components/Dashboard/UpcomingLessonDetail.jsx
- src/Components/Dashboard/UpcomingLessonDetail.css
- src/Components/Dashboard/useUpcomingLessons.js (data fetching logic)
- src/App.js (route /lesson/:lessonId)
- src/Components/Training/CourseDetails.jsx (video player modal only)
- src/Components/Training/CourseDetails.css (video player/modal/playlist styles only)
- src/App.css (.course-video-watermark* styles only)
- src/Utils/videoSourceUtils.js (Drive/YouTube/Vimeo embed detection + URL conversion)

---

## VERSION HISTORY
v1.0 (2026-11-15) - Initial lock of all three components per reference designs
v1.1 (2026-12-14) - Component 4 lock: CourseDetails video player (old modal layout + Google Drive iframe support + watermark overlay) at frontend commit 6b0ceea; watermark confirmed fine by user, design must not change without explicit approval
v1.2 (2026-12-14) - User decision supersedes v1.1: watermark REMOVED from CourseDetails player; old modal layout + Google Drive iframe support kept; re-locked WITHOUT watermark. Do not lock/re-add the watermark design for this player