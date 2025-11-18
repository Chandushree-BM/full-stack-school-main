import prisma from "@/lib/prisma";

const StudentAttendanceCard = async ({ id }: { id: string }) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 1, 0, 0, 0, 0);

  // Count Mon–Fri working days from monthStart up to today (not into the future)
  const endForWorkdays = new Date(Math.min(now.getTime(), monthEnd.getTime()));
  let workdays = 0;
  for (let d = new Date(monthStart); d < endForWorkdays; d = new Date(d.getTime() + 24 * 60 * 60 * 1000)) {
    const dow = d.getDay();
    if (dow >= 1 && dow <= 5) workdays++;
  }

  const monthAttendance = await prisma.attendance.findMany({
    where: { studentId: id, date: { gte: monthStart, lt: monthEnd } },
    select: { present: true },
  });

  const presentDays = monthAttendance.reduce((a, v) => a + (v.present ? 1 : 0), 0);
  const percentage = workdays > 0 ? Math.round((presentDays / workdays) * 100) : null;

  return (
    <div className="">
      <h1 className="text-xl font-semibold">{percentage ?? "-"}%</h1>
      <span className="text-sm text-gray-400">Attendance (This Month)</span>
    </div>
  );
};

export default StudentAttendanceCard;
