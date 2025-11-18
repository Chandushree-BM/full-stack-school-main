export const ITEM_PER_PAGE = 10

type RouteAccessMap = {
  [key: string]: string[];
};

export const routeAccessMap: RouteAccessMap = {
  // Dashboard routes
  "/admin": ["admin"],
  "/student": ["student"],
  "/teacher": ["teacher"],
  "/parent": ["parent"],
  
  // Management routes (admin/teacher only)
  "/list/teachers": ["admin", "teacher"],
  "/list/students": ["admin", "teacher"],
  "/list/parents": ["admin", "teacher"],
  "/list/subjects": ["admin"],
  "/list/classes": ["admin", "teacher"],
  "/list/lessons": ["admin", "teacher"],
  
  // Admin-only management pages
  "/list/teacher-attendance": ["admin"],
  
  // Academic routes (all authenticated users)
  "/list/exams": ["admin", "teacher", "student", "parent"],
  "/list/assignments": ["admin", "teacher", "student", "parent"],
  "/list/results": ["admin", "teacher", "student", "parent"],
  "/list/attendance": ["admin", "teacher", "student", "parent"],
  
  // Communication routes (all authenticated users)
  "/list/events": ["admin", "teacher", "student", "parent"],
  "/list/announcements": ["admin", "teacher", "student", "parent"],
  "/list/messages": ["admin", "teacher", "student", "parent"],
  
  // User routes (all authenticated users)
  "/profile": ["admin", "teacher", "student", "parent"],
  "/settings": ["admin", "teacher", "student", "parent"],
  "/logout": ["admin", "teacher", "student", "parent"],
};