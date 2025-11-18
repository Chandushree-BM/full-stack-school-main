import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function checkLessons() {
  try {
    console.log('=== CHECKING DATABASE FOR LESSONS ===\n');

    // Check total lessons
    const totalLessons = await prisma.lesson.count();
    console.log(`Total lessons in database: ${totalLessons}\n`);

    // Check all lessons with details
    const allLessons = await prisma.lesson.findMany({
      include: {
        teacher: { select: { id: true, name: true, surname: true } },
        subject: { select: { id: true, name: true } },
        class: { select: { id: true, name: true } },
      },
    });

    console.log('All lessons:');
    allLessons.forEach((lesson) => {
      console.log(`- ${lesson.name}`);
      console.log(`  ID: ${lesson.id}`);
      console.log(`  Teacher: ${lesson.teacher.name} ${lesson.teacher.surname} (ID: ${lesson.teacherId})`);
      console.log(`  Subject: ${lesson.subject.name}`);
      console.log(`  Class: ${lesson.class.name}`);
      console.log(`  Day: ${lesson.day}`);
      console.log(`  Time: ${lesson.startTime.toLocaleTimeString()} - ${lesson.endTime.toLocaleTimeString()}\n`);
    });

    // Check all teachers
    const totalTeachers = await prisma.teacher.count();
    console.log(`\nTotal teachers in database: ${totalTeachers}\n`);

    const allTeachers = await prisma.teacher.findMany({
      select: {
        id: true,
        name: true,
        surname: true,
        _count: { select: { lessons: true } },
      },
    });

    console.log('All teachers:');
    allTeachers.forEach((teacher) => {
      console.log(`- ${teacher.name} ${teacher.surname}`);
      console.log(`  ID: ${teacher.id}`);
      console.log(`  Lessons count: ${teacher._count.lessons}\n`);
    });

    // Check all subjects
    const totalSubjects = await prisma.subject.count();
    console.log(`\nTotal subjects in database: ${totalSubjects}\n`);

    const allSubjects = await prisma.subject.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { lessons: true } },
      },
    });

    console.log('All subjects:');
    allSubjects.forEach((subject) => {
      console.log(`- ${subject.name}`);
      console.log(`  ID: ${subject.id}`);
      console.log(`  Lessons count: ${subject._count.lessons}\n`);
    });

    // Check all classes
    const totalClasses = await prisma.class.count();
    console.log(`\nTotal classes in database: ${totalClasses}\n`);

    const allClasses = await prisma.class.findMany({
      select: {
        id: true,
        name: true,
        _count: { select: { lessons: true } },
      },
    });

    console.log('All classes:');
    allClasses.forEach((classItem) => {
      console.log(`- ${classItem.name}`);
      console.log(`  ID: ${classItem.id}`);
      console.log(`  Lessons count: ${classItem._count.lessons}\n`);
    });

  } catch (error) {
    console.error('Error checking database:', error);
  } finally {
    await prisma.$disconnect();
  }
}

checkLessons();
