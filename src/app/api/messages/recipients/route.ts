import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import { NextResponse } from "next/server";

export async function GET() {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;

    console.log("[Recipients API] User ID:", userId);
    console.log("[Recipients API] Role:", role);

    if (!userId || !role) {
      console.error("[Recipients API] Unauthorized - No userId or role");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let recipients: any[] = [];

    switch (role) {
      case "admin":
        // Admin can message everyone
        const teachers = await prisma.teacher.findMany({
          select: { id: true, name: true, surname: true },
        });
        const students = await prisma.student.findMany({
          select: { id: true, name: true, surname: true },
        });
        const parents = await prisma.parent.findMany({
          select: { id: true, name: true, surname: true },
        });

        recipients = [
          ...teachers.map((t) => ({
            id: t.id,
            name: `${t.name} ${t.surname}`,
            role: "teacher",
          })),
          ...students.map((s) => ({
            id: s.id,
            name: `${s.name} ${s.surname}`,
            role: "student",
          })),
          ...parents.map((p) => ({
            id: p.id,
            name: `${p.name} ${p.surname}`,
            role: "parent",
          })),
        ];
        break;

      case "teacher":
        // Teachers can message students in their classes and their parents
        const teacherClasses = await prisma.class.findMany({
          where: {
            OR: [
              { supervisorId: userId },
              { lessons: { some: { teacherId: userId } } },
            ],
          },
          include: {
            students: {
              include: {
                parent: true,
              },
            },
          },
        });

        const studentSet = new Set();
        const parentSet = new Set();

        teacherClasses.forEach((cls) => {
          cls.students.forEach((student) => {
            if (!studentSet.has(student.id)) {
              studentSet.add(student.id);
              recipients.push({
                id: student.id,
                name: `${student.name} ${student.surname}`,
                role: "student",
              });
            }

            if (student.parent && !parentSet.has(student.parent.id)) {
              parentSet.add(student.parent.id);
              recipients.push({
                id: student.parent.id,
                name: `${student.parent.name} ${student.parent.surname} (Parent of ${student.name})`,
                role: "parent",
              });
            }
          });
        });

        // Teachers can also message admins
        const admins = await prisma.admin.findMany({
          select: { id: true, username: true },
        });
        recipients.push(
          ...admins.map((a) => ({
            id: a.id,
            name: `${a.username} (Admin)`,
            role: "admin",
          }))
        );
        break;

      case "student":
        // Students can message their teachers and admins
        const student = await prisma.student.findUnique({
          where: { id: userId },
          include: {
            class: {
              include: {
                lessons: {
                  include: {
                    teacher: true,
                  },
                },
                supervisor: true,
              },
            },
          },
        });

        if (student) {
          const teacherSet = new Set();

          // Add class supervisor
          if (student.class.supervisor) {
            teacherSet.add(student.class.supervisor.id);
            recipients.push({
              id: student.class.supervisor.id,
              name: `${student.class.supervisor.name} ${student.class.supervisor.surname} (Class Teacher)`,
              role: "teacher",
            });
          }

          // Add subject teachers
          student.class.lessons.forEach((lesson) => {
            if (!teacherSet.has(lesson.teacher.id)) {
              teacherSet.add(lesson.teacher.id);
              recipients.push({
                id: lesson.teacher.id,
                name: `${lesson.teacher.name} ${lesson.teacher.surname}`,
                role: "teacher",
              });
            }
          });

          // Add admins
          const studAdmins = await prisma.admin.findMany({
            select: { id: true, username: true },
          });
          recipients.push(
            ...studAdmins.map((a) => ({
              id: a.id,
              name: `${a.username} (Admin)`,
              role: "admin",
            }))
          );
        }
        break;

      case "parent":
        // Parents can message their children's teachers and admins
        const parentData = await prisma.parent.findUnique({
          where: { id: userId },
          include: {
            students: {
              include: {
                class: {
                  include: {
                    lessons: {
                      include: {
                        teacher: true,
                      },
                    },
                    supervisor: true,
                  },
                },
              },
            },
          },
        });

        if (parentData) {
          const teacherSet = new Set();

          parentData.students.forEach((child) => {
            // Add class supervisor
            if (child.class.supervisor && !teacherSet.has(child.class.supervisor.id)) {
              teacherSet.add(child.class.supervisor.id);
              recipients.push({
                id: child.class.supervisor.id,
                name: `${child.class.supervisor.name} ${child.class.supervisor.surname} (${child.name}'s Class Teacher)`,
                role: "teacher",
              });
            }

            // Add subject teachers
            child.class.lessons.forEach((lesson) => {
              if (!teacherSet.has(lesson.teacher.id)) {
                teacherSet.add(lesson.teacher.id);
                recipients.push({
                  id: lesson.teacher.id,
                  name: `${lesson.teacher.name} ${lesson.teacher.surname}`,
                  role: "teacher",
                });
              }
            });
          });

          // Add admins
          const parentAdmins = await prisma.admin.findMany({
            select: { id: true, username: true },
          });
          recipients.push(
            ...parentAdmins.map((a) => ({
              id: a.id,
              name: `${a.username} (Admin)`,
              role: "admin",
            }))
          );
        }
        break;
    }

    console.log(`[Recipients API] Found ${recipients.length} recipients for ${role}`);
    console.log("[Recipients API] Recipients:", recipients.map(r => ({ id: r.id, name: r.name, role: r.role })));

    return NextResponse.json({ recipients });
  } catch (error) {
    console.error("Error fetching recipients:", error);
    return NextResponse.json(
      { error: "Failed to fetch recipients" },
      { status: 500 }
    );
  }
}
