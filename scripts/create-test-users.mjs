/**
 * Script to create test users in Clerk with different roles
 * Run: node scripts/create-test-users.mjs
 */

import { Clerk } from '@clerk/clerk-sdk-node';

// Load environment variables
const CLERK_SECRET_KEY = process.env.CLERK_SECRET_KEY || 'sk_test_l6U9svVWufbXP6eqU9NXyIyskU7O0wYXPfKTRady3g';

const clerk = new Clerk({ apiKey: CLERK_SECRET_KEY });

const testUsers = [
  // Teachers
  { username: "teacher1", password: "password123", firstName: "John", lastName: "Teacher", role: "teacher" },
  { username: "teacher2", password: "password123", firstName: "Jane", lastName: "Educator", role: "teacher" },
  
  // Students
  { username: "student1", password: "password123", firstName: "Alice", lastName: "Smith", role: "student" },
  { username: "student2", password: "password123", firstName: "Bob", lastName: "Johnson", role: "student" },
  
  // Parents
  { username: "parent1", password: "password123", firstName: "Mary", lastName: "Parent", role: "parent" },
  { username: "parent2", password: "password123", firstName: "David", lastName: "Guardian", role: "parent" },
];

async function createTestUsers() {
  console.log("🚀 Creating test users in Clerk...\n");

  for (const userData of testUsers) {
    try {
      const user = await clerk.users.createUser({
        username: userData.username,
        password: userData.password,
        firstName: userData.firstName,
        lastName: userData.lastName,
        publicMetadata: {
          role: userData.role,
        },
      });

      console.log(`✅ Created ${userData.role.padEnd(8)}: ${userData.username} (ID: ${user.id})`);
    } catch (error) {
      if (error.errors?.[0]?.code === "form_identifier_exists") {
        console.log(`⚠️  User ${userData.username} already exists, skipping...`);
      } else {
        console.error(`❌ Error creating ${userData.username}:`, error.errors?.[0]?.message || error.message);
      }
    }
  }

  console.log("\n✨ Done! You can now login with these credentials:");
  console.log("\n📝 Test Credentials:");
  console.log("┌────────────┬──────────────┬──────────────┐");
  console.log("│ Role       │ Username     │ Password     │");
  console.log("├────────────┼──────────────┼──────────────┤");
  testUsers.forEach(user => {
    console.log(`│ ${user.role.toUpperCase().padEnd(10)} │ ${user.username.padEnd(12)} │ ${user.password.padEnd(12)} │`);
  });
  console.log("└────────────┴──────────────┴──────────────┘");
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
