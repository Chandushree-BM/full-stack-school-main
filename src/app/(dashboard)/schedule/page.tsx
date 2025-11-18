import BigCalendarContainer from "@/components/BigCalendarContainer";
import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import Image from "next/image";

export default async function SchedulePage({ searchParams }: { searchParams: { [k: string]: string | undefined } }) {
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;

  // ADMIN: allow selecting view by teacher or class via query params
  if (role === "admin") {
    const view = searchParams.view === "class" ? "class" : "teacher";
    const selectedTeacher = searchParams.teacherId || "";
    const selectedClass = searchParams.classId || "";

    const [teachers, classes] = await Promise.all([
      prisma.teacher.findMany({ select: { id: true, name: true, surname: true } }),
      prisma.class.findMany({ select: { id: true, name: true } }),
    ]);

    const showContainer = (view === "teacher" && selectedTeacher) || (view === "class" && selectedClass);

    return (
      <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
        <div className="flex items-center justify-between">
          <h1 className="hidden md:block text-lg font-semibold">Schedule</h1>
          <form className="flex items-center gap-2" method="get">
            <select name="view" defaultValue={view} className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm">
              <option value="teacher">By Teacher</option>
              <option value="class">By Class</option>
            </select>
            {view === "teacher" ? (
              <select name="teacherId" defaultValue={selectedTeacher} className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm">
                <option value="">Select teacher</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name} {t.surname}</option>
                ))}
              </select>
            ) : (
              <select name="classId" defaultValue={selectedClass} className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm">
                <option value="">Select class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            )}
            <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit">
              <Image src="/filter.png" alt="" width={14} height={14} />
            </button>
          </form>
        </div>

        <div className="mt-4 h-[800px]">
          {showContainer ? (
            view === "teacher" ? (
              <BigCalendarContainer type="teacherId" id={selectedTeacher as string} dateParam={searchParams.date} />
            ) : (
              <BigCalendarContainer type="classId" id={Number(selectedClass)} dateParam={searchParams.date} />
            )
          ) : (
            <div className="text-sm text-gray-500">Select a {view === "teacher" ? "teacher" : "class"} to view schedule.</div>
          )}
        </div>
      </div>
    );
  }

  // TEACHER: own schedule
  if (role === "teacher") {
    return (
      <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0 h-[900px]">
        <h1 className="hidden md:block text-lg font-semibold mb-4">My Schedule</h1>
        <BigCalendarContainer type="teacherId" id={userId!} dateParam={searchParams.date} />
      </div>
    );
  }

  // STUDENT: class schedule
  if (role === "student") {
    const student = await prisma.student.findUnique({ where: { id: userId! }, select: { classId: true } });
    const classId = student?.classId;
    return (
      <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0 h-[900px]">
        <h1 className="hidden md:block text-lg font-semibold mb-4">Class Schedule</h1>
        {classId ? (
          <BigCalendarContainer type="classId" id={classId} dateParam={searchParams.date} />
        ) : (
          <div className="text-sm text-gray-500">No class assigned.</div>
        )}
      </div>
    );
  }

  // PARENT: child's class schedule (if multiple children, allow selection via query)
  if (role === "parent") {
    const children = await prisma.student.findMany({ where: { parentId: userId! }, select: { id: true, name: true, surname: true, classId: true } });
    const selectedChildId = searchParams.childId || children[0]?.id;
    const child = children.find((c) => c.id === selectedChildId) || children[0];
    return (
      <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
        <div className="flex items-center justify-between">
          <h1 className="hidden md:block text-lg font-semibold">Child's Class Schedule</h1>
          {children.length > 1 && (
            <form className="flex items-center gap-2" method="get">
              <select name="childId" defaultValue={selectedChildId} className="ring-[1.5px] ring-gray-300 p-2 rounded-md text-sm">
                {children.map((c) => (
                  <option key={c.id} value={c.id}>{c.name} {c.surname}</option>
                ))}
              </select>
              <button className="w-8 h-8 flex items-center justify-center rounded-full bg-lamaYellow" type="submit">
                <Image src="/filter.png" alt="" width={14} height={14} />
              </button>
            </form>
          )}
        </div>
        <div className="mt-4 h-[800px]">
          {child?.classId ? (
            <BigCalendarContainer type="classId" id={child.classId} dateParam={searchParams.date} />
          ) : (
            <div className="text-sm text-gray-500">No class assigned.</div>
          )}
        </div>
      </div>
    );
  }

  // Default
  return (
    <div className="bg-white p-4 rounded-md flex-1 m-4 mt-0">
      <h1 className="hidden md:block text-lg font-semibold">Schedule</h1>
      <div className="text-sm text-gray-500">No schedule available.</div>
    </div>
  );
}
