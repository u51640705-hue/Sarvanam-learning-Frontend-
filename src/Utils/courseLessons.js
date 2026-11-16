// Shared course-lesson mapping used by both CourseDetails and TrainingVideos
export const COURSE_LESSONS = {
  "Front Office": [
    "Reservation",
    "Check-in",
    "Check-out",
    "Guest Management",
  ],
  "Point of Sale": [
    "Billing",
    "KOT",
    "Menu Management",
    "Sales",
  ],
  Inventory: [
    "Stock Management",
    "GRN",
    "Purchase",
    "Store Management",
  ],
  Finance: [
    "Vouchers",
    "Transactions",
    "Financial Reports",
    "Accounting",
  ],
  "General Setup": [
    "Rights and Permissions",
    "User Creation",
    "Outlet Configuration",
    "System Configuration",
  ],
  // Additional courses from sidebar
  Banquet: [
    "Banquet Booking",
    "Banquet Menu",
    "Banquet Billing",
  ],
  Costing: [
    "Recipe Costing",
    "Menu Costing",
    "Inventory Costing",
  ],
  "Document Center": [
    "Document Upload",
    "Document Management",
    "Document Sharing",
  ],
  "House Keeping": [
    "Room Cleaning",
    "Linen Management",
    "Inventory Control",
  ],
  Marketing: [
    "Campaign Management",
    "Customer Engagement",
    "Analytics",
  ],
  Budget: [
    "Budget Planning",
    "Expense Tracking",
    "Financial Forecasting",
  ],
  Maintainance: [
    "Preventive Maintenance",
    "Repair Management",
    "Asset Tracking",
  ],
  "Application Setup": [
    "System Configuration",
    "User Management",
    "Integration Setup",
  ],
  Reports: [
    "Report Overview",
    "Standard Reports",
    "Custom Reports",
    "Export Reports",
  ],
};

// Sidebar courses (all items from SlideBar that are actual courses)
// Excludes: Dashboard, Administrator
export const SIDEBAR_COURSES = [
  "Application Setup",
  "Front Office",
  "Banquet",
  "Point of Sale",
  "Inventory",
  "Costing",
  "Finance",
  "Document Center",
  "House Keeping",
  "Marketing",
  "Budget",
  "Maintainance",
  "Reports",
];

export function getLessonsForCourse(courseTitle) {
  return COURSE_LESSONS[courseTitle] || [];
}

export function getAllCourses() {
  return Object.keys(COURSE_LESSONS);
}

export function getSidebarCourses() {
  return SIDEBAR_COURSES;
}