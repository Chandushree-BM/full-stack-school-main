import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  console.log('This script will help you fix the teacher ID mismatch issue.');
  console.log('You need to update the teacher records to use Clerk user IDs instead of the current IDs.');
  console.log('');
  console.log('Steps to fix:');
  console.log('1. Sign in as each teacher using the custom login (username/password)');
  console.log('2. Note the userId returned by the custom login API');
  console.log('3. Update the teacher records in the database with those userIds');
  console.log('');
  console.log('Example update commands (replace with actual IDs):');
  console.log('-- For teacher1, if custom login returns userId "user_34C3nhxsCkhNw8MscKg5UGzv517"');
  console.log('UPDATE "Teacher" SET id = \'user_34C3nhxsCkhNw8MscKg5UGzv517\' WHERE username = \'teacher1\';');
  console.log('');
  console.log('-- For teacher2, if custom login returns userId "user_2AbCdEfGhIjKlMnOpQrStUvWxYz"');
  console.log('UPDATE "Teacher" SET id = \'user_2AbCdEfGhIjKlMnOpQrStUvWxYz\' WHERE username = \'teacher2\';');
  console.log('');
  console.log('Repeat for all teachers in your database.');
  
  // Show current teachers
  const teachers = await prisma.teacher.findMany({
    select: {
      id: true,
      username: true,
      name: true,
    },
  });
  
  console.log('\nCurrent teachers in database:');
  teachers.forEach(teacher => {
    console.log(`- ${teacher.username} (${teacher.name}) - ID: ${teacher.id}`);
  });
  
  await prisma.$disconnect();
}

main().catch(async (e) => {
  console.error(e);
  await prisma.$disconnect();
  process.exit(1);
});