import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const teachers = await prisma.teacher.findMany({
    select: {
      id: true,
      username: true,
      name: true,
      email: true,
    },
  });
  
  console.log('Teachers in database:');
  console.table(teachers);
  
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});