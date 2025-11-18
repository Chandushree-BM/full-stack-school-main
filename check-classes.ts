import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkClasses() {
  console.log('Checking class information...');
  
  const classes = await prisma.class.findMany({
    include: {
      _count: {
        select: {
          students: true,
        },
      },
    },
  });
  
  console.log('Classes with student counts:');
  classes.forEach(cls => {
    console.log(`Class ${cls.name}: ${cls._count.students}/${cls.capacity} students`);
  });
  
  await prisma.$disconnect();
}

checkClasses().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});