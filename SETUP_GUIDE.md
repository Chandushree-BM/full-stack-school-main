# 🏫 Full-Stack School Management System - Complete Setup Guide

## 📋 Prerequisites

Before you begin, ensure you have the following installed:
- **Node.js** (v18 or higher)
- **PostgreSQL** (v14 or higher)
- **npm** or **yarn** package manager

## 🚀 Quick Start Guide

### Step 1: Install Dependencies

```bash
npm install
```

### Step 2: Set Up PostgreSQL Database

1. **Install PostgreSQL** if you haven't already
2. **Create a new database** named `school`:

```sql
CREATE DATABASE school;
```

3. **Update the DATABASE_URL** in `.env.local` with your PostgreSQL credentials:

```
DATABASE_URL="postgresql://YOUR_USERNAME:YOUR_PASSWORD@localhost:5432/school?schema=public"
```

Example:
```
DATABASE_URL="postgresql://postgres:mypassword@localhost:5432/school?schema=public"
```

### Step 3: Set Up Clerk Authentication

1. **Sign up at** [https://clerk.com](https://clerk.com)
2. **Create a new application**
3. **Get your API keys** from the Clerk Dashboard
4. **Update `.env.local`** with your Clerk keys:

```
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_xxxxxxxxxxxxx
CLERK_SECRET_KEY=sk_test_xxxxxxxxxxxxx
```

5. **Configure Clerk settings**:
   - In Clerk Dashboard, go to **"User & Authentication"** → **"Email, Phone, Username"**
   - Enable **Username** authentication
   - Enable **Password** authentication
   - Disable social logins (optional)

6. **Add custom metadata field**:
   - In Clerk Dashboard, go to **"Customize"** → **"Metadata"**
   - Add a public metadata field named `role` (string type)

### Step 4: Set Up Cloudinary (Optional - for image uploads)

1. **Sign up at** [https://cloudinary.com](https://cloudinary.com)
2. **Get your credentials** from the Cloudinary Dashboard
3. **Update `.env.local`**:

```
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=your_cloud_name
NEXT_PUBLIC_CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

### Step 5: Run Database Migrations

```bash
npx prisma migrate deploy
```

Or reset and migrate:
```bash
npx prisma migrate reset
```

### Step 6: Seed the Database (Optional)

```bash
npm run seed
```

Or manually:
```bash
npx prisma db seed
```

### Step 7: Generate Prisma Client

```bash
npx prisma generate
```

### Step 8: Start the Development Server

```bash
npm run dev
```

The application will be available at **http://localhost:3000**

## 🔐 Default Login Credentials

After seeding the database, you can use these test accounts:

### Admin Account
- **Username**: `admin`
- **Password**: `password123`
- **Role**: Select "Admin" from dropdown

### Teacher Account
- **Username**: `teacher1`
- **Password**: `password123`
- **Role**: Select "Teacher" from dropdown

### Student Account
- **Username**: `student1`
- **Password**: `password123`
- **Role**: Select "Student" from dropdown

### Parent Account
- **Username**: `parent1`
- **Password**: `password123`
- **Role**: Select "Parent" from dropdown

## 📁 Project Structure

```
full-stack-school-main/
├── prisma/
│   ├── schema.prisma       # Database schema
│   ├── seed.ts            # Database seeding script
│   └── migrations/        # Database migrations
├── src/
│   ├── app/
│   │   ├── (dashboard)/   # Protected dashboard routes
│   │   │   ├── admin/     # Admin dashboard
│   │   │   ├── teacher/   # Teacher dashboard
│   │   │   ├── student/   # Student dashboard
│   │   │   ├── parent/    # Parent dashboard
│   │   │   └── list/      # Data management pages
│   │   ├── api/           # API routes
│   │   └── [[...sign-in]]/# Authentication pages
│   ├── components/        # Reusable React components
│   └── lib/              # Utility functions and configurations
├── .env.local            # Environment variables (create this)
└── package.json          # Dependencies
```

## 🎯 Features

### ✅ Implemented Features

1. **Authentication & Authorization**
   - Role-based access control (Admin, Teacher, Student, Parent)
   - Clerk integration for secure authentication
   - Protected routes with middleware

2. **User Management**
   - Teachers Management (CRUD operations)
   - Students Management (CRUD operations)
   - Parents Management (CRUD operations)
   - Admins Management

3. **Academic Management**
   - Subjects Management
   - Classes Management
   - Lessons Management
   - Exams Management
   - Assignments Management
   - Results Management

4. **School Operations**
   - Attendance Tracking
   - Events Management
   - Announcements
   - Calendar Integration

5. **Dashboards**
   - Admin Dashboard with analytics
   - Teacher Dashboard with schedule
   - Student Dashboard with class schedule
   - Parent Dashboard with children's schedules

6. **Data Visualization**
   - Attendance charts
   - Finance charts
   - Count charts
   - Calendar views

## 🛠️ Available Scripts

```bash
# Start development server
npm run dev

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint

# Generate Prisma Client
npx prisma generate

# Run migrations
npx prisma migrate dev

# Seed database
npm run seed

# Open Prisma Studio (Database GUI)
npx prisma studio
```

## 🐛 Troubleshooting

### Database Connection Issues

**Problem**: Cannot connect to PostgreSQL
**Solution**:
- Ensure PostgreSQL is running
- Check your DATABASE_URL in `.env.local`
- Verify database credentials
- Make sure the database `school` exists

### Clerk Authentication Issues

**Problem**: Authentication not working
**Solution**:
- Verify Clerk keys in `.env.local`
- Check Clerk Dashboard settings
- Ensure username/password authentication is enabled
- Clear browser cookies and try again

### Prisma Issues

**Problem**: Prisma Client not generated
**Solution**:
```bash
npx prisma generate
```

**Problem**: Migration errors
**Solution**:
```bash
npx prisma migrate reset
npx prisma migrate dev
```

### Port Already in Use

**Problem**: Port 3000 is already in use
**Solution**:
```bash
# Kill the process using port 3000
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:3000 | xargs kill
```

## 🔄 API Routes

The application includes the following API endpoints:

- `GET /api/dashboard/announcements` - Fetch announcements
- `GET /api/dashboard/attendance` - Fetch attendance data
- `GET /api/dashboard/events` - Fetch events

## 🎨 Tech Stack

- **Frontend**: Next.js 14, React 18, TailwindCSS
- **Backend**: Next.js API Routes, Server Actions
- **Database**: PostgreSQL with Prisma ORM
- **Authentication**: Clerk
- **UI Components**: Custom components with Tailwind
- **Charts**: Recharts
- **Calendar**: React Big Calendar
- **Form Validation**: Zod + React Hook Form
- **Image Upload**: Cloudinary

## 📝 Environment Variables Reference

```env
# Required
DATABASE_URL=                           # PostgreSQL connection string
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=     # Clerk publishable key
CLERK_SECRET_KEY=                      # Clerk secret key

# Optional
NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME=     # Cloudinary cloud name
NEXT_PUBLIC_CLOUDINARY_API_KEY=        # Cloudinary API key
CLOUDINARY_API_SECRET=                 # Cloudinary API secret
```

## 🚢 Deployment

### Deploy to Vercel

1. Push your code to GitHub
2. Import project in Vercel
3. Add environment variables in Vercel dashboard
4. Deploy

### Database Hosting

Consider using:
- **Vercel Postgres**
- **Supabase**
- **Railway**
- **Neon**

## 📞 Support

If you encounter any issues:
1. Check the troubleshooting section above
2. Review the console for error messages
3. Ensure all environment variables are correctly set
4. Verify database is running and accessible

## 📄 License

This project is for educational purposes.

---

**Happy Coding! 🎉**
