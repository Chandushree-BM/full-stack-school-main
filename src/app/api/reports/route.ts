import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import { toCSV } from "@/lib/csv";

async function buildAttendanceReport(q: {
  classId?: number;
  subjectId?: number;
  start?: Date;
  end?: Date;
  teacherId?: string;
  studentId?: string;
}) {
  const where: any = {};
  if (q.start || q.end) {
    where.date = {};
    if (q.start) where.date.gte = q.start;
    if (q.end) where.date.lte = q.end;
  }
  if (q.classId) where.lesson = { ...(where.lesson || {}), classId: q.classId };
  if (q.subjectId) where.lesson = { ...(where.lesson || {}), subjectId: q.subjectId };
  if (q.teacherId) where.lesson = { ...(where.lesson || {}), teacherId: q.teacherId };
  if (q.studentId) where.studentId = q.studentId;

  const rows = await prisma.attendance.findMany({
    where,
    include: {
      student: { select: { id: true, name: true, surname: true, classId: true } },
      lesson: { select: { id: true, classId: true, subjectId: true } },
    },
  });

  // Determine if request is for a single day window (<= 1 day span)
  const isDaily = !!(q.start && q.end && q.end.getTime() - q.start.getTime() <= 36 * 60 * 60 * 1000);

  const perStudent = new Map<string, { studentId: string; name: string; present: number; total: number }>();
  for (const r of rows) {
    const key = r.studentId;
    const entry = perStudent.get(key) || {
      studentId: r.studentId,
      name: `${r.student.name} ${r.student.surname}`,
      present: 0,
      total: 0,
    };
    entry.total += 1;
    if (r.present) entry.present += 1;
    perStudent.set(key, entry);
  }

  // If daily and classId provided, include students with no record as Not recorded
  if (isDaily && q.classId) {
    const students = await prisma.student.findMany({
      where: { classId: q.classId },
      select: { id: true, name: true, surname: true },
    });
    for (const s of students) {
      if (!perStudent.has(s.id)) {
        perStudent.set(s.id, {
          studentId: s.id,
          name: `${s.name} ${s.surname}`,
          present: 0,
          total: 0,
        });
      }
    }
  }

  const perStudentArray = Array.from(perStudent.values()).map((s) => ({
    studentId: s.studentId,
    name: s.name,
    attendancePercent: s.total ? Math.round((s.present / s.total) * 100) : 0,
    present: s.present,
    total: s.total,
    status: isDaily ? (s.total === 0 ? "Not recorded" : s.present > 0 ? "Present" : "Absent") : undefined,
  }));

  const summary = {
    overallAttendancePercent:
      perStudentArray.length
        ? Math.round(
            (perStudentArray.reduce((acc, s) => acc + s.attendancePercent, 0) /
              perStudentArray.length)
          )
        : 0,
    totalSessions: rows.length,
    studentsCount: perStudentArray.length,
  };

  return { perStudent: perStudentArray, summary };
}

async function buildStudentsReport(q: {
  classId?: number;
  teacherId?: string;
}) {
  const where: any = {};
  if (q.classId) where.classId = q.classId;
  if (q.teacherId) {
    where.class = {
      ...(where.class || {}),
      lessons: { some: { teacherId: q.teacherId } },
    };
  }
  const rows = await prisma.student.findMany({
    where,
    select: {
      id: true,
      name: true,
      surname: true,
      username: true,
      phone: true,
      address: true,
      class: { select: { id: true, name: true } },
    },
    orderBy: { name: 'asc' },
  });
  const perStudent = rows.map((s) => ({
    studentId: s.id,
    name: `${s.name} ${s.surname}`.trim(),
    username: s.username,
    phone: s.phone,
    address: s.address,
    class: s.class?.name || '-'
  }));
  const summary = { studentsCount: perStudent.length };
  return { perStudent, summary };
}

async function buildSubmissionBasedReport(kind: "assignment" | "exam", q: {
  classId?: number;
  subjectId?: number;
  start?: Date;
  end?: Date;
  teacherId?: string;
  studentId?: string;
}) {
  const where: any = {};
  if (q.start || q.end) {
    where.createdAt = {};
    if (q.start) where.createdAt.gte = q.start;
    if (q.end) where.createdAt.lte = q.end;
  }
  if (kind === "assignment") where.assignmentId = { not: null };
  if (kind === "exam") where.examId = { not: null };
  if (q.teacherId) where.teacherId = q.teacherId;
  if (q.studentId) where.studentId = q.studentId;

  const include = {
    student: { select: { id: true, name: true, surname: true, classId: true } },
    assignment: kind === "assignment" ? { select: { id: true, title: true, lesson: { select: { classId: true, subjectId: true } } } } : undefined,
    exam: kind === "exam" ? { select: { id: true, title: true, lesson: { select: { classId: true, subjectId: true } } } } : undefined,
  } as any;

  const all = await (prisma as any).submission.findMany({ where, include });

  const filtered = (all as any[]).filter((s: any) => {
    const classId = s.assignment?.lesson.classId || s.exam?.lesson.classId;
    const subjectId = s.assignment?.lesson.subjectId || s.exam?.lesson.subjectId;
    if (q.classId && Number(classId) !== q.classId) return false;
    if (q.subjectId && Number(subjectId) !== q.subjectId) return false;
    return true;
  });

  // Per-student aggregates
  const perStudentMap = new Map<string, { studentId: string; name: string; submissions: number; graded: number; avgScore: number; sumScore: number }>();
  let totalExpected = 0; // optional, hard to compute without list of all items; we'll compute completion% based on graded vs submissions
  for (const s of filtered) {
    const key = s.studentId as string;
    const entry = perStudentMap.get(key) || {
      studentId: key,
      name: `${s.student.name} ${s.student.surname}`,
      submissions: 0,
      graded: 0,
      avgScore: 0,
      sumScore: 0,
    };
    entry.submissions += 1;
    if (s.status === 'GRADED' && typeof s.marks === 'number') {
      entry.graded += 1;
      entry.sumScore += s.marks;
    }
    perStudentMap.set(key, entry);
  }
  const perStudent = Array.from(perStudentMap.values()).map((e) => ({
    studentId: e.studentId,
    name: e.name,
    submissions: e.submissions,
    graded: e.graded,
    completionPercent: e.submissions ? Math.round((e.graded / e.submissions) * 100) : 0,
    avgScore: e.graded ? Math.round(e.sumScore / e.graded) : 0,
  }));

  const summary = {
    totalSubmissions: filtered.length,
    gradedSubmissions: filtered.filter((s: any) => s.status === 'GRADED').length,
    completionPercent:
      filtered.length
        ? Math.round(
            (filtered.filter((s: any) => s.status === 'GRADED').length / filtered.length) * 100
          )
        : 0,
    avgScore:
      (() => {
        const graded = filtered.filter((s: any) => s.status === 'GRADED' && typeof s.marks === 'number');
        if (!graded.length) return 0;
        const sum = graded.reduce((acc: number, s: any) => acc + (s.marks as number), 0);
        return Math.round(sum / graded.length);
      })(),
  };

  // If classId provided, compute expected items count in period and notSubmitted per student
  let expectedCount: number | undefined;
  if (q.classId) {
    if (kind === "assignment") {
      expectedCount = await prisma.assignment.count({
        where: {
          lesson: { classId: q.classId, ...(q.teacherId ? { teacherId: q.teacherId } : {}) },
          ...(q.start || q.end ? { createdAt: { gte: q.start, lte: q.end } } : {}),
        },
      });
    } else {
      expectedCount = await prisma.exam.count({
        where: {
          lesson: { classId: q.classId, ...(q.teacherId ? { teacherId: q.teacherId } : {}) },
          ...(q.start || q.end ? { createdAt: { gte: q.start, lte: q.end } } : {}),
        },
      });
    }
  }

  const perStudentWithExpected = perStudent.map((s) => ({
    ...s,
    expected: expectedCount,
    notSubmitted: typeof expectedCount === 'number' ? Math.max(expectedCount - s.submissions, 0) : undefined,
  }));

  return { perStudent: perStudentWithExpected, summary };
}

export async function GET(req: NextRequest) {
  try {
    const { userId, sessionClaims } = auth();
    const role = (sessionClaims?.metadata as { role?: string })?.role;
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const type = (searchParams.get('type') || '').toLowerCase(); // attendance|assignments|exams|students
    const classId = searchParams.get('classId') ? parseInt(searchParams.get('classId')!) : undefined;
    const subjectId = searchParams.get('subjectId') ? parseInt(searchParams.get('subjectId')!) : undefined;
    const studentId = searchParams.get('studentId') || undefined;
    let start = searchParams.get('start') ? new Date(searchParams.get('start')!) : undefined;
    let end = searchParams.get('end') ? new Date(searchParams.get('end')!) : undefined;
    const date = searchParams.get('date'); // single day e.g., 2025-11-11
    const month = searchParams.get('month'); // YYYY-MM
    if (date && (!start || !end)) {
      const s = new Date(`${date}T00:00:00`);
      const e = new Date(s.getTime() + 24 * 60 * 60 * 1000 - 1);
      start = start || s;
      end = end || e;
    }
    if (month && (!start || !end)) {
      const [y, m] = month.split('-').map((x) => parseInt(x));
      if (!Number.isNaN(y) && !Number.isNaN(m)) {
        const first = new Date(y, m - 1, 1);
        const nextMonth = new Date(y, m, 1);
        const last = new Date(nextMonth.getTime() - 1);
        start = start || first;
        end = end || last;
      }
    }
    const format = (searchParams.get('format') || 'json').toLowerCase(); // json|csv|pdf

    let data: { perStudent: any[]; summary: any };
    // Scope to teacher by default if role is teacher
    const teacherId = (role === 'teacher') ? userId : undefined;
    if (type === 'attendance') {
      data = await buildAttendanceReport({ classId, subjectId, start, end, teacherId, studentId });
    } else if (type === 'assignments') {
      data = await buildSubmissionBasedReport('assignment', { classId, subjectId, start, end, teacherId, studentId });
    } else if (type === 'exams') {
      data = await buildSubmissionBasedReport('exam', { classId, subjectId, start, end, teacherId, studentId });
    } else if (type === 'students') {
      data = await buildStudentsReport({ classId, teacherId });
    } else {
      return NextResponse.json({ error: 'Invalid type' }, { status: 400 });
    }

    const periodLabel = (() => {
      if (start && end) {
        const fmt = (d: Date) => new Date(d).toISOString().slice(0,10);
        const s = fmt(start);
        const e = fmt(end);
        return s === e ? s : `${s} to ${e}`;
      }
      return 'All time';
    })();

    if (format === 'json') {
      return NextResponse.json({ period: periodLabel, ...data });
    }

    if (format === 'csv') {
      const rows = data.perStudent.map((r) => ({ period: periodLabel, ...r })) as any[];
      const csv = toCSV(rows);
      return new NextResponse(csv, {
        status: 200,
        headers: {
          'Content-Type': 'text/csv',
          'Content-Disposition': `attachment; filename="${type}-report.csv"`,
        },
      });
    }
    return NextResponse.json({ error: 'Unsupported format' }, { status: 400 });
  } catch (err) {
    console.error('Reports error', err);
    return NextResponse.json({ error: 'Failed to generate report' }, { status: 500 });
  }
}
