import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";

// PATCH /api/submissions/grade  JSON: { id: number, marks: number, feedback?: string }
export async function PATCH(req: NextRequest) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId || role !== "teacher") {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const id = Number(body?.id);
    const marks = typeof body?.marks === 'number' ? body.marks : Number(body?.marks);
    const feedback = (body?.feedback ?? null) as string | null;

    if (!id || Number.isNaN(id)) return NextResponse.json({ error: "Invalid id" }, { status: 400 });
    if (marks == null || Number.isNaN(marks)) return NextResponse.json({ error: "Invalid marks" }, { status: 400 });

    // Ensure the submission belongs to this teacher
    const sub = await (prisma as any).submission.findUnique({ where: { id }, select: { teacherId: true, status: true, studentId: true, assignmentId: true, examId: true } });
    if (!sub || sub.teacherId !== userId) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    // Allow editing graded submissions too (teacher explicitly updates)

    // Determine maxMarks for the assessment
    let maxMarks = 100;
    if (sub.examId) {
      const exam = await (prisma as any).exam.findUnique({ where: { id: sub.examId as number }, select: { maxMarks: true } });
      if (exam?.maxMarks) maxMarks = exam.maxMarks;
    } else if (sub.assignmentId) {
      const a = await (prisma as any).assignment.findUnique({ where: { id: sub.assignmentId as number }, select: { maxMarks: true } });
      if (a?.maxMarks) maxMarks = a.maxMarks;
    }
    if (marks > maxMarks) {
      return NextResponse.json({ error: `Marks (${marks}) cannot exceed max (${maxMarks})` }, { status: 400 });
    }

    const updated = await (prisma as any).submission.update({
      where: { id },
      data: {
        marks,
        feedback,
        status: 'GRADED',
        gradedAt: new Date(),
      },
    });

    // Sync to Result: create or update a result row for this student & assessment
    try {
      if (sub?.studentId && (sub.assignmentId || sub.examId)) {
        const where: any = { studentId: sub.studentId };
        if (sub.examId) where.examId = sub.examId as number;
        if (sub.assignmentId) where.assignmentId = sub.assignmentId as number;
        const existing = await prisma.result.findFirst({ where });
        if (existing) {
          await prisma.result.update({
            where: { id: existing.id },
            data: {
              score: Math.round(marks),
              examId: sub.examId ?? null,
              assignmentId: sub.assignmentId ?? null,
              studentId: sub.studentId,
            },
          });
        } else {
          await prisma.result.create({
            data: {
              score: Math.round(marks),
              examId: sub.examId ?? null,
              assignmentId: sub.assignmentId ?? null,
              studentId: sub.studentId,
            },
          });
        }
      }
    } catch (e) {
      console.warn('Result sync failed', e);
    }

    return NextResponse.json({ success: true, submission: updated });
  } catch (err) {
    console.error('Grade submission error', err);
    return NextResponse.json({ error: 'Failed to grade submission' }, { status: 500 });
  }
}
