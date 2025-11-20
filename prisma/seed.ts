import { Day, PrismaClient, UserSex } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function hashPassword(password: string): Promise<string> {
  const saltRounds = 10;
  return await bcrypt.hash(password, saltRounds);
}

async function main() {
  // ADMIN - Only create if they don't exist
  try {
    await prisma.admin.create({
      data: {
        id: "admin1",
        username: "admin1",
        password: await hashPassword("admin123"),
      },
    });
  } catch (e) {
    console.log("Admin1 already exists, skipping...");
  }
  
  try {
    await prisma.admin.create({
      data: {
        id: "admin2",
        username: "admin2",
        password: await hashPassword("admin123"),
      },
    });
  } catch (e) {
    console.log("Admin2 already exists, skipping...");
  }
  
  try {
    await prisma.admin.create({
      data: {
        id: "johndoe",
        username: "johndoe",
        password: await hashPassword("password123"),
      },
    });
  } catch (e) {
    console.log("Johndoe admin already exists, skipping...");
  }

  // GRADE - Only create if they don't exist
  for (let i = 1; i <= 6; i++) {
    try {
      await prisma.grade.create({
        data: {
          level: i,
        },
      });
    } catch (e) {
      console.log(`Grade ${i} already exists, skipping...`);
    }
  }

  // CLASS - Only create if they don't exist
  for (let i = 1; i <= 6; i++) {
    try {
      await prisma.class.create({
        data: {
          name: `${i}A`, 
          gradeId: i, 
          capacity: Math.floor(Math.random() * (20 - 15 + 1)) + 15,
        },
      });
    } catch (e) {
      console.log(`Class ${i}A already exists, skipping...`);
    }
  }

  // SUBJECT - Only create if they don't exist
  const subjectData = [
    { name: "Mathematics" },
    { name: "Science" },
    { name: "English" },
    { name: "History" },
    { name: "Geography" },
    { name: "Physics" },
    { name: "Chemistry" },
    { name: "Biology" },
    { name: "Computer Science" },
    { name: "Art" },
  ];

  for (const subject of subjectData) {
    try {
      await prisma.subject.create({ data: subject });
    } catch (e) {
      console.log(`Subject ${subject.name} already exists, skipping...`);
    }
  }

  // TEACHER - Only create if they don't exist
  for (let i = 1; i <= 15; i++) {
    try {
      await prisma.teacher.create({
        data: {
          id: `teacher${i}`, // Unique ID for the teacher
          username: `teacher${i}`,
          password: await hashPassword("teacher123"),
          name: `TName${i}`,
          surname: `TSurname${i}`,
          email: `teacher${i}@example.com`,
          phone: `123-456-789${i}`,
          address: `Address${i}`,
          bloodType: "A+",
          sex: i % 2 === 0 ? UserSex.MALE : UserSex.FEMALE,
          subjects: { connect: [{ id: (i % 10) + 1 }] }, 
          classes: { connect: [{ id: (i % 6) + 1 }] }, 
          birthday: new Date(new Date().setFullYear(new Date().getFullYear() - 30)),
        },
      });
    } catch (e) {
      console.log(`Teacher ${i} already exists, skipping...`);
    }
  }

  // LESSON - Only create if they don't exist
  for (let i = 1; i <= 30; i++) {
    try {
      await prisma.lesson.create({
        data: {
          name: `Lesson${i}`, 
          day: Day[
            Object.keys(Day)[
              Math.floor(Math.random() * Object.keys(Day).length)
            ] as keyof typeof Day
          ], 
          // Choose lesson times within working window 09:00-17:00 excluding 13:00-14:00
          // Allowed start hours: 9,10,11,12,14,15,16 (1 hour lessons)
          startTime: (() => {
            const allowed = [9, 10, 11, 12, 14, 15, 16];
            const hour = allowed[Math.floor(Math.random() * allowed.length)];
            const d = new Date();
            d.setHours(hour, 0, 0, 0);
            d.setMilliseconds(0);
            return d;
          })(),
          endTime: (() => {
            const d = new Date();
            // end = start + 1 hour
            const allowed = [9, 10, 11, 12, 14, 15, 16];
            const hour = allowed[Math.floor(Math.random() * allowed.length)];
            d.setHours(hour + 1, 0, 0, 0);
            d.setMilliseconds(0);
            return d;
          })(), 
          subjectId: (i % 10) + 1, 
          classId: (i % 6) + 1, 
          teacherId: `teacher${(i % 15) + 1}`, 
        },
      });
    } catch (e) {
      console.log(`Lesson ${i} already exists, skipping...`);
    }
  }

  // PARENT - Only create if they don't exist
  for (let i = 1; i <= 25; i++) {
    try {
      await prisma.parent.create({
        data: {
          id: `parentId${i}`,
          username: `parentId${i}`,
          password: await hashPassword("parent123"),
          name: `PName ${i}`,
          surname: `PSurname ${i}`,
          email: `parent${i}@example.com`,
          phone: `123-456-789${i}`,
          address: `Address${i}`,
        },
      });
    } catch (e) {
      console.log(`Parent ${i} already exists, skipping...`);
    }
  }

  // STUDENT - Only create if they don't exist
  for (let i = 1; i <= 50; i++) {
    try {
      await prisma.student.create({
        data: {
          id: `student${i}`, 
          username: `student${i}`,
          password: await hashPassword("student123"),
          name: `SName${i}`,
          surname: `SSurname ${i}`,
          email: `student${i}@example.com`,
          phone: `987-654-321${i}`,
          address: `Address${i}`,
          bloodType: "O-",
          sex: i % 2 === 0 ? UserSex.MALE : UserSex.FEMALE,
          parentId: `parentId${Math.ceil(i / 2) % 25 || 25}`, 
          gradeId: (i % 6) + 1, 
          classId: (i % 6) + 1, 
          birthday: new Date(new Date().setFullYear(new Date().getFullYear() - 10)),
        },
      });
    } catch (e) {
      console.log(`Student ${i} already exists, skipping...`);
    }
  }

  // EXAM - Only create if they don't exist
  for (let i = 1; i <= 10; i++) {
    try {
      await prisma.exam.create({
        data: {
          title: `Exam ${i}`, 
          startTime: new Date(new Date().setHours(new Date().getHours() + 1)), 
          endTime: new Date(new Date().setHours(new Date().getHours() + 2)), 
          lessonId: (i % 30) + 1, 
        },
      });
    } catch (e) {
      console.log(`Exam ${i} already exists, skipping...`);
    }
  }

  // ASSIGNMENT - Only create if they don't exist
  for (let i = 1; i <= 10; i++) {
    try {
      await prisma.assignment.create({
        data: {
          title: `Assignment ${i}`, 
          startDate: new Date(new Date().setHours(new Date().getHours() + 1)), 
          dueDate: new Date(new Date().setDate(new Date().getDate() + 1)), 
          lessonId: (i % 30) + 1, 
        },
      });
    } catch (e) {
      console.log(`Assignment ${i} already exists, skipping...`);
    }
  }

  // RESULT - Only create if they don't exist
  for (let i = 1; i <= 10; i++) {
    try {
      await prisma.result.create({
        data: {
          score: 90, 
          studentId: `student${i}`, 
          ...(i <= 5 ? { examId: i } : { assignmentId: i - 5 }), 
        },
      });
    } catch (e) {
      console.log(`Result ${i} already exists, skipping...`);
    }
  }

  // ATTENDANCE - Only create if they don't exist
  for (let i = 1; i <= 10; i++) {
    try {
      await prisma.attendance.create({
        data: {
          date: new Date(), 
          present: true, 
          studentId: `student${i}`, 
          lessonId: (i % 30) + 1, 
        },
      });
    } catch (e) {
      console.log(`Attendance ${i} already exists, skipping...`);
    }
  }

  // EVENT - Only create if they don't exist
  for (let i = 1; i <= 5; i++) {
    try {
      await prisma.event.create({
        data: {
          title: `Event ${i}`, 
          description: `Description for Event ${i}`, 
          startTime: new Date(new Date().setHours(new Date().getHours() + 1)), 
          endTime: new Date(new Date().setHours(new Date().getHours() + 2)), 
          classId: (i % 5) + 1, 
        },
      });
    } catch (e) {
      console.log(`Event ${i} already exists, skipping...`);
    }
  }

  // ANNOUNCEMENT - Only create if they don't exist
  for (let i = 1; i <= 5; i++) {
    try {
      await prisma.announcement.create({
        data: {
          title: `Announcement ${i}`, 
          description: `Description for Announcement ${i}`, 
          date: new Date(), 
          classId: (i % 5) + 1, 
        },
      });
    } catch (e) {
      console.log(`Announcement ${i} already exists, skipping...`);
    }
  }

  console.log("Seeding completed successfully.");
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });