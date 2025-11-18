import { clerkClient } from "@clerk/nextjs/server";
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function checkUsers() {
  console.log("🔍 Checking User Synchronization Between Clerk and Database\n");
  console.log("=" .repeat(80));

  try {
    // Get all Clerk users
    console.log("\n📱 CLERK USERS:");
    console.log("-".repeat(80));
    
    const clerkUsers = await clerkClient.users.getUserList({ limit: 100 });
    
    if (clerkUsers.data.length === 0) {
      console.log("❌ No users found in Clerk!");
    } else {
      clerkUsers.data.forEach((user) => {
        const role = (user.publicMetadata as { role?: string })?.role;
        console.log(`✓ ${user.username || user.id}`);
        console.log(`  ID: ${user.id}`);
        console.log(`  Name: ${user.firstName} ${user.lastName}`);
        console.log(`  Email: ${user.emailAddresses[0]?.emailAddress || "N/A"}`);
        console.log(`  Role: ${role || "❌ NOT SET"}`);
        console.log("");
      });
    }

    console.log("=" .repeat(80));

    // Check database users
    console.log("\n💾 DATABASE USERS:");
    console.log("-".repeat(80));

    // Check Admins
    const admins = await prisma.admin.findMany({ take: 10 });
    console.log(`\n👨‍💼 Admins (${admins.length}):`);
    admins.forEach((admin) => {
      const clerkUser = clerkUsers.data.find((u) => u.id === admin.id);
      const inClerk = clerkUser ? "✅" : "❌";
      console.log(`  ${inClerk} ${admin.username} (ID: ${admin.id})`);
      if (!clerkUser) {
        console.log(`     ⚠️  Not found in Clerk - cannot login!`);
      }
    });

    // Check Teachers
    const teachers = await prisma.teacher.findMany({ take: 10 });
    console.log(`\n👨‍🏫 Teachers (${teachers.length}):`);
    teachers.forEach((teacher) => {
      const clerkUser = clerkUsers.data.find((u) => u.id === teacher.id);
      const inClerk = clerkUser ? "✅" : "❌";
      const role = clerkUser ? (clerkUser.publicMetadata as { role?: string })?.role : null;
      console.log(`  ${inClerk} ${teacher.username} (ID: ${teacher.id})`);
      if (!clerkUser) {
        console.log(`     ⚠️  Not found in Clerk - cannot login!`);
      } else if (role !== "teacher") {
        console.log(`     ⚠️  Clerk role is "${role}" instead of "teacher"`);
      }
    });

    // Check Students
    const students = await prisma.student.findMany({ take: 10 });
    console.log(`\n👨‍🎓 Students (${students.length}):`);
    students.forEach((student) => {
      const clerkUser = clerkUsers.data.find((u) => u.id === student.id);
      const inClerk = clerkUser ? "✅" : "❌";
      const role = clerkUser ? (clerkUser.publicMetadata as { role?: string })?.role : null;
      console.log(`  ${inClerk} ${student.username} (ID: ${student.id})`);
      if (!clerkUser) {
        console.log(`     ⚠️  Not found in Clerk - cannot login!`);
      } else if (role !== "student") {
        console.log(`     ⚠️  Clerk role is "${role}" instead of "student"`);
      }
    });

    // Check Parents
    const parents = await prisma.parent.findMany({ take: 10 });
    console.log(`\n👨‍👩‍👧 Parents (${parents.length}):`);
    parents.forEach((parent) => {
      const clerkUser = clerkUsers.data.find((u) => u.id === parent.id);
      const inClerk = clerkUser ? "✅" : "❌";
      const role = clerkUser ? (clerkUser.publicMetadata as { role?: string })?.role : null;
      console.log(`  ${inClerk} ${parent.username} (ID: ${parent.id})`);
      if (!clerkUser) {
        console.log(`     ⚠️  Not found in Clerk - cannot login!`);
      } else if (role !== "parent") {
        console.log(`     ⚠️  Clerk role is "${role}" instead of "parent"`);
      }
    });

    console.log("\n" + "=".repeat(80));
    console.log("\n📊 SUMMARY:");
    console.log("-".repeat(80));

    const dbStudentsNotInClerk = students.filter(
      (s) => !clerkUsers.data.find((u) => u.id === s.id)
    );
    const dbParentsNotInClerk = parents.filter(
      (p) => !clerkUsers.data.find((u) => u.id === p.id)
    );

    console.log(`\n❌ Students in DB but NOT in Clerk: ${dbStudentsNotInClerk.length}`);
    if (dbStudentsNotInClerk.length > 0) {
      console.log("   These users cannot login! Create them via admin panel.");
      dbStudentsNotInClerk.slice(0, 5).forEach((s) => {
        console.log(`   - ${s.username} (${s.name} ${s.surname})`);
      });
    }

    console.log(`\n❌ Parents in DB but NOT in Clerk: ${dbParentsNotInClerk.length}`);
    if (dbParentsNotInClerk.length > 0) {
      console.log("   These users cannot login! Create them via admin panel.");
      dbParentsNotInClerk.slice(0, 5).forEach((p) => {
        console.log(`   - ${p.username} (${p.name} ${p.surname})`);
      });
    }

    const clerkStudents = clerkUsers.data.filter(
      (u) => (u.publicMetadata as { role?: string })?.role === "student"
    );
    const clerkParents = clerkUsers.data.filter(
      (u) => (u.publicMetadata as { role?: string })?.role === "parent"
    );

    console.log(`\n✅ Students in Clerk with correct role: ${clerkStudents.length}`);
    console.log(`✅ Parents in Clerk with correct role: ${clerkParents.length}`);

    console.log("\n" + "=".repeat(80));
    console.log("\n💡 RECOMMENDATIONS:");
    console.log("-".repeat(80));

    if (dbStudentsNotInClerk.length > 0 || dbParentsNotInClerk.length > 0) {
      console.log(`
⚠️  You have users in the database that don't exist in Clerk!

This is why login fails. To fix this:

OPTION 1 (RECOMMENDED): Create users via Admin Panel
  1. Login as admin
  2. Go to /list/students or /list/parents
  3. Click "Create" 
  4. Fill the form and submit
  → This will create users in BOTH Clerk and Database

OPTION 2: Manually create in Clerk Dashboard
  1. Go to https://dashboard.clerk.com
  2. Create users manually
  3. Set publicMetadata: { "role": "student" } or { "role": "parent" }
  4. Update database IDs to match Clerk IDs

OPTION 3: Run sync script (Advanced)
  → See STUDENT_PARENT_LOGIN_FIX.md for details
      `);
    } else if (clerkStudents.length === 0 && clerkParents.length === 0) {
      console.log(`
⚠️  No students or parents exist in Clerk yet!

To create test users:
  1. Login as admin at http://localhost:3001
  2. Navigate to /list/students
  3. Click "Create Student"
  4. Fill in the form and submit
  5. Repeat for parents at /list/parents

Then you can login with those credentials!
      `);
    } else {
      console.log(`
✅ Everything looks good!

You can login with these users:
      `);
      clerkStudents.slice(0, 3).forEach((u) => {
        console.log(`  Student: ${u.username}`);
      });
      clerkParents.slice(0, 3).forEach((u) => {
        console.log(`  Parent: ${u.username}`);
      });
    }

    console.log("\n" + "=".repeat(80));
  } catch (error: any) {
    console.error("❌ Error:", error.message);
    console.error("\nFull error:", error);
  } finally {
    await prisma.$disconnect();
  }
}

checkUsers();