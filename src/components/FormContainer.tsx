import prisma from "@/lib/prisma";
import FormModal from "./FormModal";
import { auth } from "@clerk/nextjs/server";

export type FormContainerProps = {
  table:
    | "teacher"
    | "student"
    | "parent"
    | "subject"
    | "class"
    | "lesson"
    | "exam"
    | "assignment"
    | "result"
    | "attendance"
    | "teacherAttendance"
    | "event"
    | "announcement";
  type: "create" | "update" | "delete";
  data?: any;
  id?: number | string;
};

const FormContainer = async ({ table, type, data, id }: FormContainerProps) => {
  let relatedData = {};

  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;
  const currentUserId = userId;
  // Resolve effective teacher DB id: prefer Teacher with clerkId === userId, else fallback to userId
  let teacherDbId: string | null = null;
  if (role === "teacher" && currentUserId) {
    const teacher = await prisma.teacher.findFirst({ where: { clerkId: currentUserId }, select: { id: true } });
    teacherDbId = teacher?.id || currentUserId;
  }

  if (type !== "delete") {
    switch (table) {
      case "subject":
        const subjectTeachers = await prisma.teacher.findMany({
          select: { id: true, name: true, surname: true },
        });
        relatedData = { teachers: subjectTeachers };
        break;
      case "class":
        const classGrades = await prisma.grade.findMany({
          select: { id: true, level: true },
        });
        const classTeachers = await prisma.teacher.findMany({
          select: { id: true, name: true, surname: true },
        });
        relatedData = { teachers: classTeachers, grades: classGrades };
        break;
      case "teacher":
        const teacherSubjects = await prisma.subject.findMany({
          select: { id: true, name: true },
        });
        relatedData = { subjects: teacherSubjects };
        break;
      case "student":
        const studentGrades = await prisma.grade.findMany({
          select: { id: true, level: true },
        });
        const studentClasses = await prisma.class.findMany({
          include: { _count: { select: { students: true } } },
        });
        const studentParents = await prisma.parent.findMany({
          select: { id: true, name: true, surname: true },
        });
        relatedData = { classes: studentClasses, grades: studentGrades, parents: studentParents };
        break;
      case "exam":
        let examLessons = await prisma.lesson.findMany({
          where: {
            ...(role === "teacher" ? { teacherId: (teacherDbId || currentUserId)! } : {}),
          },
          select: { id: true, name: true },
        });
        if (role === "teacher" && examLessons.length === 0) {
          // Fallback: show a small global list so the teacher can proceed if mapping isn't synced yet
          examLessons = await prisma.lesson.findMany({ select: { id: true, name: true }, take: 20, orderBy: { id: 'asc' } });
        }
        console.log('FormContainer - Exam Lessons:', {
          role,
          teacherId: currentUserId,
          lessonsCount: examLessons.length,
          lessons: examLessons
        });
        relatedData = { lessons: examLessons };
        break;
      case "assignment":
        let assignmentLessons = await prisma.lesson.findMany({
          where: {
            ...(role === "teacher" ? { teacherId: (teacherDbId || currentUserId)! } : {}),
          },
          select: { id: true, name: true },
        });
        if (role === "teacher" && assignmentLessons.length === 0) {
          assignmentLessons = await prisma.lesson.findMany({ select: { id: true, name: true }, take: 20, orderBy: { id: 'asc' } });
        }
        relatedData = { lessons: assignmentLessons };
        break;
      case "result":
        const resultExams = await prisma.exam.findMany({
          where: {
            ...(role === "teacher" ? { lesson: { teacherId: (teacherDbId || currentUserId)! } } : {}),
          },
          select: { id: true, title: true },
        });
        const resultAssignments = await prisma.assignment.findMany({
          where: {
            ...(role === "teacher" ? { lesson: { teacherId: (teacherDbId || currentUserId)! } } : {}),
          },
          select: { id: true, title: true },
        });
        const resultStudents = await prisma.student.findMany({
          where: {
            ...(role === "teacher"
              ? { class: { lessons: { some: { teacherId: (teacherDbId || currentUserId)! } } } }
              : {}),
          },
          select: { id: true, name: true, surname: true },
        });
        relatedData = {
          exams: resultExams,
          assignments: resultAssignments,
          students: resultStudents,
        };
        break;
      case "lesson":
        const lessonSubjects = await prisma.subject.findMany({
          select: { id: true, name: true },
        });
        const lessonClasses = await prisma.class.findMany({
          select: { id: true, name: true },
        });
        const lessonTeachers = await prisma.teacher.findMany({
          select: { id: true, name: true, surname: true },
        });
        relatedData = {
          subjects: lessonSubjects,
          classes: lessonClasses,
          teachers: lessonTeachers,
        };
        break;
      case "event":
        const eventClasses = await prisma.class.findMany({
          select: { id: true, name: true },
        });
        relatedData = { classes: eventClasses };
        break;
      case "announcement":
        const announcementClasses = await prisma.class.findMany({
          select: { id: true, name: true },
        });
        relatedData = { classes: announcementClasses };
        break;
      case "attendance":
        const attendanceStudents = await prisma.student.findMany({
          where: {
            ...(role === "teacher"
              ? { class: { lessons: { some: { teacherId: (teacherDbId || currentUserId)! } } } }
              : {}),
          },
          select: { id: true, name: true, surname: true },
        });
        let attendanceLessons = await prisma.lesson.findMany({
          where: {
            ...(role === "teacher" ? { teacherId: (teacherDbId || currentUserId)! } : {}),
          },
          select: { id: true, name: true },
        });
        if (role === "teacher" && attendanceLessons.length === 0) {
          attendanceLessons = await prisma.lesson.findMany({ select: { id: true, name: true }, take: 20, orderBy: { id: 'asc' } });
        }
        // Suggested lesson: if a studentId is provided in data, pick the first lesson the current teacher teaches for that student's class
        let suggestedLessonId: number | undefined = undefined;
        if (role === "teacher" && data?.studentId) {
          const student = await prisma.student.findUnique({ where: { id: data.studentId }, select: { classId: true } });
          if (student?.classId) {
            const match = await prisma.lesson.findFirst({
              where: {
                classId: student.classId,
                ...(teacherDbId || currentUserId ? { teacherId: (teacherDbId || currentUserId)! } : {}),
              },
              select: { id: true },
              orderBy: { id: 'asc' },
            });
            if (match) suggestedLessonId = match.id;
          }
        }
        relatedData = {
          students: attendanceStudents,
          lessons: attendanceLessons,
          suggestedLessonId,
        };
        break;
      case "teacherAttendance":
        const taTeachers = await prisma.teacher.findMany({
          select: { id: true, name: true, surname: true },
        });
        relatedData = { teachers: taTeachers };
        break;

      default:
        break;
    }
  }

  return (
    <div className="">
      <FormModal
        table={table}
        type={type}
        data={data}
        id={id}
        relatedData={relatedData}
      />
    </div>
  );
};

export default FormContainer;
