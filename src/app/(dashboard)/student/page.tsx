import Announcements from "@/components/Announcements";
import BigCalendarContainer from "@/components/BigCalendarContainer";
import EventCalendarContainer from "@/components/EventCalendarContainer";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

const StudentPage = async ({
  searchParams,
}: {
  searchParams: { [keys: string]: string | undefined };
}) => {
  const { userId } = auth();
  const selectedDate = searchParams.date;
  
  // Parse selected date for filtering
  const now = new Date();
  const filterDate = selectedDate ? new Date(selectedDate) : now;
  // If a date is selected, use that day's window; otherwise use UPCOMING (>= now)
  const dayStart = new Date(filterDate.getFullYear(), filterDate.getMonth(), filterDate.getDate(), 0, 0, 0, 0);
  const dayEnd = new Date(filterDate.getFullYear(), filterDate.getMonth(), filterDate.getDate(), 23, 59, 59, 999);
  const rangeStart = selectedDate ? dayStart : now;
  const rangeEnd = selectedDate ? dayEnd : undefined;
  
  // Resolve the logged-in Student by Clerk ID; fallback to matching student.id === Clerk userId
  let studentRecord = userId
    ? await prisma.student.findFirst({ where: { clerkId: userId }, select: { id: true, classId: true } })
    : null;
  if (!studentRecord && userId) {
    const direct = await prisma.student.findUnique({ where: { id: userId }, select: { id: true, classId: true } });
    if (direct) studentRecord = direct;
  }

  // Fallback: fetch any class if student not found (e.g., admin preview)
  const classItem = !studentRecord
    ? (
        userId
          ? await prisma.class.findMany({ where: { students: { some: { id: userId } } } })
          : await prisma.class.findMany({ take: 1 })
      )
    : await prisma.class.findMany({ where: { id: studentRecord.classId ?? -1 } });

  const classId = studentRecord?.classId ?? classItem[0]?.id;
  const studentId = studentRecord?.id;

  // Build exam filter
  const examWhere = {
    where: {
      ...(classId ? { lesson: { classId } } : {}),
      ...(selectedDate
        ? { startTime: { gte: rangeStart, lte: rangeEnd! } }
        : { startTime: { gte: rangeStart } }),
    },
  } as const;

  // Fetch upcoming exams for student's class (filtered by date if provided)
  const upcomingExams = await prisma.exam.findMany({
    ...examWhere,
    include: {
      lesson: {
        select: {
          subject: { select: { name: true } },
          class: { select: { name: true } },
          teacher: { select: { name: true, surname: true } },
        },
      },
    },
    orderBy: {
      startTime: 'asc',
    },
    take: 5,
  });

  const examsCount = await prisma.exam.count(examWhere as any);

  // Build assignment filter
  const assignmentWhere = {
    where: {
      ...(classId ? { lesson: { classId } } : {}),
      ...(selectedDate
        ? { dueDate: { gte: rangeStart, lte: rangeEnd! } }
        : { dueDate: { gte: rangeStart } }),
    },
  } as const;

  // Fetch upcoming assignments for student's class (filtered by date if provided)
  const upcomingAssignments = await prisma.assignment.findMany({
    ...assignmentWhere,
    include: {
      lesson: {
        select: {
          subject: { select: { name: true } },
          class: { select: { name: true } },
          teacher: { select: { name: true, surname: true } },
        },
      },
    },
    orderBy: {
      dueDate: 'asc',
    },
    take: 5,
  });

  const assignmentsCount = await prisma.assignment.count(assignmentWhere as any);

  // Fetch student's recent results
  const recentResults = await prisma.result.findMany({
    where: {
      ...(studentId ? { studentId } : {}),
    },
    include: {
      exam: {
        select: {
          title: true,
          lesson: {
            select: {
              subject: { select: { name: true } },
            },
          },
        },
      },
      assignment: {
        select: {
          title: true,
          lesson: {
            select: {
              subject: { select: { name: true } },
            },
          },
        },
      },
    },
    orderBy: {
      id: 'desc',
    },
    take: 5,
  });

  return (
    <div className="p-4 flex gap-4 flex-col">
      {/* TOP - QUICK INFO CARDS */}
      <div className="flex gap-4 justify-between flex-wrap">
        {/* Upcoming Exams Card */}
        <div className="bg-white p-4 rounded-md flex-1 min-w-[200px]">
          <div className="flex justify-between items-center">
            <span className="text-[10px] bg-lamaSky text-white px-2 py-1 rounded-full">
              Upcoming Exams
            </span>
          </div>
          <h1 className="text-2xl font-semibold my-4">{examsCount}</h1>
          <Link href="/list/exams?filter=upcoming" className="text-xs text-gray-500">
            View all exams
          </Link>
        </div>

        {/* Upcoming Assignments Card */}
        <div className="bg-white p-4 rounded-md flex-1 min-w-[200px]">
          <div className="flex justify-between items-center">
            <span className="text-[10px] bg-lamaYellow text-white px-2 py-1 rounded-full">
              Assignments Due
            </span>
          </div>
          <h1 className="text-2xl font-semibold my-4">{assignmentsCount}</h1>
          <Link href="/list/assignments?filter=upcoming" className="text-xs text-gray-500">
            View all assignments
          </Link>
        </div>

        {/* Recent Results Card */}
        <div className="bg-white p-4 rounded-md flex-1 min-w-[200px]">
          <div className="flex justify-between items-center">
            <span className="text-[10px] bg-lamaPurple text-white px-2 py-1 rounded-full">
              Recent Results
            </span>
          </div>
          <h1 className="text-2xl font-semibold my-4">{recentResults.length}</h1>
          <Link href="/list/results" className="text-xs text-gray-500">
            View all results
          </Link>
        </div>
      </div>

      {/* MIDDLE - SCHEDULE AND CALENDAR */}
      <div className="flex gap-4 flex-col xl:flex-row">
        {/* LEFT - CLASS SCHEDULE */}
        <div className="w-full xl:w-2/3">
          <div className="h-full bg-white p-4 rounded-md">
            <h1 className="text-xl font-semibold">My Schedule ({classItem[0]?.name ?? "-"})</h1>
            {classId ? (
              <BigCalendarContainer type="classId" id={classId} dateParam={searchParams.date} />
            ) : (
              <div className="text-sm text-gray-500">No class linked to this account.</div>
            )}
          </div>
        </div>

        {/* RIGHT - EVENTS AND ANNOUNCEMENTS */}
        <div className="w-full xl:w-1/3 flex flex-col gap-8">
          <EventCalendarContainer searchParams={searchParams} />
          <Announcements dateParam={searchParams.date} />
        </div>
      </div>

      {/* BOTTOM - EXAMS AND ASSIGNMENTS */}
      <div className="flex gap-4 flex-col lg:flex-row">
        {/* Upcoming Exams List */}
        <div className="w-full lg:w-1/2 bg-white p-4 rounded-md">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg font-semibold">Upcoming Exams</h1>
            <Link href="/list/exams?filter=upcoming" className="text-xs text-gray-400">
              View All
            </Link>
          </div>
          <div className="flex flex-col gap-4">
            {upcomingExams.length > 0 ? (
              upcomingExams.map((exam) => (
                <div
                  key={exam.id}
                  className="border-b border-gray-200 pb-4 last:border-b-0"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <h3 className="font-semibold text-sm">{exam.title}</h3>
                      <p className="text-xs text-gray-500">
                        {exam.lesson.subject.name} - {exam.lesson.class.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        Teacher: {exam.lesson.teacher.name} {exam.lesson.teacher.surname}
                      </p>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-xs font-medium text-blue-600">
                        {new Intl.DateTimeFormat("en-US", {
                          month: "short",
                          day: "numeric",
                        }).format(exam.startTime)}
                      </span>
                      <span className="text-xs text-gray-400">
                        {new Intl.DateTimeFormat("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                        }).format(exam.startTime)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">No upcoming exams</p>
            )}
          </div>
        </div>

        {/* Upcoming Assignments List */}
        <div className="w-full lg:w-1/2 bg-white p-4 rounded-md">
          <div className="flex items-center justify-between mb-4">
            <h1 className="text-lg font-semibold">Assignments Due</h1>
            <Link href="/list/assignments?filter=upcoming" className="text-xs text-gray-400">
              View All
            </Link>
          </div>
          <div className="flex flex-col gap-4">
            {upcomingAssignments.length > 0 ? (
              upcomingAssignments.map((assignment) => (
                <div
                  key={assignment.id}
                  className="border-b border-gray-200 pb-4 last:border-b-0"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <h3 className="font-semibold text-sm">{assignment.title}</h3>
                      <p className="text-xs text-gray-500">
                        {assignment.lesson.subject.name} - {assignment.lesson.class.name}
                      </p>
                      <p className="text-xs text-gray-400">
                        Teacher: {assignment.lesson.teacher.name} {assignment.lesson.teacher.surname}
                      </p>
                    </div>
                    <div className="flex flex-col items-end">
                      <span className="text-xs font-medium text-orange-600">
                        Due: {new Intl.DateTimeFormat("en-US", {
                          month: "short",
                          day: "numeric",
                        }).format(assignment.dueDate)}
                      </span>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <p className="text-sm text-gray-500">No upcoming assignments</p>
            )}
          </div>
        </div>
      </div>

      {/* RESULTS SECTION */}
      <div className="bg-white p-4 rounded-md">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-lg font-semibold">Recent Results</h1>
          <Link href="/list/results" className="text-xs text-gray-400">
            View All
          </Link>
        </div>
        <div className="flex flex-col gap-4">
          {recentResults.length > 0 ? (
            recentResults.map((result) => {
              const assessment = result.exam || result.assignment;
              const subject = assessment?.lesson?.subject?.name || "Unknown";
              
              return (
                <div
                  key={result.id}
                  className="border-b border-gray-200 pb-4 last:border-b-0"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex flex-col">
                      <h3 className="font-semibold text-sm">{assessment?.title}</h3>
                      <p className="text-xs text-gray-500">{subject}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`text-lg font-bold ${
                        result.score >= 90 ? "text-green-600" :
                        result.score >= 75 ? "text-blue-600" :
                        result.score >= 60 ? "text-orange-600" :
                        "text-red-600"
                      }`}>
                        {result.score}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          ) : (
            <p className="text-sm text-gray-500">No results yet</p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentPage;
