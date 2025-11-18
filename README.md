# 🏫 Full-Stack School Management System

> A comprehensive school management dashboard built with Next.js 14, TypeScript, Prisma, PostgreSQL, and Clerk Authentication.

![Next.js](https://img.shields.io/badge/Next.js-14-black)
![TypeScript](https://img.shields.io/badge/TypeScript-5.x-blue)
![Prisma](https://img.shields.io/badge/Prisma-6.x-green)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-14+-blue)
![Clerk](https://img.shields.io/badge/Clerk-Auth-purple)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-3.x-cyan)

## ✨ Features

### 👥 User Management
- **Multi-Role Authentication** (Admin, Teacher, Student, Parent)
- **Complete CRUD Operations** for all user types
- **Role-Based Access Control** with protected routes
- **Secure Authentication** powered by Clerk

### 📚 Academic Management
- **Subjects & Classes** - Create and manage subjects and class schedules
- **Lessons** - Organize lessons by subject, class, and teacher
- **Exams & Assignments** - Create, update, and track assessments
- **Results** - Record and view student performance
- **Attendance Tracking** - Monitor student attendance

### 📊 Dashboards
- **Admin Dashboard** - Complete overview with analytics and charts
- **Teacher Dashboard** - Personal schedule and class management
- **Student Dashboard** - View classes, assignments, and results
- **Parent Dashboard** - Monitor children's academic progress

### 📅 School Operations
- **Events Management** - Create and manage school events
- **Announcements** - Broadcast important messages
- **Calendar Integration** - Visual schedule with React Big Calendar
- **Real-time Updates** - Dynamic data with server components

### 📈 Analytics & Visualization
- **Attendance Charts** - Visual attendance tracking
- **Performance Metrics** - Student and class analytics
- **Finance Charts** - School financial overview
- **Interactive Calendars** - Event and schedule visualization

## 🚀 Quick Start

### Prerequisites
- Node.js 18+
- PostgreSQL 14+
- Clerk Account (Free tier available)

### Installation

1. **Clone the repository**
   ```bash
   git clone <your-repo-url>
   cd full-stack-school-main
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Set up environment variables**
   
   Update `.env.local` with your credentials:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/school"
   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY="your_clerk_key"
   CLERK_SECRET_KEY="your_clerk_secret"
   ```

4. **Set up database**
   ```bash
   npx prisma migrate deploy
   npx prisma db seed
   ```

5. **Start development server**
   ```bash
   npm run dev
   ```

6. **Open the app**
   
   Navigate to [http://localhost:3000](http://localhost:3000)

### 🪟 Windows Quick Setup

Run the setup script:
```bash
.\setup.bat
```

Then start the server:
```bash
.\start-dev.bat
```

## 🔑 Test Credentials

After seeding the database:

**Admin Account**
- Username: `admin`
- Password: `password123`
- Role: Admin

**Teacher Account**
- Username: `teacher1`
- Password: `password123`
- Role: Teacher

**Student Account**
- Username: `student1`
- Password: `password123`
- Role: Student

## 📁 Project Structure

```
full-stack-school-main/
├── prisma/
│   ├── schema.prisma          # Database schema
│   ├── seed.ts               # Database seeding
│   └── migrations/           # Migration files
├── src/
│   ├── app/
│   │   ├── (dashboard)/      # Protected routes
│   │   │   ├── admin/        # Admin dashboard
│   │   │   ├── teacher/      # Teacher dashboard
│   │   │   ├── student/      # Student dashboard
│   │   │   ├── parent/       # Parent dashboard
│   │   │   └── list/         # Entity management pages
│   │   ├── api/              # API routes
│   │   │   └── dashboard/    # Dashboard APIs
│   │   └── [[...sign-in]]/   # Auth pages
│   ├── components/           # React components
│   │   ├── forms/            # Form components
│   │   ├── Announcements.tsx
│   │   ├── BigCalendar.tsx
│   │   ├── EventCalendar.tsx
│   │   └── ...
│   └── lib/
│       ├── actions.ts        # Server actions
│       ├── data.ts           # Data utilities
│       ├── prisma.ts         # Prisma client
│       └── settings.ts       # App settings
├── .env.local                # Environment variables
├── package.json
└── ...
```

## 🛠️ Tech Stack

### Frontend
- **Framework:** Next.js 14 (App Router)
- **Language:** TypeScript
- **Styling:** TailwindCSS
- **UI Components:** Custom components
- **Charts:** Recharts
- **Calendar:** React Big Calendar
- **Forms:** React Hook Form + Zod

### Backend
- **Runtime:** Node.js
- **Framework:** Next.js API Routes & Server Actions
- **Database:** PostgreSQL
- **ORM:** Prisma
- **Authentication:** Clerk
- **Image Upload:** Cloudinary (optional)

## 📚 Available Scripts

```bash
# Development
npm run dev          # Start dev server
npm run build        # Build for production
npm start            # Start production server

# Database
npx prisma migrate dev      # Create and apply migrations
npx prisma migrate deploy   # Apply migrations
npx prisma db seed          # Seed database
npx prisma studio           # Open Prisma Studio GUI
npx prisma generate         # Generate Prisma Client

# Code Quality
npm run lint         # Run ESLint
```

## 🎯 Key Features Breakdown

### Authentication & Authorization
- ✅ Clerk integration for secure authentication
- ✅ Role-based access control
- ✅ Protected routes with middleware
- ✅ Public metadata for user roles

### User Management
- ✅ Teachers (Create, Read, Update, Delete)
- ✅ Students (Create, Read, Update, Delete)
- ✅ Parents (Create, Read, Update, Delete)
- ✅ Admins (Create, Read, Update, Delete)

### Academic Features
- ✅ Subjects management
- ✅ Classes management
- ✅ Lessons scheduling
- ✅ Exams creation and tracking
- ✅ Assignments management
- ✅ Results recording
- ✅ Attendance tracking

### Communication
- ✅ Announcements system
- ✅ Events management
- ✅ Class-specific notifications

### Data Visualization
- ✅ Admin analytics dashboard
- ✅ Attendance charts
- ✅ Performance metrics
- ✅ Interactive calendars

## 📖 Documentation

- [Quick Start Guide](./QUICKSTART.md) - Get up and running in 5 minutes
- [Setup Guide](./SETUP_GUIDE.md) - Detailed setup instructions
- [API Documentation](./docs/API.md) - API endpoints reference (coming soon)

## 🔧 Configuration

### Environment Variables

See `.env.local` for all required environment variables:

```env
# Database
DATABASE_URL=postgresql://...

# Clerk Authentication
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...

# Cloudinary (Optional)
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=...
NEXT_PUBLIC_CLOUDINARY_API_KEY=...
CLOUDINARY_API_SECRET=...
```

### Clerk Setup

1. Create account at [clerk.com](https://clerk.com)
2. Create new application
3. Enable Username + Password authentication
4. Add public metadata field: `role` (string)
5. Copy API keys to `.env.local`

## 🐛 Troubleshooting

### Common Issues

**Database Connection Error**
- Ensure PostgreSQL is running
- Verify DATABASE_URL in `.env.local`
- Check if database `school` exists

**Clerk Authentication Error**
- Verify Clerk keys in `.env.local`
- Check Clerk dashboard settings
- Ensure username/password auth is enabled

**Port 3000 Already in Use**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

**Migration Errors**
```bash
npx prisma migrate reset
npx prisma migrate deploy
```

## 🚀 Deployment

### Recommended Platforms

**Frontend & Backend:**
- Vercel (Recommended)
- Netlify
- Railway

**Database:**
- Vercel Postgres
- Supabase
- Railway
- Neon

### Deployment Steps

1. Push code to GitHub
2. Import project to Vercel
3. Add environment variables
4. Deploy!

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## 📄 License

This project is for educational purposes.

## 👏 Credits

Built with inspiration from modern school management systems.

## 📞 Support

If you encounter any issues:
1. Check the [Troubleshooting](#-troubleshooting) section
2. Review the [Setup Guide](./SETUP_GUIDE.md)
3. Check existing issues or create a new one

---

**Made with ❤️ using Next.js, TypeScript, and Prisma**