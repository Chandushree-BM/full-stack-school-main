import Announcements from "@/components/Announcements";
import BigCalendarContainer from "@/components/BigCalendarContainer";
import EventCalendarContainer from "@/components/EventCalendarContainer";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

const ParentPage = async ({
  searchParams,
}: {
  searchParams: { [keys: string]: string | undefined };
}) => {
  const { userId } = auth();
  // Resolve the logged-in Parent by Clerk ID; fallback to matching parent.id === Clerk userId
  const parentRecord = userId
    ? await prisma.parent.findFirst({ where: { clerkId: userId }, select: { id: true } })
    : null;
  const fallbackParent = !parentRecord && userId
    ? await prisma.parent.findUnique({ where: { id: userId }, select: { id: true } })
    : null;
  const resolvedParentId = parentRecord?.id || fallbackParent?.id || userId || undefined;
  const selectedDate = searchParams.date;
  
  // Parse selected date for filtering
  const filterDate = selectedDate ? new Date(selectedDate) : new Date();
  const dateStart = new Date(filterDate.getFullYear(), filterDate.getMonth(), filterDate.getDate());
  const dateEnd = new Date(filterDate.getFullYear(), filterDate.getMonth(), filterDate.getDate(), 23, 59, 59);
  
  // Compute current month workdays (Mon–Fri) up to today
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);
  const endForWorkdays = new Date(Math.min(now.getTime(), monthEnd.getTime()));
  let workdays = 0;
  for (let d = new Date(monthStart); d < endForWorkdays; d = new Date(d.getTime() + 24 * 60 * 60 * 1000)) {
    const dow = d.getDay();
    if (dow >= 1 && dow <= 5) workdays++;
  }
  
  // Fetch students with their class, upcoming exams, assignments, and recent results
  const students = resolvedParentId
    ? await prisma.student.findMany({
        where: {
          parentId: resolvedParentId,
        },
        include: {
          class: {
            include: {
              _count: {
                select: { students: true },
              },
            },
          },
          results: {
            take: 3,
            orderBy: {
              id: "desc",
            },
            include: {
              exam: {
                include: {
                  lesson: {
                    select: {
                      subject: { select: { name: true } },
                    },
                  },
                },
              },
              assignment: {
                include: {
                  lesson: {
                    select: {
                      subject: { select: { name: true } },
                    },
                  },
                },
              },
            },
          },
        },
      })
    : [];

  // Build a map of monthly attendance counts per student for quick lookup
  const studentIds = students.map((s) => s.id);
  const monthlyAtt = studentIds.length
    ? await prisma.attendance.findMany({
        where: { studentId: { in: studentIds }, date: { gte: monthStart, lt: monthEnd } },
        select: { studentId: true, present: true },
      })
    : [];
  const attMap = new Map<string, { present: number }>();
  monthlyAtt.forEach((a) => {
    const prev = attMap.get(a.studentId) || { present: 0 };
    if (a.present) prev.present += 1;
    attMap.set(a.studentId, prev);
  });

  // Derive classIds from children to filter exams/assignments
  const classIds = students.map((s) => s.classId).filter(Boolean) as number[];

  // Fetch upcoming exams for all children (filtered by date if provided)
  const upcomingExams = classIds.length
    ? await prisma.exam.findMany({
        where: {
          startTime: selectedDate ? { gte: dateStart, lte: dateEnd } : { gte: new Date() },
          lesson: { classId: { in: classIds } },
        },
        include: {
          lesson: {
            select: {
              subject: { select: { name: true } },
              class: { select: { name: true } },
            },
          },
        },
        orderBy: { startTime: "asc" },
        take: 5,
      })
    : [];

  // Fetch upcoming assignments for all children (filtered by date if provided)
  const upcomingAssignments = classIds.length
    ? await prisma.assignment.findMany({
        where: {
          dueDate: selectedDate ? { gte: dateStart, lte: dateEnd } : { gte: new Date() },
          lesson: { classId: { in: classIds } },
        },
        include: {
          lesson: {
            select: {
              subject: { select: { name: true } },
              class: { select: { name: true } },
            },
          },
        },
        orderBy: { dueDate: "asc" },
        take: 5,
      })
    : [];

  // Removed duplicate Recent Events card; EventCalendarContainer remains the source of events UI

  return (
    <div className="flex-1 p-4 flex gap-4 flex-col">
      {/* HEADER */}
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Parent Dashboard</h1>
      </div>

      {students.length === 0 ? (
        <div className="bg-white p-8 rounded-md text-center">
          <p className="text-gray-500">No children found in the system.</p>
        </div>
      ) : (
        <>
          {/* CHILDREN OVERVIEW */}
          <div className="grid gap-4 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {students.map((student) => (
              <div
                key={student.id}
                className="bg-white p-6 rounded-md shadow-md border border-gray-100"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-16 h-16 rounded-full bg-lamaSky flex items-center justify-center text-2xl font-bold text-white">
                    {student.name.charAt(0)}{student.surname.charAt(0)}
                  </div>
                  <div>
                    <h2 className="text-lg font-semibold">
                      {student.name} {student.surname}
                    </h2>
                    <p className="text-sm text-gray-500">
                      Class: {student.class.name}
                    </p>
                  </div>
                </div>
                <div className="space-y-2 text-sm">
                  {workdays > 0 && (
                    <div className="flex justify-between">
                      <span className="text-gray-600">Attendance (This Month):</span>
                      <span className="font-medium">
                        {(() => {
                          const present = attMap.get(student.id)?.present || 0;
                          const pct = Math.round((present / workdays) * 100);
                          return isFinite(pct) ? `${pct}%` : "-";
                        })()}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-gray-600">Blood Type:</span>
                    <span className="font-medium">{student.bloodType}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Class Size:</span>
                    <span className="font-medium">{student.class._count.students} students</span>
                  </div>
                  {student.results.length > 0 && (
                    <div className="mt-3 pt-3 border-t">
                      <p className="text-xs text-gray-500 mb-2">Recent Results:</p>
                      {student.results.slice(0, 2).map((result) => {
                        const assessment = result.exam || result.assignment;
                        const subjectName = assessment?.lesson.subject.name || "N/A";
                        return (
                          <div key={result.id} className="flex justify-between text-xs">
                            <span className="text-gray-600 truncate">{subjectName}</span>
                            <span className="font-medium">{result.score}%</span>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* MAIN CONTENT AREA */}
          <div className="flex gap-4 flex-col xl:flex-row">
            {/* LEFT SECTION - Schedule & Quick Info */}
            <div className="w-full xl:w-2/3 flex flex-col gap-4">
              {/* CLASS SCHEDULES */}
              {students.map((student) => (
                <div className="bg-white p-4 rounded-md" key={student.id}>
                  <h2 className="text-xl font-semibold mb-4">
                    Class Schedule - {student.name} {student.surname}
                  </h2>
                  <BigCalendarContainer type="classId" id={student.classId} dateParam={searchParams.date} />
                </div>
              ))}

              {/* UPCOMING EXAMS */}
              <div className="bg-white p-4 rounded-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Upcoming Exams</h2>
                  <Link
                    href="/list/exams?filter=upcoming"
                    className="text-xs text-blue-500 hover:underline"
                  >
                    View All
                  </Link>
                </div>
                {upcomingExams.length === 0 ? (
                  <p className="text-gray-500 text-sm">No upcoming exams</p>
                ) : (
                  <div className="space-y-3">
                    {upcomingExams.map((exam) => (
                      <div
                        key={exam.id}
                        className="flex justify-between items-center p-3 bg-lamaSkyLight rounded-md"
                      >
                        <div>
                          <p className="font-medium text-sm">
                            {exam.lesson.subject.name} - {exam.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            Class: {exam.lesson.class.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-gray-700">
                            {new Intl.DateTimeFormat("en-US", {
                              month: "short",
                              day: "numeric",
                            }).format(exam.startTime)}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Intl.DateTimeFormat("en-US", {
                              hour: "2-digit",
                              minute: "2-digit",
                            }).format(exam.startTime)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* UPCOMING ASSIGNMENTS */}
              <div className="bg-white p-4 rounded-md">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold">Upcoming Assignments</h2>
                  <Link
                    href="/list/assignments?filter=upcoming"
                    className="text-xs text-blue-500 hover:underline"
                  >
                    View All
                  </Link>
                </div>
                {upcomingAssignments.length === 0 ? (
                  <p className="text-gray-500 text-sm">No upcoming assignments</p>
                ) : (
                  <div className="space-y-3">
                    {upcomingAssignments.map((assignment) => (
                      <div
                        key={assignment.id}
                        className="flex justify-between items-center p-3 bg-lamaPurpleLight rounded-md"
                      >
                        <div>
                          <p className="font-medium text-sm">
                            {assignment.lesson.subject.name} - {assignment.title}
                          </p>
                          <p className="text-xs text-gray-500">
                            Class: {assignment.lesson.class.name}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-semibold text-gray-700">
                            Due: {new Intl.DateTimeFormat("en-US", {
                              month: "short",
                              day: "numeric",
                            }).format(assignment.dueDate)}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* RIGHT SECTION */}
            <div className="w-full xl:w-1/3 flex flex-col gap-4">
              {/* EVENT CALENDAR */}
              <EventCalendarContainer searchParams={searchParams} />
              
              {/* ANNOUNCEMENTS */}
              <Announcements dateParam={searchParams.date} />

              {/* QUICK LINKS */}
              <div className="bg-white p-4 rounded-md">
                <h2 className="text-lg font-semibold mb-4">Quick Links</h2>
                <div className="space-y-2">
                  <Link
                    href="/list/results"
                    className="block p-3 bg-lamaSkyLight hover:bg-lamaSky text-sm font-medium rounded-md transition-colors"
                  >
                    📊 View All Results
                  </Link>
                  <Link
                    href="/list/attendance"
                    className="block p-3 bg-lamaPurpleLight hover:bg-lamaPurple text-sm font-medium rounded-md transition-colors"
                  >
                    📅 View Attendance
                  </Link>
                  <Link
                    href="/list/messages"
                    className="block p-3 bg-lamaYellowLight hover:bg-lamaYellow text-sm font-medium rounded-md transition-colors"
                  >
                    💬 Messages
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default ParentPage;
