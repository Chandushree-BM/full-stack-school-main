import Image from "next/image";
import AttendanceChart from "./AttendanceChart";
import prisma from "@/lib/prisma";

const AttendanceChartContainer = async ({
  searchParams,
}: {
  searchParams?: { [key: string]: string | undefined };
}) => {
  const selectedDate = searchParams?.date;

  // Parse selected date safely; if invalid or missing, use today.
  const parseYMD = (s?: string) => {
    if (!s) return null;
    const m = /^\d{4}-\d{2}-\d{2}$/.exec(s);
    if (!m) return null;
    const [y, mo, d] = s.split("-").map((v) => parseInt(v, 10));
    const dt = new Date(y, mo - 1, d, 0, 0, 0, 0); // local midnight
    return isNaN(dt.getTime()) ? null : dt;
  };

  const baseDate = parseYMD(selectedDate) ?? new Date();
  const startOfDay = new Date(
    baseDate.getFullYear(),
    baseDate.getMonth(),
    baseDate.getDate(),
    0,
    0,
    0,
    0
  );
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);

  // Fetch classes with their students and each student's attendance record for the target date
  const classes = await prisma.class.findMany({
    select: {
      id: true,
      name: true,
      students: {
        select: {
          id: true,
          attendances: {
            where: {
              date: {
                gte: startOfDay,
                lt: endOfDay,
              },
            },
            select: { present: true },
            take: 1,
          },
        },
      },
    },
  });

  const data = classes.map((cls) => {
    const total = cls.students.length;
    const present = cls.students.reduce((acc, s) => {
      const att = s.attendances[0];
      return acc + (att && att.present ? 1 : 0);
    }, 0);
    const absent = Math.max(0, total - present);
    return {
      name: cls.name,
      present,
      absent,
    };
  });

  return (
    <div className="bg-white rounded-lg p-4 h-full">
      <div className="flex justify-between items-center">
        <h1 className="text-lg font-semibold">
          Attendance by Class
          {startOfDay && (
            <span className="text-xs text-gray-500 ml-2">
              ({new Date(startOfDay).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })})
            </span>
          )}
        </h1>
        <Image src="/moreDark.png" alt="" width={20} height={20} />
      </div>
      <AttendanceChart data={data}/>
    </div>
  );
};

export default AttendanceChartContainer;
