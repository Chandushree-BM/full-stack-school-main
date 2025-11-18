import prisma from "@/lib/prisma";
import BigCalendar from "./BigCalender";
import { adjustScheduleToCurrentWeek, adjustScheduleToWeek } from "@/lib/utils";

const BigCalendarContainer = async ({
  type,
  id,
  dateParam,
}: {
  type: "teacherId" | "classId";
  id: string | number;
  dateParam?: string;
}) => {
  const dataRes = await prisma.lesson.findMany({
    where: {
      ...(type === "teacherId"
        ? { teacherId: id as string }
        : { classId: id as number }),
    },
    include: {
      subject: { select: { name: true } },
    },
  });

  const data = dataRes.map((lesson) => ({
    title: `${lesson.subject?.name ?? ""}${lesson.subject?.name ? " - " : ""}${lesson.name}`,
    start: lesson.startTime,
    end: lesson.endTime,
  }));

  let schedule = adjustScheduleToCurrentWeek(data);
  let baseDate: Date | undefined = undefined;
  if (dateParam) {
    const parts = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam.split("-") : null;
    if (parts) {
      const [y, m, d] = parts.map((v) => parseInt(v, 10));
      baseDate = new Date(y, m - 1, d, 0, 0, 0, 0);
      schedule = adjustScheduleToWeek(data, baseDate);
    }
  }

  return (
    <div className="">
      <BigCalendar data={schedule} baseDate={baseDate} />
    </div>
  );
};

export default BigCalendarContainer;
