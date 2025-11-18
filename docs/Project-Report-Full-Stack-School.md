# Full-Stack School Management System – Project Report

## 1. Introduction and Objectives

This project is a comprehensive School Management System built to streamline academic and operational workflows for schools. It delivers multi-role dashboards (Admin, Teacher, Student, Parent) and modules for user management, scheduling, exams/assignments, results, attendance, events, and announcements. The solution emphasizes a clean data model, robust authentication/authorization, and a modern, responsive UI.

## 2. Tech Stack and Rationale

- Frontend: Next.js 14 (App Router), React 18, TypeScript — modern framework with server components, routing, and excellent DX.
- Styling: TailwindCSS — consistent utility-first styling.
- Forms/Validation: React Hook Form + Zod — performant forms with type-safe validation.
- Charts/Calendars: Recharts, React Big Calendar — data visualization and scheduling.
- Backend: Next.js API Routes & Server Actions on Node.js — unified full-stack framework.
- Database & ORM: PostgreSQL + Prisma — type-safe schema and migrations.
- Authentication: Clerk — ready-made auth with session/token customization.
- Media (optional): Cloudinary — image hosting and transformation.
- Tooling: ESLint, ts-node, Docker — quality, scripting, and containerization.

## 3. System Architecture

- App Router pages live under `src/app`. Protected dashboards are grouped inside `(dashboard)` with role-specific routes:
  - `admin/`, `teacher/`, `student/`, `parent/`, and `list/` (entity management pages).
- API routes under `src/app/api` for dashboard data, settings, announcements, messages, and auth utilities.
- Shared UI components under `src/components` (forms, calendars, charts, announcements, etc.).
- Server utilities under `src/lib`:
  - `prisma.ts` (singleton Prisma client),
  - `actions.ts` (server actions),
  - `data.ts` (data utilities),
  - `settings.ts` (role definitions and route access map).
- Middleware `src/middleware.ts` integrates Clerk and enforces route-based RBAC.

## 4. Authentication and Authorization (Clerk + RBAC)

- Clerk provides sign-in, session management, and user metadata.
- The user’s role is stored in Clerk public metadata and injected into the session token metadata (`{"metadata": "{{user.public_metadata}}"}`) via Clerk Dashboard → Sessions → Customize session token.
- `src/middleware.ts` checks the current path against `routeAccessMap` and ensures:
  - user is authenticated (has `userId`), and
  - user’s role (from `sessionClaims.metadata.role`) is allowed for that route.
- If unauthorized, middleware redirects to `/`.

## 5. Data Model and Relationships (Prisma)

Key models (see `prisma/schema.prisma`):

- Users
  - `Admin` — basic admin credentials.
  - `Teacher` — personal info, optional `clerkId`; teaches `Subject`(M:N), has `Lesson`, `Class` (supervisor), and `TeacherAttendance`.
  - `Student` — belongs to `Parent`, `Class`, and `Grade`; has `Attendance` and `Result`; optional `clerkId`.
  - `Parent` — has many `Student`; optional `clerkId`.
- Academic structure
  - `Grade` — contains many `Class` and `Student`.
  - `Class` — unique name, capacity, optional `supervisor` (`Teacher`); has many `Student`, `Lesson`, `Event`, `Announcement`.
  - `Subject` — taught by many `Teacher` (M:N), has many `Lesson`.
  - `Lesson` — belongs to `Subject`, `Class`, `Teacher`; has `Assignment`, `Exam`, `Attendance`.
  - `Exam`, `Assignment` — belong to a `Lesson`; produce `Result`.
  - `Result` — links `Student` with either `Exam` or `Assignment`.
  - `Attendance` — per-lesson attendance for `Student`.
  - `TeacherAttendance` — per-day attendance for `Teacher` (unique on `[teacherId, date]`).
- Communication/ops
  - `Event`, `Announcement` — optional class-bound items.
  - `Message` — sender/recipient (id + role), read tracking, indexed for performance.

### ER Diagram

![Entity Relationship Diagram](./diagrams/erd.png)

## 6. Core Features

- Authentication & RBAC: Clerk-based auth, route protection via middleware and `routeAccessMap`.
- User Management: CRUD for Admin, Teacher, Student, Parent.
- Academic Modules: Subjects, Classes, Grades, Lessons timetable, Exams, Assignments, Results.
- Attendance: Student per-lesson, Teacher per-day.
- Communication: Announcements, Events, internal Messages.
- Analytics & Visualization: Attendance/performance charts (Recharts), interactive calendars.

## 7. UI/UX Components and Patterns

- Reusable components under `src/components` (forms with RHF+Zod, calendars, charts, announcements).
- Feedback with `react-toastify`.
- Tailwind utility classes for responsive design.

## 8. Environment and Configuration

- `.env.local` keys:
  - `DATABASE_URL` for PostgreSQL.
  - `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY`, `CLERK_SECRET_KEY` for auth.
  - Optional Cloudinary keys.
- `package.json` Prisma seed config using ts-node.

## 9. Development Workflow

- Install: `npm install`
- DB setup: `npx prisma migrate deploy` and `npx prisma db seed`
- Run: `npm run dev` → http://localhost:3000
- Windows helper scripts: `setup.bat`, `start-dev.bat`
- Prisma: `npx prisma studio`, `npx prisma migrate dev`, `npx prisma generate`

## 10. Deployment Strategy

- Platforms: Vercel (recommended), Netlify, Railway
- Databases: Vercel Postgres, Supabase, Railway, Neon
- Steps: Push → Import to platform → Set environment variables → Deploy
- Docker support: `Dockerfile`, `docker-compose.yml`

## 11. Security Considerations

- Ensure all password fields are hashed (project includes `bcrypt/bcryptjs`).
- Limit middleware logging in production.
- Keep Clerk role metadata and session customization configured as documented.

## 12. Limitations and Future Enhancements

- API docs are “coming soon”; formalize OpenAPI docs.
- Add e2e tests (e.g., Playwright) and unit tests for server actions.
- Extend roles/permissions (fine-grained policies) and audit logs.
- Add file uploads for assignments and richer messaging (attachments, threads).

## 13. Conclusion

The system provides a robust foundation for school operations with clear domain models, secure RBAC, and a modern UI. It is production-deployable and extensible for advanced features like detailed analytics, richer communication, and automated workflows.

---

### Appendix A. Routing Overview

![Routing Overview](./diagrams/routing.png)

### Appendix B. How to Run Locally (Quickstart)

1. Install Node.js 18+ and PostgreSQL 14+.
2. Copy `.env.local` and set required keys.
3. Run migrations and seed:
   - `npx prisma migrate deploy`
   - `npx prisma db seed`
4. Start dev server: `npm run dev`.
5. Visit http://localhost:3000.

### Appendix C. Test Accounts (Post-Seed)

- Admin: `admin` / `password123`
- Teacher: `teacher1` / `password123`
- Student: `student1` / `password123`
