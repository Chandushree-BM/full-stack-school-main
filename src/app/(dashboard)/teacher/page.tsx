import Announcements from "@/components/Announcements";
import BigCalendarContainer from "@/components/BigCalendarContainer";
import EventCalendarContainer from "@/components/EventCalendarContainer";
import { auth } from "@clerk/nextjs/server";
import prisma from "@/lib/prisma";
import Link from "next/link";

const TeacherPage = async ({
  searchParams,
}: {
  searchParams: { [keys: string]: string | undefined };
}) => {
  const { userId } = auth();
  // Resolve effective teacher DB id: prefer teacher where clerkId === userId, else fallback to userId
  const teacherRecord = userId ? await prisma.teacher.findFirst({ where: { clerkId: userId }, select: { id: true } }) : null;
  const teacherDbId = teacherRecord?.id || userId!;
  const classesTaught = userId
    ? await prisma.class.findMany({
        where: { lessons: { some: { teacherId: teacherDbId } } },
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      })
    : [];
  
  return (
    <div className="flex-1 p-4 flex gap-4 flex-col xl:flex-row">
      {/* LEFT - SCHEDULE CALENDAR */}
      <div className="w-full xl:w-2/3">
        <div className="h-full bg-white p-4 rounded-md">
          <h1 className="text-xl font-semibold">My Schedule</h1>
          <BigCalendarContainer type="teacherId" id={teacherDbId} />
        </div>
      </div>
      
      {/* RIGHT - EVENTS AND ANNOUNCEMENTS */}
      <div className="w-full xl:w-1/3 flex flex-col gap-8">
        {/* EVENTS CALENDAR */}
        <div className="bg-white p-4 rounded-md">
          <h1 className="text-xl font-semibold mb-4"></h1>
          <EventCalendarContainer searchParams={searchParams} />
        </div>
        
        {/* ANNOUNCEMENTS */}
        <div className="bg-white p-4 rounded-md">
          <h1 className="text-xl font-semibold mb-4"></h1>
          <Announcements dateParam={searchParams.date} />
        </div>

        {/* SUBMISSIONS INBOX */}
        <div className="bg-white p-4 rounded-md">
          <h1 className="text-xl font-semibold mb-2">Submissions Inbox</h1>
          <p className="text-sm text-gray-600 mb-3">Review PDFs and grade student work.</p>
          <Link href="/teacher/submissions" className="inline-block text-sm px-3 py-2 rounded bg-blue-600 text-white">Open Inbox</Link>
        </div>

        {/* ATTENDANCE EXPORT */}
        <div className="bg-white p-4 rounded-md">
          <h1 className="text-xl font-semibold mb-2">Attendance Export</h1>
          {classesTaught.length === 0 ? (
            <p className="text-sm text-gray-600">No classes found.</p>
          ) : (
            <div className="flex flex-col gap-2">
              {classesTaught.map((c) => (
                <div key={c.id} className="flex items-center justify-between text-sm">
                  <span>{c.name}</span>
                  <div className="flex items-center gap-2">
                    <a
                      className="px-2 py-1 rounded bg-lamaYellow"
                      href={`/api/reports?type=attendance&classId=${c.id}&format=csv`}
                      target="_blank"
                    >
                      CSV
                    </a>
                    
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TeacherPage;