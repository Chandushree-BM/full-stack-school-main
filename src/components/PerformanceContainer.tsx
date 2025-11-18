import Performance from "./Performance";
import prisma from "@/lib/prisma";

const PerformanceContainer = async ({
  teacherId,
  searchParams,
}: {
  teacherId: string;
  searchParams?: { [key: string]: string | undefined };
}) => {
  const selectedDate = searchParams?.date;

  const parseYMD = (s?: string) => {
    if (!s) return null;
    const m = /^\d{4}-\d{2}-\d{2}$/.exec(s);
    if (!m) return null;
    const [y, mo, d] = s.split("-").map((v) => parseInt(v, 10));
    const dt = new Date(y, mo - 1, d, 0, 0, 0, 0);
    return isNaN(dt.getTime()) ? null : dt;
  };

  const baseDate = parseYMD(selectedDate);
  const startOfDay = baseDate
    ? new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate(), 0, 0, 0, 0)
    : null;
  const endOfDay = startOfDay ? new Date(startOfDay) : null;
  if (endOfDay) endOfDay.setDate(endOfDay.getDate() + 1);

  const results = await prisma.result.findMany({
    where: {
      OR: [
        {
          exam: {
            lesson: { teacherId },
            ...(startOfDay && endOfDay
              ? { startTime: { gte: startOfDay, lt: endOfDay } }
              : {}),
          },
        },
        {
          assignment: {
            lesson: { teacherId },
            ...(startOfDay && endOfDay
              ? { dueDate: { gte: startOfDay, lt: endOfDay } }
              : {}),
          },
        },
      ],
    },
    select: { score: true },
  });

  const avgScore =
    results.length > 0
      ? results.reduce((a, r) => a + (r.score || 0), 0) / results.length
      : 0;

  const atts = await prisma.attendance.findMany({
    where: {
      lesson: { teacherId },
      ...(startOfDay && endOfDay
        ? { date: { gte: startOfDay, lt: endOfDay } }
        : {}),
    },
    select: { present: true },
  });

  const totalAtt = atts.length;
  const presentCount = atts.reduce((a, v) => a + (v.present ? 1 : 0), 0);
  const attendancePercent = totalAtt > 0 ? (presentCount / totalAtt) * 100 : 0;

  const composite = Math.round(0.6 * avgScore + 0.4 * attendancePercent);

  return (
    <Performance
      score={composite}
      title="Performance"
      subtitle={
        startOfDay
          ? new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" }).format(
              startOfDay
            )
          : undefined
      }
    />
  );
};

export default PerformanceContainer;
