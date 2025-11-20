"use server";

import { revalidatePath } from "next/cache";
import {
  ClassSchema,
  ExamSchema,
  StudentSchema,
  SubjectSchema,
  TeacherSchema,
  AnnouncementSchema,
  EventSchema,
  LessonSchema,
  AttendanceSchema,
} from "./formValidationSchemas";
import prisma from "./prisma";
import { auth } from "@clerk/nextjs/server";
import { clerkClient } from "@clerk/nextjs/server";

type CurrentState = { success: boolean; error: boolean };

// TEACHER ATTENDANCE ACTIONS (ADMIN ONLY)
export const createTeacherAttendance = async (
  currentState: CurrentState,
  data: any
) => {
  try {
    const { sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (role !== "admin") return { success: false, error: true };

    // data arrives as object from useFormState on client
    const teacherId = (data?.teacherId ?? "") as string;
    const dateVal = data?.date as string | Date;
    const presentRaw = data?.present as any;
    const present =
      presentRaw === true || presentRaw === "true" || presentRaw === "on" || presentRaw === 1 || presentRaw === "1";

    const base = typeof dateVal === "string" ? new Date(dateVal) : new Date(dateVal);

    // enforce unique per-day per-teacher via upsert window (midnight..next midnight)
    const startOfDay = new Date(base.getFullYear(), base.getMonth(), base.getDate(), 0, 0, 0, 0);
    const endOfDay = new Date(startOfDay);
    endOfDay.setDate(endOfDay.getDate() + 1);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    if (startOfDay > todayStart) {
      return { success: false, error: true } as any;
    }

    const existing = await (prisma as any).teacherAttendance.findFirst({
      where: { teacherId, date: { gte: startOfDay, lt: endOfDay } },
      select: { id: true },
    });

    if (existing) {
      await (prisma as any).teacherAttendance.update({ where: { id: existing.id }, data: { present, date: startOfDay } });
    } else {
      await (prisma as any).teacherAttendance.create({ data: { teacherId, date: startOfDay, present } });
    }

    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateTeacherAttendance = async (
  currentState: CurrentState,
  data: any
) => {
  try {
    const { sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (role !== "admin") return { success: false, error: true };

    const id = parseInt((data?.id ?? 0) as any);
    const dateVal = data?.date as string | Date;
    const presentRaw = data?.present as any;
    const present =
      presentRaw === true || presentRaw === "true" || presentRaw === "on" || presentRaw === 1 || presentRaw === "1";

    const date = typeof dateVal === "string" ? new Date(dateVal) : new Date(dateVal);

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const dateStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0);
    if (dateStart > todayStart) {
      return { success: false, error: true } as any;
    }

    await (prisma as any).teacherAttendance.update({ where: { id }, data: { date, present } });
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteTeacherAttendance = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (role !== "admin") return { success: false, error: true };

    const id = parseInt(data.get("id") as string);
    await (prisma as any).teacherAttendance.delete({ where: { id } });
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const createSubject = async (
  currentState: CurrentState,
  data: SubjectSchema
) => {
  try {
    await prisma.subject.create({
      data: {
        name: data.name,
        teachers: {
          connect: data.teachers.map((teacherId) => ({ id: teacherId })),
        },
      },
    });

    // revalidatePath("/list/subjects");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true, message: 'Failed to create lesson.' } as any;
  }
};

// BULK RECURRING LESSONS (ADMIN)
export const createRecurringLessons = async (
  currentState: any,
  form: FormData
) => {
  try {
    const classId = parseInt(form.get("classId") as string);
    const teacherId = form.get("teacherId") as string;
    const subjectId = parseInt(form.get("subjectId") as string);
    const startDateStr = form.get("startDate") as string; // yyyy-mm-dd
    const endDateStr = form.get("endDate") as string; // yyyy-mm-dd
    const startTimeStr = form.get("startTime") as string; // HH:MM
    const endTimeStr = form.get("endTime") as string; // HH:MM
    const weekdays = (form.getAll("weekdays") as string[]); // e.g., ["MONDAY","WEDNESDAY"]

    if (!classId || !teacherId || !subjectId || !startDateStr || !endDateStr || !startTimeStr || !endTimeStr || !weekdays.length) {
      return { success: false, error: true, message: "Missing required fields." } as any;
    }

    const startDate = new Date(startDateStr + "T00:00:00.000Z");
    const endDate = new Date(endDateStr + "T00:00:00.000Z");
    if (endDate < startDate) {
      return { success: false, error: true, message: "End date must be after start date." } as any;
    }

    // Map weekday names to JS getUTCDay indices (0=Sun..6=Sat)
    const dayMap: Record<string, number> = {
      SUNDAY: 0, MONDAY: 1, TUESDAY: 2, WEDNESDAY: 3, THURSDAY: 4, FRIDAY: 5, SATURDAY: 6,
    };

    const created: number[] = [];
    const conflicts: string[] = [];

    // Helper: build Date from base date with time HH:MM (LOCAL time)
    const withTime = (d: Date, hhmm: string) => {
      const [h, m] = hhmm.split(":").map((x) => parseInt(x));
      // Use local time so 10:00 stays 10:00 in calendar for local users
      const dt = new Date(d.getFullYear(), d.getMonth(), d.getDate(), h, m, 0);
      return dt;
    };

    // Iterate each week day between range
    for (let d = new Date(startDate); d <= endDate; d = new Date(d.getTime() + 24 * 60 * 60 * 1000)) {
      const weekdayName = Object.keys(dayMap).find((k) => dayMap[k] === d.getUTCDay());
      if (!weekdayName) continue;
      if (!weekdays.includes(weekdayName)) continue;

      const startDT = withTime(d, startTimeStr);
      const endDT = withTime(d, endTimeStr);
      if (!(endDT > startDT)) {
        conflicts.push(`${weekdayName}: End time must be after start time.`);
        continue;
      }

      // Conflict checks: teacher and class
      const teacherOverlap = await prisma.lesson.findFirst({
        where: {
          day: weekdayName as any,
          teacherId,
          startTime: { lt: endDT },
          endTime: { gt: startDT },
        },
        select: { id: true, startTime: true, endTime: true },
      });
      if (teacherOverlap) {
        conflicts.push(`${weekdayName}: Teacher conflict ${new Date(teacherOverlap.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}-${new Date(teacherOverlap.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
        continue;
      }

      const classOverlap = await prisma.lesson.findFirst({
        where: {
          day: weekdayName as any,
          classId,
          startTime: { lt: endDT },
          endTime: { gt: startDT },
        },
        select: { id: true, startTime: true, endTime: true },
      });
      if (classOverlap) {
        conflicts.push(`${weekdayName}: Class conflict ${new Date(classOverlap.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}-${new Date(classOverlap.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`);
        continue;
      }

      const createdLesson = await prisma.lesson.create({
        data: {
          name: `${weekdayName} Lesson`,
          day: weekdayName as any,
          startTime: startDT,
          endTime: endDT,
          subjectId,
          classId,
          teacherId,
        },
        select: { id: true },
      });
      created.push(createdLesson.id);
    }

    return { success: true, error: false, createdCount: created.length, conflicts } as any;
  } catch (err) {
    console.log(err);
    return { success: false, error: true, message: "Failed to create recurring lessons." } as any;
  }
};

export const updateSubject = async (
  currentState: CurrentState,
  data: SubjectSchema
) => {
  try {
    await prisma.subject.update({
      where: {
        id: data.id,
      },
      data: {
        name: data.name,
        teachers: {
          set: data.teachers.map((teacherId) => ({ id: teacherId })),
        },
      },
    });

    // revalidatePath("/list/subjects");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteSubject = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;
  try {
    await prisma.subject.delete({
      where: {
        id: parseInt(id),
      },
    });

    // revalidatePath("/list/subjects");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const createClass = async (
  currentState: CurrentState,
  data: ClassSchema
) => {
  try {
    await prisma.class.create({
      data,
    });

    // revalidatePath("/list/class");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateClass = async (
  currentState: CurrentState,
  data: ClassSchema
) => {
  try {
    await prisma.class.update({
      where: {
        id: data.id,
      },
      data,
    });

    // revalidatePath("/list/class");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteClass = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;
  try {
    await prisma.class.delete({
      where: {
        id: parseInt(id),
      },
    });

    // revalidatePath("/list/class");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const createTeacher = async (
  currentState: CurrentState,
  data: TeacherSchema
) => {
  try {
    // Use provided password if strong, otherwise generate a strong one
    const provided = data.password || "";
    const strongRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{12,}/;
    const generated = (await import("crypto")).randomBytes(16).toString("base64url") + "Aa1!";
    const passwordToUse = strongRegex.test(provided) ? provided : generated;
    
    // Create user in Clerk with required fields
    const user = await clerkClient.users.createUser({
      username: data.username,
      password: passwordToUse,
      firstName: data.name,
      lastName: data.surname,
      ...(data.email && { emailAddress: [data.email] }),
      publicMetadata: { role: "teacher" },
      skipPasswordChecks: true,
      skipPasswordRequirement: true,
    });

    // Hash the password before storing in database
    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(passwordToUse, 10);

    await prisma.teacher.create({
      data: {
        id: user.id,
        username: data.username,
        password: hashedPassword,
        name: data.name,
        surname: data.surname,
        email: data.email || null,
        phone: data.phone || null,
        address: data.address,
        img: data.img || null,
        bloodType: data.bloodType,
        sex: data.sex,
        birthday: data.birthday,
        subjects: (await (async () => {
          const ids = (data.subjects || []).map((s: string) => parseInt(s));
          if (!ids.length) return undefined as any;
          const existing = await prisma.subject.findMany({ where: { id: { in: ids } }, select: { id: true } });
          const connect = existing.map((s) => ({ id: s.id }));
          return connect.length ? { connect } : undefined;
        })()),
      },
    });

    // revalidatePath("/list/teachers");
    return { success: true, error: false };
  } catch (err: any) {
    console.error("❌ Error creating teacher:", err);
    console.error("Error details:", err?.errors || err?.message);
    return { success: false, error: true };
  }
};

export const updateTeacher = async (
  currentState: CurrentState,
  data: TeacherSchema
) => {
  if (!data.id) {
    return { success: false, error: true };
  }
  try {
    const user = await clerkClient.users.updateUser(data.id, {
      username: data.username,
      ...(data.password !== "" && { password: data.password }),
      firstName: data.name,
      lastName: data.surname,
    });

    // Prepare DB update data
    const updateData: any = {
      username: data.username,
      name: data.name,
      surname: data.surname,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address,
      img: data.img || null,
      bloodType: data.bloodType,
      sex: data.sex,
      birthday: data.birthday,
      subjects: {
        set: data.subjects?.map((subjectId: string) => ({
          id: parseInt(subjectId),
        })),
      },
    };

    // Hash password if provided
    if (data.password !== "") {
      const bcryptModule = await import("bcryptjs");
      updateData.password = await bcryptModule.default.hash(data.password!, 10);
    }

    await prisma.teacher.update({
      where: {
        id: data.id,
      },
      data: updateData,
    });
    // revalidatePath("/list/teachers");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteTeacher = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;
  try {
    await clerkClient.users.deleteUser(id);

    await prisma.teacher.delete({
      where: {
        id: id,
      },
    });

    // revalidatePath("/list/teachers");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const createStudent = async (
  currentState: CurrentState,
  data: StudentSchema
) => {
  console.log("Creating student with data:", data);
  try {
    const classItem = await prisma.class.findUnique({
      where: { id: data.classId },
      include: { _count: { select: { students: true } } },
    });

    if (classItem && classItem.capacity === classItem._count.students) {
      console.log("Class is at capacity");
      return { success: false, error: true };
    }

    // Validate that the parentId exists
    const parentExists = await prisma.parent.findUnique({
      where: { id: data.parentId },
    });

    if (!parentExists) {
      console.log("Parent with ID", data.parentId, "does not exist");
      return { success: false, error: true };
    }

    // Use the provided password or a default if none provided
    const passwordToUse = data.password || "changeme123";
    
    let userId: string;
    
    try {
      // Try to create user in Clerk with required fields
      const user = await clerkClient.users.createUser({
        username: data.username,
        password: passwordToUse,
        firstName: data.name,
        lastName: data.surname,
        ...(data.email && { emailAddress: [data.email] }),
        publicMetadata: { role: "student" },
        skipPasswordChecks: true,
        skipPasswordRequirement: true,
      });
      userId = user.id;
      console.log("Created user in Clerk with ID:", userId);
    } catch (clerkError: any) {
      console.error("❌ Error creating user in Clerk:", clerkError);
      console.error("Clerk error details:", clerkError?.errors || clerkError?.message);
      
      // If Clerk creation fails, generate a fallback ID
      userId = `student_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      console.log("Using fallback ID:", userId);
    }

    // Hash the password before storing
    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(passwordToUse, 10);

    await prisma.student.create({
      data: {
        id: userId,
        username: data.username,
        password: hashedPassword,
        name: data.name,
        surname: data.surname,
        email: data.email || null,
        phone: data.phone || null,
        address: data.address,
        img: data.img || null,
        bloodType: data.bloodType,
        sex: data.sex,
        birthday: data.birthday,
        gradeId: data.gradeId,
        classId: data.classId,
        parentId: data.parentId,
      },
    });

    console.log("Student created successfully with ID:", userId);
    // revalidatePath("/list/students");
    return { success: true, error: false };
  } catch (err: any) {
    console.error("❌ Error creating student:", err);
    console.error("Error details:", err?.errors || err?.message);
    return { success: false, error: true };
  }
};

export const updateStudent = async (
  currentState: CurrentState,
  data: StudentSchema
) => {
  if (!data.id) {
    return { success: false, error: true };
  }
  try {
    // Validate that the parentId exists if it's being updated
    if (data.parentId) {
      const parentExists = await prisma.parent.findUnique({
        where: { id: data.parentId },
      });

      if (!parentExists) {
        console.log("Parent with ID", data.parentId, "does not exist");
        return { success: false, error: true };
      }
    }

    // Update Clerk user
    if (data.password !== "") {
      await clerkClient.users.updateUser(data.id, {
        username: data.username,
        password: data.password,
        firstName: data.name,
        lastName: data.surname,
      });
    } else {
      await clerkClient.users.updateUser(data.id, {
        username: data.username,
        firstName: data.name,
        lastName: data.surname,
      });
    }

    // Update database record with hashed password
    const updateData: any = {
      username: data.username,
      name: data.name,
      surname: data.surname,
      email: data.email || null,
      phone: data.phone || null,
      address: data.address,
      img: data.img || null,
      bloodType: data.bloodType,
      sex: data.sex,
      birthday: data.birthday,
      gradeId: data.gradeId,
      classId: data.classId,
      parentId: data.parentId,
    };

    // Hash and update password if provided
    if (data.password !== "") {
      const bcryptModule = await import("bcryptjs");
      updateData.password = await bcryptModule.default.hash(data.password!, 10);
    }

    await prisma.student.update({
      where: {
        id: data.id,
      },
      data: updateData,
    });
    // revalidatePath("/list/students");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteStudent = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;
  try {
    await clerkClient.users.deleteUser(id);

    await prisma.student.delete({
      where: {
        id: id,
      },
    });

    // revalidatePath("/list/students");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const createExam = async (
  currentState: CurrentState,
  data: ExamSchema
) => {
  // const { userId, sessionClaims } = auth();
  // const role = (sessionClaims?.metadata as { role?: string })?.role;

  try {
    // if (role === "teacher") {
    //   const teacherLesson = await prisma.lesson.findFirst({
    //     where: {
    //       teacherId: userId!,
    //       id: data.lessonId,
    //     },
    //   });

    //   if (!teacherLesson) {
    //     return { success: false, error: true };
    //   }
    // }

    await prisma.exam.create({
      data: {
        title: data.title,
        startTime: data.startTime,
        endTime: data.endTime,
        lessonId: data.lessonId,
        ...(typeof (data as any).maxMarks === 'number' ? { maxMarks: (data as any).maxMarks } : {}),
      },
    });

    // revalidatePath("/list/subjects");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateExam = async (
  currentState: CurrentState,
  data: ExamSchema
) => {
  // const { userId, sessionClaims } = auth();
  // const role = (sessionClaims?.metadata as { role?: string })?.role;

  try {
    // if (role === "teacher") {
    //   const teacherLesson = await prisma.lesson.findFirst({
    //     where: {
    //       teacherId: userId!,
    //       id: data.lessonId,
    //     },
    //   });

    //   if (!teacherLesson) {
    //     return { success: false, error: true };
    //   }
    // }

    await prisma.exam.update({
      where: {
        id: data.id,
      },
      data: {
        title: data.title,
        startTime: data.startTime,
        endTime: data.endTime,
        lessonId: data.lessonId,
        ...(typeof (data as any).maxMarks === 'number' ? { maxMarks: (data as any).maxMarks } : {}),
      },
    });

    // revalidatePath("/list/subjects");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteExam = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;

  // const { userId, sessionClaims } = auth();
  // const role = (sessionClaims?.metadata as { role?: string })?.role;

  try {
    await prisma.exam.delete({
      where: {
        id: parseInt(id),
        // ...(role === "teacher" ? { lesson: { teacherId: userId! } } : {}),
      },
    });

    // revalidatePath("/list/subjects");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

// PARENT ACTIONS

export const createParent = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const username = data.get("username") as string;
    // Use provided password if strong, otherwise generate a strong one
    const strongRegex = /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^\w\s]).{12,}/;
    const provided = (data.get("password") as string) || "";
    const generated = (await import("crypto")).randomBytes(16).toString("base64url") + "Aa1!";
    const password = strongRegex.test(provided) ? provided : generated;
    const name = data.get("name") as string;
    const surname = data.get("surname") as string;
    const email = (data.get("email") as string) || null;
    const phone = data.get("phone") as string;
    const address = data.get("address") as string;

    // Create user in Clerk with required fields
    const user = await clerkClient.users.createUser({
      username,
      password,
      firstName: name,
      lastName: surname,
      ...(email && { emailAddress: [email] }),
      publicMetadata: { role: "parent" },
      skipPasswordChecks: true,
      skipPasswordRequirement: true,
    });

    // Hash the password before storing in database
    const bcrypt = await import("bcryptjs");
    const hashedPassword = await bcrypt.hash(password, 10);

    await prisma.parent.create({
      data: {
        id: user.id,
        username,
        password: hashedPassword,
        name,
        surname,
        email,
        phone,
        address,
      },
    });

    // revalidatePath("/list/parents");
    return { success: true, error: false };
  } catch (err: any) {
    console.error("❌ Error creating parent:", err);
    console.error("Error details:", err?.errors || err?.message);
    return { success: false, error: true };
  }
};

export const updateParent = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;
  try {
    const username = data.get("username") as string;
    const password = data.get("password") as string;
    const name = data.get("name") as string;
    const surname = data.get("surname") as string;
    const email = (data.get("email") as string) || null;
    const phone = data.get("phone") as string;
    const address = data.get("address") as string;

    await clerkClient.users.updateUser(id, {
      username,
      ...(password !== "" && { password }),
      firstName: name,
      lastName: surname,
    });

    const updateData: any = {
      username,
      name,
      surname,
      email,
      phone,
      address,
    };
    if (password !== "") {
      const bcryptModule = await import("bcryptjs");
      updateData.password = await bcryptModule.default.hash(password, 10);
    }

    await prisma.parent.update({
      where: { id },
      data: updateData,
    });

    // revalidatePath("/list/parents");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteParent = async (
  currentState: CurrentState,
  data: FormData
) => {
  const id = data.get("id") as string;
  try {
    await clerkClient.users.deleteUser(id);
    await prisma.parent.delete({ where: { id } });

    // revalidatePath("/list/parents");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

// LESSON ACTIONS

export const createLesson = async (
  currentState: CurrentState,
  data: LessonSchema
) => {
  try {
    // Validate lesson times are within allowed working hours (09:00 - 18:00)
    const startDt = new Date(data.startTime as any);
    const endDt = new Date(data.endTime as any);
    if (isNaN(startDt.getTime()) || isNaN(endDt.getTime())) {
      return { success: false, error: true, message: "Invalid start or end time" } as any;
    }
    if (startDt >= endDt) {
      return { success: false, error: true, message: "Start time must be before end time" } as any;
    }
    if (startDt.getHours() < 8 || endDt.getHours() > 16 || (endDt.getHours() === 16 && endDt.getMinutes() > 0)) {
      return { success: false, error: true, message: "Lessons must be scheduled between 08:00 and 16:00" } as any;
    }
    // Prevent overlapping lessons for the same teacher on the same day
    const teacherOverlap = await prisma.lesson.findFirst({
      where: {
        day: data.day,
        teacherId: data.teacherId,
        startTime: { lt: data.endTime },
        endTime: { gt: data.startTime },
      },
      select: { id: true, startTime: true, endTime: true },
    });

    if (teacherOverlap) {
      return {
        success: false,
        error: true,
        message: `Teacher already has a lesson from ${new Date(teacherOverlap.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} to ${new Date(teacherOverlap.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${data.day.toString().toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}.`,
      } as any;
    }

    // Prevent overlapping lessons for the same class on the same day
    const classOverlap = await prisma.lesson.findFirst({
      where: {
        day: data.day,
        classId: data.classId,
        startTime: { lt: data.endTime },
        endTime: { gt: data.startTime },
      },
      select: { id: true, startTime: true, endTime: true },
    });

    if (classOverlap) {
      return {
        success: false,
        error: true,
        message: `Class already has a lesson from ${new Date(classOverlap.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} to ${new Date(classOverlap.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${data.day.toString().toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}.`,
      } as any;
    }

    await prisma.lesson.create({
      data: {
        name: data.name,
        day: data.day,
        startTime: data.startTime,
        endTime: data.endTime,
        subjectId: data.subjectId,
        classId: data.classId,
        teacherId: data.teacherId,
      },
    });

    // revalidatePath("/list/lessons");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateLesson = async (
  currentState: CurrentState,
  data: LessonSchema
) => {
  try {
    // Validate lesson times are within allowed working hours (09:00 - 18:00)
    const startDt = new Date(data.startTime as any);
    const endDt = new Date(data.endTime as any);
    if (isNaN(startDt.getTime()) || isNaN(endDt.getTime())) {
      return { success: false, error: true, message: "Invalid start or end time" } as any;
    }
    if (startDt >= endDt) {
      return { success: false, error: true, message: "Start time must be before end time" } as any;
    }
    if (startDt.getHours() < 8 || endDt.getHours() > 16 || (endDt.getHours() === 16 && endDt.getMinutes() > 0)) {
      return { success: false, error: true, message: "Lessons must be scheduled between 08:00 and 16:00" } as any;
    }
    // Prevent overlapping lessons for the same teacher on the same day (excluding current lesson)
    const teacherOverlap = await prisma.lesson.findFirst({
      where: {
        id: { not: data.id! },
        day: data.day,
        teacherId: data.teacherId,
        startTime: { lt: data.endTime },
        endTime: { gt: data.startTime },
      },
      select: { id: true, startTime: true, endTime: true },
    });

    if (teacherOverlap) {
      return {
        success: false,
        error: true,
        message: `Teacher already has a lesson from ${new Date(teacherOverlap.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} to ${new Date(teacherOverlap.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${data.day.toString().toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}.`,
      } as any;
    }

    // Prevent overlapping lessons for the same class on the same day (excluding current lesson)
    const classOverlap = await prisma.lesson.findFirst({
      where: {
        id: { not: data.id! },
        day: data.day,
        classId: data.classId,
        startTime: { lt: data.endTime },
        endTime: { gt: data.startTime },
      },
      select: { id: true, startTime: true, endTime: true },
    });

    if (classOverlap) {
      return {
        success: false,
        error: true,
        message: `Class already has a lesson from ${new Date(classOverlap.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} to ${new Date(classOverlap.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} on ${data.day.toString().toLowerCase().replace(/\b\w/g, c => c.toUpperCase())}.`,
      } as any;
    }

    await prisma.lesson.update({
      where: { id: data.id },
      data: {
        name: data.name,
        day: data.day,
        startTime: data.startTime,
        endTime: data.endTime,
        subjectId: data.subjectId,
        classId: data.classId,
        teacherId: data.teacherId,
      },
    });

    // revalidatePath("/list/lessons");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteLesson = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    await prisma.lesson.delete({
      where: { id: parseInt(data.get("id") as string) },
    });

    // revalidatePath("/list/lessons");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

// ASSIGNMENT ACTIONS

export const createAssignment = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== "teacher") {
      return { success: false, error: true } as any;
    }

    const lessonId = parseInt(data.get("lessonId") as string);
    const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { teacherId: true } });
    if (!lesson || lesson.teacherId !== userId) {
      return { success: false, error: true } as any;
    }

    await prisma.assignment.create({
      data: {
        title: data.get("title") as string,
        startDate: new Date(data.get("startDate") as string),
        dueDate: new Date(data.get("dueDate") as string),
        lessonId,
        ...(data.get("maxMarks") ? { maxMarks: parseInt(data.get("maxMarks") as string) } : {}),
      },
    });

    // revalidatePath("/list/assignments");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateAssignment = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== "teacher") {
      return { success: false, error: true } as any;
    }

    const lessonId = parseInt(data.get("lessonId") as string);
    const lesson = await prisma.lesson.findUnique({ where: { id: lessonId }, select: { teacherId: true } });
    if (!lesson || lesson.teacherId !== userId) {
      return { success: false, error: true } as any;
    }

    await prisma.assignment.update({
      where: { id: parseInt(data.get("id") as string) },
      data: {
        title: data.get("title") as string,
        startDate: new Date(data.get("startDate") as string),
        dueDate: new Date(data.get("dueDate") as string),
        lessonId,
        ...(data.get("maxMarks") ? { maxMarks: parseInt(data.get("maxMarks") as string) } : {}),
      },
    });

    // revalidatePath("/list/assignments");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteAssignment = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== "teacher") {
      return { success: false, error: true } as any;
    }

    const id = parseInt(data.get("id") as string);
    const a = await prisma.assignment.findUnique({ where: { id }, include: { lesson: { select: { teacherId: true } } } });
    if (!a || a.lesson.teacherId !== userId) {
      return { success: false, error: true } as any;
    }

    await prisma.assignment.delete({ where: { id } });

    // revalidatePath("/list/assignments");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

// RESULT ACTIONS

export const createResult = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== 'teacher') {
      return { success: false, error: true } as any;
    }
    const score = parseInt(data.get("score") as string);
    const examId = data.get("examId") ? parseInt(data.get("examId") as string) : null;
    const assignmentId = data.get("assignmentId") ? parseInt(data.get("assignmentId") as string) : null;
    const studentId = data.get("studentId") as string;

    if (!examId && !assignmentId) {
      return { success: false, error: true, message: "Select an exam or assignment" } as any;
    }
    if (examId && assignmentId) {
      return { success: false, error: true, message: "Select only one: exam or assignment" } as any;
    }

    // Validate assessment exists and capture class/teacher
    let lessonClassId: number | null = null;
    let lessonTeacherId: string | null = null;
    if (examId) {
      const exam = await prisma.exam.findUnique({ where: { id: examId }, include: { lesson: { select: { classId: true, teacherId: true } } } });
      if (!exam) return { success: false, error: true, message: "Selected exam not found" } as any;
      lessonClassId = exam.lesson.classId;
      lessonTeacherId = exam.lesson.teacherId;
    }
    if (assignmentId) {
      const a = await prisma.assignment.findUnique({ where: { id: assignmentId }, include: { lesson: { select: { classId: true, teacherId: true } } } });
      if (!a) return { success: false, error: true, message: "Selected assignment not found" } as any;
      lessonClassId = a.lesson.classId;
      lessonTeacherId = a.lesson.teacherId;
    }

    // Validate student
    const student = await prisma.student.findUnique({ where: { id: studentId }, select: { classId: true } });
    if (!student) return { success: false, error: true, message: "Student not found" } as any;
    if (lessonClassId != null && student.classId !== lessonClassId) {
      return { success: false, error: true, message: "Student is not in the class of the selected assessment" } as any;
    }
    if (userId && lessonTeacherId && lessonTeacherId !== userId) {
      return { success: false, error: true, message: "You can only record results for your lessons" } as any;
    }

    // Ensure no duplicate result for same student + same assessment
    const existing = await prisma.result.findFirst({
      where: {
        studentId,
        ...(examId ? { examId } : {}),
        ...(assignmentId ? { assignmentId } : {}),
      },
      select: { id: true },
    });
    if (existing) {
      return { success: false, error: true, message: "Result already exists for this student and assessment" } as any;
    }

    await prisma.result.create({
      data: {
        score,
        examId,
        assignmentId,
        studentId,
      },
    });

    // revalidatePath("/list/results");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateResult = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== 'teacher') {
      return { success: false, error: true } as any;
    }
    const id = parseInt(data.get("id") as string);
    const score = parseInt(data.get("score") as string);
    const examId = data.get("examId") ? parseInt(data.get("examId") as string) : null;
    const assignmentId = data.get("assignmentId") ? parseInt(data.get("assignmentId") as string) : null;
    const studentId = data.get("studentId") as string;

    if (!examId && !assignmentId) {
      return { success: false, error: true, message: "Select an exam or assignment" } as any;
    }
    if (examId && assignmentId) {
      return { success: false, error: true, message: "Select only one: exam or assignment" } as any;
    }

    // Validate assessment exists / ownership and class membership
    let lessonClassId: number | null = null;
    let lessonTeacherId: string | null = null;
    if (examId) {
      const exam = await prisma.exam.findUnique({ where: { id: examId }, include: { lesson: { select: { classId: true, teacherId: true } } } });
      if (!exam) return { success: false, error: true, message: "Selected exam not found" } as any;
      lessonClassId = exam.lesson.classId;
      lessonTeacherId = exam.lesson.teacherId;
    }
    if (assignmentId) {
      const a = await prisma.assignment.findUnique({ where: { id: assignmentId }, include: { lesson: { select: { classId: true, teacherId: true } } } });
      if (!a) return { success: false, error: true, message: "Selected assignment not found" } as any;
      lessonClassId = a.lesson.classId;
      lessonTeacherId = a.lesson.teacherId;
    }
    const student = await prisma.student.findUnique({ where: { id: studentId }, select: { classId: true } });
    if (!student) return { success: false, error: true, message: "Student not found" } as any;
    if (lessonClassId != null && student.classId !== lessonClassId) {
      return { success: false, error: true, message: "Student is not in the class of the selected assessment" } as any;
    }
    if (role === 'teacher' && userId && lessonTeacherId && lessonTeacherId !== userId) {
      return { success: false, error: true, message: "You can only record results for your lessons" } as any;
    }

    // Ensure no other result exists for the same student + same assessment
    const existsOther = await prisma.result.findFirst({
      where: {
        id: { not: id },
        studentId,
        ...(examId ? { examId } : {}),
        ...(assignmentId ? { assignmentId } : {}),
      },
      select: { id: true },
    });
    if (existsOther) {
      return { success: false, error: true, message: "Another result already exists for this student and assessment" } as any;
    }

    await prisma.result.update({
      where: { id: parseInt(data.get("id") as string) },
      data: {
        score,
        examId,
        assignmentId,
        studentId,
      },
    });

    // revalidatePath("/list/results");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteResult = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== 'teacher') {
      return { success: false, error: true } as any;
    }

    const id = parseInt(data.get("id") as string);
    const r = await prisma.result.findUnique({
      where: { id },
      include: {
        exam: { include: { lesson: { select: { teacherId: true } } } },
        assignment: { include: { lesson: { select: { teacherId: true } } } },
      },
    });
    const ownerId = r?.exam?.lesson.teacherId || r?.assignment?.lesson.teacherId;
    if (!ownerId || ownerId !== userId) {
      return { success: false, error: true } as any;
    }

    await prisma.result.delete({ where: { id } });

    // revalidatePath("/list/results");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

// EVENT ACTIONS

export const createEvent = async (
  currentState: CurrentState,
  data: EventSchema
) => {
  try {
    await prisma.event.create({
      data: {
        title: data.title,
        description: data.description,
        startTime: data.startTime,
        endTime: data.endTime,
        classId: data.classId || null,
      },
    });

    // revalidatePath("/list/events");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateEvent = async (
  currentState: CurrentState,
  data: EventSchema
) => {
  try {
    await prisma.event.update({
      where: { id: data.id },
      data: {
        title: data.title,
        description: data.description,
        startTime: data.startTime,
        endTime: data.endTime,
        classId: data.classId || null,
      },
    });

    // revalidatePath("/list/events");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteEvent = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    await prisma.event.delete({
      where: { id: parseInt(data.get("id") as string) },
    });

    // revalidatePath("/list/events");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

// ANNOUNCEMENT ACTIONS

export const createAnnouncement = async (
  currentState: CurrentState,
  data: AnnouncementSchema
) => {
  try {
    await prisma.announcement.create({
      data: {
        title: data.title,
        description: data.description,
        date: data.date,
        classId: data.classId || null,
      },
    });

    // revalidatePath("/list/announcements");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const updateAnnouncement = async (
  currentState: CurrentState,
  data: AnnouncementSchema
) => {
  try {
    await prisma.announcement.update({
      where: { id: data.id },
      data: {
        title: data.title,
        description: data.description,
        date: data.date,
        classId: data.classId || null,
      },
    });

    // revalidatePath("/list/announcements");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

export const deleteAnnouncement = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    await prisma.announcement.delete({
      where: { id: parseInt(data.get("id") as string) },
    });

    // revalidatePath("/list/announcements");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};

// ATTENDANCE ACTIONS

export const createAttendance = async (
  currentState: CurrentState,
  data: AttendanceSchema
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (role !== "teacher") {
      return { success: false, error: true, message: "Only teachers can mark attendance." } as any;
    }

    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const dateStart = new Date(data.date.getFullYear(), data.date.getMonth(), data.date.getDate(), 0, 0, 0, 0);
    const dateEnd = new Date(dateStart);
    dateEnd.setDate(dateEnd.getDate() + 1);
    if (dateStart > todayStart) {
      return { success: false, error: true, message: "Cannot mark attendance for a future date." } as any;
    }

    // Ensure lesson belongs to current teacher
    const lesson = await prisma.lesson.findUnique({ where: { id: data.lessonId }, select: { teacherId: true } });
    if (!lesson || lesson.teacherId !== userId) {
      return { success: false, error: true, message: "You can only mark attendance for your lessons." } as any;
    }

    const existing = await prisma.attendance.findFirst({
      where: { studentId: data.studentId, date: { gte: dateStart, lt: dateEnd } },
      select: { id: true },
    });
    if (existing) {
      await prisma.attendance.update({
        where: { id: existing.id },
        data: {
          date: dateStart,
          present: data.present,
          studentId: data.studentId,
          lessonId: data.lessonId,
        },
      });
    } else {
      await prisma.attendance.create({
        data: {
          date: dateStart,
          present: data.present,
          studentId: data.studentId,
          lessonId: data.lessonId,
        },
      });
    }

    // revalidatePath("/list/attendance");
    return { success: true, error: false, message: existing ? "Attendance updated." : "Attendance marked." } as any;
  } catch (err) {
    console.log(err);
    return { success: false, error: true, message: "Failed to mark attendance." } as any;
  }
};

export const updateAttendance = async (
  currentState: CurrentState,
  data: AttendanceSchema
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (role !== "teacher") {
      return { success: false, error: true, message: "Only teachers can update attendance." } as any;
    }
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
    const dateStart = new Date(data.date.getFullYear(), data.date.getMonth(), data.date.getDate(), 0, 0, 0, 0);
    const dateEnd = new Date(dateStart);
    dateEnd.setDate(dateEnd.getDate() + 1);
    if (dateStart > todayStart) {
      return { success: false, error: true, message: "Cannot update to a future date." } as any;
    }

    // Ensure lesson belongs to current teacher
    const lesson = await prisma.lesson.findUnique({ where: { id: data.lessonId }, select: { teacherId: true } });
    if (!lesson || lesson.teacherId !== userId) {
      return { success: false, error: true, message: "You can only update attendance for your lessons." } as any;
    }

    // Ensure uniqueness on the new date for the same student (excluding this record)
    const existsOther = await prisma.attendance.findFirst({
      where: {
        id: { not: data.id! },
        studentId: data.studentId,
        date: { gte: dateStart, lt: dateEnd },
      },
      select: { id: true },
    });
    if (existsOther) {
      return { success: false, error: true, message: "Another attendance record already exists for this student on that date." } as any;
    }

    await prisma.attendance.update({
      where: { id: data.id },
      data: {
        date: dateStart,
        present: data.present,
        studentId: data.studentId,
        lessonId: data.lessonId,
      },
    });

    // revalidatePath("/list/attendance");
    return { success: true, error: false, message: "Attendance updated." } as any;
  } catch (err) {
    console.log(err);
    return { success: false, error: true, message: "Failed to update attendance." } as any;
  }
};

export const deleteAttendance = async (
  currentState: CurrentState,
  data: FormData
) => {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== "teacher") {
      return { success: false, error: true } as any;
    }

    const id = parseInt(data.get("id") as string);
    const att = await prisma.attendance.findUnique({ where: { id }, include: { lesson: { select: { teacherId: true } } } });
    if (!att || att.lesson.teacherId !== userId) {
      return { success: false, error: true } as any;
    }

    await prisma.attendance.delete({ where: { id } });

    // revalidatePath("/list/attendance");
    return { success: true, error: false };
  } catch (err) {
    console.log(err);
    return { success: false, error: true };
  }
};
