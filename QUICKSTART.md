# ⚡ Quick Start Guide - School Management System

## 🎯 Get Running in 5 Minutes!

### 1. Install Dependencies
```bash
npm install
```

### 2. Setup Environment Variables

Copy the `.env.local` file and update these REQUIRED fields:

```env
# Update your PostgreSQL connection
DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@localhost:5432/school?schema=public"

# Get from https://clerk.com (Free account)
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_your_key_here
CLERK_SECRET_KEY=sk_test_your_key_here
```

### 3. Setup Clerk Authentication

1. Go to [clerk.com](https://clerk.com) and sign up (FREE)
2. Create a new application
3. Copy your API keys to `.env.local`
4. In Clerk Dashboard:
   - Go to **"Configure" → "User & Authentication"**
   - Enable **Username** and **Password**
   - Go to **"Configure" → "Sessions"** → Add public metadata field: `role`

### 4. Setup Database

```bash
# Make sure PostgreSQL is running, then:
npx prisma migrate deploy
npx prisma db seed
```

### 5. Run the App

```bash
npm run dev
```

Visit: **http://localhost:3000**

## 🔑 Test Login

- **Username**: `admin`
- **Password**: `password123`
- **Role**: Select "Admin"

## ✅ That's It!

You now have a fully functional school management system running!

## 🆘 Common Issues

**Database Error?**
- Make sure PostgreSQL is running
- Check your DATABASE_URL in `.env.local`

**Clerk Error?**
- Make sure you've copied the correct keys
- Check that username/password auth is enabled in Clerk

**Port 3000 in use?**
```bash
# Windows
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

---

For detailed setup instructions, see [SETUP_GUIDE.md](./SETUP_GUIDE.md)
