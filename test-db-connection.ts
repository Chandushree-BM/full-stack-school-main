import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function testDatabaseConnection() {
  console.log('Testing database connection and student creation...');
  
  try {
    // Test database connection
    const studentCount = await prisma.student.count();
    console.log(`Current student count: ${studentCount}`);
    
    // Test creating a student record with a unique phone number
    const testStudentId = `test_student_${Date.now()}`;
    const timestamp = Date.now();
    const hashedPassword = await bcrypt.hash('testpassword123', 10);
    
    const newStudent = await prisma.student.create({
      data: {
        id: testStudentId,
        username: `teststudent${timestamp}`,
        password: hashedPassword,
        name: 'Test',
        surname: 'Student',
        email: `teststudent${timestamp}@example.com`,
        phone: `123-456-${timestamp.toString().slice(-4)}`,
        address: '123 Test Street',
        bloodType: 'O+',
        sex: 'MALE',
        birthday: new Date('2010-01-01'),
        gradeId: 1,
        classId: 1,
        parentId: 'parentId1',
      },
    });
    
    console.log('Student created successfully:', {
      id: newStudent.id,
      username: newStudent.username,
      name: newStudent.name,
    });
    
    // Verify the student was created
    const createdStudent = await prisma.student.findUnique({
      where: { id: testStudentId },
    });
    
    if (createdStudent) {
      console.log('✅ Student verified in database');
    } else {
      console.log('❌ Student not found in database');
    }
    
    // Clean up - delete the test student
    await prisma.student.delete({
      where: { id: testStudentId },
    });
    
    console.log('Test student cleaned up');
    
    await prisma.$disconnect();
  } catch (error) {
    console.error('❌ Error testing database connection:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

testDatabaseConnection();