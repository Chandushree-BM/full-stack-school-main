import { createStudent } from "@/lib/actions";
import { StudentSchema } from "@/lib/formValidationSchemas";

async function testCreateStudent() {
  console.log('Testing student creation...');
  
  // Mock data similar to what would be submitted from the form
  const mockStudentData: StudentSchema = {
    username: "teststudent1",
    email: "teststudent1@example.com",
    password: "password123",
    name: "Test",
    surname: "Student",
    phone: "123-456-7890",
    address: "123 Test Street",
    bloodType: "O+",
    birthday: new Date("2010-01-01"),
    parentId: "parentId1",
    gradeId: 1,
    classId: 1,
    sex: "MALE",
  };
  
  try {
    const result = await createStudent({ success: false, error: false }, mockStudentData);
    console.log('Student creation result:', result);
  } catch (error) {
    console.error('Error during student creation test:', error);
  }
}

testCreateStudent().catch(console.error);