import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkParents() {
  console.log('Checking parent information...');
  
  const parents = await prisma.parent.findMany({
    take: 5,
  });
  
  console.log('Sample parents:');
  parents.forEach(parent => {
    console.log(`Parent ID: ${parent.id}, Username: ${parent.username}, Name: ${parent.name}`);
  });
  
  await prisma.$disconnect();
}

checkParents().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});