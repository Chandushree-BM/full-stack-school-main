import Announcements from "@/components/Announcements";
import BigCalendarContainer from "@/components/BigCalendarContainer";
import EventCalendarContainer from "@/components/EventCalendarContainer";
import FormContainer from "@/components/FormContainer";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import Image from "next/image";
import Link from "next/link";

const TeacherPage = async ({
  searchParams,
}: {
  searchParams: { [keys: string]: string | undefined };
}) => {
  const { userId } = auth();
  const selectedDate = searchParams.date;
  
  // Fetch teacher profile data with better error handling
  // First try to find by userId (Clerk ID), if not found, try to find by username
  let teacher = null;
  let teacherSearchMethod = "";
  
  if (userId) {
    // First try to find by Clerk user ID
    teacher = await prisma.teacher.findUnique({
      where: { id: userId },
      include: {
        subjects: true,
        classes: true,
        _count: {
          select: {
            lessons: true,
          },
        },
      },
    }).catch((error: Error) => {
      console.error("Error fetching teacher data by ID:", error);
      return null;
    });
    
    teacherSearchMethod = "ID";
    
    // If not found by ID, we could try to find by username
    // But we don't have access to the username here in a server component
    // This would require a different approach or passing the username from client
    if (!teacher) {
      console.log("Teacher not found by ID:", userId);
      teacherSearchMethod = "Not Found";
    }
  }
  
  // If teacher not found but userId exists, show a more helpful message
  const hasProfileIssue = userId && !teacher;
  
  // Parse selected date for filtering
  const filterDate = selectedDate ? new Date(selectedDate) : new Date();
  const dateStart = new Date(filterDate.getFullYear(), filterDate.getMonth(), filterDate.getDate());
  const dateEnd = new Date(filterDate.getFullYear(), filterDate.getMonth(), filterDate.getDate(), 23, 59, 59);
  
  // Fetch teacher statistics only if teacher profile exists
  let examsCount = 0;
  let assignmentsCount = 0;
  let lessonsCount = 0;
  
  if (userId && teacher) {
    try {
      [examsCount, assignmentsCount, lessonsCount] = await Promise.all([
        prisma.exam.count({
          where: {
            lesson: {
              teacherId: userId,
            },
          },
        }),
        prisma.assignment.count({
          where: {
            lesson: {
              teacherId: userId,
            },
          },
        }),
        prisma.lesson.count({
          where: {
            teacherId: userId,
          },
        }),
      ]);
    } catch (error: any) {
      console.error("Error fetching counts:", error);
    }
  }

  // Fetch recent exams (filtered by date if provided)
  let recentExams: any[] = [];
  if (userId && teacher) {
    try {
      recentExams = await prisma.exam.findMany({
        where: {
          lesson: {
            teacherId: userId,
          },
          ...(selectedDate && {
            startTime: {
              gte: dateStart,
              lte: dateEnd,
            },
          }),
        },
        include: {
          lesson: {
            select: {
              subject: { select: { name: true } },
              class: { select: { name: true } },
            },
          },
        },
        orderBy: {
          startTime: 'desc',
        },
        take: 5,
      });
    } catch (error: any) {
      console.error("Error fetching recent exams:", error);
    }
  }

  // Fetch recent assignments (filtered by date if provided)
  let recentAssignments: any[] = [];
  if (userId && teacher) {
    try {
      recentAssignments = await prisma.assignment.findMany({
        where: {
          lesson: {
            teacherId: userId,
          },
          ...(selectedDate && {
            dueDate: {
              gte: dateStart,
              lte: dateEnd,
            },
          }),
        },
        include: {
          lesson: {
            select: {
              subject: { select: { name: true } },
              class: { select: { name: true } },
            },
          },
        },
        orderBy: {
          dueDate: 'desc',
        },
        take: 5,
      });
    } catch (error: any) {
      console.error("Error fetching recent assignments:", error);
    }
  }

  return (
    <div className="flex-1 p-4 flex gap-4 flex-col">
      {/* DASHBOARD HEADER */}
      {!userId ? (
        <div className="bg-white p-8 rounded-md text-center">
          <p className="text-gray-500">Please sign in to view your dashboard.</p>
        </div>
      ) : !teacher ? (
        <div className="bg-white p-8 rounded-md text-center">
          <h2 className="text-xl font-bold text-red-500 mb-4">Profile Issue Detected</h2>
          <p className="text-gray-500 mb-4">
            {hasProfileIssue 
              ? "Your teacher profile could not be found in our database."
              : "Unable to load your profile information."
            }
          </p>
          <p className="text-sm text-gray-400 mb-4">
            {hasProfileIssue 
              ? "This might be because your teacher account hasn't been properly set up in our system."
              : "There was an issue retrieving your profile data."
            }
          </p>
          <div className="mb-4">
            <p className="text-sm font-medium">User ID:</p>
            <p className="text-xs text-gray-500 font-mono bg-gray-100 p-2 rounded mt-1">{userId}</p>
          </div>
          <div className="flex flex-col gap-2">
            <Link 
              href="/profile" 
              className="mt-4 inline-block px-4 py-2 bg-lamaPurple text-white rounded-md text-sm hover:bg-lamaPurpleDark transition-colors"
            >
              View Profile for Setup
            </Link>
            <Link 
              href="/admin-register" 
              className="inline-block px-4 py-2 bg-lamaSky text-white rounded-md text-sm hover:bg-blue-600 transition-colors"
            >
              Contact Administrator
            </Link>
          </div>
        </div>
      ) : (
        <div className="bg-white p-6 rounded-md shadow-md">
          <div className="flex flex-col md:flex-row items-center gap-6">
            <div className="w-24 h-24 rounded-full bg-lamaSky flex items-center justify-center text-2xl font-bold text-white">
              {teacher.name?.charAt(0)}{teacher.surname?.charAt(0) || ""}
            </div>
            <div className="flex-1 text-center md:text-left">
              <h1 className="text-2xl font-bold">
                {teacher.name} {teacher.surname}
              </h1>
              <p className="text-gray-600 mb-2">Teacher Dashboard</p>
              <div className="flex flex-wrap gap-4 justify-center md:justify-start">
                <div className="flex items-center gap-2">
                  <Image src="/subject.png" alt="" width={16} height={16} />
                  <span className="text-sm">
                    {teacher.subjects?.length || 0} Subjects
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Image src="/class.png" alt="" width={16} height={16} />
                  <span className="text-sm">
                    {teacher.classes?.length || 0} Classes
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Image src="/lesson.png" alt="" width={16} height={16} />
                  <span className="text-sm">
                    {teacher._count?.lessons || 0} Lessons
                  </span>
                </div>
              </div>
            </div>
            <Link
              href="/profile"
              className="px-4 py-2 bg-lamaPurple text-white rounded-md text-sm hover:bg-lamaPurpleDark transition-colors"
            >
              View Full Profile
            </Link>
          </div>
        </div>
      )}

      {/* TOP - STATISTICS CARDS */}
      {teacher && (
        <div className="flex gap-4 justify-between flex-wrap">
          {/* Lessons Card */}
          <div className="bg-white p-4 rounded-md flex-1 min-w-[200px]">
            <div className="flex justify-between items-center">
              <span className="text-[10px] bg-lamaPurple text-white px-2 py-1 rounded-full">
                My Lessons
              </span>
              <Image src="/moreDark.png" alt="" width={20} height={20} />
            </div>
            <h1 className="text-2xl font-semibold my-4">{lessonsCount}</h1>
            <Link href={`/list/lessons?teacherId=${userId}`} className="text-xs text-gray-500">
              View all lessons
            </Link>
          </div>

          {/* Exams Card */}
          <div className="bg-white p-4 rounded-md flex-1 min-w-[200px]">
            <div className="flex justify-between items-center">
              <span className="text-[10px] bg-lamaSky text-white px-2 py-1 rounded-full">
                My Exams
              </span>
              <Image src="/moreDark.png" alt="" width={20} height={20} />
            </div>
            <h1 className="text-2xl font-semibold my-4">{examsCount}</h1>
            <Link href="/list/exams" className="text-xs text-gray-500">
              View all exams
            </Link>
          </div>

          {/* Assignments Card */}
          <div className="bg-white p-4 rounded-md flex-1 min-w-[200px]">
            <div className="flex justify-between items-center">
              <span className="text-[10px] bg-lamaYellow text-white px-2 py-1 rounded-full">
                My Assignments
              </span>
              <Image src="/moreDark.png" alt="" width={20} height={20} />
            </div>
            <h1 className="text-2xl font-semibold my-4">{assignmentsCount}</h1>
            <Link href="/list/assignments" className="text-xs text-gray-500">
              View all assignments
            </Link>
          </div>

          {/* Quick Actions Card */}
          <div className="bg-white p-4 rounded-md flex-1 min-w-[200px]">
            <div className="flex justify-between items-center mb-4">
              <span className="text-[10px] bg-green-500 text-white px-2 py-1 rounded-full">
                Quick Actions
              </span>
            </div>
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <FormContainer table="exam" type="create" />
                <span className="text-sm text-gray-700">Create Exam</span>
              </div>
              <div className="flex items-center gap-2">
                <FormContainer table="assignment" type="create" />
                <span className="text-sm text-gray-700">Create Assignment</span>
              </div>
              <div className="flex items-center gap-2">
                <FormContainer table="result" type="create" />
                <span className="text-sm text-gray-700">Record Result</span>
              </div>
              <div className="flex items-center gap-2">
                <FormContainer table="attendance" type="create" />
                <span className="text-sm text-gray-700">Mark Attendance</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MIDDLE - SCHEDULE AND QUICK INFO */}
      {teacher && (
        <div className="flex gap-4 flex-col xl:flex-row">
          {/* LEFT - SCHEDULE */}
          <div className="w-full xl:w-2/3">
            <div className="h-full bg-white p-4 rounded-md">
              <h1 className="text-xl font-semibold">My Schedule</h1>
              <BigCalendarContainer type="teacherId" id={userId!} />
            </div>
          </div>

          {/* RIGHT - ANNOUNCEMENTS AND EVENTS */}
          <div className="w-full xl:w-1/3 flex flex-col gap-8">
            <EventCalendarContainer searchParams={searchParams} />
            <Announcements />
          </div>
        </div>
      )}

      {/* BOTTOM - RECENT EXAMS AND ASSIGNMENTS */}
      {teacher && (
        <div className="flex gap-4 flex-col lg:flex-row">
          {/* Recent Exams */}
          <div className="w-full lg:w-1/2 bg-white p-4 rounded-md">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-lg font-semibold">Recent Exams</h1>
              <Link href="/list/exams" className="text-xs text-gray-400">
                View All
              </Link>
            </div>
            <div className="flex flex-col gap-4">
              {recentExams.length > 0 ? (
                recentExams.map((exam) => (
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
                      </div>
                      <div className="text-xs text-gray-400">
                        {new Intl.DateTimeFormat("en-US").format(exam.startTime)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No exams yet</p>
              )}
            </div>
          </div>

          {/* Recent Assignments */}
          <div className="w-full lg:w-1/2 bg-white p-4 rounded-md">
            <div className="flex items-center justify-between mb-4">
              <h1 className="text-lg font-semibold">Recent Assignments</h1>
              <Link href="/list/assignments" className="text-xs text-gray-400">
                View All
              </Link>
            </div>
            <div className="flex flex-col gap-4">
              {recentAssignments.length > 0 ? (
                recentAssignments.map((assignment) => (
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
                      </div>
                      <div className="text-xs text-gray-400">
                        Due: {new Intl.DateTimeFormat("en-US").format(assignment.dueDate)}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-sm text-gray-500">No assignments yet</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default TeacherPage;