import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

// POST /api/attendance/bulk
// Body: form-data or urlencoded with fields: date (YYYY-MM-DD), present ("true"|"false")
export async function POST(req: NextRequest) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== "teacher") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const contentType = req.headers.get("content-type") || "";
    let dateStr = "";
    let present = false;
    if (contentType.includes("application/json")) {
      const body = await req.json();
      dateStr = String(body?.date || "");
      present = String(body?.present) === "true";
    } else {
      const form = await req.formData();
      dateStr = String(form.get("date") || "");
      present = String(form.get("present")) === "true";
    }

    if (!/\d{4}-\d{2}-\d{2}/.test(dateStr)) {
      return NextResponse.json({ error: "Invalid or missing date" }, { status: 400 });
    }

    const dateStart = new Date(`${dateStr}T00:00:00`);
    const dateEnd = new Date(dateStart.getTime() + 24 * 60 * 60 * 1000);

    // Resolve teacher DB id if available
    const teacher = await prisma.teacher.findFirst({ where: { clerkId: userId }, select: { id: true } });
    const effectiveTeacherId = teacher?.id || userId;

    // Get all students in classes taught by this teacher
    const students = await prisma.student.findMany({
      where: { class: { lessons: { some: { teacherId: effectiveTeacherId } } } },
      select: { id: true, classId: true },
    });

    if (!students.length) {
      return NextResponse.json({ message: "No students scoped to this teacher." }, { status: 200 });
    }

    // For each student's class, find a lesson taught by this teacher (first by id)
    const classIds = Array.from(new Set(students.map((s) => s.classId).filter((v): v is number => typeof v === "number")));
    const lessons = await prisma.lesson.findMany({
      where: { classId: { in: classIds }, teacherId: effectiveTeacherId },
      select: { id: true, classId: true },
      orderBy: { id: "asc" },
    });
    const lessonByClass = new Map<number, number>();
    for (const l of lessons) {
      if (!lessonByClass.has(l.classId)) lessonByClass.set(l.classId, l.id);
    }

    // Upsert attendance for all students
    for (const s of students) {
      const lid = s.classId != null ? lessonByClass.get(s.classId) : undefined;
      if (!lid) continue; // skip if no lesson match for class
      const existing = await prisma.attendance.findFirst({
        where: { studentId: s.id, date: { gte: dateStart, lt: dateEnd } },
        select: { id: true },
      });
      if (existing) {
        await prisma.attendance.update({
          where: { id: existing.id },
          data: { date: dateStart, present, lessonId: lid },
        });
      } else {
        await prisma.attendance.create({
          data: { date: dateStart, present, studentId: s.id, lessonId: lid },
        });
      }
    }

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error("Bulk attendance error", e);
    return NextResponse.json({ error: "Failed to mark bulk attendance" }, { status: 500 });
  }
}
