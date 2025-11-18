import prisma from "@/lib/prisma";
import { auth } from "@clerk/nextjs/server";
import Link from "next/link";

const Announcements = async ({ dateParam }: { dateParam?: string }) => {
  const { userId, sessionClaims } = auth();
  const role = (sessionClaims?.metadata as { role?: string })?.role;

  const roleConditions = {
    teacher: { lessons: { some: { teacherId: userId! } } },
    student: { students: { some: { id: userId! } } },
    parent: { students: { some: { parentId: userId! } } },
  };

  // If a date is provided, filter announcements to that day; otherwise show UPCOMING (date >= now)
  const parseYMD = (s?: string) => {
    if (!s) return null;
    const m = /^\d{4}-\d{2}-\d{2}$/.exec(s);
    if (!m) return null;
    const [y, mo, d] = s.split("-").map((v) => parseInt(v, 10));
    const dt = new Date(y, mo - 1, d, 0, 0, 0, 0);
    return isNaN(dt.getTime()) ? null : dt;
  };

  const baseDate = parseYMD(dateParam);
  const startOfDay = baseDate
    ? new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0)
    : null;
  const endOfDay = startOfDay ? new Date(startOfDay) : null;
  if (endOfDay) endOfDay.setDate(endOfDay.getDate() + 1);

  const data = await prisma.announcement.findMany({
    take: startOfDay ? 5 : 5,
    orderBy: startOfDay ? { date: "asc" } : { date: "asc" },
    where: {
      ...(role !== "admin" && {
        OR: [
          { classId: null },
          { class: roleConditions[role as keyof typeof roleConditions] || {} },
        ],
      }),
      ...(startOfDay && endOfDay
        ? {
            date: {
              gte: startOfDay,
              lt: endOfDay,
            },
          }
        : {
            date: { gte: new Date() },
          }),
    },
  });

  return (
    <div className="bg-white p-4 rounded-md">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Announcements</h1>
        <Link href="/list/announcements" className="text-xs text-gray-400 hover:text-gray-600">
          View All
        </Link>
      </div>
      <div className="flex flex-col gap-4 mt-4">
        {data[0] && (
          <div className="bg-lamaSkyLight rounded-md p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">{data[0].title}</h2>
              <span className="text-xs text-gray-400 bg-white rounded-md px-1 py-1">
                {new Intl.DateTimeFormat("en-GB").format(data[0].date)}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-1">{data[0].description}</p>
          </div>
        )}
        {data[1] && (
          <div className="bg-lamaPurpleLight rounded-md p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">{data[1].title}</h2>
              <span className="text-xs text-gray-400 bg-white rounded-md px-1 py-1">
                {new Intl.DateTimeFormat("en-GB").format(data[1].date)}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-1">{data[1].description}</p>
          </div>
        )}
        {data[2] && (
          <div className="bg-lamaYellowLight rounded-md p-4">
            <div className="flex items-center justify-between">
              <h2 className="font-medium">{data[2].title}</h2>
              <span className="text-xs text-gray-400 bg-white rounded-md px-1 py-1">
                {new Intl.DateTimeFormat("en-GB").format(data[2].date)}
              </span>
            </div>
            <p className="text-sm text-gray-400 mt-1">{data[2].description}</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Announcements;
