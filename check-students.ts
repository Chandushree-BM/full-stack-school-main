import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const studentCount = await prisma.student.count();
  console.log(`Total students in database: ${studentCount}`);
  
  // Also check if there are any students at all
  const students = await prisma.student.findMany({
    take: 5, // Just get a few to check
    select: {
      id: true,
      username: true,
      name: true,
    },
  });
  
  console.log('Sample students:');
  console.table(students);
  
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});