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
      class: { select: { name: true } },
    },
  });

  const data = dataRes.map((lesson) => ({
    // Display as `Class - Subject` to match the desired timetable style
    title: `${lesson.class?.name ?? ""}${lesson.class?.name ? " - " : ""}${lesson.subject?.name ?? lesson.name}`,
    start: lesson.startTime,
    end: lesson.endTime,
    day: lesson.day as unknown as string,
  }));

  let baseDate: Date | undefined = undefined;
  // By default generate events for the current week and the next 3 weeks so
  // client-side navigation (day/week) shows recurring lessons without extra
  // round-trips. If `dateParam` is provided, center the window on that date.
  const windowWeeks = 4;
  if (dateParam) {
    const parts = /^\d{4}-\d{2}-\d{2}$/.test(dateParam) ? dateParam.split("-") : null;
    if (parts) {
      const [y, m, d] = parts.map((v) => parseInt(v, 10));
      baseDate = new Date(y, m - 1, d, 0, 0, 0, 0);
    }
  }
  const anchor = baseDate ?? new Date();

  // Build schedule for `windowWeeks` starting from the week containing `anchor`.
  type EventItem = { title: string; start: Date; end: Date; isLunch?: boolean };
  const scheduleWeeks: EventItem[] = [];
  const mondayOfAnchor = (() => {
    const d = new Date(anchor);
    const dayOfWeek = d.getDay();
    const daysSinceMonday = dayOfWeek === 0 ? 6 : dayOfWeek - 1;
    d.setHours(0, 0, 0, 0);
    d.setDate(d.getDate() - daysSinceMonday);
    return d;
  })();

  for (let w = 0; w < windowWeeks; w++) {
    const weekStart = new Date(mondayOfAnchor);
    weekStart.setDate(mondayOfAnchor.getDate() + w * 7);
    const weekEvents = adjustScheduleToWeek(data, weekStart);
    scheduleWeeks.push(...weekEvents as EventItem[]);

    // Insert a lunch event for each weekday (Mon-Fri) so the break appears
    // visually inside the timetable. These are synthetic, non-interactive
    // markers and are styled specially in the calendar component.
    for (let i = 0; i < 5; i++) {
      const lunchStart = new Date(weekStart);
      lunchStart.setDate(weekStart.getDate() + i);
      lunchStart.setHours(13, 0, 0, 0);
      const lunchEnd = new Date(lunchStart);
      lunchEnd.setHours(14, 0, 0, 0);
      scheduleWeeks.push({ title: "Lunch break", start: lunchStart, end: lunchEnd, isLunch: true });
    }
  }

  const schedule = scheduleWeeks;

  return (
    <div className="">
      <div className="mb-2 text-sm text-gray-600">
        <strong>Lunch break:</strong> 1:00 PM — 2:00 PM
      </div>
      <BigCalendar data={schedule} baseDate={baseDate} />

      {/* Dev/debug: show raw lessons and mapped schedule so admins can verify which
          lessons exist for the selected teacher/class and why they appear on
          particular weekdays. Visible only in development. */}
      {/* debug panel removed */}
    </div>
  );
};

export default BigCalendarContainer;
