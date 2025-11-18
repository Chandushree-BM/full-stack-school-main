import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function testUserCard() {
  console.log('Testing UserCard component logic...');
  
  // Test the same logic as in UserCard component
  const modelMap: Record<string, any> = {
    admin: prisma.admin,
    teacher: prisma.teacher,
    student: prisma.student,
    parent: prisma.parent,
  };

  for (const type of ['admin', 'teacher', 'student', 'parent']) {
    try {
      const data = await modelMap[type].count();
      console.log(`${type.charAt(0).toUpperCase() + type.slice(1)} count: ${data}`);
    } catch (error) {
      console.error(`Error fetching ${type} count:`, error);
    }
  }
  
  await prisma.$disconnect();
}

testUserCard().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});