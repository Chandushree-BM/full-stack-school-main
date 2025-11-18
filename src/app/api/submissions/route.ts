import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { savePdfToLocal } from "@/lib/files";

// POST /api/submissions
// FormData: kind ("assignment"|"exam"), id (assignmentId|examId), file (pdf)
export async function POST(req: NextRequest) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== "student") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const form = await req.formData();
    const kind = (form.get("kind") as string) || ""; // assignment|exam
    const idRaw = form.get("id");
    const file = form.get("file") as unknown as File | null;

    if (!file || !(file as any).arrayBuffer) {
      return NextResponse.json({ error: "PDF file is required" }, { status: 400 });
    }
    if (!kind || (kind !== "assignment" && kind !== "exam")) {
      return NextResponse.json({ error: "Invalid kind" }, { status: 400 });
    }
    const targetId = typeof idRaw === "string" ? parseInt(idRaw) : Number(idRaw);
    if (!targetId || Number.isNaN(targetId)) {
      return NextResponse.json({ error: "Invalid target id" }, { status: 400 });
    }

    // Resolve student by Clerk ID first, fallback to id === clerk id
    let student = await prisma.student.findFirst({ where: { clerkId: userId } });
    if (!student) {
      student = await prisma.student.findUnique({ where: { id: userId } });
    }
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Load assignment/exam and teacherId via lesson
    let teacherId: string | null = null;
    if (kind === "assignment") {
      const a = await prisma.assignment.findUnique({ where: { id: targetId }, include: { lesson: { select: { teacherId: true } } } });
      if (!a) return NextResponse.json({ error: "Assignment not found" }, { status: 404 });
      teacherId = a.lesson.teacherId;
    } else {
      const e = await prisma.exam.findUnique({ where: { id: targetId }, include: { lesson: { select: { teacherId: true } } } });
      if (!e) return NextResponse.json({ error: "Exam not found" }, { status: 404 });
      teacherId = e.lesson.teacherId;
    }

    const saved = await savePdfToLocal(file, "uploads");

    const submission = await (prisma as any).submission.create({
      data: {
        studentId: student.id,
        teacherId: teacherId!,
        assignmentId: kind === "assignment" ? targetId : null,
        examId: kind === "exam" ? targetId : null,
        pdfUrl: saved.url,
        fileName: saved.fileName,
        fileSize: saved.fileSize || undefined,
        mimeType: saved.mimeType || undefined,
        status: "PENDING",
      },
      include: {
        assignment: { select: { id: true, title: true } },
        exam: { select: { id: true, title: true } },
      },
    });

    return NextResponse.json({ submission }, { status: 201 });
  } catch (err: any) {
    console.error("Upload submission error", err);
    return NextResponse.json({ error: "Failed to upload submission" }, { status: 500 });
  }
}

// GET /api/submissions?status=&teacherId=&studentId=&classId=&subjectId=&kind=&start=&end=&page=&pageSize=
export async function GET(req: NextRequest) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get("status") as any;
    const teacherIdQ = searchParams.get("teacherId") || undefined;
    const studentIdQ = searchParams.get("studentId") || undefined;
    const classIdQ = searchParams.get("classId");
    const subjectIdQ = searchParams.get("subjectId");
    const kind = searchParams.get("kind"); // assignment|exam
    const assignmentIdQ = searchParams.get("assignmentId");
    const examIdQ = searchParams.get("examId");
    const start = searchParams.get("start");
    const end = searchParams.get("end");
    const page = parseInt(searchParams.get("page") || "1");
    const pageSize = parseInt(searchParams.get("pageSize") || "10");

    const where: any = {};
    if (status) where.status = status;
    if (kind === "assignment") where.assignmentId = { not: null };
    if (kind === "exam") where.examId = { not: null };
    if (assignmentIdQ) where.assignmentId = parseInt(assignmentIdQ);
    if (examIdQ) where.examId = parseInt(examIdQ);
    if (start || end) {
      where.createdAt = {};
      if (start) where.createdAt.gte = new Date(start);
      if (end) where.createdAt.lte = new Date(end);
    }

    // Role scoping
    if (role === "teacher") {
      where.teacherId = userId;
    } else if (role === "student") {
      // resolve student id by clerkId
      let student = await prisma.student.findFirst({ where: { clerkId: userId }, select: { id: true } });
      if (!student) student = await prisma.student.findUnique({ where: { id: userId }, select: { id: true } });
      where.studentId = student?.id || "__none__";
    } else {
      if (teacherIdQ) where.teacherId = teacherIdQ;
      if (studentIdQ) where.studentId = studentIdQ;
    }

    // class/subject filters via assignment/exam -> lesson
    const include = {
      student: { select: { id: true, name: true, surname: true, classId: true } },
      teacher: { select: { id: true, name: true, surname: true } },
      assignment: { select: { id: true, title: true, maxMarks: true, lesson: { select: { classId: true, subjectId: true } } } },
      exam: { select: { id: true, title: true, maxMarks: true, lesson: { select: { classId: true, subjectId: true } } } },
    } as const;

    const [items, total] = await prisma.$transaction([
      (prisma as any).submission.findMany({
        where,
        include,
        orderBy: { createdAt: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      (prisma as any).submission.count({ where }),
    ]);

    // post-filter by class/subject if provided (since they are via relations)
    const filtered = (items as any[]).filter((s: any) => {
      const classId = s.assignment?.lesson.classId || s.exam?.lesson.classId;
      const subjectId = s.assignment?.lesson.subjectId || s.exam?.lesson.subjectId;
      if (classIdQ && String(classId) !== String(classIdQ)) return false;
      if (subjectIdQ && String(subjectId) !== String(subjectIdQ)) return false;
      return true;
    });

    return NextResponse.json({ items: filtered, total }, { status: 200 });
  } catch (err) {
    console.error("List submissions error", err);
    return NextResponse.json({ error: "Failed to list submissions" }, { status: 500 });
  }
}
