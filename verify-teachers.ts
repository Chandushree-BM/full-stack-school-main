import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('Current Teachers in Database:');
  console.log('==============================');
  
  const teachers = await prisma.teacher.findMany({
    select: {
      id: true,
      username: true,
      name: true,
      email: true,
    },
    orderBy: {
      username: 'asc',
    },
  });
  
  teachers.forEach((teacher, index) => {
    console.log(`${index + 1}. ${teacher.name} (${teacher.username})`);
    console.log(`   ID: ${teacher.id}`);
    console.log(`   Email: ${teacher.email}`);
    console.log('');
  });
  
  console.log(`Total teachers: ${teachers.length}`);
  
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});