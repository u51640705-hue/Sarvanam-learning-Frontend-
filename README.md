# Sarvanam Learning Platform - Frontend

React (Create React App) frontend for the Sarvanam Learning Platform - a MERN stack training management system.

## Features

- **Authentication**: JWT-based auth with role-based access (ADMIN, TRAINER, LEARNER)
- **Dashboard**: Course Navigation, Upcoming Lessons, Current Running Courses, Recent Notifications
- **Course Details**: Video player with progress tracking, lesson-based video organization
- **Admin Panel**: 
  - Course Management (create/edit/delete courses with embedded lesson CRUD)
  - Training Video Management (upload to Cloudinary, schedule, publish)
  - Upcoming Video Management
  - User Management
  - Support Issues
- **Responsive Design**: Locked UI-SPEC compliant layouts

## Tech Stack

- React 18 (Create React App)
- React Router v6
- CSS Modules / Custom CSS
- Cloudinary for video uploads
- IndexedDB for offline completion tracking

## Available Scripts

### `npm start`
Runs the app in development mode at [http://localhost:3000](http://localhost:3000)

### `npm run build`
Builds for production to the `build` folder (deployed to IIS at `http://localhost:81`)

### `npm test`
Launches test runner

## Project Structure

```
src/
├── Components/
│   ├── Admin/           # Admin panel components
│   │   ├── CourseManagement.jsx
│   │   ├── TrainingVideos.jsx
│   │   ├── UpcomingVideoManagement.jsx
│   │   ├── UserManagement.jsx
│   │   └── SupportIssues.jsx
│   ├── Dashboard/       # Dashboard components
│   │   ├── Dashboard.jsx
│   │   ├── UpcomingLessonsSection.jsx
│   │   └── UpcomingLessonDetail.jsx
│   ├── Training/        # Learner-facing training components
│   │   └── CourseDetails.jsx
│   └── SlideBar/        # Navigation sidebar
├── Utils/
│   ├── api.js           # API client with auth
│   ├── courseLessons.js # Course/lesson constants
│   └── trainingVideoStorage.js
└── App.js               # Routes & auth guards
```

## Environment

Requires backend API at `http://localhost:5000/api` (configured in `src/Utils/api.js`)

## Deployment

```bash
npm run build
# Copy build/* to C:\inetpub\wwwroot\SarvanamLearning (IIS)
```

IIS `web.config` handles SPA routing with rewrite rules.

## UI-SPEC Compliance

Locked designs in `../UI-SPEC/`:
- Course Navigation (344px sidebar, 71px cards)
- Upcoming Lessons (365px, 86px cards)  
- Upcoming Lesson Detail (/lesson/:lessonId with countdown)