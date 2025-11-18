/**
 * Script to create test users in Clerk with different roles
 * 
 * Usage:
 * 1. Make sure your CLERK_SECRET_KEY is set in .env.local
 * 2. Run: npx ts-node scripts/create-test-users.ts
 */

import { clerkClient } from "@clerk/nextjs/server";

const testUsers = [
  // Teachers
  { username: "teacher1", password: "password123", firstName: "John", lastName: "Teacher", role: "teacher" },
  { username: "teacher2", password: "password123", firstName: "Jane", lastName: "Teacher", role: "teacher" },
  
  // Students
  { username: "student1", password: "password123", firstName: "Alice", lastName: "Student", role: "student" },
  { username: "student2", password: "password123", firstName: "Bob", lastName: "Student", role: "student" },
  
  // Parents
  { username: "parent1", password: "password123", firstName: "Mary", lastName: "Parent", role: "parent" },
  { username: "parent2", password: "password123", firstName: "David", lastName: "Parent", role: "parent" },
];

async function createTestUsers() {
  console.log("🚀 Creating test users in Clerk...\n");

  for (const userData of testUsers) {
    try {
      const user = await clerkClient.users.createUser({
        username: userData.username,
        password: userData.password,
        firstName: userData.firstName,
        lastName: userData.lastName,
        publicMetadata: {
          role: userData.role,
        },
      });

      console.log(`✅ Created ${userData.role}: ${userData.username} (ID: ${user.id})`);
    } catch (error: any) {
      if (error.errors?.[0]?.code === "form_identifier_exists") {
        console.log(`⚠️  User ${userData.username} already exists, skipping...`);
      } else {
        console.error(`❌ Error creating ${userData.username}:`, error.errors?.[0]?.message || error.message);
      }
    }
  }

  console.log("\n✨ Done! You can now login with these credentials:");
  console.log("\n📝 Test Credentials:");
  testUsers.forEach(user => {
    console.log(`   ${user.role.toUpperCase().padEnd(10)} - Username: ${user.username.padEnd(12)} Password: ${user.password}`);
  });
}

createTestUsers()
  .then(() => {
    console.log("\n✅ Script completed successfully!");
    process.exit(0);
  })
  .catch((error) => {
    console.error("\n❌ Script failed:", error);
    process.exit(1);
  });